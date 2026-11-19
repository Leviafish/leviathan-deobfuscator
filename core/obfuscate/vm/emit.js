'use strict';
// Bytecode VM — serializer + emitter.
//
// The compiled program is serialised into a compact binary image, encrypted
// with the same rolling cipher the string pool uses, base64 encoded and
// emitted next to the runtime. The emitted chunk never contains the program
// as source text and never calls loadstring, so a runtime dumper has nothing
// to capture.

const { OP, OP_NAMES, permute, assertDispatchCoverage } = require('./opcodes');
const { RUNTIME_LUA } = require('./runtime');
const { encryptBytes, decryptBytes } = require('../stringvm');
const { checksumBytes, toUnsigned32, luaChecksum } = require('./digest-util');
const { decodeB64 } = require('../fingerprint');
const vmEnh = require('./protections_vm');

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
  // The chain must implement every opcode the table defines, exactly once.
  // This is checked against the TABLE: the comparison below can only prove
  // that the permutation was applied consistently, so a MISSING arm would
  // otherwise ship a VM that dies with "bad vm opcode" at runtime.
  assertDispatchCoverage(canonical);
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
  // the locals the payload lives in. The PLACEHOLDERS (__IMAGECHUNKS__,
  // __ALPHABET__, __VMMAGIC__) are never renamed — they are swapped for
  // control characters before the rename and replaced with the real payload
  // after it. `__ALPHABET__` used to be listed here instead of `__ALPHABET`,
  // so the LOCAL kept its name in every build: a free fingerprint.
  '__IMG', '__CIPHER', '__ALPHABET',
  'b64decode', 'decryptimg', 'loadimage', 'sv', 'globs', 'nglob', 'lvl',
  // the interpreter's own machinery — the classic VM locals were the most
  // recognisable part of the file ("stack", "slots", "pc", "sp", "op")
  'op', 'stack', 'slots', 'sp', 'pc', 'code', 'consts', 'temps', 'ctrls',
  'mret', 'varargs', 'cells', 'cellset', 'labels', 'upvals', 'ups', 'args',
  'protos', 'proto', 'ARITH_EVENT', 'lut', 'raw', 'uvarint', 'varint',
  'nproto', 'ncode', 'nconst', 'nslots', 'nctrl', 'nlabel', 'nup', 'ncell',
  'isvar', 'nargs',
  // the captured natives — every one of them is a local the interpreter owns
  'C_STRING', 'C_TABLE', 'C_MATH', 'C_BIT32', 'C_OS', 'C_CHAR', 'C_BYTE', 'C_SUB',
  'C_CONCAT', 'C_TUNPACK', 'C_UNPACK', 'C_BXOR', 'C_BAND', 'C_BOR', 'C_BNOT',
  'C_LSHIFT', 'C_RSHIFT', 'C_FLOOR', 'C_TYPE', 'C_TONUM', 'C_TOSTR', 'C_SELECT',
  'C_PCALL', 'C_ERROR', 'C_RAWGET', 'C_RAWSET', 'C_GETMT', 'C_SETMT',
  'C_PRINT', 'C_GETGENV', 'C_GETFENV', 'C_DEBUG',
  'C_CLOCK', 'C_TIME',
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

function randomizeRuntime(source, rng, reservedNames, renamedOut) {
  const { genObfuscatedIdentifier } = require('../transforms');
  let out = source;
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
  const names = require('../names');
  const factory = names.factoryFor(rng);
  if (reserved) factory.forbidAll(reserved);
  // The factory guarantees uniqueness (a monotonic counter) and safety (the
  // name starts with '_' + a letter, so it can never be a keyword). The old
  // fallback — a generated name PLUS 'V', with no check against the reserved
  // set — could land on a script global and shadow it for the whole file.
  for (let i = 0; i < 60; i++) {
    const n = factory.next('mixed');
    if (!prefix || n.indexOf(prefix) < 0) return n;
  }
  return factory.next('mixed');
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

  const trapForPlaceholder = opts.trap || 'error("L")';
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
  // The effective secret used for encryption/decryption
  const effectiveSecret = (secret ^ anchorByte) & 0xff;
  let expected, guardLhs, base;
  if (secretName) {
    base = toUnsigned32(checksum ^ effectiveSecret);
    expected = toUnsigned32(base ^ secretValue);
    guardLhs = 'C_BXOR(C_BXOR(sum,__CIPHER[1]),' + secretName + ')';
  } else {
    base = toUnsigned32(checksum);
    expected = base;
    guardLhs = 'sum';
  }
  // Enhanced guard with all advanced protections (anti-hook, anti-debug, anti-tamper, anti-vm, anti-dump, etc.)
  const trap = vmEnh.buildEnhancedGuard(rng, {
    antiHook: opts.antiHook,
    antiDebug: opts.antiDebug,
    antiTamper: opts.antiTamper,
    strictHooks: opts.strictHooks,
    harden: !!opts.harden,
    secretName: secretName,
    secretValue: secretValue,
    base,
    forceFallbackEnv: opts.forceFallbackEnv,
    decryptedArrayName: 'plain',
    // Bytecode VM globals mapping (captured local names in the runtime)
    globals: {
      string: 'C_STRING',
      table: 'C_TABLE',
      math: 'C_MATH',
      bit32: 'C_BIT32',
      debug: 'C_DEBUG',
      os: 'C_OS',
      utf8: 'C_UTF8',
      loadstring: 'loadstring',
      type: 'type',
      table_concat: 'C_CONCAT',
      getmetatable: 'C_GETMT',
      setmetatable: 'C_SETMT',
      rawget: 'C_RAWGET',
      rawset: 'C_RAWSET',
      rawequal: 'C_RAWEQUAL',
      rawlen: 'C_RAWLEN',
      next: 'C_NEXT',
      pairs: 'C_PAIRS',
      ipairs: 'C_IPAIRS',
      select: 'C_SELECT',
      tonumber: 'C_TONUM',
      tostring: 'C_TOSTR',
      pcall: 'C_PCALL',
      error: 'C_ERROR',
      print: 'C_PRINT',
      getgenv: 'C_GETGENV',
      getfenv: 'C_GETFENV',
    },
  }, secretName || '', secretValue || 0, expected, guardLhs, '__TRAP__');
  const guard = trap;
  // the secret anchor and every global name are reserved: the runtime must
  // never shadow them (it lives in a closure that sees the file scope).
  const reserved = globals.concat(secretName ? [secretName] : []);

  let runtime = rewriteRuntime(opMap);
  // the template's own comments never ship
  runtime = stripRuntimeComments(runtime);
  // -------------------------------------------------------------------------
  // INJECTION ORDER — this is load-bearing.
  //
  // Two kinds of placeholder live in the runtime template:
  //
  //   CODE  — fragments that reference the interpreter's identifiers
  //           (`__CHECKSUM__` names C_BAND/C_BXOR/C_RSHIFT, `__GUARD__` names
  //           C_BXOR/C_BAND/sv, the pre/post checks name a dozen captured
  //           natives, `__TRAP__` names the trap's own locals). These are
  //           injected BEFORE the renaming, so the rename reaches them and
  //           they keep working.
  //
  //   DATA  — the encrypted image (`__IMAGECHUNKS__`), the shuffled base64
  //           alphabet (`__ALPHABET__`) and the image magic (`__VMMAGIC__`).
  //           These are injected AFTER the renaming.
  //
  // Why the order matters: the rename is a global /\bNAME\b/ replace over the
  // whole runtime source. The base64 alphabet contains '/' and '+', which are
  // word BOUNDARIES — so a runtime identifier can occur INSIDE the image at a
  // word boundary. When the data was injected first, the rename rewrote it:
  //
  //     ...VfbUf/op/QmoV8Sbv...   ->   ...VfbUf/_KbdrDGLzc/QmoV8Sbv...
  //
  // That silently corrupts the encrypted image. The build compiles, the
  // syntax check passes, and the program dies at runtime inside the
  // interpreter ("attempt to perform arithmetic on number and nil" / "bad vm
  // image"). Measured: 1 build in ~2000 for a small program, and the rate
  // grows with the image size, so a large script breaks far more often.
  //
  // Injecting the data after the rename makes the corruption IMPOSSIBLE:
  // there is no data in the text when the rewrite runs.
  // -------------------------------------------------------------------------
  // The secret anchor does NOT sit at the top of the file: it is injected
  // inside the image loader, right next to the checksum guard that consumes
  // it. The first thing a reader sees is the encrypted image — pure data.
  runtime = runtime.replace('__PROLOGUE__', opts.prologue ? opts.prologue.replace(/\n+$/, '') : '');
  // __CIPHER[4] must be the effective add (original_add + anchor_high_byte) for the runtime
  const effectiveAdd = (add + anchorHigh) & 0xff;
  runtime = runtime.replace('__CIPHER__', '{' + [effectiveSecret, variant, mult, effectiveAdd, rot].join(',') + '}');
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
  const preBodyOpts = {
    antiHook: opts.antiHook,
    antiDebug: opts.antiDebug,
    antiTamper: opts.antiTamper,
    strictHooks: opts.strictHooks,
    harden: !!opts.harden,
    secretName: secretName,
    forceFallbackEnv: opts.forceFallbackEnv,
  };
  const vmGlobals = {
    string: 'C_STRING',
    string_char: 'C_CHAR',
    string_byte: 'C_BYTE',
    string_sub: 'C_SUB',
    string_find: 'C_FIND',
    string_len: 'C_LEN',
    string_gmatch: 'C_GMATCH',
    string_gsub: 'C_GSUB',
    string_rep: 'C_REP',
    string_reverse: 'C_REVERSE',
    string_lower: 'C_LOWER',
    string_upper: 'C_UPPER',
    string_format: 'C_FORMAT',
    string_match: 'C_MATCH',
    table: 'C_TABLE',
    table_concat: 'C_CONCAT',
    table_insert: 'C_INSERT',
    table_remove: 'C_REMOVE',
    table_sort: 'C_SORT',
    table_unpack: 'C_UNPACK',
    table_pack: 'C_PACK',
    math: 'C_MATH',
    math_floor: 'C_FLOOR',
    math_ceil: 'C_CEIL',
    math_max: 'C_MAX',
    math_min: 'C_MIN',
    math_abs: 'C_ABS',
    math_random: 'C_RANDOM',
    math_randomseed: 'C_RANDOMSEED',
    math_sqrt: 'C_SQRT',
    math_deg: 'C_DEG',
    math_rad: 'C_RAD',
    math_sin: 'C_SIN',
    math_cos: 'C_COS',
    math_tan: 'C_TAN',
    math_asin: 'C_ASIN',
    math_acos: 'C_ACOS',
    math_atan: 'C_ATAN',
    math_atan2: 'C_ATAN2',
    math_pi: 'C_PI',
    math_huge: 'C_HUGE',
    bit32: 'C_BIT32',
    bit32_bxor: 'C_BXOR',
    bit32_band: 'C_BAND',
    bit32_bor: 'C_BOR',
    bit32_bnot: 'C_BNOT',
    bit32_lshift: 'C_LSHIFT',
    bit32_rshift: 'C_RSHIFT',
    bit32_arshift: 'C_ARSHIFT',
    bit32_rol: 'C_ROL',
    bit32_ror: 'C_ROR',
    bit32_extract: 'C_EXTRACT',
    bit32_replace: 'C_REPLACE',
    debug: 'C_DEBUG',
    debug_getinfo: 'C_DEBUG.getinfo',
    debug_gethook: 'C_DEBUG.gethook',
    debug_getupvalue: 'C_DEBUG.getupvalue',
    debug_setupvalue: 'C_DEBUG.setupvalue',
    debug_sethook: 'C_DEBUG.sethook',
    os: 'C_OS',
    os_clock: 'C_CLOCK',
    os_time: 'C_TIME',
    os_date: 'C_DATE',
    os_difftime: 'C_DIFFTIME',
    utf8: 'C_UTF8',
    utf8_char: 'C_UTF8.char',
    utf8_codes: 'C_UTF8.codes',
    utf8_codepoint: 'C_UTF8.codepoint',
    utf8_len: 'C_UTF8.len',
    utf8_offset: 'C_UTF8.offset',
    loadstring: 'loadstring',
    type: 'type',
    table_concat: 'C_CONCAT',
    getmetatable: 'C_GETMT',
    setmetatable: 'C_SETMT',
    rawget: 'C_RAWGET',
    rawset: 'C_RAWSET',
    rawequal: 'C_RAWEQUAL',
    rawlen: 'C_RAWLEN',
    next: 'C_NEXT',
    pairs: 'C_PAIRS',
    ipairs: 'C_IPAIRS',
    select: 'C_SELECT',
    tonumber: 'C_TONUM',
    tostring: 'C_TOSTR',
    pcall: 'C_PCALL',
    error: 'C_ERROR',
    print: 'C_PRINT',
    getgenv: 'C_GETGENV',
    getfenv: 'C_GETFENV',
  };
  console.error('[DEBUG emitVmChunk] preBodyOpts:', JSON.stringify(preBodyOpts));
  const preBody = vmEnh.buildEnhancedPreBody(rng, preBodyOpts, secretName || '', vmGlobals);
  console.error('[DEBUG emitVmChunk] preBody length:', preBody.length);
  const postBody = vmEnh.buildEnhancedPostBody(rng, {
    antiHook: opts.antiHook,
    antiDebug: opts.antiDebug,
    antiTamper: opts.antiTamper,
    strictHooks: opts.strictHooks,
    harden: !!opts.harden,
    secretName: secretName,
    forceFallbackEnv: opts.forceFallbackEnv,
  }, secretName || '', vmGlobals);
  runtime = runtime.replace('__PRECHECKBODY__', preBody);
  runtime = runtime.replace('__POSTCHECKBODY__', postBody);
  runtime = runtime.split('__TRAP__').join(trapForPlaceholder);
  runtime = runtime.replace('__FORCEENV__', opts.forceFallbackEnv ? 'true' : 'false');

  // -------------------------------------------------------------------------
  // PROTECT THE DATA SLOTS FROM THE RENAME.
  //
  // The rename is a global /\bNAME\b/ replace. The data placeholders are
  // word-shaped, so the rename would CONSUME them: `__ALPHABET__` is itself a
  // runtime identifier, so the rename replaced the PLACEHOLDER with a
  // generated name and the alphabet was never injected at all — the runtime
  // decoded with a name instead of an alphabet and every build died with
  // "table index is nil".
  //
  // A control character is not a word character, so no /\bNAME\b/ pattern can
  // match across one. The slots are swapped for the real payload AFTER the
  // rename.
  // -------------------------------------------------------------------------
  const SLOT_CHUNKS = '\u0001';
  const SLOT_ALPHABET = '\u0002';
  const SLOT_MAGIC = '\u0003';
  runtime = runtime.split('__IMAGECHUNKS__').join(SLOT_CHUNKS);
  runtime = runtime.split('__ALPHABET__').join(SLOT_ALPHABET);
  runtime = runtime.split('__VMMAGIC__').join(SLOT_MAGIC);

  const renamed = {};
  // The rename runs on CODE only — no data is in the text yet.
  runtime = randomizeRuntime(runtime, rng, reserved, renamed);
  // the dispatch chain is checked against the permutation AFTER the renaming
  // (the opcode variable itself is renamed per build)
  assertOpcodesInSync(opMap, runtime, renamed.op || 'op');

  // -------------------------------------------------------------------------
  // DATA INJECTION — after the rename, so no rewrite can reach the payload.
  // -------------------------------------------------------------------------
  runtime = runtime.split(SLOT_MAGIC).join(magic);
  runtime = runtime.split(SLOT_ALPHABET).join(alphabet);
  runtime = runtime.split(SLOT_CHUNKS).join('{\n' + chunks.map((c) => '  ' + JSON.stringify(c)).join(',\n') + '\n}');
  // the global accessors reference the globals by name -> injected last
  if (secretName) runtime = runtime.split('__SECRETLOCAL__').join(secretName);
  // A placeholder that survives the build is a silent, fatal bug: the runtime
  // would evaluate an undefined global (the global-accessor table once did
  // exactly that, and every global resolved to nil). Never ship one.
  const leftover = runtime.match(/__[A-Z][A-Z0-9_]*__/);
  if (leftover) throw new Error('vm runtime placeholder left in the build: ' + leftover[0]);

  // Build-time self-check: the payload must survive the emit EXACTLY.
  //
  // The image, the alphabet and the magic are the three things the runtime
  // cannot recover from. If any of them was rewritten on the way out, the
  // build dies at runtime with no warning — so it is checked here, where a
  // build error is still cheap.
  {
    // The `raw` local is renamed per build, so the check has to use the
    // renamed name — a check written against the template would never fire.
    const rawIdent = renamed.raw || 'raw';
    const magicRe = new RegExp(rawIdent + '\\s*\\(4\\)\\s*~=\\s*"([^"]*)"');
    const shippedMagic = (runtime.match(magicRe) || [])[1];
    if (shippedMagic === undefined) {
      throw new Error('vm runtime: the image magic is missing from the build');
    }
    if (shippedMagic !== magic) {
      throw new Error('vm runtime: the image magic was rewritten (' + shippedMagic + ' != ' + magic + ')');
    }
    const shippedAlphabet = (runtime.match(/local \w+ = "([A-Za-z0-9+/=]{64})"/) || [])[1];
    if (shippedAlphabet === undefined) {
      throw new Error('vm runtime: the base64 alphabet is missing from the build');
    }
    if (shippedAlphabet !== alphabet) {
      throw new Error('vm runtime: the base64 alphabet was rewritten');
    }
    const shippedChunks = [];
    const chunkRe = /^\s*"([A-Za-z0-9+/=]*)",?\s*$/gm;
    let cm;
    while ((cm = chunkRe.exec(runtime)) !== null) shippedChunks.push(cm[1]);
    if (shippedChunks.length !== chunks.length) {
      throw new Error('vm runtime: the image chunk table was rewritten (' + shippedChunks.length + ' chunks, expected ' + chunks.length + ')');
    }
    for (let i = 0; i < chunks.length; i++) {
      if (shippedChunks[i] !== chunks[i]) {
        throw new Error('vm runtime: image chunk ' + i + ' was rewritten — the encrypted image is corrupt');
      }
    }
  }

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
    // The intended chunk table, so a caller (and the gate) can compare it with
    // what actually shipped. A chunk that was rewritten after the fact is a
    // CORRUPTED image — the build dies at runtime with "bad vm image".
    chunks,
    alphabet,
    imageBytes: image.length,
    cipherBytes: enc.length,
    checksum: checksum,
    opcodeCount: OP_NAMES.length,
  };
}

module.exports = { serializeProgram, emitVmChunk, assertOpcodesInSync, rewriteRuntime, randomizeRuntime, shuffledAlphabet, encodeB64, randomMagic, numText, RUNTIME_IDENTS };
