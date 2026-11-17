'use strict';

// core/engines/vxeze-lift.js -- lifts the Vxeze instruction IR into
// pseudo-Lua.
//
// The lifter is a pure function of the decoded container: it never executes
// anything and never guesses.  Every opcode of the Vxeze bytecode VM has a
// template that mirrors the arm the interpreter actually runs (the same arms
// that are implemented in `core/engines/vxeze-ops/`), so the pseudo-Lua and
// the JavaScript VM cannot drift apart.
//
// Register naming: the VM's register file is 0-based, so `r0` is the first
// register.  Labels are `L<slot>` where `<slot>` is the instruction slot in
// the block, which is what the interpreter's program counter addresses.
//
// Control flow (measured from the live interpreter, see
// dev/dev-vxeze-tracevalidate.js):
//
//   the main loop fetches the instruction at the pc, then does `pc += 1`
//   before the dispatch chain runs, so the chain sees `pc == slot + 1`
//   an arm that advances the pc by J makes the next fetch `slot + 1 + J`
//   `{ jump: 1 }` therefore lands on `slot + 2`, which is how a wide
//   opcode skips its continuation slot
//   a branch target is `slot + 1 + <jump operand>`
//
// A closure creation consumes one slot per captured upvalue, so its
// successor is `slot + 1 + <capture count>`.  The capture count is read
// back from the CAPTURE slots (opcode 81) that follow the closure opcode.

const MAX_LIFT_LINES = 20000;

// --- value rendering ---------------------------------------------------------

function luaString(s) {
  let out = '"';
  for (const ch of String(s)) {
    const c = ch.codePointAt(0);
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (c < 32 || c > 126) out += '\\' + c;
    else out += ch;
  }
  return out + '"';
}

function luaValue(v) {
  if (v === null || v === undefined) return 'nil';
  if (typeof v === 'string') return luaString(v);
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toPrecision(17);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (Array.isArray(v)) return '{' + v.map(luaValue).join(', ') + '}';
  if (typeof v === 'object') {
    const parts = [];
    for (const k of Object.keys(v)) parts.push('[' + luaString(k) + '] = ' + luaValue(v[k]));
    return '{' + parts.join(', ') + '}';
  }
  return 'nil';
}

// --- control-flow table -----------------------------------------------------
//
// 'fall'       the next instruction follows (pc unchanged)
// 'skip'       the arm advanced the pc by 1: the successor is slot + 2
// 'jump'       the arm advanced the pc by the branch operand
// 'cond'       the arm takes the branch or the slot + 2 path
// 'condFall'   the arm takes the branch or falls through
// 'ret'        the arm returns from the closure
// 'raise'      the arm raises
// 'capture'    the arm consumed N capture slots
// 'redispatch' the arm re-decodes the current slot

const FLOW = {
  0: 'fall', 1: 'fall', 2: 'cond', 3: 'jump', 4: 'fall', 5: 'cond', 6: 'skip',
  7: 'skip', 8: 'fall', 9: 'capture', 10: 'fall', 11: 'fall', 12: 'jump',
  13: 'fall', 14: 'jump', 15: 'jump', 16: 'fall', 17: 'condFall', 18: 'fall',
  19: 'cond', 20: 'fall', 21: 'cond', 22: 'fall', 23: 'skip', 24: 'ret',
  25: 'fall', 26: 'cond', 27: 'fall', 28: 'skip', 29: 'fall', 30: 'fall',
  31: 'skip', 32: 'fall', 33: 'fall', 34: 'fall', 35: 'fall', 36: 'redispatch',
  37: 'jump', 38: 'cond', 39: 'condFall', 40: 'fall', 41: 'capture', 42: 'cond',
  43: 'cond', 44: 'skip', 45: 'fall', 46: 'fall', 47: 'fall', 48: 'skip',
  49: 'fall', 50: 'fall', 51: 'raise', 52: 'fall', 53: 'fall', 54: 'fall',
  55: 'fall', 56: 'jumpC', 57: 'skip', 58: 'fall', 59: 'fall', 60: 'condFall',
  61: 'jump', 62: 'cond', 63: 'skip', 64: 'cond', 65: 'fall', 66: 'fall',
  67: 'skip', 68: 'cond', 69: 'fall', 70: 'condFall', 71: 'fall', 72: 'fall',
  73: 'skip', 74: 'fall', 75: 'fall', 76: 'fall', 77: 'fall', 78: 'fall',
  79: 'fall', 80: 'fall', 81: 'raise', 82: 'skip',
};

// --- conditional shapes -----------------------------------------------------
//
// Each entry returns the condition and says whether the BRANCH is the "then"
// arm or the "else" arm.

const COND = {
  2: (i, c) => ({ cond: `${c.reg(i.A)} <= ${c.packedReg(i)}`, branchIsThen: true }),
  5: (i, c) => ({ cond: `(${c.reg(i.A)} == nil) ~= ${c.flag(i)}`, branchIsThen: true }),
  17: (i, c) => ({
    cond:
      `(${c.reg(i.A + 1)} > 0 and ${c.reg(i.A + 2)} <= ${c.reg(i.A)}) or ` +
      `(${c.reg(i.A + 1)} <= 0 and ${c.reg(i.A)} <= ${c.reg(i.A + 2)})`,
    branchIsThen: true,
  }),
  19: (i, c) => ({ cond: `${c.reg(i.A + 3)} ~= nil`, branchIsThen: true }),
  21: (i, c) => ({ cond: `${c.reg(i.A)} < ${c.packedReg(i)}`, branchIsThen: true }),
  26: (i, c) => ({ cond: `${c.reg(i.A)} == ${c.packedReg(i)}`, branchIsThen: false }),
  38: (i, c) => ({ cond: `${c.reg(i.A)} <= ${c.packedReg(i)}`, branchIsThen: false }),
  39: (i, c) => ({
    cond:
      `not ((${c.reg(i.A + 1)} > 0 and ${c.reg(i.A + 2)} <= ${c.reg(i.A)}) or ` +
      `(${c.reg(i.A + 1)} <= 0 and ${c.reg(i.A)} <= ${c.reg(i.A + 2)}))`,
    branchIsThen: true,
  }),
  42: (i, c) => ({ cond: `${c.reg(i.A)} == ${c.packedReg(i)}`, branchIsThen: true }),
  43: (i, c) => ({
    cond: `(type(${c.reg(i.A)}) == "boolean" and ${c.reg(i.A)} == ${c.k(i)}) ~= ${c.flag(i)}`,
    branchIsThen: true,
  }),
  60: (i, c) => ({ cond: `not truthy(${c.reg(i.A)})`, branchIsThen: true }),
  62: (i, c) => ({ cond: `(${c.reg(i.A)} == ${c.k(i)}) ~= ${c.flag(i)}`, branchIsThen: true }),
  64: (i, c) => ({ cond: `${c.reg(i.A)} < ${c.packedReg(i)}`, branchIsThen: false }),
  68: (i, c) => ({ cond: `(${c.reg(i.A)} == ${c.k(i)}) ~= ${c.flag(i)}`, branchIsThen: true }),
  70: (i, c) => ({ cond: `truthy(${c.reg(i.A)})`, branchIsThen: true }),
};

// --- statement builders -----------------------------------------------------
//
// Each entry returns the pseudo-Lua text for one instruction.  `c` is the
// lifting context.

const STMT = {
  0: (i, c) => `${c.reg(i.B)}[${c.reg(i.C)}] = ${c.reg(i.A)}`,
  1: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} + ${c.k(i)}`,
  2: (i, c) => c.conditional(2, i),
  3: (i, c) =>
    `if type(${c.reg(i.A)}) ~= "function" then ` +
    `error("attempt to iterate over a " .. type(${c.reg(i.A)}) .. " value") end`,
  4: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)}[${c.reg(i.C)}]`,
  5: (i, c) => c.conditional(5, i),
  6: (i, c) => `${c.reg(i.A)} = new_array(${i.packed === null ? '?' : i.packed})`,
  7: (i, c) => {
    const name = c.luaValue(i.op1);
    const container = `(${c.global(name)})`;
    if (i.mode4 === 1) return `${c.reg(i.A)} = ${container}`;
    if (i.mode4 === 2) return `${c.reg(i.A)} = ${container}[${c.luaValue(i.op2)}]`;
    if (i.mode4 === 3)
      return `${c.reg(i.A)} = ${container}[${c.luaValue(i.op2)}][${c.luaValue(i.op3)}]`;
    return `-- mode4 = 0: the default option path leaves ${c.reg(i.A)} unchanged`;
  },
  8: (i, c) => `close_upvalues(${c.reg(i.A)})`,
  9: (i, c) => `${c.reg(i.A)} = closure(GLOBAL[${c.k(i)} + 1])`,
  10: (i, c) => `${c.reg(i.A)} = table.concat({${c.reg(i.B)}, ..., ${c.reg(i.C)}}, "")`,
  11: (i, c) => `${c.reg(i.A)} = -${c.reg(i.B)}`,
  12: (i, c) => `-- indirect jump through the descriptor counter`,
  13: () => `-- no operation`,
  14: (i, c) =>
    `-- generic-for setup: the iterator closure is built from the descriptor at ` +
    `L${i.slot + 1 + i.jump} (200 loop variables)`,
  15: (i, c) =>
    `if type(${c.reg(i.A)}) ~= "function" then ` +
    `error("attempt to iterate over a " .. type(${c.reg(i.A)}) .. " value") end`,
  16: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} - ${c.reg(i.C)}`,
  17: (i, c) =>
    `${c.reg(i.A + 2)} = ${c.reg(i.A + 2)} + ${c.reg(i.A + 1)}; ` + c.conditional(17, i),
  18: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} * ${c.reg(i.C)}`,
  19: (i, c) =>
    `${c.reg(i.A + 3)}, ... = ${c.reg(i.A)}(${c.reg(i.A + 1)}, ${c.reg(i.A + 2)}); ` +
    c.conditional(19, i),
  20: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} ^ ${c.k(i)}`,
  21: (i, c) => c.conditional(21, i),
  22: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} % ${c.k(i)}`,
  23: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)}[${c.k(i)}]`,
  24: (i, c) => {
    const count = i.B === null || i.B === undefined ? null : i.B - 1;
    if (count === null || count === -1) return `return ${c.reg(i.A)}, ... (to the top)`;
    return `return ${c.reg(i.A)}, ..., ${c.reg(i.A + count - 1)}`;
  },
  25: (i, c) => `${c.reg(i.A)} = ${c.k(i)} - ${c.reg(i.C)}`,
  26: (i, c) => c.conditional(26, i),
  27: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} ^ ${c.reg(i.C)}`,
  28: () => '-- no operation',
  29: (i, c) => {
    const argc = i.B === 0 ? null : i.B - 1;
    const args = argc === null ? '... (to the top)' : c.reg(i.A + 1) + ', ..., ' + c.reg(i.A + argc);
    return `${c.reg(i.A)}, ... = ${c.reg(i.A)}(${args})`;
  },
  30: () => '-- descriptor counter += 1',
  31: () => '-- wide no-operation: the arm only advances the program counter',
  32: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)}`,
  33: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} % ${c.reg(i.C)}`,
  34: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)}[${i.C + 1}]`,
  35: () => '-- no operation',
  36: () => '-- break hook: the arm re-decodes the current slot',
  37: (i, c) => `-- unconditional branch`,
  38: (i, c) => c.conditional(38, i),
  39: (i, c) =>
    `${c.reg(i.A)}, ${c.reg(i.A + 1)}, ${c.reg(i.A + 2)} = ` +
    `tonumber(${c.reg(i.A)}), tonumber(${c.reg(i.A + 1)}), tonumber(${c.reg(i.A + 2)}); ` +
    c.conditional(39, i),
  40: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} or (${c.reg(i.C)} or false)`,
  41: (i, c) => `${c.reg(i.A)} = closure(BLOCK_CLOSURES[${i.jump + 1}])`,
  42: (i, c) => c.conditional(42, i),
  43: (i, c) => c.conditional(43, i),
  44: (i, c) => `${c.reg(i.A)} = ${c.global(c.k(i))}`,
  45: (i, c) => `${c.reg(i.A)} = ${i.jump}`,
  46: (i, c) => `${c.reg(i.A)} = { ... } -- table literal from ${c.k(i)}`,
  47: (i, c) => `${c.reg(i.A)} = ${c.k(i)} / ${c.reg(i.C)}`,
  48: (i, c) => `ENV[${c.k(i)}] = ${c.reg(i.A)}`,
  49: (i, c) => `${c.reg(i.A)} = truthy(${c.reg(i.B)}) and (${c.k(i)} or false) or ${c.reg(i.B)}`,
  50: (i, c) => `${c.reg(i.A)} = upvalue[${i.B + 1}]`,
  51: () => '-- ERROR: the interpreter has no arm for opcode 51 (it raises)',
  52: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} * ${c.k(i)}`,
  53: (i, c) => `${c.reg(i.A)} = truthy(${c.reg(i.B)}) and (${c.reg(i.C)} or false) or ${c.reg(i.B)}`,
  54: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)}`,
  55: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} + ${c.reg(i.C)}`,
  56: (i, c) => `${c.reg(i.A)} = (${i.B} == 1)`,
  57: (i, c) => {
    const count = i.C === null || i.C === undefined ? null : i.C - 1;
    const range = count === null || count === -1
      ? `${c.reg(i.B)}, ... (to the top)`
      : `${c.reg(i.B)}, ..., ${c.reg(i.B + count - 1)}`;
    return `${c.reg(i.A)}[${i.packed === null ? '?' : i.packed}] = { ${range} }`;
  },
  58: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} or (${c.k(i)} or false)`,
  59: (i, c) => `${c.reg(i.B)}[${i.C + 1}] = ${c.reg(i.A)}`,
  60: (i, c) => c.conditional(60, i),
  61: () => '-- interrupt hook, then the branch',
  62: (i, c) => c.conditional(62, i),
  63: (i, c) => `${c.reg(i.B)}[${c.k(i)}] = ${c.reg(i.A)}`,
  64: (i, c) => c.conditional(64, i),
  65: (i, c) => `${c.reg(i.A)} = not truthy(${c.reg(i.B)})`,
  66: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)}`,
  67: (i, c) =>
    `${c.reg(i.A)} = ${c.reg(i.B)}[${c.k(i)}] -- the fast-call path replaces this and advances by 2`,
  68: (i, c) => c.conditional(68, i),
  69: (i, c) => `upvalue[${i.B + 1}] = ${c.reg(i.A)}`,
  70: (i, c) => c.conditional(70, i),
  71: (i, c) => {
    const count = i.B === null || i.B === undefined ? null : i.B - 1;
    if (count === null || count === -1) return `${c.reg(i.A)}, ... = varargs (all)`;
    if (count === 1) return `${c.reg(i.A)} = varargs[1]`;
    return `${c.reg(i.A)}, ..., ${c.reg(i.A + count - 1)} = varargs[1 .. ${count}]`;
  },
  72: () => '-- no operation',
  73: (i, c) => `${c.reg(i.A)} = ${c.k(i)}`,
  74: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} - ${c.k(i)}`,
  75: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} / ${c.reg(i.C)}`,
  76: (i, c) => `${c.reg(i.A)} = ${c.k(i)}`,
  77: (i, c) => `${c.reg(i.A)} = #${c.reg(i.B)}`,
  78: (i, c) => `${c.reg(i.A)} = nil`,
  79: (i, c) => `${c.reg(i.A)} = ${c.reg(i.B)} / ${c.k(i)}`,
  80: () => '-- no operation',
  81: (i, c) => {
    // A capture descriptor: A is the kind, B the index.
    //   0  the captured value is a register of the enclosing frame
    //   1  the captured value is an OPEN upvalue of the enclosing frame
    //   2  the captured value is a PARENT upvalue, index B + 1
    const kind = i.A;
    if (kind === 0) return `-- CAPTURE: register ${c.reg(i.B)}`;
    if (kind === 1) return `-- CAPTURE: open upvalue ${i.B}`;
    if (kind === 2) return `-- CAPTURE: parent upvalue ${i.B + 1}`;
    return `-- CAPTURE: kind ${kind} index ${i.B}`;
  },
  82: () => '-- no operation',
};

// --- the lifting context ----------------------------------------------------

function makeContext(block) {
  const indexBySlot = new Map();
  block.instructions.forEach((ins, index) => indexBySlot.set(ins.slot, index));

  // The CAPTURE slots (opcode 81) that belong to a closure creation.
  const captureSlots = new Set();
  const captureOwner = new Map();
  for (let i = 0; i < block.instructions.length; i++) {
    const ins = block.instructions[i];
    if (ins.op !== 9 && ins.op !== 41) continue;
    let j = i + 1;
    while (j < block.instructions.length && block.instructions[j].op === 81) {
      captureSlots.add(block.instructions[j].slot);
      captureOwner.set(block.instructions[j].slot, ins.slot);
      j++;
    }
  }

  const c = {
    block,
    indexBySlot,
    captureSlots,
    captureOwner,
    label: (slot) => 'L' + slot,
    reg: (n) => 'r' + n,
    k: (i) => luaValue(i.K),
    flag: (i) => (i.flag ? 'true' : 'false'),
    packedReg: (i) => 'r' + i.packed,
    global: (name) => `G[${name}] or ENV[${name}]`,
    luaValue,
    // The full conditional for a branch opcode: the condition text comes
    // from COND, the targets come from the measured pc arithmetic.
    conditional: (op, i) => {
      const shape = COND[op](i, c);
      const branch = c.label(i.slot + 1 + i.jump);
      const skip = c.label(i.slot + 2);
      if (FLOW[op] === 'condFall') {
        return shape.branchIsThen
          ? `if ${shape.cond} then goto ${branch} end`
          : `if not (${shape.cond}) then goto ${branch} end`;
      }
      return shape.branchIsThen
        ? `if ${shape.cond} then goto ${branch} else goto ${skip} end`
        : `if ${shape.cond} then goto ${skip} else goto ${branch} end`;
    },
    captures: (ins) => {
      const out = [];
      let j = indexBySlot.get(ins.slot) + 1;
      while (j !== undefined && j < block.instructions.length) {
        const next = block.instructions[j];
        if (next.op !== 81) break;
        out.push(next);
        j++;
      }
      return out;
    },
  };
  return c;
}

// --- the lifter -------------------------------------------------------------

// The control-flow text that follows the statement.
function flowText(ins, c) {
  const flow = FLOW[ins.op];
  switch (flow) {
    case 'fall':
      return '';
    case 'skip':
      return 'goto ' + c.label(ins.slot + 2);
    case 'jump':
      return 'goto ' + c.label(ins.slot + 1 + ins.jump);
    case 'jumpC':
      return 'goto ' + c.label(ins.slot + 1 + ins.C);
    case 'cond':
    case 'condFall':
      // The conditional itself is rendered by the statement template.
      return '';
    case 'capture': {
      const n = c.captures(ins).length;
      return 'goto ' + c.label(ins.slot + 1 + n);
    }
    case 'redispatch':
      return 'goto ' + c.label(ins.slot);
    case 'ret':
    case 'raise':
      return '';
    default:
      return '';
  }
}

// Lifts one instruction into a single non-empty pseudo-Lua line.
function liftInstruction(ins, ctx) {
  const c = ctx || makeContext({ instructions: [ins] });
  const build = STMT[ins.op];
  let stmt = null;
  if (build) {
    try {
      stmt = build(ins, c);
    } catch {
      stmt = null;
    }
  }
  if (typeof stmt !== 'string' || stmt.length === 0) stmt = rawLift(ins);

  const flow = flowText(ins, c);
  const body = flow ? `${stmt}; ${flow}` : stmt;
  return `${c.label(ins.slot)}: ${body}`;
}

// The raw fallback keeps the report complete for an opcode the lifter does
// not know yet.
function rawLift(ins) {
  const parts = [];
  if (ins.A !== null && ins.A !== undefined) parts.push('A=r' + ins.A);
  if (ins.B !== null && ins.B !== undefined) parts.push('B=r' + ins.B);
  if (ins.C !== null && ins.C !== undefined) parts.push('C=r' + ins.C);
  if (ins.jump !== null && ins.jump !== undefined) parts.push('jump=' + ins.jump);
  if (ins.imm !== null && ins.imm !== undefined) parts.push('imm=' + ins.imm);
  if (ins.packed !== null && ins.packed !== undefined)
    parts.push('packed=0x' + (ins.packed >>> 0).toString(16));
  if (ins.K !== null && ins.K !== undefined) parts.push('K=' + luaValue(ins.K));
  return `-- op ${ins.op} ${ins.name}: ${parts.join(' ')}`;
}

// Lifts a whole block into pseudo-Lua lines.
function liftBlock(block) {
  const ctx = makeContext(block);
  const lines = [];
  for (const ins of block.instructions) {
    if (lines.length >= MAX_LIFT_LINES) break;
    lines.push(liftInstruction(ins, ctx));
  }
  return lines;
}

// Lifts every block.  Returns { blocks: [{number, lines}], lines, stats }.
function liftAll(ir) {
  const blocks = [];
  let instructions = 0;
  let raw = 0;
  let captures = 0;
  const total = ir.blocks.reduce((n, b) => n + b.instructions.length, 0);

  for (const b of ir.blocks) {
    const lines = liftBlock(b);
    for (const ins of b.instructions) {
      if (!STMT[ins.op]) raw++;
      if (ins.op === 81) captures++;
    }
    instructions += lines.length;
    blocks.push({ number: b.number, lines });
  }

  return {
    blocks,
    lines: blocks.map((b) => b.lines),
    stats: {
      blocks: blocks.length,
      instructions,
      raw,
      captureSlots: captures,
      expected: total,
    },
  };
}

module.exports = {
  liftInstruction,
  liftBlock,
  liftAll,
  luaValue,
  luaString,
  STMT,
  FLOW,
  COND,
  hasTemplate: (op) => Object.prototype.hasOwnProperty.call(STMT, op),
};
