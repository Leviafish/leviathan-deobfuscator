'use strict';

const MAX_RECURSION_DEPTH = 1024;
const MAX_FOLDED_STRING_LENGTH = 16 * 1024 * 1024;

function analysisLimitError(code, message, limit) {
  const err = new Error('[analysis] ' + message);
  err.name = 'StabilityLimitError';
  err.code = code;
  err.limit = limit;
  return err;
}

function recursionError(limit) {
  return analysisLimitError('ERR_RECURSION_DEPTH', 'maximum nesting depth exceeded (limit ' + limit + ')', limit);
}

function walk(node, visitor, parents, depth, ancestors) {
  const currentDepth = depth || 0;
  if (currentDepth > MAX_RECURSION_DEPTH) throw recursionError(MAX_RECURSION_DEPTH);
  ancestors = ancestors || new Set();

  if (Array.isArray(node)) {
    if (ancestors.has(node)) throw analysisLimitError('ERR_AST_CYCLE', 'cyclic AST array detected', MAX_RECURSION_DEPTH);
    ancestors.add(node);
    try {
      for (const item of node) walk(item, visitor, parents, currentDepth + 1, ancestors);
    } finally {
      ancestors.delete(node);
    }
    return;
  }
  if (!node || typeof node !== 'object') return;
  if (ancestors.has(node)) throw analysisLimitError('ERR_AST_CYCLE', 'cyclic AST node detected', MAX_RECURSION_DEPTH);
  ancestors.add(node);
  parents = parents || [];
  let pushed = false;
  try {
    if (typeof node.type === 'string') {
      const stop = visitor(node, parents);
      if (stop === false) return;
      parents.push(node);
      pushed = true;
    }
    for (const key of Object.keys(node)) {
      if (key === 'type' || key.charCodeAt(0) === 95) continue;
      const v = node[key];
      if (Array.isArray(v)) {
        walk(v, visitor, parents, currentDepth + 1, ancestors);
      } else if (v && typeof v === 'object') {
        walk(v, visitor, parents, currentDepth + 1, ancestors);
      }
    }
  } finally {
    if (pushed) parents.pop();
    ancestors.delete(node);
  }
}

function buildScopes(chunk) {
  const scopes = [];
  const scopeStack = [];
  const pendingMetadata = [];
  let scopeDepth = 0;
  function newScope(type, fnNode) {
    const s = { type, names: new Map(), parent: scopeStack[scopeStack.length - 1] || null, node: fnNode || null, refs: [] };
    scopes.push(s);
    return s;
  }
  function declare(scope, name, node, holder) {
    if (!scope.names.has(name)) scope.names.set(name, { count: 0, writes: 0, reads: 0, kind: 'local', node, holders: [] });
    const entry = scope.names.get(name);
    entry.count++;
    if (holder) entry.holders.push(holder);
  }
  function declareBlockLocals(block) {
    const scope = scopeStack[scopeStack.length - 1];
    for (const st of block.body || []) {
      if (st.type === 'LocalStatement') for (let i = 0; i < st.names.length; i++) declare(scope, st.names[i], st, { node: st, kind: 'names', index: i });
      if (st.type === 'LocalFunctionDeclaration') declare(scope, st.identifier, st, { node: st, kind: 'identifier' });
    }
  }
  function resolve(scope, name) {
    let s = scope;
    while (s) {
      if (s.names.has(name)) return { scope: s, entry: s.names.get(name) };
      s = s.parent;
    }
    return null;
  }
  function visitFunction(node) {
    if (++scopeDepth > MAX_RECURSION_DEPTH) {
      scopeDepth--;
      throw recursionError(MAX_RECURSION_DEPTH);
    }
    try {
      return visitFunctionInner(node);
    } finally {
      scopeDepth--;
    }
  }

  function visitFunctionInner(node) {
    const scope = newScope('function', node);
    for (let i = 0; i < node.params.length; i++) declare(scope, node.params[i], node, { node, kind: 'param', index: i });
    if (node.body) {
      scopeStack.push(scope);
      declareBlockLocals(node.body);
      walkBody(node.body);
      scopeStack.pop();
    }
  }
  function visitBlock(block, freshScope) {
    if (freshScope) {
      const scope = newScope('block', null);
      scopeStack.push(scope);
      declareBlockLocals(block);
      walkBody(block);
      scopeStack.pop();
    } else {
      declareBlockLocals(block);
      walkBody(block);
    }
  }
  function visitStatement(st) {
    if (++scopeDepth > MAX_RECURSION_DEPTH) {
      scopeDepth--;
      throw recursionError(MAX_RECURSION_DEPTH);
    }
    try {
      return visitStatementInner(st);
    } finally {
      scopeDepth--;
    }
  }

  function visitStatementInner(st) {
    switch (st.type) {
      case 'LocalStatement':
        for (const e of st.init) visitExpr(e, scopeStack[scopeStack.length - 1]);
        break;
      case 'AssignmentStatement':
        for (const t of st.targets) visitExpr(t, scopeStack[scopeStack.length - 1]);
        for (const e of st.init) visitExpr(e, scopeStack[scopeStack.length - 1]);
        break;
      case 'ExpressionStatement':
        visitExpr(st.expression, scopeStack[scopeStack.length - 1]);
        break;
      case 'FunctionDeclaration':
      case 'LocalFunctionDeclaration': {
        const scope = scopeStack[scopeStack.length - 1];
        if (st.type === 'LocalFunctionDeclaration') {
          declare(scope, st.identifier, st);
          visitFunction(st);
        } else {
          for (const part of st.identifier || []) {
            if (part && !/^[A-Za-z_]\w*$/.test(part) === false) {}
          }
          visitExpr({ type: 'Identifier', name: (st.identifier || ['?'])[0] }, scope);
          visitFunction(st);
        }
        break;
      }
      case 'IfStatement':
        for (const cl of st.clauses) {
          visitExpr(cl.condition, scopeStack[scopeStack.length - 1]);
          visitBlock(cl.body, true);
        }
        if (st.elseBody) visitBlock(st.elseBody, true);
        break;
      case 'WhileStatement':
        visitExpr(st.condition, scopeStack[scopeStack.length - 1]);
        visitBlock(st.body, true);
        break;
      case 'RepeatStatement':
        visitExpr(st.condition, scopeStack[scopeStack.length - 1]);
        visitBlock(st.body, true);
        break;
      case 'DoStatement':
        visitBlock(st.body, true);
        break;
      case 'ForNumericStatement': {
        const scope = newScope('for', null);
        declare(scope, st.variable, st, { node: st, kind: 'variable' });
        scopeStack.push(scope);
        visitExpr(st.start, scope);
        visitExpr(st.end, scope);
        if (st.step) visitExpr(st.step, scope);
        walkBody(st.body);
        scopeStack.pop();
        break;
      }
      case 'ForGenericStatement': {
        const scope = newScope('for', null);
        for (let i = 0; i < st.variables.length; i++) declare(scope, st.variables[i], st, { node: st, kind: 'variables', index: i });
        scopeStack.push(scope);
        for (const it of st.iterators) visitExpr(it, scope);
        walkBody(st.body);
        scopeStack.pop();
        break;
      }
      case 'ReturnStatement':
        for (const e of st.arguments) visitExpr(e, scopeStack[scopeStack.length - 1]);
        break;
    }
  }
  function walkBody(body) {
    for (const st of body) visitStatement(st);
  }
  function visitExpr(node, scope) {
    if (++scopeDepth > MAX_RECURSION_DEPTH) {
      scopeDepth--;
      throw recursionError(MAX_RECURSION_DEPTH);
    }
    try {
      return visitExprInner(node, scope);
    } finally {
      scopeDepth--;
    }
  }

  function visitExprInner(node, scope) {
    if (!node || typeof node.type !== 'string') return;
    switch (node.type) {
      case 'Identifier': {
        const r = resolve(scope, node.name);
        if (r) {
          r.entry.reads++;
          pendingMetadata.push({ node, decl: r.entry, scope: r.scope });
        }
        break;
      }
      case 'NumericLiteral':
      case 'StringLiteral':
      case 'BooleanLiteral':
      case 'NilLiteral':
      case 'VarargLiteral':
        break;
      case 'ParenExpression':
        visitExpr(node.expression, scope);
        break;
      case 'UnaryExpression':
        visitExpr(node.operand, scope);
        break;
      case 'BinaryExpression':
      case 'LogicalExpression':
        visitExpr(node.left, scope);
        visitExpr(node.right, scope);
        break;
      case 'CallExpression':
        visitExpr(node.base, scope);
        for (const a of node.arguments) visitExpr(a, scope);
        break;
      case 'TableCallExpression':
        visitExpr(node.base, scope);
        visitExpr(node.arguments[0], scope);
        break;
      case 'StringCallExpression':
        visitExpr(node.base, scope);
        visitExpr(node.argument, scope);
        break;
      case 'MemberExpression':
        visitExpr(node.base, scope);
        break;
      case 'IndexExpression':
        visitExpr(node.base, scope);
        visitExpr(node.index, scope);
        break;
      case 'TableConstructorExpression':
        for (const f of node.fields) {
          if (f.type === 'KeyValue') {
            visitExpr(f.key, scope);
            visitExpr(f.value, scope);
          } else visitExpr(f.value, scope);
        }
        break;
      case 'FunctionExpression':
        visitFunction(node);
        break;
    }
  }
  const root = newScope('root', null);
  scopeStack.push(root);
  if (chunk.type === 'Chunk') {
    declareBlockLocals(chunk.body);
    walkBody(chunk.body);
  }
  scopeStack.pop();
  const applied = [];
  try {
    for (const item of pendingMetadata) {
      item.node.__decl = item.decl;
      item.node.__scope = item.scope;
      applied.push(item.node);
    }
  } catch (err) {
    for (const node of applied) {
      try {
        delete node.__decl;
        delete node.__scope;
      } catch {}
    }
    throw err;
  }
  return { scopes, root };
}

const FOLDABLE = new Set(['+', '-', '*', '%', '..', '==', '~=', '<', '>', '<=', '>=']);

function foldNumber(a, op, b) {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '%': return b !== 0 ? ((a % b) + b) % b : NaN;
    case '..': return null;
    default: return null;
  }
}

function compareLiterals(a, op, b) {
  switch (op) {
    case '==': return a === b;
    case '~=': return a !== b;
    case '<': return a < b;
    case '>': return a > b;
    case '<=': return a <= b;
    case '>=': return a >= b;
    default: return null;
  }
}

function foldConstants(root) {
  const pending = [];
  const replace = (node, replacement) => {
    pending.push({ node, replacement });
  };
  walk(root, (node) => {
    if (node.type === 'BinaryExpression') {
      const { operator, left, right } = node;
      if (operator === '..' && left.type === 'StringLiteral' && right.type === 'StringLiteral') {
        if (left.value.length + right.value.length > MAX_FOLDED_STRING_LENGTH) {
          throw analysisLimitError('ERR_FOLDED_STRING_TOO_LARGE', 'constant-folded string exceeds the ' + (MAX_FOLDED_STRING_LENGTH / 1024 / 1024) + ' MB limit', MAX_FOLDED_STRING_LENGTH);
        }
        let value;
        try {
          value = left.value + right.value;
        } catch (err) {
          if (err instanceof RangeError) {
            throw analysisLimitError('ERR_FOLDED_STRING_TOO_LARGE', 'constant-folded string exceeds the engine string limit', MAX_FOLDED_STRING_LENGTH);
          }
          throw err;
        }
        replace(node, { type: 'StringLiteral', value, raw: '"' + value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"' });
        return;
      }
      if (left.type === 'NumericLiteral' && right.type === 'NumericLiteral' && FOLDABLE.has(operator)) {
        if (['==', '~=', '<', '>', '<=', '>='].includes(operator)) {
          const r = compareLiterals(left.value, operator, right.value);
          if (r != null) {
            replace(node, { type: 'BooleanLiteral', value: r });
            return;
          }
        } else {
          const r = foldNumber(left.value, operator, right.value);
          if (r != null && Number.isFinite(r) && Math.abs(r) < 1e15) {
            replace(node, { type: 'NumericLiteral', value: r, raw: Number.isInteger(r) ? (r < 0 ? '(' + r + ')' : String(r)) : '(' + (Math.round(r * 1e10) / 1e10) + ')' });
            return;
          }
        }
      }
    }
    if (node.type === 'UnaryExpression' && node.operator === 'not' && node.operand.type === 'UnaryExpression' && node.operand.operator === 'not') {
      replace(node, node.operand.operand);
      return;
    }
    if (node.type === 'UnaryExpression' && node.operator === '-' && node.operand.type === 'NumericLiteral') {
      const v = -node.operand.value;
      replace(node, { type: 'NumericLiteral', value: v, raw: v < 0 ? '(' + v + ')' : String(v) });
      return;
    }
    if (node.type === 'ParenExpression' && ['NumericLiteral', 'StringLiteral', 'Identifier'].includes(node.expression.type)) {
      replace(node, node.expression);
      return;
    }
    if (node.type === 'LogicalExpression' && node.operator === 'and' && node.left.type === 'BooleanLiteral' && node.left.value === true) {
      replace(node, node.right);
      return;
    }
    if (node.type === 'LogicalExpression' && node.operator === 'or' && node.left.type === 'BooleanLiteral' && node.left.value === false) {
      replace(node, node.right);
      return;
    }
  });
  for (const item of pending) {
    for (const k of Object.keys(item.node)) delete item.node[k];
    Object.assign(item.node, item.replacement);
  }
  return pending.length;
}

function constantPropagation(chunk, scopes) {
  let propagated = 0;
  const singleAssign = new Map();
  walk(chunk, (node, parents) => {
    if (node.type === 'LocalStatement' && node.init.length === node.names.length) {
      for (let i = 0; i < node.names.length; i++) {
        const init = node.init[i];
        const isLiteral = ['NumericLiteral', 'StringLiteral', 'BooleanLiteral', 'NilLiteral'].includes(init.type);
        if (isLiteral) {
          const key = node.__scopeKey + ':' + node.names[i];
          if (!singleAssign.has(key)) singleAssign.set(key, { init, parent: parents[parents.length - 1] });
          else singleAssign.set(key, null);
        }
      }
    }
  });
  return propagated;
}

function removeDeadCode(chunk) {
  const blockEdits = [];
  const nodeEdits = [];
  let removed = 0;
  function planCleanBlock(block) {
    if (!block || !Array.isArray(block.body)) return;
    let seenTerminator = false;
    const kept = [];
    let blockRemoved = 0;
    for (const st of block.body) {
      if (seenTerminator && !['LabelStatement', 'FunctionDeclaration', 'LocalFunctionDeclaration'].includes(st.type)) {
        blockRemoved++;
        continue;
      }
      kept.push(st);
      if (st.type === 'ReturnStatement' || st.type === 'BreakStatement' || st.type === 'GotoStatement') seenTerminator = true;
    }
    if (blockRemoved) {
      removed += blockRemoved;
      blockEdits.push({ block, body: kept });
    }
  }
  walk(chunk, (node) => {
    if (node.type === 'IfStatement' && node.clauses.length === 1 && node.clauses[0].condition.type === 'BooleanLiteral') {
      if (node.clauses[0].condition.value === true) {
        nodeEdits.push({ node, replacement: { type: 'DoStatement', body: node.clauses[0].body } });
      }
    }
    planCleanBlock(node.body);
    if (node.elseBody) planCleanBlock(node.elseBody);
    if (node.clauses) for (const cl of node.clauses) planCleanBlock(cl.body);
  });
  for (const edit of nodeEdits) {
    for (const k of Object.keys(edit.node)) delete edit.node[k];
    Object.assign(edit.node, edit.replacement);
  }
  for (const edit of blockEdits) edit.block.body = edit.body;
  return removed;
}

function simplifyExpressions(chunk) {
  const pending = [];
  walk(chunk, (node) => {
    if (node.type === 'ParenExpression' && ['NumericLiteral', 'StringLiteral', 'Identifier', 'MemberExpression'].includes(node.expression.type)) {
      pending.push({ node, replacement: node.expression });
    }
  });
  for (const item of pending) {
    for (const k of Object.keys(item.node)) delete item.node[k];
    Object.assign(item.node, item.replacement);
  }
  return pending.length;
}

function cfgStats(chunk) {
  let functions = 0;
  let blocks = 0;
  let loops = 0;
  let branches = 0;
  walk(chunk, (node) => {
    if (node.type === 'FunctionExpression' || node.type === 'FunctionDeclaration' || node.type === 'LocalFunctionDeclaration') functions++;
    if (node.type === 'IfStatement') branches++;
    if (node.type === 'WhileStatement' || node.type === 'RepeatStatement' || node.type === 'ForNumericStatement' || node.type === 'ForGenericStatement') loops++;
    if (['Chunk', 'FunctionExpression', 'FunctionDeclaration', 'LocalFunctionDeclaration', 'IfStatement', 'WhileStatement', 'RepeatStatement', 'DoStatement', 'ForNumericStatement', 'ForGenericStatement'].includes(node.type)) blocks++;
  });
  return { functions, blocks, loops, branches, edges: blocks + loops + branches };
}

module.exports = { walk, buildScopes, foldConstants, constantPropagation, removeDeadCode, simplifyExpressions, cfgStats };
