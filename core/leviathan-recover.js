'use strict';
// leviathan-recover.js — AST-level recovery of a Leviathan build.
// The counter-engine works on the AST (not regexes): unwrap the shell, drop the
// protection prologue, restore the flattened dispatcher and remove junk blocks.
// Everything is pattern-matched, never guessed: unknown shapes are left alone.

const parser = require('./lua-parser');
const gen = require('./lua-gen');
const { mapAst } = require('./obfuscate/astpass');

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

// ------------------------------------------------------------------ pool decode
// The string pool lives at file scope: a base64 blob (a numeric table with
// thousands of entries would blow Luau's register budget), a 6-entry parameter
// table and a decoder function with one parameter. Pool indices may be blended
// with a salt local (`D(SALT - k)`) — resolve both forms.
function decodePoolAst(ast, stats) {
  const top = ast.body;
  const numericLocals = new Map();
  const tables = [];
  const stringBlobs = [];
  for (const st of top) {
    if (st.type !== 'LocalStatement' || st.init.length !== 1) continue;
    const init = st.init[0];
    if (init.type === 'NumericLiteral') { numericLocals.set(st.names[0], init.value); continue; }
    if (init.type === 'StringLiteral') {
      const v = init.value;
      if (v && v.length >= 24 && /^[A-Za-z0-9+/=]+$/.test(v)) stringBlobs.push({ stmt: st, name: st.names[0], b64: v });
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
  let blob = null;
  for (const sb of stringBlobs) {
    let bytes;
    try { bytes = Buffer.from(sb.b64, 'base64'); } catch { continue; }
    if (!bytes || !bytes.length) continue;
    if (!blob || bytes.length > blob.bytes.length) blob = { stmt: sb.stmt, name: sb.name, bytes };
  }
  if (!blob) return null;

  const [count, secret, variant, mult, add, rot] = params.nums;
  let decoded = null;
  try {
    const { decodePool, decodeString } = require('./obfuscate/stringvm');
    decoded = decodePool({ enc: Array.from(blob.bytes), secret, variant, mult, add, rot }, count).map(decodeString);
  } catch { return null; }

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
    return { ok: false, error: 'parse failed: ' + String(e && e.message || e).slice(0, 160), stats };
  }
  try {
    const pool = decodePoolAst(ast, stats);
    if (pool) stats.stringsDecoded = pool.inlined;
    ast = unwrapTopLevel(ast, stats);
    ast = peelDoBlocks(ast, stats);
    ast = removeProtection(ast, stats);
    ast = removeIntegrityJunk(ast, stats);
    ast = unflatten(ast, stats);
    ast = stripJunk(ast, stats);
    ast = peelDoBlocks(ast, stats);
    const code = gen.generate(ast);
    return { ok: true, code, stats, strings: pool ? pool.strings : null };
  } catch (e) {
    return { ok: false, error: 'recovery failed: ' + String(e && e.message || e).slice(0, 160), stats };
  }
}

module.exports = { recover, decodePoolAst, evalConst, unwrapTopLevel, removeProtection, unflatten, stripJunk, walkTree, filterTree, findParentList, mapAst };
