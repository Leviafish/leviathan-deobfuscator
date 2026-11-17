'use strict';

// core/engines/vxeze-decode.js -- pure-JS decoder for the Vxeze Studio
// bytecode container.
//
// Vxeze compiles Lua/Luau to a custom 4-byte-instruction VM and embeds the
// result as a base85 blob.  The decode chain is:
//
//   base85(text)          -> 17755 raw bytes
//   per-byte transform    -> container bytes        (keyed by byte offset)
//   container parse       -> constants + blocks
//   per-word xor          -> decoded instruction word
//   opcode extraction     -> opcode index (0..82)
//
// Container layout (recovered from the sample's own reader):
//
//   [0]      version byte
//   [1]      mode byte          (only present when version >= 4)
//   varint   constant count
//   ...      constants: varint length + raw bytes, repeated
//   ...      mode == 3 only: terminator section
//              byte b; while b ~= 0 { varint (discarded); b = byte }
//   varint   block count
//   ...      blocks
//
// Block layout:
//
//   byte     olIl
//   byte     373748
//   byte     ollll
//   byte     jojo   (non-zero = true)
//   version >= 4 only: one discarded byte, then varint N, then N skipped bytes
//   varint   instruction count
//   ...      instruction count * 4 bytes, little-endian words
//   varint   constant-pool entry count
//   ...      constant-pool entries (variable length, see decodePool)
//
// Fail-closed contract: every parser is bounded, every length is checked, and
// a malformed container raises a typed error instead of returning partial
// data.

const MAX_SOURCE_BYTES = 64 * 1024 * 1024;
const MAX_PAYLOAD_CHARS = 8 * 1024 * 1024;
const MAX_CONSTANTS = 100000;
const MAX_BLOCKS = 100000;
const MAX_INSTRUCTIONS = 5 * 1000 * 1000;
const MAX_TABLE_ENTRIES = 2 * 1000 * 1000;
const MAX_POOL_ENTRIES = 100000;
const MAX_POOL_ARRAY = 1000000;

const M32 = 0x100000000;
const mod32 = (x) => ((x % M32) + M32) % M32;
const bxor = (a, b) => (a ^ b) >>> 0;
const ror8 = (b, r) => (((b >>> r) | (b << (8 - r))) & 0xff) >>> 0;

class VxezeError extends Error {
  constructor(code, message) {
    super('[vxeze] ' + message);
    this.name = 'VxezeError';
    this.code = code;
    this.vxeze = true;
  }
}

function fail(code, message) {
  throw new VxezeError(code, message);
}

// ---------------------------------------------------------------------------
// Lua literal helpers
// ---------------------------------------------------------------------------

// Scans a balanced `{ ... }` starting at `start` (which must point at '{').
function scanBraced(text, start) {
  if (text[start] !== '{') fail('ERR_LUA_LITERAL', 'expected { at offset ' + start);
  let depth = 0;
  let i = start;
  const n = text.length;
  let quote = null;
  while (i < n) {
    const c = text[i];
    if (quote) {
      if (c === '\\') { i += 2; continue; }
      if (c === quote) quote = null;
      i++;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; i++; continue; }
    if (c === '{') { depth++; i++; continue; }
    if (c === '}') {
      depth--;
      i++;
      if (depth === 0) return { body: text.slice(start + 1, i - 1), end: i };
      continue;
    }
    i++;
  }
  fail('ERR_LUA_LITERAL', 'unbalanced { at offset ' + start);
}

function extractNamedTable(src, name) {
  const re = new RegExp('\\b' + name + '\\s*=\\s*\\{');
  const m = re.exec(src);
  if (!m) return null;
  const brace = src.indexOf('{', m.index);
  try {
    return scanBraced(src, brace);
  } catch {
    return null;
  }
}

function parseIndexedNumbers(body, limit) {
  const out = new Map();
  const re = /\[(\d+)\]\s*=\s*(\d+)/g;
  let m;
  while ((m = re.exec(body)) !== null) {
    const k = Number(m[1]);
    const v = Number(m[2]);
    if (k > limit) fail('ERR_TABLE_RANGE', 'table key ' + k + ' out of range');
    out.set(k, v);
    if (out.size > limit) fail('ERR_TABLE_TOO_LARGE', 'table exceeds ' + limit + ' entries');
  }
  return out;
}

// ---------------------------------------------------------------------------
// Stage 1 -- locate the base85 payload
// ---------------------------------------------------------------------------

function extractPayload(src) {
  const alphabetM = /local\s+I_l_____l__l_1l\s*=\s*string\.char\(([^)]*)\)/.exec(src);
  if (!alphabetM) fail('ERR_NO_ALPHABET', 'base85 alphabet literal not found');
  const alphabetCodes = alphabetM[1].split(',').map((x) => Number(x.trim()));
  if (alphabetCodes.length !== 85) fail('ERR_ALPHABET_SIZE', 'alphabet has ' + alphabetCodes.length + ' chars, expected 85');
  for (const c of alphabetCodes) {
    if (!Number.isInteger(c) || c < 0 || c > 255) fail('ERR_ALPHABET_BYTE', 'bad alphabet byte ' + c);
  }
  const alphabet = String.fromCharCode(...alphabetCodes);

  const dataM = /local\s+_o__II___0Oll\s*=\s*"([^"]*)"/.exec(src);
  if (!dataM) fail('ERR_NO_PAYLOAD', 'base85 payload literal not found');
  const data = dataM[1];
  if (data.length > MAX_PAYLOAD_CHARS) fail('ERR_PAYLOAD_TOO_LARGE', 'payload literal exceeds ' + MAX_PAYLOAD_CHARS + ' chars');

  const sizeM = /ij__i_Ij______j\(_o__II___0Oll\s*,\s*(\d+)\)/.exec(src);
  if (!sizeM) fail('ERR_NO_SIZE', 'payload output size not found');
  const outSize = Number(sizeM[1]);
  if (!Number.isInteger(outSize) || outSize <= 0 || outSize > 16 * 1024 * 1024) {
    fail('ERR_SIZE_RANGE', 'payload output size ' + outSize + ' out of range');
  }
  return { alphabet, data, outSize };
}

// The base85 shift and the byte-transform seed term are both derived from
// I00loljll, which the sample hard-asserts against a literal:
//   assert(tonumber(I00loljll) == K)
// so the seed-dependent terms cancel exactly and the shift is zero.
function extractSeedTerm(src) {
  const m = /tonumber\(I00loljll\)\s*==\s*(\d+)/.exec(src);
  if (!m) return 0;
  const k = Number(m[1]) >>> 0;
  return bxor(k, k);
}

function base85Decode(alphabet, data, outSize, shift) {
  const idx = new Map();
  for (let i = 0; i < alphabet.length; i++) idx.set(alphabet.charCodeAt(i), i);
  const out = Buffer.allocUnsafe(outSize);
  let p = 0;
  let i = 0;
  for (; i + 4 < data.length; i += 5) {
    let acc = 0;
    for (let k = 0; k < 5; k++) {
      const v = idx.get(data.charCodeAt(i + k));
      if (v === undefined) fail('ERR_BASE85_CHAR', 'bad base85 character at ' + (i + k));
      acc = acc * 85 + ((v + shift) % 85);
    }
    const quad = [Math.floor(acc / 16777216) % 256, Math.floor(acc / 65536) % 256, Math.floor(acc / 256) % 256, acc % 256];
    for (const q of quad) {
      if (p >= outSize) break;
      out[p++] = q;
    }
  }
  if (p !== outSize) fail('ERR_BASE85_SIZE', 'base85 produced ' + p + ' bytes, expected ' + outSize);
  return out;
}

// ---------------------------------------------------------------------------
// Stage 2 -- per-byte offset transform
// ---------------------------------------------------------------------------

const TRANSFORM_DEFAULTS = {
  blockSize: 32,
  defaultKey: 2228772161,
  c0: 3181083919,
  mulOffset: 18840,
  mulBlock: 16154,
  mulKey: 13607,
  mulXor: 20318,
  add: 631495953,
  xorMask: 473206768,
  sub: 189,
  mul: 209,
};

function extractTransformKeys(src) {
  const t = extractNamedTable(src, 'ollljIllIlIIlI');
  if (!t) fail('ERR_NO_KEY_TABLE', 'byte-transform key table not found');
  return parseIndexedNumbers(t.body, MAX_TABLE_ENTRIES);
}

function transformByte(byte, off, keys, seedTerm) {
  const D = TRANSFORM_DEFAULTS;
  const blk = Math.floor(off / D.blockSize) + 1;
  const k = (keys.get(blk) || D.defaultKey) >>> 0;
  const off1 = mod32(off + 1);
  const blkU = mod32(blk);
  let mix = mod32(D.c0 + off1 * D.mulOffset + blkU * D.mulBlock
    + mod32(k) * D.mulKey + bxor(off1, mod32(k)) * D.mulXor + D.add);
  mix = bxor(mix, D.xorMask);
  if (seedTerm !== 0) {
    mix = mod32(mix + mod32(seedTerm * 37085 + off1 * 4237 + blkU * 26137));
  }
  const rot = ((mix >>> 24) % 7) + 1;
  let b = ror8(byte, rot);
  b = ((b - D.sub - ((mix >>> 16) & 0xff)) % 256 + 256) % 256;
  b = (b * D.mul) & 0xff;
  b = bxor(b, mix & 0xff);
  b = ((b - ((mix >>> 8) & 0xff)) % 256 + 256) % 256;
  return b & 0xff;
}

function transformAll(bytes, keys, seedTerm) {
  const out = Buffer.allocUnsafe(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = transformByte(bytes[i], i, keys, seedTerm);
  return out;
}

// ---------------------------------------------------------------------------
// Stage 3 -- container parse
// ---------------------------------------------------------------------------

function readVarint(buf, pos) {
  let value = 0;
  let shift = 0;
  let p = pos;
  while (p < buf.length) {
    const b = buf[p++];
    value += (b & 0x7f) * Math.pow(2, shift);
    if ((b & 0x80) === 0) return { value, next: p };
    shift += 7;
    if (shift > 35) fail('ERR_VARINT', 'varint too long at ' + pos);
  }
  fail('ERR_VARINT', 'varint truncated at ' + pos);
}

// --- per-block constant pool ------------------------------------------------
//
// The pool is decoded by the sample's `_Ybvd`.  Every byte it consumes is
// passed through a mask derived from (block index, pool index, byte counter,
// rolling state, block key), so the pool cannot be read without reproducing
// the state machine exactly.

const POOL_TYPE_MAP = { 0: 5, 1: 7, 2: 0, 3: 4, 4: 1, 5: 2, 6: 6, 7: 3 };

const PERM_F32 = [1, 2, 3, 4];
const PERM_F64 = [1, 5, 7, 8, 6, 4, 2, 3];
const PERM_U32 = [3, 1, 2, 4];
const PERM_VEC = [4, 2, 3, 1];

// hook `_IllIl_ill__i3022` -- initial pool state for a block
function poolInitialState(blk0, count) {
  const a = (blk0 >>> 0) + 1;
  const b = (count >>> 0) + 1;
  const v = mod32(3885456300 + a * 5402 + b * 17912);
  return bxor(v, 2418971851) >>> 0;
}

// hook `jlIlI1IIllilil9230` -- per-block key
function blockKey(blk0) {
  const a = (blk0 >>> 0) + 1;
  const v = mod32(2591133106 + a * 15619);
  return bxor(v, 906864133) >>> 0;
}

// hook `_IIIIlIIlliIllI1IlIIlII3047` -- masked byte of the pool
function poolMask(byte, blk0, poolIdx0, counter, state, key1, key2, seedConst) {
  const a = (blk0 >>> 0) + 1;
  const b = (poolIdx0 >>> 0) + 1;
  const c = (counter >>> 0) + 1;
  const kx = bxor(key1 >>> 0, key2 >>> 0);
  let v = mod32(3066317204 + a * 19119 + b * 14134 + c * 18992
    + mod32(state) * 3351 + mod32(kx) * 507);
  const t = bxor(seedConst >>> 0, 1722131452) >>> 0;
  if (t !== 0) {
    v = mod32(v + mod32(t * 55683 + b * 65164 + c * 52763));
  }
  v = bxor(v, 2238367641) & 0xff;
  return v & 0xff;
}

// hook `i___l___1___I8428` -- rolling state update
function poolNextState(state, byte, value, blk0, poolIdx0, counter) {
  const a = (blk0 >>> 0) + 1;
  const b = (poolIdx0 >>> 0) + 1;
  const c = (counter >>> 0) + 1;
  return mod32(mod32(state) * 32895 + 1670911788
    + (byte & 0xff) * 14518 + (value & 0xff) * 20962
    + a + b + c) >>> 0;
}

// Decodes one block's constant pool.  Returns { values, next } where `next`
// is the cursor position just past the pool.
function decodePool(container, start, blk0, count, key1, key2, seedConst) {
  if (count > MAX_POOL_ENTRIES) fail('ERR_POOL_COUNT', 'pool count ' + count + ' exceeds limit');
  let pos = start;
  let state = poolInitialState(blk0, count);
  const values = new Array(count);

  // The masked-byte reader is shared by every field decoder.  The byte counter
  // is reset for each pool entry and then shared by all of that entry's
  // sub-reads, exactly like the sample's `_YbvK`.
  let counter = 0;
  let entry = 0;

  const reader = () => {
    if (pos >= container.length) fail('ERR_POOL_TRUNCATED', 'pool read past end of container');
    const raw = container[pos++];
    const mask = poolMask(raw, blk0, entry, counter, state, key1, key2, seedConst);
    const value = (raw ^ mask) & 0xff;
    state = poolNextState(state, raw, value, blk0, entry, counter);
    counter += 1;
    return value;
  };

  const readVarintPool = () => {
    let acc = 0;
    let shift = 0;
    for (;;) {
      const v = reader();
      acc += (v & 0x7f) * Math.pow(2, shift);
      if ((v & 0x80) === 0) break;
      shift += 7;
      if (shift > 35) fail('ERR_POOL_VARINT', 'pool varint too long');
    }
    return acc;
  };

  const readPermuted = (size, perm, read) => {
    const buf = Buffer.alloc(size);
    for (let i = 0; i < size; i++) {
      const dst = (perm[i] || i + 1) - 1;
      buf[dst] = reader();
    }
    return read(buf);
  };

  for (entry = 0; entry < count; entry++) {
    counter = 0;
    if (pos >= container.length) fail('ERR_POOL_TRUNCATED', 'pool read past end of container');
    const typeByte = container[pos++];
    const type = POOL_TYPE_MAP[typeByte & 0xff];
    if (type === undefined) fail('ERR_POOL_TYPE', 'unknown pool type byte ' + (typeByte & 0xff));

    switch (type) {
      case 0:
        values[entry] = null;
        break;
      case 1:
        values[entry] = reader() !== 0;
        break;
      case 2:
        values[entry] = readPermuted(8, PERM_F64, (b) => b.readDoubleLE(0));
        break;
      case 3: {
        const id = readVarintPool();
        values[entry] = { id, hash: (id * 7017 + 47431) % 65521 };
        break;
      }
      case 4:
        values[entry] = readPermuted(4, PERM_U32, (b) => b.readUInt32LE(0));
        break;
      case 5: {
        const len = readVarintPool();
        if (len > MAX_POOL_ARRAY) fail('ERR_POOL_ARRAY', 'pool array length ' + len + ' exceeds limit');
        const arr = new Array(len);
        for (let i = 0; i < len; i++) arr[i] = readVarintPool();
        values[entry] = arr;
        break;
      }
      case 6:
        values[entry] = readVarintPool();
        break;
      case 7: {
        // Four float32 components; component i is stored in slot PERM_VEC[i].
        const slots = [0, 0, 0, 0];
        for (let i = 0; i < 4; i++) {
          const v = readPermuted(4, PERM_F32, (b) => b.readFloatLE(0));
          slots[(PERM_VEC[i] || i + 1) - 1] = v;
        }
        values[entry] = { x: slots[0], y: slots[1], z: slots[2], w: slots[3] };
        break;
      }
      default:
        fail('ERR_POOL_TYPE', 'unhandled pool type ' + type);
    }
  }

  return { values, next: pos };
}

// The line-info section that follows a block's constant pool.  The sample
// reads it with `_YbZh`, which walks five sub-sections in the order given by
// the table {1,4,3,2,5}:
//
//   1  a varint count followed by that many varints
//   4  a flag byte; when set: a shift byte, `instructionCount` raw bytes and
//      `rshift(instructionCount - 1, shift) + 1` raw 32-bit words
//   3  a varint
//   2  a varint
//   5  a flag byte; when set: a varint count, that many (3 varints + 1 byte)
//      records, then a varint count followed by that many varints
//
// Every byte here is read raw (no pool mask).
function decodeLineInfo(container, pos, instructionCount) {
  const readByte = () => {
    if (pos >= container.length) fail('ERR_LINEINFO', 'line-info read past end of container');
    return container[pos++];
  };
  const readVarintRaw = () => {
    let value = 0;
    let shift = 0;
    for (let i = 0; i < 5; i++) {
      const b = readByte();
      value = (value | ((b & 0x7f) << shift)) >>> 0;
      if ((b & 0x80) === 0) return value;
      shift += 7;
    }
    return value;
  };
  const readWordRaw = () => {
    if (pos + 4 > container.length) fail('ERR_LINEINFO', 'line-info word read past end of container');
    const w = (container[pos] | (container[pos + 1] << 8) | (container[pos + 2] << 16) | (container[pos + 3] << 24)) >>> 0;
    pos += 4;
    return w;
  };

  const info = { sections: [] };

  // section 1
  const s1Count = readVarintRaw();
  const s1 = new Array(s1Count);
  for (let i = 0; i < s1Count; i++) s1[i] = readVarintRaw() + 1;
  info.sections.push(s1);

  // section 4
  const s4Flag = readByte() !== 0;
  const s4 = { flag: s4Flag, shift: 0, words: [], byteCounts: [] };
  if (s4Flag) {
    s4.shift = readByte();
    const shift = s4.shift & 31;
    let acc = 0;
    for (let i = 0; i < instructionCount; i++) {
      acc = (acc + readByte()) >>> 0;
      s4.byteCounts.push(acc);
    }
    const wordCount = (instructionCount <= 0 ? 0 : (instructionCount - 1) >>> shift) + 1;
    let wacc = 0;
    for (let i = 0; i < wordCount; i++) {
      wacc = (wacc + readWordRaw()) >>> 0;
      s4.words.push(wacc);
    }
  }
  info.sections.push(s4);

  // section 3
  info.sections.push(readVarintRaw());
  // section 2
  info.sections.push(readVarintRaw());

  // section 5
  const s5Flag = readByte() !== 0;
  const s5 = { flag: s5Flag, records: [], tail: [] };
  if (s5Flag) {
    const recCount = readVarintRaw();
    for (let i = 0; i < recCount; i++) {
      s5.records.push([readVarintRaw(), readVarintRaw(), readVarintRaw()]);
      readByte();
    }
    const tailCount = readVarintRaw();
    for (let i = 0; i < tailCount; i++) s5.tail.push(readVarintRaw());
  }
  info.sections.push(s5);

  return { info, next: pos };
}

function parseContainer(container, opts = {}) {
  if (container.length < 8) fail('ERR_CONTAINER_TOO_SMALL', 'container is only ' + container.length + ' bytes');
  const version = container[0];
  let pos = 1;
  let mode = 0;
  if (version >= 4) {
    mode = container[pos++];
  }
  const countV = readVarint(container, pos);
  const constCount = countV.value;
  if (constCount > MAX_CONSTANTS) fail('ERR_CONST_COUNT', 'constant count ' + constCount + ' exceeds limit');
  pos = countV.next;

  const constants = [];
  for (let i = 0; i < constCount; i++) {
    const len = readVarint(container, pos);
    const start = len.next;
    const end = start + len.value;
    if (end > container.length) fail('ERR_CONST_TRUNCATED', 'constant ' + (i + 1) + ' runs past the container');
    constants.push({ index: i + 1, offset: start, length: len.value, text: container.slice(start, end).toString('latin1') });
    pos = end;
  }

  if (mode === 3) {
    let b = container[pos++];
    while (b !== 0) {
      const skip = readVarint(container, pos);
      pos = skip.next + skip.value;
      if (pos > container.length) fail('ERR_TERMINATOR', 'terminator section runs past the container');
      b = container[pos++];
    }
  }

  const blockCountV = readVarint(container, pos);
  const blockCount = blockCountV.value;
  if (blockCount > MAX_BLOCKS) fail('ERR_BLOCK_COUNT', 'block count ' + blockCount + ' exceeds limit');
  pos = blockCountV.next;

  const seedConst = opts.seedConst !== undefined ? (opts.seedConst >>> 0) : 1722131452;
  const blocks = [];
  for (let b = 0; b < blockCount; b++) {
    if (pos + 4 > container.length) fail('ERR_BLOCK_TRUNCATED', 'block ' + (b + 1) + ' header truncated');
    const olIl = container[pos++];
    const p373748 = container[pos++];
    const ollll = container[pos++];
    const jojo = container[pos++] !== 0;
    if (version >= 4) {
      pos++; // discarded byte
      const skip = readVarint(container, pos);
      pos = skip.next + skip.value;
      if (pos > container.length) fail('ERR_BLOCK_SKIP', 'block ' + (b + 1) + ' skip runs past the container');
    }
    const countV2 = readVarint(container, pos);
    const instructionCount = countV2.value;
    if (instructionCount > MAX_INSTRUCTIONS) fail('ERR_INSTR_COUNT', 'block ' + (b + 1) + ' instruction count ' + instructionCount + ' exceeds limit');
    const codeOffset = countV2.next;
    const codeEnd = codeOffset + instructionCount * 4;
    if (codeEnd > container.length) fail('ERR_CODE_TRUNCATED', 'block ' + (b + 1) + ' code runs past the container');
    const poolCountV = readVarint(container, codeEnd);
    const poolCount = poolCountV.value;
    const poolOffset = poolCountV.next;

    const key = blockKey(b);
    const pool = decodePool(container, poolOffset, b, poolCount, key, key, seedConst);
    const lineInfo = decodeLineInfo(container, pool.next, instructionCount);

    blocks.push({
      index: b,
      number: b + 1,
      olIl,
      p373748,
      ollll,
      jojo,
      instructionCount,
      codeOffset,
      codeEnd,
      poolCount,
      poolOffset,
      poolEnd: pool.next,
      lineInfoEnd: lineInfo.next,
      key,
      pool: pool.values,
      lineInfo: lineInfo.info,
    });
    pos = lineInfo.next;
  }

  return { version, mode, constants, blocks };
}

// ---------------------------------------------------------------------------
// Stage 4 -- instruction words and opcodes
// ---------------------------------------------------------------------------

function extractOpcodeTable(src) {
  const t = extractNamedTable(src, '_YbXl');
  if (!t) fail('ERR_NO_OPCODE_TABLE', 'opcode descriptor table not found');
  const ops = [];
  const entryRe = /\{([^{}]*)\}/g;
  let m;
  while ((m = entryRe.exec(t.body)) !== null) {
    const body = m[1];
    const nameM = /"((?:[^"\\]|\\.)*)"/.exec(body);
    if (!nameM) continue;
    const nums = body.replace(/"(?:[^"\\]|\\.)*"/g, '').match(/-?\d+|true|false/g);
    if (!nums || nums.length < 3) continue;
    ops.push({
      name: nameM[1],
      // The descriptor table is { name, fmt, mode, wide }.
      fmt: Number(nums[0]),
      mode: Number(nums[1]),
      wide: nums[2] === 'true',
    });
    if (ops.length > 4096) fail('ERR_OPCODE_TABLE', 'opcode table too large');
  }
  if (!ops.length) fail('ERR_NO_OPCODE_TABLE', 'opcode descriptor table is empty');
  return ops;
}

function extractSourcePositions(src) {
  const t = extractNamedTable(src, 'joOOO0iil');
  if (!t) fail('ERR_NO_POS_TABLE', 'instruction source-position table not found');
  const blocks = new Map();
  const re = /\[(\d+)\]\s*=\s*\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(t.body)) !== null) {
    const bi = Number(m[1]);
    blocks.set(bi, parseIndexedNumbers(m[2], MAX_TABLE_ENTRIES));
  }
  if (!blocks.size) fail('ERR_NO_POS_TABLE', 'instruction source-position table is empty');
  return blocks;
}

// hook `_oII_____IllI_lI2798` -- decode one instruction word.
// blk0 / ins0 are 0-based, matching the sample's call sites.
function decodeWord(word, blk0, ins0, srcPos) {
  const b = (blk0 >>> 0) + 1;
  const i = (ins0 >>> 0) + 1;
  let mix = mod32(61874 + b * 20638 + i * 27241 + b * i * 1836 + mod32(srcPos) * 561);
  mix = bxor(mix, 1412000199);
  return bxor(word, mix);
}

// hook `ljiI1iiijll1il8530` -- extract the opcode index from a decoded word.
function extractOpcode(dec, blk0) {
  const x = ((dec & 0xff) - 190 - ((blk0 >>> 0) + 1) * 72) * 91;
  return ((x % 256) + 256) % 256;
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

function decodeContainer(src, opts = {}) {
  if (typeof src !== 'string') fail('ERR_NO_SOURCE', 'source must be a string');
  if (src.length > MAX_SOURCE_BYTES) fail('ERR_SOURCE_TOO_LARGE', 'source exceeds ' + MAX_SOURCE_BYTES + ' bytes');

  const payload = extractPayload(src);
  const seedTerm = extractSeedTerm(src);
  const keys = extractTransformKeys(src);
  const ops = extractOpcodeTable(src);
  const positions = extractSourcePositions(src);

  const shift = (opts.shift !== undefined ? opts.shift : (seedTerm & 255)) >>> 0;

  const raw = base85Decode(payload.alphabet, payload.data, payload.outSize, shift);
  const container = transformAll(raw, keys, seedTerm);
  const parsed = parseContainer(container, { seedConst: opts.seedConst });

  const blocks = parsed.blocks.map((b) => {
    const posTable = positions.get(b.number);
    const instructions = [];
    let continuation = false;
    for (let i = 0; i < b.instructionCount; i++) {
      const off = b.codeOffset + i * 4;
      const word = (container[off] | (container[off + 1] << 8) | (container[off + 2] << 16) | (container[off + 3] << 24)) >>> 0;
      const srcPos = posTable ? (posTable.get(i + 1) || 0) : 0;
      const dec = decodeWord(word, b.index, i, srcPos);
      const op = extractOpcode(dec, b.index);
      const descriptor = ops[op] || null;
      const isContinuation = continuation;
      // A wide opcode owns TWO slots: the instruction and the continuation
      // word that follows it.  The continuation word is decoded with the same
      // reader as an instruction, so its opcode is garbage and its own
      // "wide" flag must NOT be allowed to swallow the next real
      // instruction.
      continuation =
        !isContinuation && !!(descriptor && descriptor.wide) && i + 1 < b.instructionCount;
      instructions.push({
        index: i,
        slot: i + 1,
        offset: off,
        word,
        dec,
        op,
        srcPos,
        descriptor,
        continuation: isContinuation,
      });
    }
    return {
      index: b.index,
      number: b.number,
      olIl: b.olIl,
      p373748: b.p373748,
      ollll: b.ollll,
      jojo: b.jojo,
      key: b.key,
      instructionCount: b.instructionCount,
      codeOffset: b.codeOffset,
      poolCount: b.poolCount,
      poolOffset: b.poolOffset,
      poolEnd: b.poolEnd,
      lineInfoEnd: b.lineInfoEnd,
      pool: b.pool,
      lineInfo: b.lineInfo,
      instructions,
    };
  });

  return {
    ok: true,
    version: parsed.version,
    mode: parsed.mode,
    shift,
    seedTerm,
    alphabetLength: payload.alphabet.length,
    payloadSize: payload.outSize,
    constants: parsed.constants,
    opcodes: ops,
    positions,
    blocks,
  };
}

module.exports = {
  decodeContainer,
  base85Decode,
  transformAll,
  transformByte,
  parseContainer,
  decodePool,
  decodeLineInfo,
  poolInitialState,
  poolMask,
  poolNextState,
  blockKey,
  extractPayload,
  extractSeedTerm,
  extractOpcodeTable,
  extractSourcePositions,
  extractTransformKeys,
  decodeWord,
  extractOpcode,
  VxezeError,
};
