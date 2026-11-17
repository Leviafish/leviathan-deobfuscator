'use strict';
// leviathan-recover.js — AST-level recovery of a Leviathan build.
// The counter-engine works on the AST (not regexes): unwrap the shell, drop the
// protection prologue, restore the flattened dispatcher and remove junk blocks.
// Everything is pattern-matched, never guessed: unknown shapes are left alone.

const parser = require('./lua-parser');
const gen = require('./lua-gen');
const { mapAst } = require('./obfuscate/astpass');

const MAX_RECURSION_DEPTH = 1024;

function recoveryLimitError(code, message, limit) {
  const err = new Error('[leviathan-recover] ' + message);
  err.name = 'StabilityLimitError';
  err.code = code;
  err.limit = limit;
  return err;
}

function recursionError() {
  return recoveryLimitError('ERR_RECURSION_DEPTH', 'maximum nesting depth exceeded (limit ' + MAX_RECURSION_DEPTH + ')', MAX_RECURSION_DEPTH);
}

function isNum(n) { return n && n.type === 'NumericLiteral'; }
function isId(n, name) { return n && n.type === 'Identifier' && n.name === name; }
function isTrue(n) { return n && n.type === 'BooleanLiteral' && n.value === true; }

// ---------------------------------------------------------------- tree helpers
// Visit every node (statements AND expressions) of the AST.
function walkTree(node, visit, depth = 0, ancestors = new Set()) {
  if (!node || typeof node !== 'object') return;
  if (depth > MAX_RECURSION_DEPTH) throw recursionError();
  if (ancestors.has(node)) throw recoveryLimitError('ERR_AST_CYCLE', 'cyclic AST node detected', MAX_RECURSION_DEPTH);
  ancestors.add(node);
  try {
    if (Array.isArray(node)) {
      for (const item of node) walkTree(item, visit, depth + 1, ancestors);
      return;
    }
    if (typeof node.type === 'string') {
      const stop = visit(node);
      if (stop === false) return;
    }
    for (const key of Object.keys(node)) {
      if (key === 'type') continue;
      walkTree(node[key], visit, depth + 1, ancestors);
    }
  } finally {
    ancestors.delete(node);
  }
}

// Remove nodes matching `drop(node)` and recurse everywhere (expressions too).
function filterTree(node, drop, depth = 0, ancestors = new Set()) {
  if (!node || typeof node !== 'object') return node;
  if (depth > MAX_RECURSION_DEPTH) throw recursionError();
  if (ancestors.has(node)) throw recoveryLimitError('ERR_AST_CYCLE', 'cyclic AST node detected', MAX_RECURSION_DEPTH);
  ancestors.add(node);
  try {
    if (Array.isArray(node)) {
      const out = [];
      for (const item of node) {
        if (item && typeof item === 'object' && typeof item.type === 'string' && drop(item)) continue;
        out.push(filterTree(item, drop, depth + 1, ancestors));
      }
      return out;
    }
    if (typeof node.type === 'string' && drop(node)) return null;
    for (const key of Object.keys(node)) {
      if (key === 'type') continue;
      const v = node[key];
      if (Array.isArray(v)) {
        const out = [];
        for (const item of v) {
          if (item && typeof item === 'object' && typeof item.type === 'string' && drop(item)) continue;
          out.push(filterTree(item, drop, depth + 1, ancestors));
        }
        node[key] = out;
      } else if (v && typeof v === 'object') {
        const r = filterTree(v, drop, depth + 1, ancestors);
        if (r === null) node[key] = null;
        else node[key] = r;
      }
    }
    return node;
  } finally {
    ancestors.delete(node);
  }
}

// evaluate the numeric masking patterns the obfuscator emits:
//   bit32.band(bit32.bxor(a, b), 4294967295) etc.
function evalBit32Call(node, depth = 0) {
  if (!node || node.type !== 'CallExpression') return null;
  const base = node.base;
  let fn = null;
  if (base && base.type === 'Identifier' && base.name.startsWith('bit32.')) fn = base.name.slice(6);
  else if (base && base.type === 'MemberExpression' && base.indexer === '.' && base.base && base.base.type === 'Identifier' && base.base.name === 'bit32') fn = base.identifier;
  if (!fn) return null;
  const args = [];
  for (const a of node.arguments || []) {
    const r = evalConst(a, depth + 1);
    if (!r.ok || typeof r.value !== 'number') return null;
    args.push(r.value | 0);
  }
  switch (fn) {
    case 'band': return args.reduce((a, b) => a & b, -1);
    case 'bor': return args.reduce((a, b) => a | b, 0);
    case 'bxor': return args.reduce((a, b) => a ^ b, 0);
    case 'bnot': return ~args[0];
    case 'lshift': return args[0] << args[1];
    case 'rshift': return args[0] >> args[1];
    default: return null;
  }
}

// Resolve the secret blending: the obfuscator writes `SECRET - k` instead of a
// literal. The secret is a file-scope constant, so the value can be computed.
function resolveBlends(ast, stats) {
  const locals = new Map();
  const assigned = new Set();
  for (const st of ast.body || []) {
    if (st.type === 'LocalStatement' && st.init.length === 1) {
      // the anchor's syntax is randomised per build (hex / no-op expression),
      // so the value is evaluated instead of read off a plain literal
      const ev = evalConst(st.init[0]);
      if (ev.ok && typeof ev.value === 'number' && Number.isFinite(ev.value)) {
        locals.set(st.names[0], ev.value);
      }
    }
  }
  walkTree(ast, (n) => {
    if (!n) return;
    if (n.type === 'AssignmentStatement') {
      for (const t of n.targets || []) {
        if (t && t.type === 'Identifier') assigned.add(t.name);
      }
    }
    if (n.type === 'LocalFunctionDeclaration' && n.identifier) assigned.add(n.identifier);
  });
  let resolved = 0;
  mapAst(ast, (node) => {
    if (!node || node.type !== 'BinaryExpression' || node.operator !== '-') return undefined;
    const left = node.left;
    let name = null;
    if (left && left.type === 'Identifier') name = left.name;
    else if (left && left.type === 'ParenExpression' && left.expression && left.expression.type === 'Identifier') name = left.expression.name;
    if (!name || !locals.has(name) || assigned.has(name)) return undefined;
    const r = evalConst(node.right);
    if (!r.ok || typeof r.value !== 'number' || !Number.isFinite(r.value)) return undefined;
    const value = locals.get(name) - r.value;
    if (!Number.isFinite(value)) return undefined;
    resolved++;
    return { type: 'NumericLiteral', value, raw: String(value) };
  });
  if (stats) stats.blendsResolved = resolved;
  return resolved;
}

// constant evaluator for arithmetic-only expressions (used to resolve opaque predicates)
function evalConst(node, depth = 0) {
  if (!node) return { ok: false };
  if (depth > MAX_RECURSION_DEPTH) throw recursionError();
  if (isNum(node)) return { ok: true, value: node.value };
  if (node.type === 'StringLiteral') return { ok: true, value: node.value };
  if (node.type === 'ParenExpression') return evalConst(node.expression, depth + 1);
  if (node.type === 'UnaryExpression') {
    if (node.operator === '-') {
      const r = evalConst(node.operand, depth + 1);
      return r.ok ? { ok: true, value: -r.value } : { ok: false };
    }
    if (node.operator === 'not') {
      const r = evalConst(node.operand, depth + 1);
      return r.ok ? { ok: true, value: !r.value } : { ok: false };
    }
    return { ok: false };
  }
  if (node.type === 'LogicalExpression') {
    const l = evalConst(node.left, depth + 1);
    if (!l.ok) return { ok: false };
    if (node.operator === 'and') {
      if (!l.value) return { ok: true, value: l.value };
      return evalConst(node.right, depth + 1);
    }
    if (node.operator === 'or') {
      if (l.value) return { ok: true, value: l.value };
      return evalConst(node.right, depth + 1);
    }
    return { ok: false };
  }
  if (node.type === 'CallExpression') {
    const v = evalBit32Call(node, depth + 1);
    if (v === null) return { ok: false };
    return { ok: true, value: v };
  }
  if (node.type === 'BinaryExpression') {
    const l = evalConst(node.left, depth + 1);
    const r = evalConst(node.right, depth + 1);
    if (!l.ok || !r.ok) return { ok: false };
    const op = node.operator;
    const ls = typeof l.value === 'string';
    const rs = typeof r.value === 'string';
    const mixed = ls !== rs;
    // Lua coerces a string operand to a number in arithmetic — but two strings
    // are an error, and a mixed comparison is an error too.
    if (op === '+' || op === '-' || op === '*' || op === '/' || op === '//' || op === '%' || op === '^') {
      if (ls && rs) return { ok: false };
      const a = ls ? Number(l.value) : l.value;
      const b = rs ? Number(r.value) : r.value;
      if (!Number.isFinite(a) || !Number.isFinite(b)) return { ok: false };
      switch (op) {
        case '+': return { ok: true, value: a + b };
        case '-': return { ok: true, value: a - b };
        case '*': return { ok: true, value: a * b };
        case '/': return { ok: true, value: b === 0 ? Infinity : a / b };
        case '//': return { ok: true, value: b === 0 ? NaN : Math.floor(a / b) };
        case '%': return { ok: true, value: b === 0 ? NaN : a % b };
        case '^': return { ok: true, value: Math.pow(a, b) };
      }
    }
    if (op === '<' || op === '>' || op === '<=' || op === '>=' || op === '==' || op === '~=') {
      // comparing a string with a number is an error in Lua — do not fold it
      if (mixed) return { ok: false };
      switch (op) {
        case '==': return { ok: true, value: l.value === r.value };
        case '~=': return { ok: true, value: l.value !== r.value };
        case '<': return { ok: true, value: l.value < r.value };
        case '>': return { ok: true, value: l.value > r.value };
        case '<=': return { ok: true, value: l.value <= r.value };
        case '>=': return { ok: true, value: l.value >= r.value };
      }
    }
    switch (op) {
      case '..': return { ok: true, value: String(l.value) + String(r.value) };
      case '&': return { ok: true, value: l.value & r.value };
      case '|': return { ok: true, value: l.value | r.value };
      case '~': return { ok: true, value: l.value ^ r.value };
      default: return { ok: false };
    }
  }
  return { ok: false };
}

// Fold constant expressions back into literals: the obfuscator splits strings
// into parts and blends numbers, so the recovered source is full of
// `"Hel" .. "lo"` and `40 - 8` — put them back together.
function foldConstants(ast, stats) {
  let folded = 0;
  mapAst(ast, (node) => {
    if (!node) return undefined;
    if (node.type === 'BinaryExpression') {
      const r = evalConst(node);
      if (r.ok && typeof r.value === 'number' && Number.isFinite(r.value)) {
        folded++;
        return { type: 'NumericLiteral', value: r.value, raw: String(r.value) };
      }
      if (r.ok && typeof r.value === 'string') {
        folded++;
        return { type: 'StringLiteral', value: r.value, raw: JSON.stringify(r.value) };
      }
      if (r.ok && typeof r.value === 'boolean') {
        folded++;
        return { type: 'BooleanLiteral', value: r.value, raw: String(r.value) };
      }
    }
    if (node.type === 'UnaryExpression' && node.operator === '-') {
      const r = evalConst(node.operand);
      if (r.ok && typeof r.value === 'number' && Number.isFinite(r.value)) {
        folded++;
        return { type: 'NumericLiteral', value: -r.value, raw: String(-r.value) };
      }
    }
    return undefined;
  });
  if (stats) stats.constantsFolded = folded;
  return folded;
}

function bodyOf(fn) {
  if (!fn) return null;
  if (fn.type === 'FunctionExpression' || fn.type === 'LocalFunctionDeclaration' || fn.type === 'FunctionDeclaration') return fn.body;
  return null;
}

// ---------------------------------------------------------------- unwrap shell
function unwrapTopLevel(chunk, stats) {
  // repeat until stable — wrappers nest (wrapDepth > 1)
  for (let pass = 0; pass < 6; pass++) {
    const body = chunk.body;
    const out = [];
    let changed = false;
    for (let i = 0; i < body.length; i++) {
      const st = body[i];
      // (function() ... end)()  — the parser wraps the callee in a ParenExpression
      if (st.type === 'ExpressionStatement' && st.expression && st.expression.type === 'CallExpression') {
        const call = st.expression;
        let base = call.base;
        if (base && base.type === 'ParenExpression' && base.expression && base.expression.type === 'FunctionExpression') base = base.expression;
        if (base && base.type === 'FunctionExpression' && (!call.arguments || !call.arguments.length)) {
          const inner = bodyOf(base);
          if (inner && inner.length) { out.push(...inner); stats.unwrapped++; changed = true; continue; }
        }
        // NAME() where NAME was declared as a local function above
        if (base && base.type === 'Identifier') {
          const declIdx = out.findIndex((s) => s.type === 'LocalFunctionDeclaration' && s.identifier === base.name);
          if (declIdx !== -1) {
            const decl = out[declIdx];
            const inner = bodyOf(decl);
            out.splice(declIdx, 1);
            if (inner && inner.length) { out.push(...inner); stats.unwrapped++; changed = true; continue; }
          }
        }
      }
      out.push(st);
    }
    chunk.body = out;
    if (!changed) break;
  }
  return chunk;
}

// peel `do ... end` wrappers until the chunk body is not a single do-block
function peelDoBlocks(chunk, stats) {
  let changed = true;
  while (changed) {
    changed = false;
    if (chunk.body.length === 1 && chunk.body[0].type === 'DoStatement') {
      const inner = chunk.body[0].body || [];
      if (inner.length) { chunk.body = inner; stats.unwrapped++; changed = true; }
    }
  }
  return chunk;
}

// ------------------------------------------------- protection prologue removal
function isTrapWhile(st) {
  if (!st || st.type !== 'WhileStatement') return false;
  if (!isTrue(st.condition)) return false;
  const b = st.body || [];
  if (b.length === 0) return true;
  if (b.length === 1 && b[0].type === 'AssignmentStatement') return true;
  if (b.length === 1 && b[0].type === 'LocalStatement') return true;
  return false;
}

function removeProtection(chunk, stats) {
  const checkerNames = new Set();
  walkTree(chunk, (node) => {
    if (node.type === 'LocalFunctionDeclaration') {
      const hasTrap = (node.body || []).some((s) => isTrapWhile(s) || (s.type === 'IfStatement' && (s.clauses || []).some((c) => (c.body || []).some(isTrapWhile))));
      if (hasTrap) checkerNames.add(node.identifier);
    }
  });
  if (!checkerNames.size) return chunk;
  const drop = (node) => {
    if (node.type === 'IfStatement') {
      const clauses = node.clauses || [];
      if (clauses.some((c) => (c.body || []).some(isTrapWhile))) { stats.protectionRemoved++; return true; }
    }
    if (node.type === 'LocalFunctionDeclaration' && checkerNames.has(node.identifier)) { stats.protectionRemoved++; return true; }
    if (node.type === 'ExpressionStatement' && node.expression && node.expression.type === 'CallExpression') {
      const base = node.expression.base;
      if (base && base.type === 'Identifier' && checkerNames.has(base.name)) { stats.protectionRemoved++; return true; }
    }
    return false;
  };
  filterTree(chunk, drop);
  return chunk;
}

// --------------------------------------------------------- integrity junk removal
function removeIntegrityJunk(chunk, stats) {
  const drop = (node) => {
    if (node.type !== 'IfStatement') return false;
    const clauses = node.clauses || [];
    if (clauses.length !== 1 || node.elseBody) return false;
    const c = clauses[0];
    const cond = c.condition;
    if (!cond || cond.type !== 'BinaryExpression' || cond.operator !== '~=' || !isNum(cond.right)) return false;
    const hasTrap = (c.body || []).some((s) => s.type === 'WhileStatement' && isTrue(s.condition));
    if (!hasTrap) return false;
    stats.junkRemoved++;
    return true;
  };
  filterTree(chunk, drop);
  return chunk;
}

// ------------------------------------------------------------ dispatcher restore
// The dispatcher is written as `if S==1 then ... else if S==2 then ... else ... end`,
// which the parser represents as IfStatement{clauses:[c1], elseBody:[IfStatement{...}]}.
// Collect the whole chain.
function collectIfChain(ifStmt) {
  const out = [];
  let cur = ifStmt;
  let tail = null;
  while (cur) {
    for (const c of cur.clauses || []) out.push(c);
    const eb = cur.elseBody;
    if (eb && eb.length === 1 && eb[0].type === 'IfStatement') { cur = eb[0]; continue; }
    if (eb && eb.length) tail = eb;
    break;
  }
  return { clauses: out, tail };
}

function findDispatcher(node) {
  let found = null;
  walkTree(node, (n) => {
    if (found) return false;
    if (n.type !== 'WhileStatement' || !isTrue(n.condition)) return;
    const b = n.body || [];
    if (b.length !== 1 || b[0].type !== 'IfStatement') return;
    const { clauses } = collectIfChain(b[0]);
    if (clauses.length < 2) return;
    if (!clauses.every((c) => c.condition && c.condition.type === 'BinaryExpression' && c.condition.operator === '==' && isNum(c.condition.right))) return;
    found = { whileStmt: n, ifStmt: b[0], chain: clauses };
    return false;
  });
  return found;
}

function unflatten(chunk, stats) {
  const found = findDispatcher(chunk);
  if (!found) return chunk;
  const { whileStmt, chain } = found;
  const stateName = chain[0].condition.left && chain[0].condition.left.name;
  const restored = [];
  const branches = chain.slice();
  for (const clause of branches) {
    const cond = clause.condition;
    if (!cond || cond.type !== 'BinaryExpression' || cond.operator !== '==' || !isId(cond.left, stateName)) continue;
    const body = (clause.body || []).slice();
    while (body.length) {
      const last = body[body.length - 1];
      if (last.type === 'BreakStatement') { body.pop(); continue; }
      if (last.type === 'AssignmentStatement' && last.targets.length === 1 && isId(last.targets[0], stateName) && last.init.length === 1 && isNum(last.init[0])) { body.pop(); continue; }
      break;
    }
    restored.push(...body);
  }
  // replace the while statement with the restored statements (in place, wherever it is)
  const parent = findParentList(chunk, whileStmt);
  if (!parent) return chunk;
  const idx = parent.indexOf(whileStmt);
  if (idx === -1) return chunk;
  parent.splice(idx, 1, ...restored);
  stats.unflattened++;
  return chunk;
}

// find the array that directly contains `target`
function findParentList(root, target) {
  let result = null;
  const ancestors = new Set();
  const visit = (node, list, depth = 0) => {
    if (result) return;
    if (!node || typeof node !== 'object') return;
    if (depth > MAX_RECURSION_DEPTH) throw recursionError();
    if (ancestors.has(node)) throw recoveryLimitError('ERR_AST_CYCLE', 'cyclic AST node detected', MAX_RECURSION_DEPTH);
    ancestors.add(node);
    try {
      if (Array.isArray(node)) {
        if (node.includes(target)) { result = node; return; }
        for (const item of node) visit(item, node, depth + 1);
        return;
      }
      for (const key of Object.keys(node)) {
        if (key === 'type') continue;
        visit(node[key], list, depth + 1);
        if (result) return;
      }
    } finally {
      ancestors.delete(node);
    }
  };
  visit(root, null, 0);
  return result;
}

// ------------------------------------------------------------------ junk blocks
function isJunkValue(node) {
  if (!node) return false;
  if (isNum(node)) return true;
  if (node.type === 'StringLiteral' || node.type === 'BooleanLiteral' || node.type === 'NilLiteral') return true;
  if (node.type === 'TableConstructorExpression') return true;
  if (node.type === 'CallExpression') {
    const base = node.base;
    if (base && base.type === 'FunctionExpression') {
      const b = bodyOf(base) || [];
      return b.length === 1 && b[0].type === 'ReturnStatement' && b[0].arguments.length === 1 && isNum(b[0].arguments[0]);
    }
  }
  return false;
}

function isDeadArm(st) {
  if (!st || st.type !== 'IfStatement') return false;
  const c = (st.clauses || [])[0];
  if (!c) return false;
  const cond = c.condition;
  if (!cond || cond.type !== 'BinaryExpression' || cond.operator !== '==' || !isNum(cond.right)) return false;
  const b = c.body || [];
  if (b.length !== 1) return false;
  const inner = b[0];
  if (inner.type !== 'LocalStatement' || inner.init.length !== 1) return false;
  if (!inner.init[0] || inner.init[0].type !== 'TableConstructorExpression') return false;
  return true;
}

function isEmptyCall(st) {
  if (!st || st.type !== 'ExpressionStatement') return false;
  const e = st.expression;
  if (!e || e.type !== 'CallExpression') return false;
  const base = e.base;
  if (!base) return false;
  if (base.type === 'FunctionExpression') {
    const b = bodyOf(base) || [];
    return b.length === 0;
  }
  return false;
}

function stripJunk(chunk, stats) {
  const drop = (node) => {
    if (node.type === 'DoStatement') {
      const b = node.body || [];
      if (b.length === 1 && b[0].type === 'LocalStatement' && b[0].init.length === 1 && isJunkValue(b[0].init[0])) { stats.junkRemoved++; return true; }
      if (b.length === 2 && b[0].type === 'LocalStatement' && b[0].init.length === 0 && b[1].type === 'AssignmentStatement') { stats.junkRemoved++; return true; }
      if (b.length === 0) { stats.junkRemoved++; return true; }
    }
    if (node.type === 'RepeatStatement') {
      const b = node.body || [];
      if (b.length === 1 && b[0].type === 'LocalStatement' && b[0].init.length === 1 && isNum(b[0].init[0]) && isTrue(node.condition)) { stats.junkRemoved++; return true; }
    }
    if (isDeadArm(node)) { stats.junkRemoved++; return true; }
    if (isEmptyCall(node)) { stats.junkRemoved++; return true; }
    return false;
  };
  filterTree(chunk, drop);

  // opaque predicates: keep the body when the predicate is statically true, drop when false
  const resolveOpaque = (node) => {
    if (node.type !== 'IfStatement') return;
    const clauses = node.clauses || [];
    if (clauses.length !== 1 || node.elseBody) return;
    const c = clauses[0];
    const ev = evalConst(c.condition);
    if (!ev.ok) return;
    if (ev.value) {
      // replace the if with its body
      const parent = findParentList(chunk, node);
      if (!parent) return;
      const idx = parent.indexOf(node);
      if (idx === -1) return;
      parent.splice(idx, 1, ...(c.body || []));
      stats.opaqueResolved++;
    } else {
      stats.junkRemoved++;
    }
  };
  walkTree(chunk, resolveOpaque);
  return chunk;
}

// ------------------------------------------------------------------ pool decode
// The string pool lives at file scope: a base64 blob (a numeric table with
// thousands of entries would blow Luau's register budget), a 6-entry parameter
// table and a decoder function with one parameter. Pool indices may be blended
// with a salt local (`D(SALT - k)`) — resolve both forms.
function decodePoolAst(ast, stats, alphabetIn) {
  const top = ast.body;
  const numericLocals = new Map();
  const tables = [];
  const stringBlobs = [];
  // The obfuscator shuffles the base64 alphabet per build, so the decoder has
  // to find the alphabet in the file instead of assuming "A-Za-z0-9+/".
  const fp = require('./obfuscate/fingerprint');
  const alphabet = alphabetIn || null;
  for (const st of top) {
    if (st.type !== 'LocalStatement' || st.init.length !== 1) continue;
    const init = st.init[0];
    if (init.type === 'NumericLiteral') { numericLocals.set(st.names[0], init.value); continue; }
    // the anchor is written in a randomised form per build (hex literal, or a
    // no-op arithmetic expression) — evaluate it back to its value
    if (init.type === 'BinaryExpression' || init.type === 'ParenExpression' || init.type === 'UnaryExpression') {
      const ev = evalConst(init);
      if (ev.ok && typeof ev.value === 'number' && Number.isFinite(ev.value)) {
        numericLocals.set(st.names[0], ev.value);
        continue;
      }
    }
    if (init.type === 'StringLiteral') {
      const v = init.value;
      if (!v) continue;
      // the base64 alphabet is a permutation of the 64 alphabet characters —
      // it is never the blob (the do-block that holds it gets flattened)
      if (v.length === 64 && new Set(v).size === 64) continue;
      if (v.length >= 8 && /^[A-Za-z0-9+/=]+$/.test(v)) stringBlobs.push({ stmt: st, name: st.names[0], b64: v });
      continue;
    }
    if (init.type !== 'TableConstructorExpression') continue;
    const fields = init.fields;
    if (!fields.length) { tables.push({ stmt: st, name: st.names[0], nums: [], empty: true }); continue; }
    if (!fields.every((f) => f.type === 'Value' && f.value && f.value.type === 'NumericLiteral')) continue;
    tables.push({ stmt: st, name: st.names[0], nums: fields.map((f) => f.value.value) });
  }
  const params = tables.find((t) => t.nums.length === 6);
  if (!params) return null;
  const [count, secret, variant, mult, add, rot] = params.nums;
  // Try every candidate blob: the right one decrypts to exactly `count`
  // entries. Picking the longest string alone is wrong when the alphabet
  // literal is longer than the blob.
  const { decodePool, decodeString, POOL_LEN_BYTES } = require('./obfuscate/stringvm');
  const candidates = [];
  for (const sb of stringBlobs) {
    let bytes;
    try { bytes = fp.decodeB64(sb.b64, alphabet); } catch { continue; }
    if (!bytes || !bytes.length) continue;
    candidates.push({ stmt: sb.stmt, name: sb.name, bytes });
  }
  candidates.sort((a, b) => b.bytes.length - a.bytes.length);
  let blob = null;
  let decoded = null;
  for (const cand of candidates) {
    let out;
    try {
      out = decodePool({ enc: Array.from(cand.bytes), secret, variant, mult, add, rot }, count);
    } catch { continue; }
    if (!out || out.length !== count) continue;
    // validity: the length headers plus the string bytes must fill the blob
    const used = count * POOL_LEN_BYTES + out.reduce((a, e) => a + e.bytes.length, 0);
    if (used !== cand.bytes.length) continue;
    blob = cand;
    decoded = out.map(decodeString);
    break;
  }
  if (!blob || !decoded) return null;

  const resolveIndex = (expr) => {
    if (!expr) return null;
    if (expr.type === 'NumericLiteral') return expr.value;
    if (expr.type === 'ParenExpression') return resolveIndex(expr.expression);
    if (expr.type === 'BinaryExpression' && expr.left && expr.left.type === 'Identifier' && expr.right && expr.right.type === 'NumericLiteral') {
      const base = numericLocals.get(expr.left.name);
      if (base === undefined) return null;
      if (expr.operator === '-') return base - expr.right.value;
      if (expr.operator === '+') return base + expr.right.value;
    }
    return null;
  };

  let inlined = 0;
  mapAst(ast, (node) => {
    if (node.type !== 'CallExpression') return undefined;
    const base = node.base;
    if (!base || base.type !== 'Identifier') return undefined;
    const decl = top.find((s) => s.type === 'LocalFunctionDeclaration' && s.identifier === base.name && s.params.length === 1);
    if (!decl) return undefined;
    const idx = resolveIndex(node.arguments && node.arguments[0]);
    if (idx === null || idx < 1 || idx > decoded.length) return undefined;
    inlined++;
    return { type: 'StringLiteral', value: decoded[idx - 1], raw: JSON.stringify(decoded[idx - 1]) };
  });

  // remove the pool: blob + params + empty/decoded tables + the decrypt block + the decoder
  const remove = new Set([blob.stmt, params.stmt]);
  for (const t of tables) {
    if (t.empty || t.nums.length <= 8) remove.add(t.stmt);
  }
  const poolNames = new Set([blob.name, params.name]);
  for (const t of tables) poolNames.add(t.name);
  for (const st of top) {
    if (st.type !== 'DoStatement') continue;
    let refs = false;
    walkTree(st, (n) => { if (n.type === 'Identifier' && poolNames.has(n.name)) refs = true; });
    if (refs) remove.add(st);
  }
  for (const st of top) {
    if (st.type === 'LocalFunctionDeclaration' && st.params.length === 1) {
      let refs = false;
      walkTree(st, (n) => { if (n.type === 'Identifier' && poolNames.has(n.name)) refs = true; });
      if (refs) remove.add(st);
    }
  }
  // statements that call a removed helper (e.g. `local P = B64(B)`) go with it
  const removedFns = new Set();
  for (const st of remove) if (st.type === 'LocalFunctionDeclaration') removedFns.add(st.identifier);
  for (const st of top) {
    if (st.type !== 'LocalStatement' || st.init.length !== 1) continue;
    const init = st.init[0];
    if (init.type !== 'CallExpression') continue;
    const base = init.base;
    if (base && base.type === 'Identifier' && removedFns.has(base.name)) remove.add(st);
  }
  ast.body = ast.body.filter((st) => !remove.has(st));
  stats.poolRemoved = remove.size;
  return { strings: decoded, inlined, count };
}

// Lua/Luau ambiguity: a statement starting with '(' (or '{') right after an
// expression statement is parsed as a call on that expression. The obfuscated
// build contains such lines, so the source is disambiguated with ';' before parsing.
function disambiguate(src) {
  const lines = String(src || '').split('\n');
  const out = [];
  let prev = '';
  const balanced = (line) => {
    let depth = 0;
    let inStr = null;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (inStr) { if (c === '\\') i++; else if (c === inStr) inStr = null; continue; }
      if (c === '"' || c === "'") { inStr = c; continue; }
      if (c === '(' || c === '{' || c === '[') depth++;
      else if (c === ')' || c === '}' || c === ']') depth--;
    }
    return depth === 0;
  };
  for (const line of lines) {
    const t = line.trim();
    if ((t.startsWith('(') || t.startsWith('{')) && prev.trim()) {
      const p = prev.trim();
      const endsKeyword = /\b(end|then|else|elseif|until|do|repeat|local|if|while|for|return|function|break|continue|goto)\b$/.test(p);
      const endsOp = /[=+\-*\/%^#<>~,({\[]$/.test(p);
      if (!endsKeyword && !endsOp && balanced(prev) && /[)\]}"']$/.test(p)) {
        out[out.length - 1] = out[out.length - 1] + ';';
      }
    }
    out.push(line);
    if (t) prev = line;
  }
  return out.join('\n');
}

function recover(source) {
  const stats = { unwrapped: 0, protectionRemoved: 0, junkRemoved: 0, opaqueResolved: 0, unflattened: 0, blended: 0 };
  let ast;
  try {
    ast = parser.parse(disambiguate(source));
  } catch (e) {
    return { ok: false, error: 'parse failed: ' + String(e && e.message || e).slice(0, 160), code: (e && e.code) || 'ERR_PARSE', stats };
  }
  try {
    // The obfuscator shuffles the base64 alphabet per build. The alphabet sits
    // inside the LUT bootstrap block, so it is read from the raw source.
    const alphabet = require('./obfuscate/fingerprint').findB64Alphabet(source);
    const pool = decodePoolAst(ast, stats, alphabet);
    if (pool) stats.stringsDecoded = pool.inlined;
    ast = unwrapTopLevel(ast, stats);
    ast = peelDoBlocks(ast, stats);
    ast = removeProtection(ast, stats);
    ast = removeIntegrityJunk(ast, stats);
    ast = unflatten(ast, stats);
    ast = stripJunk(ast, stats);
    ast = peelDoBlocks(ast, stats);
    resolveBlends(ast, stats);
    foldConstants(ast, stats);
    const code = gen.generate(ast);
    return { ok: true, code, stats, strings: pool ? pool.strings : null };
  } catch (e) {
    return { ok: false, error: 'recovery failed: ' + String(e && e.message || e).slice(0, 160), code: (e && e.code) || 'ERR_RECOVERY', stats };
  }
}

module.exports = { recover, decodePoolAst, evalConst, foldConstants, resolveBlends, unwrapTopLevel, removeProtection, unflatten, stripJunk, walkTree, filterTree, findParentList, mapAst };
