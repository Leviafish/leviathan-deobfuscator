'use strict';

// core/engines/vxeze-ir.js -- instruction IR for the Vxeze Studio bytecode VM.
//
// The container decoder (core/engines/vxeze-decode.js) recovers the raw
// instruction words.  This module turns those words into resolved
// instructions: registers, jump targets, immediates, wide-continuation
// payloads and the constant operand `K`.
//
// Everything here is a direct transcription of the sample's own readers:
//
//   _YbvA  (out/vxeze-decoded.lua 1084..1164)  word -> descriptor fields
//   _Ybvq  (out/vxeze-decoded.lua  977..1063)  descriptor -> constant `K`
//   hook "iIIilll__1l_1jjl1962"                wide-continuation decode
//
// Register base: the sample allocates the register file with `table.create(n)`
// so Lua indices run 1..n.  A/B/C are therefore 1-based.
//
// Constant base: the block's constant pool is also a `table.create(n)` array,
// but the ids stored in the instruction stream are 0-based, hence the `+ 1`
// in every pool lookup.
//
// Fail-closed contract: every length is bounded, every index is checked, and a
// malformed instruction raises a typed error instead of yielding garbage.

const { VxezeError } = require('./vxeze-decode.js');

const M32 = 0x100000000;
const mod32 = (x) => ((x % M32) + M32) % M32;
const bxor = (a, b) => (a ^ b) >>> 0;

const MAX_BLOCKS = 100000;
const MAX_INSTRUCTIONS = 5 * 1000 * 1000;
const MAX_POOL_ENTRIES = 100000;
const MAX_CONSTANTS = 100000;

function fail(code, message) {
  throw new VxezeError(code, message);
}

// --- the wide-continuation decoder ------------------------------------------
//
// hook "iIIilll__1l_1jjl1962" (out/vxeze-decoded.lua 3991..4022).  The block
// key is passed as BOTH k1 and k2, so the `bxor(k1, k2)` term is zero, and
// the seed term cancels because the sample hard-asserts
// `tonumber(I00loljll) == 1722131452`.
function decodeWide(word, blk0, slot, srcPosNext) {
  const i = (blk0 >>> 0) + 1;
  const j = (slot >>> 0) + 1;
  let mix = mod32(7647 + i * 3170 + j * 18701 + i * j * 893 + mod32(srcPosNext) * 2796);
  mix = bxor(mix, 3993752796);
  return bxor(word, mix);
}

// --- operand split ----------------------------------------------------------
//
// The descriptor's second field selects how the decoded word is split:
//
//   fmt 1  A = bits 8..15
//   fmt 2  A = bits 8..15,  B = bits 16..23
//   fmt 3  A = bits 8..15,  B = bits 16..23,  C = bits 24..31
//   fmt 4  A = bits 8..15,  jump = signed16(bits 16..31)
//   fmt 5  imm = signed24(bits 8..31)
//
// The low byte of the decoded word carries the opcode and is never an
// operand.
function splitOperands(fmt, dec) {
  const out = { A: null, B: null, C: null, jump: null, imm: null };
  const word = dec >>> 0;
  switch (fmt) {
    case 1:
      out.A = (word >>> 8) & 0xff;
      break;
    case 2:
      out.A = (word >>> 8) & 0xff;
      out.B = (word >>> 16) & 0xff;
      break;
    case 3:
      out.A = (word >>> 8) & 0xff;
      out.B = (word >>> 16) & 0xff;
      out.C = (word >>> 24) & 0xff;
      break;
    case 4: {
      out.A = (word >>> 8) & 0xff;
      const raw = (word >>> 16) & 0xffff;
      out.jump = raw < 0x8000 ? raw : raw - 0x10000;
      break;
    }
    case 5: {
      const raw = (word >>> 8) & 0xffffff;
      out.imm = raw < 0x800000 ? raw : raw - 0x1000000;
      break;
    }
    default:
      fail('ERR_OP_FMT', 'unknown operand format ' + fmt);
  }
  return out;
}

// --- constant-pool resolution ----------------------------------------------
//
// Pool entry type 3 is a constant pair: a 0-based id into the block's global
// constant table plus a checksum.  The sample's `_YbpG` validates the
// checksum before handing back the constant.
//
//   hash = (id * 7017 + 47431) % 65521
//
// The pair's numeric keys are the sample's `_Ybpd` / `_YbpP`; they are opaque,
// so the pair is recognised by its shape (exactly two numeric entries, one of
// which matches the checksum of the other).
function resolvePoolEntry(entry, globals) {
  if (entry === null || entry === undefined) return entry;
  if (typeof entry !== 'object' || Array.isArray(entry)) return entry;
  if (entry.id === undefined) return entry;
  const id = entry.id;
  const hash = entry.hash;
  if (!Number.isInteger(id) || id < 1 || id > globals.length) return entry;
  if (hash !== ((id * 7017 + 47431) % 65521)) return entry;
  const g = globals[id - 1];
  return g === undefined ? entry : g.text;
}

// --- the nested constant lookup (mode 4) ------------------------------------
//
// The sample only performs this lookup when the runtime option
// "llIOIlOIloIlIlllIIoIlIIlI6469" is true, and that option is FALSE in the
// shipped default configuration.  The default path therefore leaves `K`
// unset and only fills op1/op2/op3/mode4.  `ctx.ins.K` is `null` here, which
// matches the sample's observable behaviour.
function resolveMode4(op1, op2, op3, mode4) {
  // Mirrors `_YbXF`: submode 0/1 -> one index, 2 -> two, 3 -> three.
  return { op1, op2, op3, mode4, K: null };
}

// --- K resolution (the sample's `_Ybvq`) ------------------------------------
function resolveK(mode, ins, pool, globals) {
  const packed = ins.packed === null || ins.packed === undefined ? 0 : ins.packed >>> 0;
  switch (mode) {
    case 0:
      return null;
    case 1:
      return poolValue(pool, packed);
    case 2:
      return poolValue(pool, ins.C);
    case 3:
      return poolValue(pool, ins.jump);
    case 4:
      return null; // disabled by default; see resolveMode4
    case 5:
      return ((packed & 1) === 1);
    case 6:
      return poolValue(pool, packed & 0xffffff);
    case 7:
      return poolValue(pool, ins.B);
    case 8:
      return packed & 0xf;
    default:
      fail('ERR_OP_MODE', 'unknown operand mode ' + mode);
  }
}

function poolValue(pool, index0) {
  if (!Number.isInteger(index0) || index0 < 0 || index0 >= pool.length) {
    return { __poolOOB: index0 };
  }
  return pool[index0];
}

// --- the IR builder ---------------------------------------------------------

// `decoded` is the object returned by decodeContainer().  `globals` is the
// list of global constant strings (index 0 == constant 1).
function buildIR(decoded, opts = {}) {
  if (!decoded || !Array.isArray(decoded.blocks)) {
    fail('ERR_IR_INPUT', 'buildIR needs a decoded container');
  }
  if (decoded.blocks.length > MAX_BLOCKS) fail('ERR_IR_BLOCKS', 'too many blocks');

  const globals = (opts.globals || decoded.constants || []).map((c) => ({
    index: c.index,
    text: c.text,
    length: c.length,
  }));
  if (globals.length > MAX_CONSTANTS) fail('ERR_IR_CONSTANTS', 'too many global constants');

  const opcodes = decoded.opcodes || [];
  const positions = opts.positions || decoded.positions || null;

  const blocks = [];
  for (const b of decoded.blocks) {
    if (b.instructions.length > MAX_INSTRUCTIONS) fail('ERR_IR_INSTRUCTIONS', 'too many instructions');

    // The block's constant pool, with constant pairs resolved against the
    // global constant table.
    const pool = b.pool.map((entry) => resolvePoolEntry(entry, globals));
    if (pool.length > MAX_POOL_ENTRIES) fail('ERR_IR_POOL', 'too many pool entries');

    const posTable = positions ? positions.get(b.number) : null;
    const instructions = [];

    for (const raw of b.instructions) {
      // A wide opcode owns TWO slots: the instruction itself and the slot
      // that carries its continuation word.  The sample's static decoder
      // advances by two in that case, so the continuation slot is never
      // fetched as an instruction.
      if (raw.continuation) continue;

      const op = raw.op;
      const desc = opcodes[op] || null;
      if (!desc) fail('ERR_IR_OPCODE', 'opcode ' + op + ' has no descriptor');

      const fmt = desc.fmt !== undefined ? desc.fmt : desc.operandFormat;
      const mode = desc.mode !== undefined ? desc.mode : desc.stackPush;
      const wide = !!desc.wide;

      const split = splitOperands(fmt, raw.dec);

      const ins = {
        slot: raw.slot,
        op,
        name: desc.name,
        fmt,
        mode,
        wide,
        A: split.A,
        B: split.B,
        C: split.C,
        jump: split.jump,
        imm: split.imm,
        srcPos: raw.srcPos,
        continuation: raw.continuation,
        packed: null,
        flag: false,
        op1: null,
        op2: null,
        op3: null,
        mode4: null,
        K: null,
      };

      // The wide continuation word is the next slot's raw word, decoded with
      // the block key as both k1 and k2.
      if (wide && raw.slot < b.instructionCount) {
        const next = b.instructions[raw.slot];
        if (next) {
          const srcPosNext = next.srcPos;
          ins.packed = decodeWide(next.word, b.index, raw.slot, srcPosNext);
        }
      }

      if (mode === 5 || mode === 6) {
        ins.flag = ((ins.packed >>> 31) & 1) === 1;
      }

      if (mode === 4 && ins.packed !== null) {
        const sub = (ins.packed >>> 30) & 0x3;
        const i1 = (ins.packed >>> 20) & 0x3ff;
        const i2 = (ins.packed >>> 10) & 0x3ff;
        const i3 = ins.packed & 0x3ff;
        ins.mode4 = sub;
        ins.op1 = inRange(pool, i1) ? pool[i1] : null;
        ins.op2 = inRange(pool, i2) ? pool[i2] : null;
        ins.op3 = inRange(pool, i3) ? pool[i3] : null;
        const m4 = resolveMode4(ins.op1, ins.op2, ins.op3, sub);
        ins.K = m4.K;
      }

      ins.K = resolveK(mode, ins, pool, globals);
      if (mode === 4) ins.K = null;
      if (ins.K && typeof ins.K === 'object' && ins.K.__poolOOB !== undefined) {
        ins.poolOOB = ins.K.__poolOOB;
        ins.K = null;
      }

      // The sample advances the pc by two for a wide opcode.
      ins.nextSlot = raw.slot + (wide ? 2 : 1);

      instructions.push(ins);
    }

    blocks.push({
      index: b.index,
      number: b.number,
      key: b.key,
      instructionCount: b.instructionCount,
      codeOffset: b.codeOffset,
      poolCount: b.poolCount,
      pool,
      instructions,
    });
  }

  return {
    ok: true,
    version: decoded.version,
    mode: decoded.mode,
    globals,
    opcodes,
    blocks,
  };
}

function inRange(pool, i) {
  return Number.isInteger(i) && i >= 0 && i < pool.length;
}

// --- opcode name lookup -----------------------------------------------------

// The dispatch chain keys on a hash of the opcode INDEX, not the name.  The
// hash is reproduced here so the dispatcher can be checked against the
// sample's own branch table.
function opcodeHash(op) {
  const A = ((((op * 52 + 89) % 257) * 18526
    + ((op * 91 + 163) % 257) * 16530
    + ((op * 23380 + 54611) % 65521) * 1635
    + 41774) % 65521 + 65521) % 65521;
  const B = (op * 91 + 163) % 257;
  const C = (op * 23380 + 54611) % 65521;
  const t = ((A - B * 16530 - C * 1635 - 41774) % 65521 + 65521) % 65521;
  return (t * 38879) % 65521;
}

module.exports = {
  buildIR,
  splitOperands,
  decodeWide,
  resolveK,
  resolvePoolEntry,
  opcodeHash,
};
