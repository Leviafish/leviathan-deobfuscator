'use strict';
// Bytecode VM — compiler: Lua/Luau AST -> stack machine bytecode.
//
// The whole point of this tier: the program must never exist as source text at
// runtime. The current program-VM tier decrypts the program and hands it to
// loadstring, which means any runtime dumper that hooks loadstring captures the
// plaintext program. The bytecode tier compiles the program ahead of time and
// interprets it, so there is nothing to hook and nothing to dump.
//
// Design:
//   * stack machine, values live on a per-frame value stack
//   * locals live in frame slots; locals captured by an inner function become
//     cells ({v = value}) so closures share them
//   * upvalues are cells too, resolved at closure creation time
//   * the constant pool holds numbers/strings/booleans per proto
//
// Anything the compiler does not understand raises VmCompileError — the caller
// then falls back to the loadstring tier, so an unsupported construct can never
// break a user's script.

const { OP } = require('./opcodes');

class VmCompileError extends Error {
  constructor(msg) {
    super(msg);
    this.name = 'VmCompileError';
  }
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function constIndex(st, value) {
  const key = typeof value + ':' + String(value);
  let idx = st.constMap.get(key);
  if (idx === undefined) {
    idx = st.consts.length;
    st.consts.push(value);
    st.constMap.set(key, idx);
  }
  return idx;
}

function emit(st, op, a, b, c) {
  st.code.push(op, a | 0, b | 0, c | 0);
  return st.code.length / 4 - 1; // instruction index
}

function emitJump(st, op) {
  const at = emit(st, op, 0, 0, 0);
  return at;
}

function patch(st, at, target) {
  st.code[at * 4 + 1] = target | 0;
}

// patch the second operand (used by ops whose first operand is an index)
function patchB(st, at, target) {
  st.code[at * 4 + 2] = target | 0;
}

// ---------------------------------------------------------------------------
// scopes / name resolution
// ---------------------------------------------------------------------------

function pushScope(st) {
  st.scopes.push(new Map());
  const parent = st.scopeIds[st.scopeIds.length - 1];
  const id = st.nextScopeId++;
  st.scopeParent.set(id, parent);
  st.scopeIds.push(id);
}

function popScope(st) {
  st.scopes.pop();
  st.scopeIds.pop();
}

// Is `targetId` the same as, or an ancestor of, `fromId`?
function scopeReaches(st, fromId, targetId) {
  let cur = fromId;
  while (cur !== undefined) {
    if (cur === targetId) return true;
    cur = st.scopeParent.get(cur);
  }
  return false;
}

// Record a label at the current instruction position.
function emitLabel(st, name) {
  if (st.labels.has(name)) throw new VmCompileError('duplicate label: ' + name);
  st.labels.set(name, { index: st.code.length / 4, scopeId: st.scopeIds[st.scopeIds.length - 1] });
}

function declareLocal(st, name) {
  const slot = st.nextSlot++;
  st.scopes[st.scopes.length - 1].set(name, { slot });
  return slot;
}

function findLocal(st, name) {
  for (let i = st.scopes.length - 1; i >= 0; i--) {
    const hit = st.scopes[i].get(name);
    if (hit) return hit;
  }
  return null;
}

function addUpval(st, desc) {
  st.upvals.push(desc);
  return st.upvals.length - 1;
}

// Capture `name` from an enclosing function into `st` as an upvalue.
// Returns the upvalue index inside `st`, or -1 when the name does not exist.
function captureUpval(st, name) {
  const p = st.parent;
  if (!p) return -1;
  const loc = findLocal(p, name);
  if (loc) {
    p.captured.add(loc.slot);
    const idx = addUpval(st, { parentLocal: true, index: loc.slot });
    st.upvalMap.set(name, { index: idx });
    return idx;
  }
  const pu = p.upvalMap.get(name);
  if (pu) {
    const idx = addUpval(st, { parentLocal: false, index: pu.index });
    st.upvalMap.set(name, { index: idx });
    return idx;
  }
  const deeper = captureUpval(p, name);
  if (deeper >= 0) {
    // `deeper` is the index inside p's upvalue list; the child links to it
    const idx = addUpval(st, { parentLocal: false, index: deeper });
    st.upvalMap.set(name, { index: idx });
    return idx;
  }
  return -1;
}

// kind: 'local' | 'upval' | 'global'
function resolveName(st, name) {
  const loc = findLocal(st, name);
  if (loc) return { kind: 'local', slot: loc.slot };
  const up = st.upvalMap.get(name);
  if (up) return { kind: 'upval', index: up.index };
  if (st.parent) {
    const idx = captureUpval(st, name);
    if (idx >= 0) return { kind: 'upval', index: idx };
  }
  st.globals.add(name);
  return { kind: 'global', name };
}

// ---------------------------------------------------------------------------
// expression compilation
// ---------------------------------------------------------------------------

// `multi` = the expression is allowed to produce several values (call / vararg).
function compileExpr(st, node, multi) {
  if (!node) throw new VmCompileError('missing expression');
  switch (node.type) {
    case 'NumericLiteral':
      emit(st, OP.PUSH_CONST, constIndex(st, node.value));
      st.sp += 1;
      return 1;
    case 'StringLiteral':
      emit(st, OP.PUSH_CONST, constIndex(st, node.value));
      st.sp += 1;
      return 1;
    case 'BooleanLiteral':
      emit(st, node.value ? OP.PUSH_TRUE : OP.PUSH_FALSE);
      st.sp += 1;
      return 1;
    case 'NilLiteral':
      emit(st, OP.PUSH_NIL);
      st.sp += 1;
      return 1;
    case 'VarargLiteral': {
      if (!st.isVararg) throw new VmCompileError('vararg outside a vararg function');
      emit(st, OP.VARARG, multi ? -1 : 1);
      st.sp += 1;
      return 1;
    }
    case 'ParenExpression':
      // parentheses truncate a multi-value expression to one value
      compileExpr(st, node.expression, false);
      return 1;
    case 'IfExpression': {
      // Luau if-expression: `if cond then a else b` — a runtime expression,
      // compiled to the same branch shape as an if-statement.
      compileExpr(st, node.condition, false);
      const jElse = emitJump(st, OP.JMP_FALSE);
      st.sp -= 1;
      compileExpr(st, node.consequent, false);
      const jEnd = emitJump(st, OP.JMP);
      patch(st, jElse, st.code.length / 4);
      if (node.alternate) {
        compileExpr(st, node.alternate, false);
      } else {
        // the `else` branch is optional in Luau — it yields nil
        emit(st, OP.PUSH_NIL);
        st.sp += 1;
      }
      patch(st, jEnd, st.code.length / 4);
      return 1;
    }
    case 'Identifier': {
      const r = resolveName(st, node.name);
      if (r.kind === 'local') {
        emit(st, OP.LOAD_LOCAL, r.slot);
        st.sp += 1;
      } else if (r.kind === 'upval') {
        emit(st, OP.LOAD_UPVAL, r.index);
        st.sp += 1;
      } else {
        emit(st, OP.LOAD_GLOBAL, constIndex(st, node.name));
        st.sp += 1;
      }
      return 1;
    }
    case 'UnaryExpression':
      compileUnary(st, node);
      return 1;
    case 'BinaryExpression':
      compileBinary(st, node);
      return 1;
    case 'LogicalExpression':
      compileLogical(st, node);
      return 1;
    case 'IndexExpression': {
      compileExpr(st, node.base, false);
      compileExpr(st, node.index, false);
      emit(st, OP.GET_INDEX);
      st.sp -= 1;
      return 1;
    }
    case 'MemberExpression': {
      if (node.indexer === ':') throw new VmCompileError('method expression outside a call');
      compileExpr(st, node.base, false);
      emit(st, OP.PUSH_CONST, constIndex(st, node.identifier));
      st.sp += 1;
      emit(st, OP.GET_FIELD);
      st.sp -= 1;
      return 1;
    }
    case 'FunctionExpression':
      compileFunctionValue(st, node);
      st.sp += 1;
      return 1;
    case 'TableConstructorExpression':
      compileTable(st, node);
      return 1;
    case 'CallExpression':
      compileCall(st, node, multi);
      return 1;
    case 'StringCallExpression': {
      // f"str"
      compileExpr(st, node.base, false);
      compileExpr(st, node.argument, false);
      emit(st, OP.CALL, 1, multi ? -1 : 1);
      st.sp -= 2;
      st.sp += 1;
      return 1;
    }
    case 'TableCallExpression': {
      // f{...}
      compileExpr(st, node.base, false);
      compileExpr(st, node.arguments[0], false);
      emit(st, OP.CALL, 1, multi ? -1 : 1);
      st.sp -= 2;
      st.sp += 1;
      return 1;
    }
    default:
      throw new VmCompileError('unsupported expression: ' + node.type);
  }
}

function compileUnary(st, node) {
  const op = node.operator;
  if (op === 'not') {
    compileExpr(st, node.operand, false);
    emit(st, OP.NOT);
    return;
  }
  if (op === '-') {
    compileExpr(st, node.operand, false);
    emit(st, OP.UNM);
    return;
  }
  if (op === '#') {
    compileExpr(st, node.operand, false);
    emit(st, OP.LEN);
    return;
  }
  if (op === '~') {
    compileExpr(st, node.operand, false);
    emit(st, OP.BITNOT);
    return;
  }
  throw new VmCompileError('unsupported unary operator: ' + op);
}

const ARITH_OPS = {
  '+': OP.ADD,
  '-': OP.SUB,
  '*': OP.MUL,
  '/': OP.DIV,
  '//': OP.IDIV,
  '%': OP.MOD,
  '^': OP.POW,
  '..': OP.CONCAT,
};

const CMP_OPS = {
  '==': OP.EQ,
  '~=': OP.NE,
  '<': OP.LT,
  '<=': OP.LE,
  '>': OP.GT,
  '>=': OP.GE,
  '<=>': OP.CMP,  -- three-way comparison
};

const BIT_OPS = {
  '&': OP.BAND,
  '|': OP.BOR,
  '~': OP.BXOR,
  '<<': OP.SHL,
  '>>': OP.SHR,
  '^': OP.BXOR,  -- alias for ~
};

const STR_OPS = {
  '..': OP.CONCAT,
  '#': OP.LEN,
};

function compileBinary(st, node) {
  const op = node.operator;
  if (op === '..') {
    compileExpr(st, node.left, false);
    compileExpr(st, node.right, false);
    emit(st, OP.CONCAT, 2);
    st.sp -= 1;
    return;
  }
  if (ARITH_OPS[op]) {
    compileExpr(st, node.left, false);
    compileExpr(st, node.right, false);
    emit(st, ARITH_OPS[op]);
    st.sp -= 1;
    return;
  }
  if (CMP_OPS[op]) {
    compileExpr(st, node.left, false);
    compileExpr(st, node.right, false);
    emit(st, CMP_OPS[op]);
    st.sp -= 1;
    return;
  }
  if (BIT_OPS[op]) {
    compileExpr(st, node.left, false);
    compileExpr(st, node.right, false);
    emit(st, BIT_OPS[op]);
    st.sp -= 1;
    return;
  }
  throw new VmCompileError('unsupported binary operator: ' + op);
}

function compileLogical(st, node) {
  const op = node.operator;
  if (op !== 'and' && op !== 'or') throw new VmCompileError('unsupported logical operator: ' + op);
  compileExpr(st, node.left, false);
  emit(st, OP.DUP);
  st.sp += 1;
  const j = emitJump(st, op === 'and' ? OP.JMP_FALSE : OP.JMP_TRUE);
  st.sp -= 1; // the jump consumes the duplicated value
  emit(st, OP.POP, 1);
  st.sp -= 1;
  compileExpr(st, node.right, false);
  patch(st, j, st.code.length / 4);
}

function compileTable(st, node) {
  const fields = node.fields || [];
  const positional = fields.filter((f) => f.type === 'Value');
  const keyed = fields.filter((f) => f.type === 'KeyValue');
  const lastField = fields[fields.length - 1];
  // only the very last field may expand to several values (Lua rule)
  const multiLast = !!(lastField && lastField.type === 'Value' && isMultiExpr(lastField.value));

  emit(st, OP.NEW_TABLE, positional.length, keyed.length);
  st.sp += 1;
  const tablePos = st.sp; // runtime stack index of the table

  // Every field value is evaluated in source order and parked in a temp. The
  // table is built afterwards, so the evaluation order of the original source
  // is preserved exactly.
  const info = new Map();
  for (const f of fields) {
    if (f.type === 'Value') {
      if (multiLast && f === lastField) { info.set(f, { multi: true }); continue; }
      const tmp = st.proto.nt++;
      compileExpr(st, f.value, false);
      emit(st, OP.STORE_TEMP, tmp);
      st.sp -= 1;
      info.set(f, { tmp });
    } else if (f.type === 'KeyValue') {
      const valueTmp = st.proto.nt++;
      compileExpr(st, f.value, false);
      emit(st, OP.STORE_TEMP, valueTmp);
      st.sp -= 1;
      let keyTmp = -1;
      let keyConst = -1;
      if (f.computed) {
        keyTmp = st.proto.nt++;
        compileExpr(st, f.key, false);
        emit(st, OP.STORE_TEMP, keyTmp);
        st.sp -= 1;
      } else {
        keyConst = constIndex(st, f.key.name !== undefined ? f.key.name : String(f.key.value));
      }
      info.set(f, { valueTmp, keyTmp, keyConst });
    } else {
      throw new VmCompileError('unsupported table field: ' + f.type);
    }
  }

  // array part: the values are pushed back in order, then SET_LIST stores them
  let arrayCount = 0;
  for (const f of positional) {
    if (multiLast && f === lastField) continue;
    const e = info.get(f);
    emit(st, OP.LOAD_TEMP, e.tmp);
    st.sp += 1;
    arrayCount++;
  }
  if (multiLast) {
    compileExpr(st, lastField.value, true);
    emit(st, OP.SET_LIST, 1, -1, tablePos); // every value above the table
    st.sp = tablePos;
  } else if (arrayCount > 0) {
    emit(st, OP.SET_LIST, 1, arrayCount, tablePos);
    st.sp -= arrayCount;
  }

  // keyed part
  for (const f of keyed) {
    const e = info.get(f);
    emit(st, OP.LOAD_TEMP, e.valueTmp);
    st.sp += 1;
    if (e.keyConst >= 0) {
      emit(st, OP.SET_HASH, e.keyConst);
      st.sp -= 1;
    } else {
      emit(st, OP.LOAD_TEMP, e.keyTmp);
      st.sp += 1;
      emit(st, OP.SET_TBLIDX);
      st.sp -= 2;
    }
  }
}

// can this expression produce more than one value?
function isMultiExpr(node) {
  if (!node) return false;
  if (node.type === 'VarargLiteral') return true;
  if (node.type === 'CallExpression') return true;
  return false;
}

// ---------------------------------------------------------------------------
// calls
// ---------------------------------------------------------------------------

// Compile the argument list of a call. Lua expands the LAST argument when it
// is a call or `...` — the arg count is then only known at runtime, so the
// CALL op gets a negative count and reads it from the multi-value counter.
function compileArgs(st, node) {
  const args = node.arguments || [];
  const n = args.length;
  let multi = false;
  for (let i = 0; i < n; i++) {
    const last = i === n - 1;
    const expand = last && isMultiExpr(args[i]);
    if (expand) multi = true;
    compileExpr(st, args[i], expand);
  }
  return { fixed: multi ? n - 1 : n, multi: multi };
}

function compileCall(st, node, multi) {
  const base = node.base;
  if (base && base.type === 'MemberExpression' && base.indexer === ':') {
    // obj:m(args)
    compileExpr(st, base.base, false);
    emit(st, OP.PUSH_CONST, constIndex(st, base.identifier));
    st.sp += 1;
    const ai = compileArgs(st, node);
    emit(st, OP.CALL_METHOD, ai.multi ? -1 : ai.fixed, multi ? -1 : 1, ai.fixed);
    // the object, the method name and the arguments are consumed
    st.sp -= 2 + ai.fixed + (ai.multi ? 1 : 0);
    st.sp += 1; // one result (the multi case is normalised by ADJUST)
    return;
  }
  compileExpr(st, base, false);
  const ai = compileArgs(st, node);
  emit(st, OP.CALL, ai.multi ? -1 : ai.fixed, multi ? -1 : 1, ai.fixed);
  st.sp -= 1 + ai.fixed + (ai.multi ? 1 : 0);
  st.sp += 1;
}

// ---------------------------------------------------------------------------
// functions
// ---------------------------------------------------------------------------

function compileFunctionValue(st, node) {
  const child = compileFunction(node.body, st, node.params || [], !!node.isVararg, st.globals);
  const idx = st.protos.length;
  st.protos.push(child.proto);
  emit(st, OP.CLOSURE, idx);
}

function compileFunction(body, parent, params, isVararg, globals) {
  const st = {
    parent,
    protos: parent ? parent.protos : [],
    globals: globals || (parent ? parent.globals : new Set()),
    scopes: [new Map()],
    scopeIds: [0],
    scopeParent: new Map([[0, undefined]]),
    nextScopeId: 1,
    nextLabelId: 0,
    labels: new Map(),
    gotos: [],
    continues: [],
    nextSlot: 1,
    upvals: [],
    upvalMap: new Map(),
    consts: [],
    constMap: new Map(),
    code: [],
    captured: new Set(),
    sp: 0,
    nextCtrl: 0,
    isVararg: !!isVararg,
    breaks: [],
  };
  // parameters occupy the first slots
  const names = params || [];
  for (const p of names) declareLocal(st, p);
  const proto = {
    params: names.length,
    isVararg: !!isVararg,
    nslots: 0,
    nt: 0,
    upvals: [],
    cells: [],
    code: [],
    consts: [],
    labels: {},
    nctrl: 0,
  };
  st.proto = proto;
  compileStatements(st, body || []);
  emitReturn(st);
  if (st.sp !== 0) throw new VmCompileError('unbalanced stack in function body');
  // resolve the gotos: every jump must land on a visible label
  const labelTable = {};
  for (const [name, info] of st.labels) labelTable[name] = info.index;
  for (const g of st.gotos) {
    const target = st.labels.get(g.name);
    if (!target) throw new VmCompileError('unknown label: ' + g.name);
    if (!scopeReaches(st, g.scopeId, target.scopeId)) {
      throw new VmCompileError('goto into a block that is not visible: ' + g.name);
    }
  }
  proto.labels = labelTable;
  // captured locals live in cells so closures share them
  if (st.captured.size) {
    const cap = st.captured;
    for (let i = 0; i < st.code.length; i += 4) {
      const op = st.code[i];
      if (op === OP.LOAD_LOCAL && cap.has(st.code[i + 1])) st.code[i] = OP.LOAD_CELL;
      else if (op === OP.STORE_LOCAL && cap.has(st.code[i + 1])) st.code[i] = OP.STORE_CELL;
    }
  }
  proto.cells = Array.from(st.captured).sort((a, b) => a - b);
  proto.nslots = st.nextSlot - 1;
  proto.nctrl = st.nextCtrl;
  proto.upvals = st.upvals;
  proto.code = st.code;
  proto.consts = st.consts;
  return st;
}

// ---------------------------------------------------------------------------
// statements
// ---------------------------------------------------------------------------

function compileStatements(st, body) {
  for (const s of body || []) compileStatement(st, s);
}

// Every function ends with an explicit return (the interpreter has no implicit
// end-of-code halt).
function emitReturn(st) {
  const n = st.code.length;
  if (n >= 4 && st.code[n - 4] === OP.RETURN) return;
  emit(st, OP.RETURN, 0);
  st.sp = 0;
}

function compileStatement(st, node) {
  switch (node.type) {
    case 'LocalStatement': return compileLocal(st, node);
    case 'LocalFunctionDeclaration': return compileLocalFunction(st, node);
    case 'AssignmentStatement': return compileAssignment(st, node);
    case 'FunctionDeclaration': return compileFunctionDecl(st, node);
    case 'ExpressionStatement': {
      compileExpr(st, node.expression, false);
      emit(st, OP.POP, 1);
      st.sp -= 1;
      return;
    }
    case 'IfStatement': return compileIf(st, node);
    case 'WhileStatement': return compileWhile(st, node);
    case 'RepeatStatement': return compileRepeat(st, node);
    case 'DoStatement': {
      pushScope(st);
      compileStatements(st, node.body);
      popScope(st);
      return;
    }
    case 'ForNumericStatement': return compileForNumeric(st, node);
    case 'ForGenericStatement': return compileForGeneric(st, node);
    case 'ReturnStatement': return compileReturn(st, node);
    case 'BreakStatement': {
      const j = emitJump(st, OP.JMP);
      if (!st.breaks.length) throw new VmCompileError('break outside a loop');
      st.breaks[st.breaks.length - 1].push(j);
      return;
    }
    case 'LabelStatement': {
      emitLabel(st, node.label);
      return;
    }
    case 'GotoStatement': {
      const at = emit(st, OP.GOTO, constIndex(st, node.label));
      st.gotos.push({ at, name: node.label, scopeId: st.scopeIds[st.scopeIds.length - 1] });
      return;
    }
    case 'ContinueStatement': {
      if (!st.continues.length) throw new VmCompileError('continue outside a loop');
      const name = st.continues[st.continues.length - 1];
      const at = emit(st, OP.GOTO, constIndex(st, name));
      st.gotos.push({ at, name, scopeId: st.scopeIds[st.scopeIds.length - 1] });
      return;
    }
    default:
      throw new VmCompileError('unsupported statement: ' + node.type);
  }
}

function compileLocal(st, node) {
  const names = node.names || [];
  const inits = node.init || [];
  const h = st.sp;
  // the initialisers are evaluated BEFORE the locals exist (so `local a = a`
  // refers to an outer `a`)
  if (inits.length) compileExprList(st, inits, true);
  const count = names.length;
  emit(st, OP.ADJUST, count, h);
  const first = st.nextSlot;
  for (const n of names) declareLocal(st, n);
  emit(st, OP.STORE_LOCALS, first, count);
  st.sp = h;
}

function compileLocalFunction(st, node) {
  // the name is in scope inside its own body (recursion) -> declare first
  const slot = declareLocal(st, node.identifier);
  const child = compileFunction(node.body, st, node.params || [], !!node.isVararg, st.globals);
  const idx = st.protos.length;
  st.protos.push(child.proto);
  emit(st, OP.CLOSURE, idx);
  st.sp += 1;
  emit(st, OP.STORE_LOCAL, slot);
  st.sp -= 1;
}

function compileAssignment(st, node) {
  const targets = node.targets || [];
  const inits = node.init || [];
  if (!targets.length) return;
  // compound assignment: x += v  ->  x = x + v
  if (node.compound) {
    compileCompoundAssignment(st, targets[0], node.compound, inits);
    return;
  }
  // phase 1: evaluate the prefixes of indexed targets into temps
  const tempInfo = new Map();
  for (const t of targets) {
    if (t.type === 'IndexExpression') {
      const baseTmp = st.proto.nt++;
      compileExpr(st, t.base, false);
      emit(st, OP.STORE_TEMP, baseTmp);
      st.sp -= 1;
      const keyTmp = st.proto.nt++;
      compileExpr(st, t.index, false);
      emit(st, OP.STORE_TEMP, keyTmp);
      st.sp -= 1;
      tempInfo.set(t, { baseTmp, keyTmp });
    } else if (t.type === 'MemberExpression') {
      const baseTmp = st.proto.nt++;
      compileExpr(st, t.base, false);
      emit(st, OP.STORE_TEMP, baseTmp);
      st.sp -= 1;
      tempInfo.set(t, { baseTmp });
    }
  }
  // phase 2: the right hand side
  const h = st.sp;
  if (inits.length) compileExprList(st, inits, true);
  // phase 3: normalise to the number of targets.
  // A single known-single-valued expression needs no normalisation — the
  // stack already holds exactly one value. The ADJUST was pure overhead:
  // one extra instruction per assignment, in the middle of a hot loop.
  const needAdjust = !(targets.length === 1 && inits.length === 1 && isSingleValued(inits[0]));
  if (needAdjust) emit(st, OP.ADJUST, targets.length, h);
  // phase 4: assign from the last target backwards (Lua semantics)
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    if (t.type === 'Identifier') {
      const r = resolveName(st, t.name);
      if (r.kind === 'local') emit(st, OP.STORE_LOCAL, r.slot);
      else if (r.kind === 'upval') emit(st, OP.STORE_UPVAL, r.index);
      else emit(st, OP.STORE_GLOBAL, constIndex(st, t.name));
      st.sp -= 1;
    } else if (t.type === 'IndexExpression') {
      const info = tempInfo.get(t);
      emit(st, OP.SET_INDEX, info.baseTmp, info.keyTmp);
      st.sp -= 1;
    } else if (t.type === 'MemberExpression') {
      const info = tempInfo.get(t);
      emit(st, OP.SET_FIELD, info.baseTmp, constIndex(st, t.identifier));
      st.sp -= 1;
    } else {
      throw new VmCompileError('unsupported assignment target: ' + t.type);
    }
  }
  st.sp = h;
}

function buildPathExpr(path, upto) {
  let e = { type: 'Identifier', name: path[0] };
  for (let i = 1; i < upto; i++) {
    e = { type: 'MemberExpression', indexer: '.', identifier: path[i], base: e };
  }
  return e;
}

// x += v is compiled as: read x, evaluate v, apply the operator, store back.
function compileCompoundAssignment(st, target, op, inits) {
  const opCode = ARITH_OPS[op];
  if (!opCode) throw new VmCompileError('unsupported compound operator: ' + op);
  let baseTmp = -1;
  let keyTmp = -1;
  if (target.type === 'IndexExpression') {
    baseTmp = st.proto.nt++;
    compileExpr(st, target.base, false);
    emit(st, OP.STORE_TEMP, baseTmp);
    st.sp -= 1;
    keyTmp = st.proto.nt++;
    compileExpr(st, target.index, false);
    emit(st, OP.STORE_TEMP, keyTmp);
    st.sp -= 1;
    // read the current value
    emit(st, OP.LOAD_TEMP, baseTmp);
    st.sp += 1;
    emit(st, OP.LOAD_TEMP, keyTmp);
    st.sp += 1;
    emit(st, OP.GET_INDEX);
    st.sp -= 1;
  } else if (target.type === 'MemberExpression') {
    baseTmp = st.proto.nt++;
    compileExpr(st, target.base, false);
    emit(st, OP.STORE_TEMP, baseTmp);
    st.sp -= 1;
    emit(st, OP.LOAD_TEMP, baseTmp);
    st.sp += 1;
    emit(st, OP.PUSH_CONST, constIndex(st, target.identifier));
    st.sp += 1;
    emit(st, OP.GET_FIELD);
    st.sp -= 1;
  } else if (target.type === 'Identifier') {
    const r = resolveName(st, target.name);
    if (r.kind === 'local') emit(st, OP.LOAD_LOCAL, r.slot);
    else if (r.kind === 'upval') emit(st, OP.LOAD_UPVAL, r.index);
    else emit(st, OP.LOAD_GLOBAL, constIndex(st, target.name));
    st.sp += 1;
  } else {
    throw new VmCompileError('unsupported compound target: ' + target.type);
  }
  // the right hand side
  compileExprList(st, inits || [], false);
  emit(st, opCode);
  st.sp -= 1;
  // store it back
  if (target.type === 'IndexExpression') {
    emit(st, OP.SET_INDEX, baseTmp, keyTmp);
  } else if (target.type === 'MemberExpression') {
    emit(st, OP.SET_FIELD, baseTmp, constIndex(st, target.identifier));
  } else {
    const r = resolveName(st, target.name);
    if (r.kind === 'local') emit(st, OP.STORE_LOCAL, r.slot);
    else if (r.kind === 'upval') emit(st, OP.STORE_UPVAL, r.index);
    else emit(st, OP.STORE_GLOBAL, constIndex(st, target.name));
  }
  st.sp -= 1;
}

function compileFunctionDecl(st, node) {
  const path = node.identifier || [];
  const child = compileFunction(node.body, st, node.params || [], !!node.isVararg, st.globals);
  const idx = st.protos.length;
  st.protos.push(child.proto);
  if (path.length === 1) {
    emit(st, OP.CLOSURE, idx);
    st.sp += 1;
    // `function f() end` binds f the way an assignment does: an in-scope
    // local (or upvalue) wins over the global. Storing it as a global
    // unconditionally made the global and the local diverge — the script
    // then read a stale nil while the global held the function.
    const r = resolveName(st, path[0]);
    if (r.kind === 'local') emit(st, OP.STORE_LOCAL, r.slot);
    else if (r.kind === 'upval') emit(st, OP.STORE_UPVAL, r.index);
    else emit(st, OP.STORE_GLOBAL, constIndex(st, path[0]));
    st.sp -= 1;
    return;
  }
  // function a.b.c(...) -> evaluate the prefix, then assign the field
  const baseTmp = st.proto.nt++;
  compileExpr(st, buildPathExpr(path, path.length - 1), false);
  emit(st, OP.STORE_TEMP, baseTmp);
  st.sp -= 1;
  emit(st, OP.CLOSURE, idx);
  st.sp += 1;
  emit(st, OP.SET_FIELD, baseTmp, constIndex(st, path[path.length - 1]));
  st.sp -= 1;
}

function compileIf(st, node) {
  const clauses = node.clauses || [];
  const endJumps = [];
  for (const cl of clauses) {
    compileExpr(st, cl.condition, false);
    const j = emitJump(st, OP.JMP_FALSE);
    st.sp -= 1;
    pushScope(st);
    compileStatements(st, cl.body);
    popScope(st);
    endJumps.push(emitJump(st, OP.JMP));
    patch(st, j, st.code.length / 4);
  }
  if (node.elseBody && node.elseBody.length) {
    pushScope(st);
    compileStatements(st, node.elseBody);
    popScope(st);
  }
  for (const j of endJumps) patch(st, j, st.code.length / 4);
}

function compileWhile(st, node) {
  const start = st.code.length / 4;
  const contLabel = '__cont_' + (st.nextLabelId++);
  st.continues.push(contLabel);
  // `continue` in a while loop re-evaluates the CONDITION (Luau semantics).
  // The label therefore has to sit BEFORE the condition — with it after, a
  // continue re-entered the body, the condition was never re-checked, and a
  // loop whose condition turned false at the continue ran one iteration too
  // many (or forever).
  emitLabel(st, contLabel);
  compileExpr(st, node.condition, false);
  const jend = emitJump(st, OP.JMP_FALSE);
  st.sp -= 1;
  const breaks = [];
  st.breaks.push(breaks);
  pushScope(st);
  compileStatements(st, node.body);
  popScope(st);
  st.breaks.pop();
  st.continues.pop();
  emit(st, OP.JMP, start);
  patch(st, jend, st.code.length / 4);
  for (const b of breaks) patch(st, b, st.code.length / 4);
}

function compileRepeat(st, node) {
  const start = st.code.length / 4;
  const contLabel = '__cont_' + (st.nextLabelId++);
  st.continues.push(contLabel);
  const breaks = [];
  st.breaks.push(breaks);
  pushScope(st);
  compileStatements(st, node.body);
  // the condition can see the locals of the body
  emitLabel(st, contLabel); // continue jumps to the condition
  compileExpr(st, node.condition, false);
  const j = emitJump(st, OP.JMP_FALSE);
  st.sp -= 1;
  popScope(st);
  st.breaks.pop();
  st.continues.pop();
  patch(st, j, start);
  for (const b of breaks) patch(st, b, st.code.length / 4);
}

function compileForNumeric(st, node) {
  pushScope(st);
  const ctrl = st.nextCtrl++;
  const contLabel = '__cont_' + (st.nextLabelId++);
  st.continues.push(contLabel);
  const h = st.sp;
  // The control expressions are evaluated in the ENCLOSING scope: the loop
  // variable is not in scope for them (`for i = i, 7` reads the outer i).
  // Declaring it before compiling them made the start expression read the
  // fresh (nil) loop slot and the loop died at runtime.
  compileExpr(st, node.start, false);
  compileExpr(st, node.end, false);
  if (node.step) compileExpr(st, node.step, false);
  else { emit(st, OP.PUSH_CONST, constIndex(st, 1)); st.sp += 1; }
  const varSlot = declareLocal(st, node.variable);
  emit(st, OP.FORPREP, ctrl, varSlot);
  st.sp -= 3;
  const test = st.code.length / 4;
  const bodyJ = emit(st, OP.FORTEST, ctrl, 0); // body target is patched below
  emit(st, OP.JMP, 0); // end jump
  const endJ = st.code.length / 4 - 1;
  const body = st.code.length / 4;
  patchB(st, bodyJ, body);
  const breaks = [];
  st.breaks.push(breaks);
  compileStatements(st, node.body);
  st.breaks.pop();
  emitLabel(st, contLabel); // continue jumps to the increment
  emit(st, OP.FORINCR, ctrl, test);
  patch(st, endJ, st.code.length / 4);
  for (const b of breaks) patch(st, b, st.code.length / 4);
  st.continues.pop();
  popScope(st);
  st.sp = h;
}

function compileForGeneric(st, node) {
  pushScope(st);
  const ctrl = st.nextCtrl++;
  const contLabel = '__cont_' + (st.nextLabelId++);
  st.continues.push(contLabel);
  const h = st.sp;
  // the iterator expression list is adjusted to exactly three values
  // (the last expression expands to all of its results).
  // The loop variables are NOT in scope for the iterator list — they are
  // declared after it, exactly like the numeric form.
  compileExprList(st, node.iterators || [], true);
  emit(st, OP.ADJUST, 3, h);
  st.sp = h + 3;
  const vars = (node.variables || []).map((v) => declareLocal(st, v));
  emit(st, OP.TFORPREP, ctrl);
  st.sp -= 3;
  const test = st.code.length / 4;
  emitLabel(st, contLabel); // continue jumps to the iterator call
  emit(st, OP.TFORCALL, ctrl, vars.length, vars[0]);
  // the loop variables are stored by TFORCALL; read the first one for the test
  emit(st, OP.LOAD_LOCAL, vars[0]);
  st.sp += 1;
  const jend = emitJump(st, OP.JMP_FALSE);
  st.sp -= 1;
  const breaks = [];
  st.breaks.push(breaks);
  compileStatements(st, node.body);
  st.breaks.pop();
  emit(st, OP.JMP, test);
  patch(st, jend, st.code.length / 4);
  for (const b of breaks) patch(st, b, st.code.length / 4);
  st.continues.pop();
  popScope(st);
  st.sp = h;
}

function compileReturn(st, node) {
  const args = node.arguments || [];
  if (!args.length) {
    emit(st, OP.RETURN, 0);
    st.sp = 0;
    return;
  }
  compileExprList(st, args, true);
  emit(st, OP.RETURN, -1);
  st.sp = 0; // the frame is gone
}

// Compile an expression list. Only the last expression may expand to several
// values (Lua rule).
// Is this expression known to produce EXACTLY one value?
//
// Only a call or a vararg can produce an unknown number of values. Every
// other expression form is single-valued by construction, which lets the
// assignment code skip the normalisation step below.
function isSingleValued(node) {
  if (!node || typeof node !== 'object') return false;
  switch (node.type) {
    case 'CallExpression':
    case 'StringCallExpression':
    case 'TableCallExpression':
    case 'VarargLiteral':
      return false;
    default:
      return true;
  }
}

function compileExprList(st, nodes, multiLast) {
  for (let i = 0; i < nodes.length; i++) {
    const last = i === nodes.length - 1;
    compileExpr(st, nodes[i], last && multiLast);
  }
}

// ---------------------------------------------------------------------------
// entry point
// ---------------------------------------------------------------------------

function compileProgram(ast) {
  if (!ast || ast.type !== 'Chunk') throw new VmCompileError('not a chunk');
  const globals = new Set();
  const st = {
    parent: null,
    protos: [],
    globals,
    scopes: [new Map()],
    scopeIds: [0],
    scopeParent: new Map([[0, undefined]]),
    nextScopeId: 1,
    nextLabelId: 0,
    labels: new Map(),
    gotos: [],
    continues: [],
    nextSlot: 1,
    upvals: [],
    upvalMap: new Map(),
    consts: [],
    constMap: new Map(),
    code: [],
    captured: new Set(),
    sp: 0,
    nextCtrl: 0,
    isVararg: true, // a chunk sees the script arguments
    breaks: [],
  };
  const proto = {
    params: 0,
    isVararg: true,
    nslots: 0,
    nt: 0,
    upvals: [],
    cells: [],
    code: [],
    consts: [],
    labels: {},
    nctrl: 0,
  };
  st.proto = proto;
  st.protos.push(proto); // the main proto is always index 0
  compileStatements(st, ast.body || []);
  emitReturn(st);
  if (st.sp !== 0) throw new VmCompileError('unbalanced stack in chunk body');
  const labelTable = {};
  for (const [name, info] of st.labels) labelTable[name] = info.index;
  for (const g of st.gotos) {
    const target = st.labels.get(g.name);
    if (!target) throw new VmCompileError('unknown label: ' + g.name);
    if (!scopeReaches(st, g.scopeId, target.scopeId)) {
      throw new VmCompileError('goto into a block that is not visible: ' + g.name);
    }
  }
  proto.labels = labelTable;
  if (st.captured.size) {
    const cap = st.captured;
    for (let i = 0; i < st.code.length; i += 4) {
      const op = st.code[i];
      if (op === OP.LOAD_LOCAL && cap.has(st.code[i + 1])) st.code[i] = OP.LOAD_CELL;
      else if (op === OP.STORE_LOCAL && cap.has(st.code[i + 1])) st.code[i] = OP.STORE_CELL;
    }
  }
  proto.cells = Array.from(st.captured).sort((a, b) => a - b);
  proto.nslots = st.nextSlot - 1;
  proto.nctrl = st.nextCtrl;
  proto.code = st.code;
  proto.consts = st.consts;
  return { protos: st.protos, main: 0, globals: Array.from(globals) };
}

module.exports = { compileProgram, VmCompileError, OP };
