'use strict';
// Bytecode VM — opcode table shared by the compiler (JS) and the runtime (Lua).
//
// The numbers are baked into the Lua dispatch loop for speed, and the emitter
// cross-checks the dispatch chain against this table (it refuses to build
// when the two drift apart). The table itself never ships: the build only
// carries the *permuted* numbers inside the dispatch chain, so an analyst
// sees neither the opcode names nor the mapping.

const OP = {
  // Core VM opcodes (0-63)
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
  BAND: 56,
  BOR: 57,
  BXOR: 58,
  BNOT: 59,
  SHL: 60,
  SHR: 61,
  SET_TBLIDX: 62,
  GOTO: 63,

  // Extended opcodes (64+)
  // Bitwise rotations & arithmetic shift
  ROL: 64,
  ROR: 65,
  ARSHIFT: 66,

  // String library (called via CALL, but some get direct opcodes for speed)
  STR_LEN: 67,
  STR_SUB: 68,
  STR_FIND: 69,
  STR_MATCH: 70,
  STR_GMATCH: 71,
  STR_GSUB: 72,
  STR_BYTE: 73,
  STR_CHAR: 74,
  STR_FORMAT: 75,
  STR_REP: 76,
  STR_REVERSE: 77,
  STR_UPPER: 78,
  STR_LOWER: 79,

  // Table library
  TABLE_INSERT: 80,
  TABLE_REMOVE: 81,
  TABLE_SORT: 82,
  TABLE_CONCAT: 83,
  TABLE_PACK: 84,
  TABLE_UNPACK: 85,
  TABLE_MOVE: 86,
  TABLE_CLEAR: 87,

  // Math library
  MATH_ABS: 88,
  MATH_FLOOR: 89,
  MATH_CEIL: 90,
  MATH_SQRT: 91,
  MATH_RANDOM: 92,
  MATH_RANDOMSEED: 93,
  MATH_MIN: 94,
  MATH_MAX: 95,
  MATH_DEG: 96,
  MATH_RAD: 97,
  MATH_SIN: 98,
  MATH_COS: 99,
  MATH_TAN: 100,
  MATH_ASIN: 101,
  MATH_ACOS: 102,
  MATH_ATAN: 103,
  MATH_ATAN2: 104,
  MATH_FMOD: 105,
  MATH_FREXP: 106,
  MATH_LDEXP: 107,
  MATH_LOG: 108,
  MATH_LOG10: 109,
  MATH_EXP: 110,
  MATH_POW: 111,
  MATH_HUGE: 112,
  MATH_PI: 113,

  // Bit32 library
  BIT32_BAND: 114,
  BIT32_BOR: 115,
  BIT32_BXOR: 116,
  BIT32_BNOT: 117,
  BIT32_LSHIFT: 118,
  BIT32_RSHIFT: 119,
  BIT32_ARSHIFT: 120,
  BIT32_LROT: 121,
  BIT32_RROT: 122,
  BIT32_EXTRACT: 123,
  BIT32_REPLACE: 124,

  // Coroutine
  CORO_CREATE: 125,
  CORO_RESUME: 126,
  CORO_YIELD: 127,
  CORO_STATUS: 128,
  CORO_WRAP: 129,
  CORO_RUNNING: 130,

  // OS
  OS_CLOCK: 131,
  OS_TIME: 132,
  OS_DATE: 133,
  OS_DIFFTIME: 134,

  // UTF8
  UTF8_CHAR: 135,
  UTF8_CODEPOINT: 136,
  UTF8_LEN: 137,
  UTF8_OFFSET: 138,
  UTF8_CODES: 139,
};

// Reverse map for debugging
const OP_NAMES = Object.fromEntries(Object.entries(OP).map(([k, v]) => [v, k]));

module.exports = { OP, OP_NAMES };