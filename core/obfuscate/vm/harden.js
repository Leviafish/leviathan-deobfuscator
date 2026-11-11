'use strict';
// Bytecode VM — image hardening.
//
// The bytecode tier compiles the program straight to an encrypted image, so the
// source-level transforms have nothing left to hide. What they *did* give the
// output was VOLUME — a big, noisy file is harder to eyeball and gives any
// static analyser more surface to chew on.
//
// This module produces that volume at the bytecode level instead of the source
// level, which means:
//
//   * the build stays fast (no source round-trip)
//   * the runtime cost is ~zero (the junk is never executed)
//   * the image is different in every build (permuted protos, permuted
//     constants, junk protos, junk constants)
//
// The transformations are order-preserving where it matters: the CLOSURE and
// constant references are remapped, so the program still behaves identically.

const { OP } = require('./opcodes');

// Which operand holds a constant index (and which one holds a proto index).
// SET_FIELD keeps the key in the *b* operand, everything else in the *a* one.
const CONST_REF_OPS = new Map([
  [OP.PUSH_CONST, 'a'],
  [OP.LOAD_GLOBAL, 'a'],
  [OP.STORE_GLOBAL, 'a'],
  [OP.SET_HASH, 'a'],
  [OP.GOTO, 'a'],
  [OP.SET_FIELD, 'b'],
]);

// opcodes whose 'a' operand is a proto index
const PROTO_REF_OPS = new Set([OP.CLOSURE]);

function randString(rng, len) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-./:@#$%&*+=?';
  let s = '';
  for (let i = 0; i < len; i++) s += alphabet[rng ? rng.randint(0, alphabet.length - 1) : i % alphabet.length];
  return s;
}

function randNumber(rng) {
  return rng ? rng.randint(0, 4294967295) : 12345;
}

// A proto that is never referenced: plausible looking code, zero execution cost.
function makeJunkProto(rng, index) {
  const consts = [];
  const code = [];
  const push = (v) => { consts.push(v); };
  push(randString(rng, 4 + (rng ? rng.randint(0, 12) : 4)));
  push(randNumber(rng));
  push(randString(rng, 3 + (rng ? rng.randint(0, 20) : 6)));
  // a little plausible body: load, mask, branch, return
  code.push(OP.LOAD_LOCAL, 1, 0, 0);
  code.push(OP.PUSH_CONST, 1, 0, 0);
  code.push(OP.ADD, 0, 0, 0);
  code.push(OP.STORE_LOCAL, 1, 0, 0);
  code.push(OP.JMP_FALSE, 3, 0, 0);
  code.push(OP.PUSH_CONST, 0, 0, 0);
  code.push(OP.POP, 1, 0, 0);
  code.push(OP.RETURN, 0, 0, 0);
  return {
    params: 1,
    isVararg: false,
    nslots: 2,
    nt: 0,
    upvals: [],
    cells: [],
    code,
    consts,
    labels: {},
    nctrl: 0,
    junk: true,
  };
}

// Permute the constant pool of a proto and remap every reference.
function shuffleConsts(proto, rng) {
  const n = proto.consts.length;
  if (n < 2) return;
  const order = proto.consts.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = rng ? rng.randint(0, i) : 0;
    const t = order[i]; order[i] = order[j]; order[j] = t;
  }
  const map = new Array(n);
  const next = [];
  for (let i = 0; i < n; i++) { map[order[i]] = i; next.push(proto.consts[order[i]]); }
  proto.consts = next;
  for (let i = 0; i < proto.code.length; i += 4) {
    const slot = CONST_REF_OPS.get(proto.code[i]);
    if (!slot) continue;
    const off = slot === 'a' ? i + 1 : i + 2;
    const old = proto.code[off];
    if (old >= 0 && old < n) proto.code[off] = map[old];
  }
}

// Permute the protos (the main proto stays at 0) and remap the CLOSURE refs.
function shuffleProtos(program, rng) {
  const list = program.protos;
  if (list.length < 2) return;
  const tail = list.slice(1);
  for (let i = tail.length - 1; i > 0; i--) {
    const j = rng ? rng.randint(0, i) : 0;
    const t = tail[i]; tail[i] = tail[j]; tail[j] = t;
  }
  const newList = [list[0]].concat(tail);
  const map = new Map();
  newList.forEach((p, i) => map.set(p, i));
  for (const p of newList) {
    for (let i = 0; i < p.code.length; i += 4) {
      if (PROTO_REF_OPS.has(p.code[i])) {
        const old = p.code[i + 1];
        const target = program.protos[old];
        if (target && map.has(target)) p.code[i + 1] = map.get(target);
      }
    }
  }
  program.protos = newList;
}

// Append junk constants (never referenced) to a proto — pure noise in the image.
function addJunkConsts(proto, rng, count) {
  for (let i = 0; i < count; i++) {
    if (rng && rng.randint(0, 1)) proto.consts.push(randString(rng, 3 + rng.randint(0, 24)));
    else proto.consts.push(randNumber(rng));
  }
}

// Harden the program: permute everything, add noise, keep the behaviour.
function hardenProgram(program, rng, opts = {}) {
  const junkProtos = Math.max(0, Number(opts.junkProtos) || 0);
  const junkConsts = Math.max(0, Number(opts.junkConsts) || 0);
  const shuffle = opts.shuffle !== false;

  if (shuffle) {
    for (const p of program.protos) shuffleConsts(p, rng);
    shuffleProtos(program, rng);
  }

  if (junkConsts) {
    for (const p of program.protos) addJunkConsts(p, rng, junkConsts);
  }

  if (junkProtos) {
    for (let i = 0; i < junkProtos; i++) {
      program.protos.push(makeJunkProto(rng, program.protos.length));
    }
  }

  // the main proto must stay first — the runtime executes protos[0]
  const main = program.protos[0];
  program.protos = [main].concat(program.protos.slice(1));
  return program;
}

module.exports = { hardenProgram, shuffleConsts, shuffleProtos, addJunkConsts, makeJunkProto, randString, randNumber, CONST_REF_OPS, PROTO_REF_OPS };
