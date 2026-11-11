'use strict';
// Bytecode VM — opcode table shared by the compiler (JS) and the runtime (Lua).
//
// The numbers are baked into the Lua dispatch loop for speed, and the emitter
// cross-checks the dispatch chain against this table (it refuses to build
// when the two drift apart). The table itself never ships: the build only
// carries the *permuted* numbers inside the dispatch chain, so an analyst
// sees neither the opcode names nor the mapping.

const OP = {
  NOP: 0,
  PUSH_CONST: 1,
  PUSH_NIL: 2,
  PUSH_TRUE: 3,
  PUSH_FALSE: 4,
  POP: 5,
  DUP: 6,
  LOAD_LOCAL: 7,
  STORE_LOCAL: 8,
  LOAD_CELL: 9,
  STORE_CELL: 10,
  LOAD_UPVAL: 11,
  STORE_UPVAL: 12,
  LOAD_GLOBAL: 13,
  STORE_GLOBAL: 14,
  GET_FIELD: 15,
  SET_FIELD: 16,
  GET_INDEX: 17,
  SET_INDEX: 18,
  NEW_TABLE: 19,
  SET_LIST: 20,
  SET_HASH: 21,
  ADD: 22,
  SUB: 23,
  MUL: 24,
  DIV: 25,
  IDIV: 26,
  MOD: 27,
  POW: 28,
  UNM: 29,
  NOT: 30,
  LEN: 31,
  CONCAT: 32,
  EQ: 33,
  NE: 34,
  LT: 35,
  LE: 36,
  GT: 37,
  GE: 38,
  JMP: 39,
  JMP_FALSE: 40,
  JMP_TRUE: 41,
  CLOSURE: 42,
  CALL: 43,
  CALL_METHOD: 44,
  VARARG: 45,
  RETURN: 46,
  TFORPREP: 47,
  TFORCALL: 48,
  FORPREP: 49,
  FORTEST: 50,
  FORINCR: 51,
  ADJUST: 52,
  STORE_LOCALS: 53,
  STORE_TEMP: 54,
  LOAD_TEMP: 55,
  BITAND: 56,
  BITOR: 57,
  BITXOR: 58,
  BITNOT: 59,
  SHL: 60,
  SHR: 61,
  SET_TBLIDX: 62, // table on the stack: [table, value, key] -> table[key] = value
  GOTO: 63,     // jump to a label (the label name is a constant)
};

const OP_NAMES = Object.keys(OP);

// name -> number, for the emitter to cross-check the Lua runtime mirror
function opMap() {
  const m = {};
  for (const n of OP_NAMES) m[n] = OP[n];
  return m;
}

// Per-build opcode permutation.
//
// The interpreter dispatches on raw numbers, so those numbers are a perfect
// signature: "op 43 = CALL" is written down once and every build matches it.
// The permutation is applied to the *image* and to the *runtime source* of the
// same build, so the numbers on the wire mean something different every time
// and no static rule can be written for them.
function permute(rng) {
  const values = OP_NAMES.map((n) => OP[n]);
  // Fisher-Yates over the opcode values
  for (let i = values.length - 1; i > 0; i--) {
    const j = rng ? rng.randint(0, i) : i - 1;
    const t = values[i]; values[i] = values[j]; values[j] = t;
  }
  const map = {};
  OP_NAMES.forEach((name, idx) => { map[OP[name]] = values[idx]; });
  return map;
}

module.exports = { OP, OP_NAMES, opMap, permute };
