'use strict';

const MAX_RECURSION_DEPTH = 1024;
const MAX_INDENT_DEPTH = 1024;

let generationDepth = 0;

function generationLimitError(code, message, limit) {
  const err = new Error('[lua-gen] ' + message);
  err.name = 'StabilityLimitError';
  err.code = code;
  err.limit = limit;
  return err;
}

function withGenerationDepth(fn) {
  if (++generationDepth > MAX_RECURSION_DEPTH) {
    generationDepth--;
    throw generationLimitError('ERR_RECURSION_DEPTH', 'maximum nesting depth exceeded (limit ' + MAX_RECURSION_DEPTH + ')', MAX_RECURSION_DEPTH);
  }
  try {
    return fn();
  } finally {
    generationDepth--;
  }
}

const PREC = {
  or: 1,
  and: 2,
  '<': 3, '>': 3, '<=': 3, '>=': 3, '~=': 3, '==': 3,
  '|': 4,
  '~': 5,
  '&': 6,
  '<<': 7, '>>': 7,
  '..': 9,
  '+': 10, '-': 10,
  '*': 11, '/': 11, '//': 11, '%': 11,
  unary: 12,
  '^': 14,
};

function escapeString(value) {
  let out = '"';
  for (const ch of value) {
    const c = ch.codePointAt(0);
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\r') out += '\\r';
    else if (c < 32) out += '\\' + c;
    else out += ch;
  }
  return out + '"';
}

function isNumLike(node) {
  return node && node.type === 'NumericLiteral';
}

function joinStmts(arr) {
  const out = [];
  for (const s of arr) {
    if (!s) continue;
    const trimmed = s.trimStart();
    if (trimmed.startsWith('(') && out.length) {
      out[out.length - 1] = out[out.length - 1].replace(/\s+$/, '') + ';';
    }
    out.push(s);
  }
  return out.join('\n');
}

function generate(node, indentLevel = 0, indentUnit = '    ') {
  try {
    return withGenerationDepth(() => generateInternal(node, indentLevel, indentUnit));
  } catch (err) {
    if (err && err.code) throw err;
    if (err instanceof RangeError) {
      throw generationLimitError('ERR_GENERATOR_RANGE', 'source generation range failure: ' + String(err.message || err).slice(0, 120), MAX_RECURSION_DEPTH);
    }
    throw err;
  }
}

function generateInternal(node, indentLevel = 0, indentUnit = '    ') {
  if (!node || typeof node !== 'object') throw generationLimitError('ERR_INVALID_AST', 'cannot generate a missing AST node', 1);
  if (!Number.isInteger(indentLevel) || indentLevel < 0 || indentLevel > MAX_INDENT_DEPTH) {
    throw generationLimitError('ERR_INDENT_DEPTH', 'indent depth exceeds the limit of ' + MAX_INDENT_DEPTH, MAX_INDENT_DEPTH);
  }
  const pad = indentUnit.repeat(indentLevel);
  switch (node.type) {
    case 'Chunk':
      return joinStmts(node.body.map((st) => generate(st, indentLevel, indentUnit))) + '\n';
    case 'Block':
      return joinStmts(node.body.map((st) => generate(st, indentLevel, indentUnit)));
    case 'LocalStatement': {
      const names = node.names.join(', ');
      if (!node.init.length) return pad + 'local ' + names;
      return pad + 'local ' + names + ' = ' + node.init.map((e) => generateExpr(e, 0)).join(', ');
    }
    case 'AssignmentStatement': {
      const targets = node.targets.map((e) => generateExpr(e, 0, indentLevel)).join(', ');
      if (node.compound) return pad + targets + ' ' + node.compound + '= ' + node.init.map((e) => generateExpr(e, 0, indentLevel)).join(', ');
      return pad + targets + ' = ' + node.init.map((e) => generateExpr(e, 0, indentLevel)).join(', ');
    }
    case 'ExpressionStatement':
      return pad + generateExpr(node.expression, 0);
    case 'FunctionDeclaration':
    case 'LocalFunctionDeclaration': {
      const isLocal = node.type === 'LocalFunctionDeclaration';
      const name = isLocal ? node.identifier : (node.identifier || []).join(node.isMethod && node.identifier && node.identifier.length > 1 ? ':' : '.');
      const head = (isLocal ? 'local function ' : 'function ') + name;
      return pad + head + genParams(node) + '\n' + genBody(node.body, indentLevel + 1, indentUnit) + '\n' + pad + 'end';
    }
    case 'FunctionExpression':
      return 'function' + genParams(node) + '\n' + genBody(node.body, indentLevel + 1, indentUnit) + '\n' + pad + 'end';
    case 'IfStatement': {
      let out = '';
      node.clauses.forEach((cl, idx) => {
        const head = idx === 0 ? 'if' : 'elseif';
        out += (idx === 0 ? pad : pad) + head + ' ' + generateExpr(cl.condition, 0) + ' then\n';
        out += genBody(cl.body, indentLevel + 1, indentUnit) + '\n';
      });
      if (node.elseBody) {
        out += pad + 'else\n';
        out += genBody(node.elseBody, indentLevel + 1, indentUnit) + '\n';
      }
      out += pad + 'end';
      return out;
    }
    case 'WhileStatement':
      return pad + 'while ' + generateExpr(node.condition, 0) + ' do\n' + genBody(node.body, indentLevel + 1, indentUnit) + '\n' + pad + 'end';
    case 'RepeatStatement':
      return pad + 'repeat\n' + genBody(node.body, indentLevel + 1, indentUnit) + '\n' + pad + 'until ' + generateExpr(node.condition, 0);
    case 'DoStatement':
      return pad + 'do\n' + genBody(node.body, indentLevel + 1, indentUnit) + '\n' + pad + 'end';
    case 'ForNumericStatement':
      return (
        pad + 'for ' + node.variable + ' = ' + generateExpr(node.start, 0) + ', ' + generateExpr(node.end, 0) +
        (node.step ? ', ' + generateExpr(node.step, 0) : '') + ' do\n' + genBody(node.body, indentLevel + 1, indentUnit) + '\n' + pad + 'end'
      );
    case 'ForGenericStatement':
      return (
        pad + 'for ' + node.variables.join(', ') + ' in ' + node.iterators.map((e) => generateExpr(e, 0)).join(', ') +
        ' do\n' + genBody(node.body, indentLevel + 1, indentUnit) + '\n' + pad + 'end'
      );
    case 'ReturnStatement':
      return pad + 'return' + (node.arguments.length ? ' ' + node.arguments.map((e) => generateExpr(e, 0)).join(', ') : '');
    case 'BreakStatement':
      return pad + 'break';
    case 'ContinueStatement':
      return pad + 'continue';
    case 'LabelStatement':
      return pad + '::' + node.label + '::';
    case 'GotoStatement':
      return pad + 'goto ' + node.label;
    default:
      return pad + generateExpr(node, 0);
  }
}

function genParams(node) {
  // Methods (`function T:foo(...)`) imply `self` — parser adds it to params, don't print it twice.
  let params = node.params || [];
  if (node.isMethod && params.length && params[0] === 'self') params = params.slice(1);
  return '(' + params.join(', ') + (node.isVararg ? (params.length ? ', ' : '') + '...' : '') + ')';
}

function genBody(body, level, unit) {
  return joinStmts(body.map((st) => generate(st, level, unit)));
}

function generateExpr(node, parentPrec, ind) {
  try {
    return withGenerationDepth(() => generateExprInternal(node, parentPrec, ind));
  } catch (err) {
    if (err && err.code) throw err;
    if (err instanceof RangeError) {
      throw generationLimitError('ERR_GENERATOR_RANGE', 'expression generation range failure: ' + String(err.message || err).slice(0, 120), MAX_RECURSION_DEPTH);
    }
    throw err;
  }
}

function generateExprInternal(node, parentPrec, ind) {
  if (!node || typeof node !== 'object') throw generationLimitError('ERR_INVALID_AST', 'cannot generate a missing expression node', 1);
  const level = ind || 0;
  switch (node.type) {
    case 'Identifier':
      return node.name;
    case 'NumericLiteral':
      if (node.raw && !node.raw.startsWith('-')) return node.raw;
      return node.value < 0 ? '(' + node.value + ')' : String(node.value);
    case 'StringLiteral':
      return node.raw && node.raw.length < 400 ? node.raw : escapeString(node.value);
    case 'BooleanLiteral':
      return node.value ? 'true' : 'false';
    case 'NilLiteral':
      return 'nil';
    case 'VarargLiteral':
      return '...';
    case 'ParenExpression':
      return '(' + generateExpr(node.expression, 0, level) + ')';
    case 'FunctionExpression':
      return 'function' + genParams(node) + '\n' + genBody(node.body, level + 1) + '\n' + '    '.repeat(level) + 'end';
    case 'CallExpression': {
      // a function expression base must be parenthesised: `function() end()` is invalid Lua
      const base = node.base;
      const baseStr = (base && base.type === 'FunctionExpression')
        ? '(' + generateExpr(base, 0, level) + ')'
        : generateExpr(base, 0, level);
      return baseStr + '(' + node.arguments.map((a) => generateExpr(a, 0, level)).join(', ') + ')';
    }
    case 'TableCallExpression':
      // Luau rejects `f{...}` as ambiguous — always parenthesise the table argument
      return generateExpr(node.base, 999, level) + '(' + generateExpr(node.arguments[0], 0, level) + ')';
    case 'StringCallExpression':
      // `f "str"` is ambiguous in Luau — always use the call syntax
      return generateExpr(node.base, 999, level) + '(' + generateExpr(node.argument, 0, level) + ')';
    case 'MemberExpression':
      return generateExpr(node.base, 999, level) + node.indexer + node.identifier;
    case 'IndexExpression':
      return generateExpr(node.base, 999, level) + '[' + generateExpr(node.index, 0, level) + ']';
    case 'TableConstructorExpression': {
      if (!node.fields.length) return '{}';
      const parts = node.fields.map((f) => {
        if (f.type === 'KeyValue') {
          if (f.shorthand && f.key && f.key.type === 'Identifier') return f.key.name + ' = ' + generateExpr(f.value, 0, level + 1);
          return '[' + generateExpr(f.key, 0, level + 1) + '] = ' + generateExpr(f.value, 0, level + 1);
        }
        return generateExpr(f.value, 0, level + 1);
      });
      const single = node.fields.length === 1 && !parts[0].includes('\n');
      if (single) return '{' + parts[0] + '}';
      return '{\n' + parts.map((p) => '    '.repeat(level + 1) + p + (p.endsWith(';') || p.endsWith(',') ? '' : ';')).join('\n') + '\n' + '    '.repeat(level) + '}';
    }
    case 'LogicalExpression':
    case 'BinaryExpression': {
      const prec = PREC[node.operator] || 0;
      // `..` and `^` are right-associative; everything else is left-associative.
      // For a left-associative operator the right operand needs parentheses when it
      // has the same precedence (a - (b - c) must not become a - b - c).
      const rightAssoc = node.operator === '..' || node.operator === '^';
      const left = generateExpr(node.left, prec, level);
      const right = generateExpr(node.right, rightAssoc ? prec : prec + 1, level);
      const str = left + ' ' + node.operator + ' ' + right;
      return parentPrec > prec ? '(' + str + ')' : str;
    }
    case 'UnaryExpression': {
      const operand = generateExpr(node.operand, PREC.unary, level);
      const str = node.operator === '-' || node.operator === '#' || node.operator === '~' ? node.operator + operand : node.operator + ' ' + operand;
      return parentPrec > PREC.unary ? '(' + str + ')' : str;
    }
    case 'IfExpression': {
      // Luau if-expression. It is always parenthesised: the expression has a
      // very low precedence and a bare `if` would swallow the call it is
      // passed to (`f(if c then a else b)` reads as a call on the branch).
      const s = 'if ' + generateExpr(node.condition, 0, level) +
        ' then ' + generateExpr(node.consequent, 0, level) +
        (node.alternate ? ' else ' + generateExpr(node.alternate, 0, level) : '');
      return '(' + s + ')';
    }
    default:
      return 'nil';
  }
}

module.exports = { generate, generateExpr, escapeString };
