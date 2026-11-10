'use strict';
// leviathan-recover.js — AST-level recovery of a Leviathan build.
// The counter-engine works on the AST (not regexes): unwrap the shell, drop the
// protection prologue, restore the flattened dispatcher and remove junk blocks.
// Everything is pattern-matched, never guessed: unknown shapes are left alone.

const parser = require('./lua-parser');
const gen = require('./lua-gen');

function isNum(n) { return n && n.type === 'NumericLiteral'; }
function isId(n, name) { return n && n.type === 'Identifier' && n.name === name; }
function isTrue(n) { return n && n.type === 'BooleanLiteral' && n.value === true; }

// ---------------------------------------------------------------- tree helpers
// Visit every node (statements AND expressions) of the AST.
function walkTree(node, visit) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) walkTree(item, visit);
    return;
  }
  if (typeof node.type === 'string') {
    const stop = visit(node);
    if (stop === false) return;
  }
  for (const key of Object.keys(node)) {
    if (key === 'type') continue;
    walkTree(node[key], visit);
  }
}

// Remove nodes matching `drop(node)` and recurse everywhere (expressions too).
function filterTree(node, drop) {
  if (!node || typeof node !== 'object') return node;
  if (Array.isArray(node)) {
    const out = [];
    for (const item of node) {
      if (item && typeof item === 'object' && typeof item.type === 'string' && drop(item)) continue;
      out.push(filterTree(item, drop));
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
        out.push(filterTree(item, drop));
      }
      node[key] = out;
    } else if (v && typeof v === 'object') {
      const r = filterTree(v, drop);
      if (r === null) node[key] = null;
      else node[key] = r;
    }
  }
  return node;
}

// constant evaluator for arithmetic-only expressions (used to resolve opaque predicates)
function evalConst(node) {
  if (!node) return { ok: false };
  if (isNum(node)) return { ok: true, value: node.value };
  if (node.type === 'ParenExpression') return evalConst(node.expression);
  if (node.type === 'UnaryExpression' && node.operator === '-') {
    const r = evalConst(node.operand);
    return r.ok ? { ok: true, value: -r.value } : { ok: false };
  }
  if (node.type === 'BinaryExpression') {
    const l = evalConst(node.left);
    const r = evalConst(node.right);
    if (!l.ok || !r.ok) return { ok: false };
    switch (node.operator) {
      case '+': return { ok: true, value: l.value + r.value };
      case '-': return { ok: true, value: l.value - r.value };
      case '*': return { ok: true, value: l.value * r.value };
      case '%': return { ok: true, value: r.value === 0 ? NaN : l.value % r.value };
      case '^': return { ok: true, value: Math.pow(l.value, r.value) };
      case '==': return { ok: true, value: l.value === r.value };
      case '~=': return { ok: true, value: l.value !== r.value };
      case '<': return { ok: true, value: l.value < r.value };
      case '>': return { ok: true, value: l.value > r.value };
      case '<=': return { ok: true, value: l.value <= r.value };
      case '>=': return { ok: true, value: l.value >= r.value };
      default: return { ok: false };
    }
  }
  return { ok: false };
}

function bodyOf(fn) {
  if (!fn) return null;
  if (fn.type === 'FunctionExpression' || fn.type === 'LocalFunctionDeclaration' || fn.type === 'FunctionDeclaration') return fn.body;
  return null;
}

// ---------------------------------------------------------------- unwrap shell
function unwrapTopLevel(chunk, stats) {
  const body = chunk.body;
  const out = [];
  for (let i = 0; i < body.length; i++) {
    const st = body[i];
    // (function() ... end)()
    if (st.type === 'ExpressionStatement' && st.expression && st.expression.type === 'CallExpression') {
      const call = st.expression;
      const base = call.base;
      if (base && base.type === 'FunctionExpression' && (!call.arguments || !call.arguments.length)) {
        const inner = bodyOf(base);
        if (inner && inner.length) { out.push(...inner); stats.unwrapped++; continue; }
      }
      // NAME() where NAME was declared as a local function above
      if (base && base.type === 'Identifier') {
        const declIdx = out.findIndex((s) => s.type === 'LocalFunctionDeclaration' && s.identifier === base.name);
        if (declIdx !== -1) {
          const decl = out[declIdx];
          const inner = bodyOf(decl);
          out.splice(declIdx, 1);
          if (inner && inner.length) { out.push(...inner); stats.unwrapped++; continue; }
        }
      }
    }
    out.push(st);
  }
  chunk.body = out;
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
function findDispatcher(node) {
  let found = null;
  walkTree(node, (n) => {
    if (found) return false;
    if (n.type !== 'WhileStatement' || !isTrue(n.condition)) return;
    const b = n.body || [];
    if (b.length !== 1 || b[0].type !== 'IfStatement') return;
    const clauses = b[0].clauses || [];
    if (clauses.length < 2) return;
    if (!clauses.every((c) => c.condition && c.condition.type === 'BinaryExpression' && c.condition.operator === '==' && isNum(c.condition.right))) return;
    found = { whileStmt: n, ifStmt: b[0] };
    return false;
  });
  return found;
}

function unflatten(chunk, stats) {
  const found = findDispatcher(chunk);
  if (!found) return chunk;
  const { whileStmt, ifStmt } = found;
  const stateName = ifStmt.clauses[0].condition.left && ifStmt.clauses[0].condition.left.name;
  const restored = [];
  for (const clause of ifStmt.clauses) {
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
  const visit = (node, list) => {
    if (result) return;
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      if (node.includes(target)) { result = node; return; }
      for (const item of node) visit(item, node);
      return;
    }
    for (const key of Object.keys(node)) {
      if (key === 'type') continue;
      visit(node[key], list);
      if (result) return;
    }
  };
  visit(root, null);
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

function recover(source) {
  const stats = { unwrapped: 0, protectionRemoved: 0, junkRemoved: 0, opaqueResolved: 0, unflattened: 0 };
  let ast;
  try {
    ast = parser.parse(source);
  } catch (e) {
    return { ok: false, error: 'parse failed: ' + String(e && e.message || e).slice(0, 160), stats };
  }
  try {
    ast = unwrapTopLevel(ast, stats);
    ast = peelDoBlocks(ast, stats);
    ast = removeProtection(ast, stats);
    ast = removeIntegrityJunk(ast, stats);
    ast = unflatten(ast, stats);
    ast = stripJunk(ast, stats);
    ast = peelDoBlocks(ast, stats);
    const code = gen.generate(ast);
    return { ok: true, code, stats };
  } catch (e) {
    return { ok: false, error: 'recovery failed: ' + String(e && e.message || e).slice(0, 160), stats };
  }
}

module.exports = { recover, evalConst, unwrapTopLevel, removeProtection, unflatten, stripJunk, walkTree, filterTree, findParentList };
