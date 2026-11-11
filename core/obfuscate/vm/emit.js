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
const { encryptBytes } = require('../stringvm');
const { checksumBytes } = require('./digest-util');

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
  'ENV', 'GGET', 'GSET', 'PROTOS', 'VMCLOSURES',
  '__IMG', '__CIPHER', '__ALPHABET__', '__SECRETEXPR__',
  'b64decode', 'decryptimg', 'loadimage', 'sv',
  // the interpreter's own machinery — the classic VM locals were the most
  // recognisable part of the file ("stack", "slots", "pc", "sp", "op")
  'op', 'stack', 'slots', 'sp', 'pc', 'code', 'consts', 'temps', 'ctrls',
  'mret', 'varargs', 'cells', 'cellset', 'labels', 'upvals', 'ups', 'args',
  'protos', 'proto', 'ARITH_EVENT', 'lut', 'raw', 'uvarint', 'varint',
  'nproto', 'ncode', 'nconst', 'nslots', 'nctrl', 'nlabel', 'nup', 'ncell',
  'isvar', 'nargs',
];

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

function buildImage(program) {
  return serializeProgram(program);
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
  const enc = encryptBytes(image, secret, variant, mult, add, rot);
  const alphabet = shuffledAlphabet(rng);
  const b64 = encodeB64(enc, alphabet);

  // the image is split into chunks — no single big string to look for
  const chunkCount = Math.max(1, Math.min(24, Math.ceil(b64.length / 4096)));
  const chunkSize = Math.ceil(b64.length / chunkCount);
  const chunks = [];
  for (let i = 0; i < b64.length; i += chunkSize) chunks.push(b64.slice(i, i + chunkSize));

  const trap = opts.trap || 'error("L")';
  const checksum = checksumBytes(image);
  const secretName = opts.secretName || null;
  const secretValue = opts.secretValue || 0;

  // global accessors — used only when the runtime cannot reach the script
  // environment (no getfenv): the names are visible, the logic is not.
  const globals = opts.globals || [];
  const ggParts = [];
  const gsParts = [];
  for (const g of globals) {
    const key = JSON.stringify(g);
    ggParts.push(`[${key}]=function() return ${g} end`);
    gsParts.push(`[${key}]=function(v) ${g}=v end`);
  }

  // The guard blends the checksum on BOTH sides of the comparison: the plain
  // 16-bit checksum never appears in the file, the expected value is keyed
  // with the cipher byte *and* with the secret anchor that lives at file
  // scope — so deleting or editing that anchor breaks the build.
  let expected = checksum ^ secret;
  let guardLhs = 'bit32.bxor(sum,__CIPHER[1])';
  if (secretName) {
    expected = expected ^ (secretValue & 0xffff);
    guardLhs = 'bit32.bxor(' + guardLhs + ',bit32.band(sv,65535))';
  }
  const guard = `if ${guardLhs}~=${expected} then ${trap} end`;

  let runtime = rewriteRuntime(opMap);
  // The secret anchor does NOT sit at the top of the file: it is injected
  // inside the image loader, right next to the checksum guard that consumes
  // it. The first thing a reader sees is the encrypted image — pure data.
  runtime = runtime.replace('__PROLOGUE__', opts.prologue ? opts.prologue.replace(/\n+$/, '') : '');
  runtime = runtime.replace('__IMAGECHUNKS__', '{' + chunks.map((c) => JSON.stringify(c)).join(',') + '}');
  runtime = runtime.replace('__CIPHER__', '{' + [secret, variant, mult, add, rot].join(',') + '}');
  runtime = runtime.replace('__ALPHABET__', alphabet);
  // the secret anchor is injected AFTER the renaming: the runtime must never
  // shadow it, and the guard must read the real local.
  runtime = runtime.replace('__SECRETEXPR__', secretName ? '__SECRETLOCAL__' : String(secretValue || 0));
  runtime = runtime.replace('__GUARD__', guard);
  // the secret anchor and every global name are reserved: the runtime must
  // never shadow them (it lives in a closure that sees the file scope).
  const reserved = globals.concat(secretName ? [secretName] : []);
  const renamed = {};
  runtime = randomizeRuntime(runtime, rng, magic, reserved, renamed);
  // the global accessors reference the globals by name -> injected last
  runtime = runtime.replace('__GG__', globals.length ? '{' + ggParts.join(',') + '}' : 'nil');
  runtime = runtime.replace('__GS__', globals.length ? '{' + gsParts.join(',') + '}' : 'nil');
  if (secretName) runtime = runtime.split('__SECRETLOCAL__').join(secretName);
  // the dispatch chain is checked against the permutation AFTER the renaming
  // (the opcode variable itself is renamed per build)
  assertOpcodesInSync(opMap, runtime, renamed.op || 'op');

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

module.exports = { serializeProgram, buildImage, emitVmChunk, assertOpcodesInSync, rewriteRuntime, randomizeRuntime, shuffledAlphabet, encodeB64, randomMagic, numText };
