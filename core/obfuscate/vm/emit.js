'use strict';
// Bytecode VM — serializer + emitter.
//
// The compiled program is serialised into a compact binary image, encrypted
// with the same rolling cipher the string pool uses, base64 encoded and
// emitted next to the runtime. The emitted chunk never contains the program
// as source text and never calls loadstring, so a runtime dumper has nothing
// to capture.

const { OP, OP_NAMES } = require('./opcodes');
const { RUNTIME_LUA } = require('./runtime');
const { encryptBytes } = require('../stringvm');

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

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
  bytes(b) {
    this._ensure(b.length);
    b.copy(this.buf, this.len);
    this.len += b.length;
  }
  str(s) {
    const b = Buffer.from(String(s), 'utf8');
    this.u32(b.length);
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

// The runtime carries a mirror of the opcode table; make sure the two agree
// before we bake anything into a build.
function assertOpcodesInSync() {
  const found = new Map();
  const re = /\[(\d+)\]="([A-Z_]+)"/g;
  let match;
  while ((match = re.exec(RUNTIME_LUA)) !== null) {
    found.set(match[2], Number(match[1]));
  }
  for (const name of OP_NAMES) {
    if (!found.has(name)) throw new Error('vm runtime is missing opcode ' + name);
    if (found.get(name) !== OP[name]) {
      throw new Error('vm opcode drift: ' + name + ' js=' + OP[name] + ' lua=' + found.get(name));
    }
  }
  return true;
}

function serializeProgram(program) {
  const w = new ByteWriter();
  w.bytes(Buffer.from('LVB1', 'ascii'));
  w.u32(program.protos.length);
  for (const p of program.protos) {
    w.u32(p.params);
    w.u8(p.isVararg ? 1 : 0);
    w.u32(p.nslots);
    w.u32(p.nt);
    w.u32(p.nctrl);
    w.u32(p.upvals.length);
    for (const u of p.upvals) {
      w.u8(u.parentLocal ? 1 : 0);
      w.u32(u.index);
    }
    w.u32(p.cells.length);
    for (const c of p.cells) w.u32(c);
    w.u32(p.consts.length);
    for (const c of p.consts) {
      if (c === null || c === undefined) { w.u8(0); continue; }
      if (c === false) { w.u8(1); continue; }
      if (c === true) { w.u8(2); continue; }
      if (typeof c === 'number') { w.u8(3); w.str(numText(c)); continue; }
      if (typeof c === 'string') { w.u8(4); w.str(c); continue; }
      throw new Error('unsupported vm constant: ' + typeof c);
    }
    w.u32(p.code.length);
    for (let i = 0; i < p.code.length; i++) w.i32(p.code[i]);
  }
  return w.done();
}

// ---------------------------------------------------------------------------
// emitter
// ---------------------------------------------------------------------------

function newName(rng, prefix) {
  const { genObfuscatedIdentifier } = require('../transforms');
  for (let i = 0; i < 60; i++) {
    const n = genObfuscatedIdentifier(rng);
    if (!prefix || n.indexOf(prefix) < 0) return n;
  }
  return genObfuscatedIdentifier(rng) + 'V';
}

function buildImage(program) {
  return serializeProgram(program);
}

// Emit the whole VM chunk: encrypted image + decoder + runtime.
function emitVmChunk(image, rng, opts = {}) {
  assertOpcodesInSync();
  const secret = rng.randint(0, 255);
  const variant = rng.randint(0, 2);
  const mult = rng.choice([17, 43, 69, 105, 131, 167, 193, 229]);
  const add = rng.choice([7, 19, 47, 81, 119, 155, 191, 227]);
  const rot = rng.randint(0, 255);
  const enc = encryptBytes(image, secret, variant, mult, add, rot);
  const b64 = enc.toString('base64');

  const B = newName(rng);
  const LUT = newName(rng);
  const B64 = newName(rng);
  const P = newName(rng);
  const T = newName(rng);
  const Q = newName(rng);
  const RUN = newName(rng);
  const GG = newName(rng);
  const GS = newName(rng);

  const lines = [];
  lines.push(`local ${B}="${b64}"`);
  lines.push(`local ${LUT}={} do local s="${B64_ALPHABET}" for i=0,63 do ${LUT}[string.byte(s,i+1)]=i end end`);
  lines.push(`local function ${B64}(s) local o={} local n=0 local i=1 local L=${LUT} local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end`);
  lines.push(`local ${P}=${B64}(${B})`);
  lines.push(`local ${T}={${secret},${variant},${mult},${add},${rot}}`);
  lines.push(`local ${Q}={}`);
  const opKey = `(((${T}[1]%3)+1))`;
  const opKey2 = `(((${T}[1]%3)+2))`;
  lines.push(
    `do local k=${T}[1] local V=${T}[2] local M=${T}[3] local A=${T}[4] local R=${T}[5] local K1=${opKey} local K2=${opKey2} for j=1,#${P} do local b=${P}[j] local p if V==K1 then p=bit32.bxor(b,k) k=bit32.band(k*M+b+A,255) elseif V==K2 then p=bit32.band(b-k,255) k=bit32.band(k*M+p+A,255) else p=bit32.band(bit32.bxor(b,k)+R,255) k=bit32.band(k+b,255) end ${Q}[j]=p end end`
  );
  // anti-tamper: the decrypted image must match the expected checksum
  let sum = 0;
  for (let i = 0; i < image.length; i++) sum = (sum + (image[i] & 0xff)) & 0xffff;
  const secretName = opts.secretName || null;
  const secretValue = opts.secretValue || 0;
  const expect = secretName ? `(${sum + secretValue}-${secretName})` : String(sum);
  const trap = opts.trap || `error("L")`;
  lines.push(`do local s=0 for j=1,#${Q} do s=bit32.band(s+${Q}[j],65535) end if s~=${expect} then ${trap} end end`);

  // global accessors — used when the runtime cannot reach the script
  // environment (no getfenv): the names are visible, the values are not.
  const globals = opts.globals || [];
  const ggLines = [];
  const gsLines = [];
  if (globals.length) {
    ggLines.push(`local ${GG}={}`);
    gsLines.push(`local ${GS}={}`);
    for (const g of globals) {
      const key = JSON.stringify(g);
      ggLines.push(`${GG}[${key}]=function() return ${g} end`);
      gsLines.push(`${GS}[${key}]=function(v) ${g}=v end`);
    }
  }
  const ggExpr = globals.length ? GG : 'nil';
  const gsExpr = globals.length ? GS : 'nil';

  lines.push(...ggLines);
  lines.push(...gsLines);
  lines.push(`local ${RUN}=(function()`);
  lines.push(RUNTIME_LUA.trim());
  lines.push(`end)()`);
  lines.push(`do ${RUN}(${Q}, ${ggExpr}, ${gsExpr}) end`);

  return {
    code: lines.join('\n') + '\n',
    names: { B, P, T, Q, RUN },
    imageBytes: image.length,
    cipherBytes: enc.length,
    checksum: sum,
  };
}

module.exports = { serializeProgram, buildImage, emitVmChunk, assertOpcodesInSync, numText };
