'use strict';
// Bytecode VM — serializer + emitter.
//
// The compiled program is serialised into a compact binary image, encrypted
// with the same rolling cipher the string pool uses, base64 encoded and
// emitted next to the runtime. The emitted chunk never contains the program
// as source text and never calls loadstring, so a runtime dumper has nothing
// to capture.

const { OP, OP_NAMES, permute } = require('./opcodes');
const { RUNTIME_LUA } = require('./runtime');
const { encryptBytes, decryptBytes } = require('../stringvm');
const { checksumBytes, toUnsigned32, luaChecksum } = require('./digest-util');
const { decodeB64 } = require('../fingerprint');

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// The base64 alphabet is shuffled per build: "look for a long base64 string"
// is no longer a signature, because every build uses a different alphabet.
function shuffledAlphabet(rng) {
  const a = B64_ALPHABET.split('');
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng ? rng.randint(0, i) : i - 1;
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a.join('');
}

// Encode with the shuffled alphabet (the padding stays '=').
function encodeB64(buf, alphabet) {
  const std = buf.toString('base64');
  let out = '';
  for (let i = 0; i < std.length; i++) {
    const ch = std[i];
    if (ch === '=') { out += '='; continue; }
    const idx = B64_ALPHABET.indexOf(ch);
    out += alphabet[idx < 0 ? 0 : idx];
  }
  return out;
}

class ByteWriter {
  constructor() {
    this.buf = Buffer.alloc(1 << 16);
    this.len = 0;
  }
  _ensure(n) {
    if (this.len + n <= this.buf.length) return;
    let cap = this.buf.length;
    while (cap < this.len + n) cap *= 2;
    const nb = Buffer.alloc(cap);
    this.buf.copy(nb, 0, 0, this.len);
    this.buf = nb;
  }
  u8(v) {
    this._ensure(1);
    this.buf[this.len++] = v & 0xff;
  }
  u32(v) {
    this._ensure(4);
    this.buf[this.len++] = v & 0xff;
    this.buf[this.len++] = (v >>> 8) & 0xff;
    this.buf[this.len++] = (v >>> 16) & 0xff;
    this.buf[this.len++] = (v >>> 24) & 0xff;
  }
  i32(v) {
    this.u32(v < 0 ? v + 4294967296 : v);
  }
  // unsigned LEB128
  uvarint(v) {
    v = Math.floor(v);
    while (v >= 128) { this.u8((v % 128) | 0x80); v = Math.floor(v / 128); }
    this.u8(v % 128);
  }
  // signed LEB128 (zigzag)
  varint(v) {
    v = Math.floor(v);
    let z = v >= 0 ? v * 2 : (-v * 2) - 1;
    while (z >= 128) { this.u8((z % 128) | 0x80); z = Math.floor(z / 128); }
    this.u8(z % 128);
  }
  bytes(b) {
    this._ensure(b.length);
    b.copy(this.buf, this.len);
    this.len += b.length;
  }
  str(s) {
    const b = Buffer.from(String(s), 'utf8');
    this.uvarint(b.length);
    this.bytes(b);
  }
  done() {
    return this.buf.subarray(0, this.len);
  }
}

function numText(x) {
  if (Number.isNaN(x)) return 'nan';
  if (x === Infinity) return 'inf';
  if (x === -Infinity) return '-inf';
  return String(x);
}

// The runtime's dispatch chain is the only place the opcode numbers live.
// The mirror table that used to sit next to it published the *whole*
// permutation (wire number -> opcode name), which handed an analyst the
// exact mapping the per-build permutation was meant to hide — so the table
// was removed and this check validates the chain itself instead.
function collectDispatch(text, ident) {
  const out = [];
  const re = new RegExp('\\b' + ident + '\\s*==\\s*(\\d+)', 'g');
  let match;
  while ((match = re.exec(text)) !== null) out.push(Number(match[1]));
  return out;
}

function assertOpcodesInSync(opMap, source, opcodeIdent) {
  const ident = opcodeIdent || 'op';
  const text = source || RUNTIME_LUA;
  const canonical = collectDispatch(RUNTIME_LUA, 'op');
  const got = collectDispatch(text, ident);
  if (!canonical.length) throw new Error('vm runtime has no dispatch chain');
  if (got.length !== canonical.length) {
    throw new Error('vm dispatch drift: ' + got.length + ' comparisons, expected ' + canonical.length);
  }
  for (let i = 0; i < canonical.length; i++) {
    const want = opMap ? opMap[canonical[i]] : canonical[i];
    if (got[i] !== want) {
      throw new Error('vm opcode drift: op ' + canonical[i] + ' js=' + want + ' lua=' + got[i]);
    }
  }
  return true;
}

// The runtime template is written with comments — they document the
// interpreter for whoever reads this file. They must NEVER reach the shipped
// artifact: a comment at the top of a file is a free fingerprint, and the
// project's contract is "no comment lines in the output".
//
// The strip is line-based, which is safe here: the template contains no
// multi-line string literal, so a line that starts with `--` is always a
// comment. (The user code's own strings are handled by the lexer elsewhere.)
function stripRuntimeComments(text) {
  return String(text || '')
    .split('\n')
    .filter((line) => !/^\s*--/.test(line))
    .join('\n');
}

// Rewrite the runtime for a per-build opcode permutation:
//   * every `op == N` comparison uses the wire number
function rewriteRuntime(opMap) {
  if (!opMap) return RUNTIME_LUA;
  return RUNTIME_LUA.replace(/op == (\d+)/g, (whole, n) => {
    const mapped = opMap[Number(n)];
    return mapped === undefined ? whole : 'op == ' + mapped;
  });
}

// The runtime is a fixed template — its identifiers and its error strings are a
// fingerprint ("function decode", "bad vm image", "local stack = {}"). All of
// them are randomised per build, so no static rule can match the interpreter
// itself: not a name, not a message, not the opcode table (there is none).
const RUNTIME_IDENTS = [
  'decode', 'exec', 'callvalue', 'makeclosure', 'getindex', 'setindex', 'arith2',
  'unm', 'eqv', 'less', 'leq', 'lenof', 'mmethod', 'pack', 'gget', 'gset',
  'ENV', 'GGET', 'GSET', 'GENV', 'GLOBALS', 'PROTOS', 'VMCLOSURES', 'FORCEENV', 'PRECHECK', 'POSTCHECK',
  '__IMG', '__CIPHER', '__ALPHABET__', '__SECRETEXPR__',
  'b64decode', 'decryptimg', 'loadimage', 'sv', 'globs', 'nglob', 'lvl',
  // the interpreter's own machinery — the classic VM locals were the most
  // recognisable part of the file ("stack", "slots", "pc", "sp", "op")
  'op', 'stack', 'slots', 'sp', 'pc', 'code', 'consts', 'temps', 'ctrls',
  'mret', 'varargs', 'cells', 'cellset', 'labels', 'upvals', 'ups', 'args',
  'protos', 'proto', 'ARITH_EVENT', 'lut', 'raw', 'uvarint', 'varint',
  'nproto', 'ncode', 'nconst', 'nslots', 'nctrl', 'nlabel', 'nup', 'ncell',
  'isvar', 'nargs',
  // the captured natives — every one of them is a local the interpreter owns
  'C_STRING', 'C_TABLE', 'C_MATH', 'C_BIT32', 'C_CHAR', 'C_BYTE', 'C_SUB',
  'C_CONCAT', 'C_TUNPACK', 'C_UNPACK', 'C_BXOR', 'C_BAND', 'C_BOR', 'C_BNOT',
  'C_LSHIFT', 'C_RSHIFT', 'C_FLOOR', 'C_TYPE', 'C_TONUM', 'C_TOSTR', 'C_SELECT',
  'C_PCALL', 'C_ERROR', 'C_RAWGET', 'C_RAWSET', 'C_GETMT', 'C_SETMT',
  'C_PRINT', 'C_GETGENV', 'C_GETFENV', 'C_DEBUG',
  // NOTE: the library globals themselves are NOT renamed. A global reference
  // cannot be renamed — only its *definition* can, and the engine owns these.
  // Renaming `setmetatable` would point the runtime at an undefined global.
  // The capture locals above are what hides the interpreter's shape: each
  // global is read exactly once, at the top, and everything else uses the
  // local.
];

// The identity checks. Each entry compares a *live* library slot against the
// reference the runtime captured at startup — a mismatch means somebody
// replaced the native after the build began.
//
// CRYPTO checks the interpreter's own machinery (string/table/bit32): no
// script replaces those, so a hit is always a tamper.
// GLOBAL checks the standalone helpers: they run before the user code, so a
// script cannot trip them by wrapping a helper for its own purposes.
const CRYPTO_CHECKS = [
  ['C_STRING.char', 'C_CHAR'],
  ['C_STRING.byte', 'C_BYTE'],
  ['C_STRING.sub', 'C_SUB'],
  ['C_TABLE.concat', 'C_CONCAT'],
  ['C_TABLE.unpack', 'C_TUNPACK'],
  ['C_BIT32.bxor', 'C_BXOR'],
  ['C_BIT32.band', 'C_BAND'],
  ['C_BIT32.bor', 'C_BOR'],
  ['C_BIT32.bnot', 'C_BNOT'],
  ['C_BIT32.lshift', 'C_LSHIFT'],
  ['C_BIT32.rshift', 'C_RSHIFT'],
];
const GLOBAL_CHECKS = [
  ['select', 'C_SELECT'],
  ['rawget', 'C_RAWGET'],
  ['rawset', 'C_RAWSET'],
  ['type', 'C_TYPE'],
  ['tonumber', 'C_TONUM'],
  ['tostring', 'C_TOSTR'],
  ['pcall', 'C_PCALL'],
  ['error', 'C_ERROR'],
  ['getmetatable', 'C_GETMT'],
  ['setmetatable', 'C_SETMT'],
];

function identityBody(list) {
  // The checks REPORT a status (false = detected). The trap is applied by the
  // caller: a trap raised inside a helper function would only end the helper,
  // and the protected script would carry on after a detected tamper.
  return list.map(([live, held]) => `if ${live} ~= ${held} then return false end`).join('\n');
}

const RUNTIME_STRINGS = [
  ['bad vm image', ['vm image rejected', 'image header mismatch', 'corrupt vm payload', 'bad container']],
  ['bad vm constant', ['vm constant rejected', 'constant pool mismatch', 'corrupt vm constant']],
  ['bad vm opcode', ['vm opcode rejected', 'illegal instruction', 'unknown vm opcode']],
  ['vm: unknown label', ['vm label missing', 'unresolved vm label', 'vm jump target lost']],
];

function randomizeRuntime(source, rng, magic, reservedNames, renamedOut) {
  const { genObfuscatedIdentifier } = require('../transforms');
  let out = source;
  if (magic) out = out.split('__VMMAGIC__').join(magic);
  // Names the runtime must never shadow: the script's globals (the fallback
  // accessors read them by name) and the secret anchor at file scope.
  const reserved = new Set(Array.isArray(reservedNames) ? reservedNames.filter(Boolean) : []);
  // random identifiers (never collide with the runtime's own names, never
  // shadow a global or the secret anchor)
  for (const name of RUNTIME_IDENTS) {
    // the anchor's own locals are never touched (they live in the prologue)
    if (reserved.has(name)) continue;
    let nn = null;
    for (let i = 0; i < 40; i++) {
      const cand = genObfuscatedIdentifier(rng);
      if (!RUNTIME_IDENTS.includes(cand) && !reserved.has(cand)
        && !new RegExp('\\b' + cand + '\\b').test(out)) { nn = cand; break; }
    }
    if (!nn) continue;
    out = out.replace(new RegExp('\\b' + name + '\\b', 'g'), nn);
    if (renamedOut) renamedOut[name] = nn;
  }
  // random error strings (the original wording never survives)
  if (rng) {
    for (const [from, options] of RUNTIME_STRINGS) {
      const pick = options[rng.randint(0, options.length - 1)];
      out = out.split(from).join(pick + ' #' + rng.randint(100, 999));
    }
  }
  return out;
}

// A random 4-byte image magic per build — the file header is not a signature.
function randomMagic(rng) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += chars[rng ? rng.randint(0, chars.length - 1) : 0];
  return s;
}

function serializeProgram(program, opMap, magic) {
  const w = new ByteWriter();
  w.bytes(Buffer.from(magic || 'LVB2', 'ascii'));
  w.uvarint(program.protos.length);
  for (const p of program.protos) {
    w.uvarint(p.params);
    w.u8(p.isVararg ? 1 : 0);
    w.uvarint(p.nslots);
    w.uvarint(p.nt);
    w.uvarint(p.nctrl);
    // label table: name -> instruction index (the runtime resolves the jump)
    const labelNames = Object.keys(p.labels || {});
    w.uvarint(labelNames.length);
    for (const name of labelNames) {
      w.str(name);
      w.uvarint(p.labels[name]);
    }
    w.uvarint(p.upvals.length);
    for (const u of p.upvals) {
      w.u8(u.parentLocal ? 1 : 0);
      w.uvarint(u.index);
    }
    w.uvarint(p.cells.length);
    for (const c of p.cells) w.uvarint(c);
    w.uvarint(p.consts.length);
    for (const c of p.consts) {
      if (c === null || c === undefined) { w.u8(0); continue; }
      if (c === false) { w.u8(1); continue; }
      if (c === true) { w.u8(2); continue; }
      if (typeof c === 'number') { w.u8(3); w.str(numText(c)); continue; }
      if (typeof c === 'string') { w.u8(4); w.str(c); continue; }
      throw new Error('unsupported vm constant: ' + typeof c);
    }
    w.uvarint(p.code.length);
    for (let i = 0; i < p.code.length; i++) {
      const v = p.code[i];
      // the opcode of every instruction is permuted for this build
      if ((i & 3) === 0 && opMap && opMap[v] !== undefined) w.varint(opMap[v]);
      else w.varint(v);
    }
  }
  // The global-name table travels INSIDE the encrypted image.
  //
  // It used to be shipped as a plaintext accessor table
  // (`["game"]=function() return game end`), which put every global the
  // script touches — `game`, `getgenv`, `hookfunction`, `CFrame`, … — in
  // clear text in the output. That was the single biggest fingerprint left in
  // a bytecode build: a scanner could read the script's whole global
  // vocabulary without decrypting anything.
  //
  // Now the names live in the image, next to the code that uses them, and the
  // runtime resolves them dynamically against the environment it finds.
  const globals = Array.isArray(program.globals) ? program.globals : [];
  w.uvarint(globals.length);
  for (const g of globals) w.str(String(g));
  return w.done();
}

// ---------------------------------------------------------------------------
// emitter
// ---------------------------------------------------------------------------

function newName(rng, prefix, reserved) {
  const { genObfuscatedIdentifier } = require('../transforms');
  const taken = new Set(Array.isArray(reserved) ? reserved.filter(Boolean) : []);
  for (let i = 0; i < 60; i++) {
    const n = genObfuscatedIdentifier(rng);
    if ((!prefix || n.indexOf(prefix) < 0) && !taken.has(n)) return n;
  }
  return genObfuscatedIdentifier(rng) + 'V';
}

// Emit the whole VM chunk.
//
// The build is ONE ordinary-looking function: the encrypted image, the cipher
// parameters, the base64 alphabet and the global accessors are injected *into*
// the interpreter. There is no loader at the top of the file, no "blob +
// decoder" shape and no header comment — nothing that says "this is an
// obfuscated build" to a scanner that only looks at the first lines.
function emitVmChunk(image, rng, opts = {}) {
  const opMap = opts.opcodeMap || permute(rng);
  const magic = opts.magic || randomMagic(rng);
  const secret = rng.randint(0, 255);
  const variant = rng.randint(0, 2);
  const mult = rng.choice([17, 43, 69, 105, 131, 167, 193, 229]);
  const add = rng.choice([7, 19, 47, 81, 119, 155, 191, 227]);
  const rot = rng.randint(0, 255);
  const secretName = opts.secretName || null;
  const secretValue = secretName ? (Number(opts.secretValue) || 0) : 0;
  // The image key is mixed with the secret anchor, so the anchor is load
  // bearing for the decryption itself — not only for the checksum guard.
  // Strip the anchor and the image decrypts to noise, the guard fires on
  // garbage and the build is dead.
  const anchorByte = secretValue & 0xff;
  const anchorHigh = Math.floor(secretValue / 256) & 0xff;
  const enc = encryptBytes(image, (secret ^ anchorByte) & 0xff, variant, mult, (add + anchorHigh) & 0xff, rot);
  const alphabet = shuffledAlphabet(rng);
  const b64 = encodeB64(enc, alphabet);

  // the image is split into chunks — no single big string to look for.
  // The chunk table is emitted one chunk per LINE: a single 200 KB line is a
  // format fingerprint (and a hazard for any tool with a line limit).
  const chunkCount = Math.max(1, Math.min(96, Math.ceil(b64.length / 2048)));
  const chunkSize = Math.ceil(b64.length / chunkCount);
  const chunks = [];
  for (let i = 0; i < b64.length; i += chunkSize) chunks.push(b64.slice(i, i + chunkSize));

  const trap = opts.trap || 'error("L")';
  const checksum = checksumBytes(image);

  // The global accessors are GONE: they used to be a plaintext table
  // (`["game"]=function() return game end`) that shipped every global name in
  // clear text. The names now travel inside the encrypted image and the
  // runtime resolves them against the environment it finds at startup.
  //
  // The names still have to be RESERVED: the runtime lives in a closure that
  // sees the file scope, and a local of the same name would shadow the global
  // the script means to read.
  const globals = opts.globals || [];

  // The guard blends the checksum on BOTH sides of the comparison: the plain
  // 32-bit digest never appears in the file, the expected value is keyed
  // with the cipher byte *and* with the secret anchor that lives at file
  // scope — so deleting or editing that anchor breaks the build.
  // The comparison runs on the *captured* natives, so a hook installed before
  // the guard cannot feed it a rigged result.
  //
  // Everything stays UNSIGNED 32-bit: bit32 in Luau returns unsigned values,
  // which is what the JS side produces with `>>> 0`.
  let expected = toUnsigned32(checksum ^ secret);
  let guardLhs = 'C_BXOR(sum,__CIPHER[1])';
  if (secretName) {
    expected = toUnsigned32(expected ^ toUnsigned32(secretValue));
    guardLhs = 'C_BXOR(' + guardLhs + ',C_BAND(sv,4294967295))';
  }
  // The checksum guard reports a bad image by returning nil; the CALLER
  // applies the trap. A trap raised inside loadimage() would only end
  // loadimage() — and the caller would then continue with a nil image.
  const guard = `if ${guardLhs}~=${expected} then return nil end`;
  // the secret anchor and every global name are reserved: the runtime must
  // never shadow them (it lives in a closure that sees the file scope).
  const reserved = globals.concat(secretName ? [secretName] : []);

  let runtime = rewriteRuntime(opMap);
  // the template's own comments never ship
  runtime = stripRuntimeComments(runtime);
  // The secret anchor does NOT sit at the top of the file: it is injected
  // inside the image loader, right next to the checksum guard that consumes
  // it. The first thing a reader sees is the encrypted image — pure data.
  runtime = runtime.replace('__PROLOGUE__', opts.prologue ? opts.prologue.replace(/\n+$/, '') : '');
  runtime = runtime.replace('__IMAGECHUNKS__', '{\n' + chunks.map((c) => '  ' + JSON.stringify(c)).join(',\n') + '\n}');
  runtime = runtime.replace('__CIPHER__', '{' + [secret, variant, mult, add, rot].join(',') + '}');
  runtime = runtime.replace('__ALPHABET__', alphabet);
  // the secret anchor is injected AFTER the renaming: the runtime must never
  // shadow it, and the guard must read the real local.
  runtime = runtime.replace('__SECRETEXPR__', secretName ? '__SECRETLOCAL__' : String(secretValue || 0));
  runtime = runtime.replace('__CHECKSUM__', luaChecksum('plain', 'C_BAND', 'C_BXOR', 'C_RSHIFT'));
  runtime = runtime.replace('__GUARD__', guard);
  // The runtime checker. The pre-flight run proves the natives are still the
  // engine's own before the user code runs; the post-flight run proves
  // nobody replaced one while the program was executing (a runtime dumper
  // hooks exactly then). The post-flight set is the interpreter's own
  // machinery only — a script that wraps `print` or `tostring` for its own
  // reasons must not trip the build.
  const harden = !!opts.harden;
  let preBody = '';
  let postBody = '';
  if (harden) {
    preBody = identityBody(CRYPTO_CHECKS) + '\n' + identityBody(GLOBAL_CHECKS);
    preBody += '\nif ENV then\nif ENV.string ~= C_STRING then return false end\nif ENV.table ~= C_TABLE then return false end\nif ENV.math ~= C_MATH then return false end\nend';
    if (opts.strictHooks) {
      // The source probe: a native reports "=[C]", a Lua-level wrapper does
      // not. The references are the CAPTURED ones, so a wrapper installed
      // before the build cannot hide itself by being what we captured.
      const li = newName(rng, null, reserved);
      preBody += '\nif C_DEBUG and C_TYPE(C_DEBUG) == "table" and C_TYPE(C_DEBUG.getinfo) == "function" then';
      let n = 0;
      for (const held of ['C_CHAR', 'C_BYTE', 'C_SUB', 'C_CONCAT', 'C_BXOR', 'C_BAND', 'C_TONUM', 'C_TOSTR']) {
        n += 1;
        preBody += `\nlocal ${li}${n} = C_DEBUG.getinfo(${held}, "S") if ${li}${n} and ${li}${n}.source and ${li}${n}.source ~= "=[C]" then return false end`;
      }
      preBody += '\nend';
      // A hook installed by a debugger shows up as an active debug hook.
      preBody += '\nif C_DEBUG and C_TYPE(C_DEBUG) == "table" and C_TYPE(C_DEBUG.gethook) == "function" then if C_DEBUG.gethook() ~= nil then return false end end';
    }
    postBody = identityBody(CRYPTO_CHECKS);
  }
  runtime = runtime.replace('__PRECHECKBODY__', preBody);
  runtime = runtime.replace('__POSTCHECKBODY__', postBody);
  runtime = runtime.split('__TRAP__').join(trap);
  runtime = runtime.replace('__FORCEENV__', opts.forceFallbackEnv ? 'true' : 'false');
  const renamed = {};
  runtime = randomizeRuntime(runtime, rng, magic, reserved, renamed);
  // the global accessors reference the globals by name -> injected last
  if (secretName) runtime = runtime.split('__SECRETLOCAL__').join(secretName);
  // the dispatch chain is checked against the permutation AFTER the renaming
  // (the opcode variable itself is renamed per build)
  assertOpcodesInSync(opMap, runtime, renamed.op || 'op');
  // A placeholder that survives the build is a silent, fatal bug: the runtime
  // would evaluate an undefined global (the global-accessor table once did
  // exactly that, and every global resolved to nil). Never ship one.
  const leftover = runtime.match(/__[A-Z][A-Z0-9_]*__/);
  if (leftover) throw new Error('vm runtime placeholder left in the build: ' + leftover[0]);

  // Build-time self-check: the container must decode back to the exact image.
  // A mismatch (cipher variant, shuffled alphabet, chunking) would ship a
  // build that dies at runtime with "bad vm image" — catching it here turns
  // a silent runtime failure into a build error.
  {
    const decoded = decodeB64(chunks.join(''), alphabet);
    const plain = decryptBytes(Buffer.from(decoded), (secret ^ anchorByte) & 0xff, variant, mult, (add + anchorHigh) & 0xff, rot);
    if (checksumBytes(plain) !== checksum) {
      throw new Error('vm runtime: the emitted image does not round-trip (cipher/alphabet mismatch)');
    }
  }

  const RUN = newName(rng, null, reserved);
  const lines = [];
  lines.push(`local ${RUN}=(function()`);
  lines.push(runtime.trim());
  lines.push(`end)()`);
  lines.push(`${RUN}()`);

  return {
    code: lines.join('\n') + '\n',
    names: { RUN },
    imageBytes: image.length,
    cipherBytes: enc.length,
    checksum: checksum,
    opcodeCount: OP_NAMES.length,
  };
}

module.exports = { serializeProgram, emitVmChunk, assertOpcodesInSync, rewriteRuntime, randomizeRuntime, shuffledAlphabet, encodeB64, randomMagic, numText };
