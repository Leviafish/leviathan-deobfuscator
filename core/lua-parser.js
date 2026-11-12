'use strict';

const KEYWORDS = new Set(['and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function', 'goto', 'if', 'in', 'local', 'nil', 'not', 'or', 'repeat', 'return', 'then', 'true', 'until', 'while', 'continue']);

// The order matters: the tokenizer takes the FIRST match, so every compound
// operator must come before the operator it starts with (`//=` before `//`,
// `..=` before `..`, `>>=` before `>>`).
const PUNCT = ['+=', '-=', '*=', '/=', '//=', '%=', '..=', '^=', '<<=', '>>=', '<<', '>>', '//', '==', '~=', '<=', '>=', '::', '...', '..', '+', '-', '*', '/', '%', '^', '#', '=', '<', '>', '(', ')', '{', '}', '[', ']', ';', ':', ',', '.', '&', '|', '~', '?'];

function isDigit(c) {
  return c >= '0' && c <= '9';
}
function isHex(c) {
  return isDigit(c) || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F');
}
function isAlpha(c) {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_';
}
function isAlnum(c) {
  return isAlpha(c) || isDigit(c);
}

function tokenize(src) {
  const tokens = [];
  let i = 0;
  const n = src.length;
  let line = 1;
  while (i < n) {
    const c = src[i];
    if (c === '\n') {
      line++;
      i++;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\v' || c === '\f') {
      i++;
      continue;
    }
    if (c === '-' && src[i + 1] === '-') {
      i += 2;
      if (src[i] === '[') {
        const m = /^\[(=*)\[/.exec(src.slice(i, i + 64));
        if (m) {
          const close = ']' + m[1] + ']';
          const j = src.indexOf(close, i);
          const seg = j === -1 ? src.slice(i) : src.slice(i, j + close.length);
          line += (seg.match(/\n/g) || []).length;
          i = j === -1 ? n : j + close.length;
          continue;
        }
      }
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '[') {
      const m = /^\[(=*)\[/.exec(src.slice(i, i + 64));
      if (m) {
        const eq = m[1];
        const close = ']' + eq + ']';
        const j = src.indexOf(close, i + m[0].length);
        const end = j === -1 ? n : j + close.length;
        const raw = src.slice(i, end);
        tokens.push({ type: 'string', value: raw.slice(m[0].length, raw.length - close.length), raw, line });
        line += (raw.match(/\n/g) || []).length;
        i = end;
        continue;
      }
    }
    if (c === '"' || c === "'") {
      const q = c;
      let j = i + 1;
      let raw = q;
      let value = '';
      let bad = false;
      while (j < n) {
        const ch = src[j];
        if (ch === '\\') {
          const r = readEscape(src, j);
          if (r == null) {
            bad = true;
            break;
          }
          value += r.value;
          raw += src.slice(j, r.next);
          j = r.next;
          continue;
        }
        if (ch === q) {
          raw += ch;
          j++;
          break;
        }
        if (ch === '\n') {
          bad = true;
          break;
        }
        value += ch;
        raw += ch;
        j++;
      }
      if (bad || j > n) throw parseError('unterminated string', line);
      tokens.push({ type: 'string', value, raw, line });
      i = j;
      continue;
    }
    if (isDigit(c) || (c === '.' && isDigit(src[i + 1]))) {
      const r = readNumber(src, i);
      tokens.push({ type: 'number', value: r.value, raw: r.raw, line });
      i = r.next;
      continue;
    }
    if (isAlpha(c)) {
      let j = i;
      while (j < n && isAlnum(src[j])) j++;
      const word = src.slice(i, j);
      tokens.push({ type: KEYWORDS.has(word) ? 'keyword' : 'name', value: word, line });
      i = j;
      continue;
    }
    let matched = null;
    for (const p of PUNCT) {
      if (src.startsWith(p, i)) {
        matched = p;
        break;
      }
    }
    if (!matched) {
      throw parseError('unexpected character ' + JSON.stringify(c), line);
    }
    tokens.push({ type: 'punct', value: matched, line });
    i += matched.length;
  }
  tokens.push({ type: 'eof', value: '<eof>', line });
  return tokens;
}

function readEscape(src, j) {
  const c = src[j + 1];
  if (c == null) return null;
  if (c === 'a') return { value: '\x07', next: j + 2 };
  if (c === 'b') return { value: '\x08', next: j + 2 };
  if (c === 'f') return { value: '\x0c', next: j + 2 };
  if (c === 'n') return { value: '\n', next: j + 2 };
  if (c === 'r') return { value: '\r', next: j + 2 };
  if (c === 't') return { value: '\t', next: j + 2 };
  if (c === 'v') return { value: '\x0b', next: j + 2 };
  if (c === '\\') return { value: '\\', next: j + 2 };
  if (c === '"') return { value: '"', next: j + 2 };
  if (c === "'") return { value: "'", next: j + 2 };
  if (c === '\n') return { value: '\n', next: j + 2 };
  if (c === 'z') {
    let k = j + 2;
    while (k < src.length && /[ \t\r\n]/.test(src[k])) k++;
    return { value: '', next: k };
  }
  if (c === 'x') {
    const m = /^\\x([0-9a-fA-F]{2})/.exec(src.slice(j));
    if (!m) return { value: c, next: j + 2 };
    return { value: String.fromCharCode(parseInt(m[1], 16)), next: j + 4 };
  }
  if (c === '{') return { value: '{', next: j + 2 };
  if (c === 'u') {
    const m = /^\\u\{([0-9a-fA-F]{1,6})\}/.exec(src.slice(j));
    if (!m) return { value: c, next: j + 2 };
    return { value: String.fromCodePoint(parseInt(m[1], 16)), next: j + m[0].length };
  }
  const m = /^\\(\d{1,3})/.exec(src.slice(j));
  if (m) return { value: String.fromCharCode(parseInt(m[1], 10) & 0xff), next: j + m[0].length };
  return { value: c, next: j + 2 };
}

function readNumber(src, i) {
  let j = i;
  if (src[j] === '0' && (src[j + 1] === 'x' || src[j + 1] === 'X')) {
    j += 2;
    while (j < src.length && (isHex(src[j]) || src[j] === '_')) j++;
    const raw = src.slice(i, j);
    const v = parseInt(raw.slice(2).replace(/_/g, ''), 16);
    return { raw, value: Number.isFinite(v) ? v : 0, next: j };
  }
  if (src[j] === '0' && (src[j + 1] === 'b' || src[j + 1] === 'B')) {
    j += 2;
    while (j < src.length && ((src[j] === '0' || src[j] === '1') || src[j] === '_')) j++;
    const raw = src.slice(i, j);
    const v = parseInt(raw.slice(2).replace(/_/g, ''), 2);
    return { raw, value: Number.isFinite(v) ? v : 0, next: j };
  }
  while (j < src.length && (isDigit(src[j]) || src[j] === '_')) j++;
  if (src[j] === '.' && src[j + 1] !== '.') {
    j++;
    while (j < src.length && (isDigit(src[j]) || src[j] === '_')) j++;
  }
  if (src[j] === 'e' || src[j] === 'E') {
    let k = j + 1;
    if (src[k] === '+' || src[k] === '-') k++;
    if (isDigit(src[k])) {
      k++;
      while (k < src.length && isDigit(src[k])) k++;
      j = k;
    }
  }
  const raw = src.slice(i, j);
  const v = parseFloat(raw.replace(/_/g, ''));
  return { raw, value: Number.isFinite(v) ? v : 0, next: j };
}

function parseError(msg, line) {
  const e = new Error('[lua-parser] ' + msg + ' at line ' + line);
  e.luaParse = true;
  e.line = line;
  return e;
}

const BINARY_PREC = {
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
  '^': 14,
};
const RIGHT_ASSOC = new Set(['..', '^']);

function parseChunk(src) {
  const tokens = tokenize(String(src || ''));
  let pos = 0;
  function peek() {
    return tokens[pos];
  }
  function next() {
    return tokens[pos++];
  }
  function expect(type, value) {
    const t = tokens[pos];
    if (t.type !== type || (value !== undefined && t.value !== value)) {
      throw parseError('expected ' + (value || type) + ' but got ' + t.value, t.line);
    }
    pos++;
    return t;
  }
  function accept(type, value) {
    const t = tokens[pos];
    if (t.type === type && (value === undefined || t.value === value)) {
      pos++;
      return t;
    }
    return null;
  }
  function acceptPunct(value) {
    return accept('punct', value);
  }
  function acceptKeyword(value) {
    return accept('keyword', value);
  }

  function parseBlock(stopKeywords) {
    const body = [];
    while (true) {
      const t = peek();
      if (t.type === 'eof') break;
      if (t.type === 'keyword' && stopKeywords && stopKeywords.includes(t.value)) break;
      const st = parseStatement();
      if (st) body.push(st);
    }
    return body;
  }

  function parseStatement() {
    const t = peek();
    if (t.type === 'punct' && t.value === ';') {
      next();
      return null;
    }
    if (t.type === 'punct' && t.value === '::') {
      next();
      const label = expect('name').value;
      expect('punct', '::');
      return { type: 'LabelStatement', label };
    }
    // Luau type alias: `type Name<T> = SomeType`. The whole declaration is
    // compile-time only, so it is consumed and dropped.
    //
    // `type` is NOT a keyword in Lua — it is only a type alias when a name
    // follows it. `type = 5` (assigning a global) stays an assignment.
    if (t.type === 'name' && t.value === 'type') {
      const t1 = tokens[pos + 1];
      const t2 = tokens[pos + 2];
      if (t1 && t1.type === 'name' && t2 && t2.type === 'punct' && (t2.value === '=' || t2.value === '<')) {
        next();
        next();
        if (acceptPunct('<')) skipTypeAngles();
        expect('punct', '=');
        skipType();
        return null;
      }
    }
    // Luau `export` modifier: `export type X = Y`, `export function f()`.
    // A bare `export` (a global named export) stays an expression.
    if (t.type === 'name' && t.value === 'export') {
      const t1 = tokens[pos + 1];
      if (t1 && ((t1.type === 'name' && t1.value === 'type') || (t1.type === 'keyword' && t1.value === 'function'))) {
        next();
        return parseStatement();
      }
    }
    if (t.type === 'keyword') {
      switch (t.value) {
        case 'local':
          return parseLocal();
        case 'if':
          return parseIf();
        case 'while':
          return parseWhile();
        case 'repeat':
          return parseRepeat();
        case 'do': {
          next();
          const body = parseBlock(['end']);
          expectKeywordEnd();
          return { type: 'DoStatement', body };
        }
        case 'for':
          return parseFor();
        case 'function':
          return parseFunctionDecl();
        case 'return': {
          next();
          const args = [];
          const t2 = peek();
          if (!(t2.type === 'eof' || (t2.type === 'keyword' && ['end', 'else', 'elseif', 'until'].includes(t2.value)) || t2.value === ';')) {
            args.push(...parseExpressionList());
          }
          acceptPunct(';');
          return { type: 'ReturnStatement', arguments: args };
        }
        case 'break':
          next();
          return { type: 'BreakStatement' };
        case 'continue':
          next();
          return { type: 'ContinueStatement' };
        case 'goto': {
          next();
          const label = expect('name').value;
          return { type: 'GotoStatement', label };
        }
      }
    }
    return parseExpressionStatement();
  }

  // ------------------------------------------------------------- Luau types
  //
  // Type annotations are compile-time only: Luau erases them before the code
  // runs, so the obfuscator parses them and DISCARDS them. The scanner is
  // deliberately conservative — a type ends at the first token that cannot
  // continue it, so a function body that starts with an identifier is never
  // swallowed by the return-type annotation.
  const TYPE_CALL_NAMES = new Set(['typeof', 'rawtypeof', 'keyof', 'rawkeyof', 'index']);

  // consumes a balanced bracket group; the opening bracket is already eaten
  function skipTypeGroup() {
    let depth = 1;
    while (depth > 0) {
      const t = peek();
      if (t.type === 'eof') throw parseError('unterminated type annotation', t.line);
      next();
      if (t.type !== 'punct') continue;
      if (t.value === '(' || t.value === '{' || t.value === '[') depth++;
      else if (t.value === ')' || t.value === '}' || t.value === ']') depth--;
    }
  }

  // consumes `<...>`; the `<` is already eaten. `>>` is ONE token but closes
  // TWO levels (`Foo<Bar<Baz>>`), so it decrements by two.
  function skipTypeAngles() {
    let depth = 1;
    while (depth > 0) {
      const t = peek();
      if (t.type === 'eof') throw parseError('unterminated type argument list', t.line);
      next();
      if (t.type !== 'punct') continue;
      if (t.value === '<') depth++;
      else if (t.value === '>') depth--;
      else if (t.value === '>>') depth -= 2;
    }
  }

  function skipTypePrimary() {
    const t = peek();
    if (t.type === 'punct' && (t.value === '(' || t.value === '{')) {
      next();
      skipTypeGroup();
      return;
    }
    if (t.type === 'punct' && t.value === '...') {
      next();
      return;
    }
    if (t.type === 'name' || t.type === 'keyword' || t.type === 'string' || t.type === 'number') {
      next();
      // `typeof(x)`, `keyof<T>` and friends take an argument list
      if (t.type === 'name' && TYPE_CALL_NAMES.has(t.value)) {
        const p = peek();
        if (p.type === 'punct' && p.value === '(') {
          next();
          skipTypeGroup();
        }
      }
      return;
    }
    throw parseError('unexpected token ' + t.value + ' in type annotation', t.line);
  }

  function skipType() {
    skipTypePrimary();
    for (;;) {
      const t = peek();
      if (t.type === 'punct' && t.value === '?') { next(); continue; }
      if (t.type === 'punct' && t.value === '[') { next(); skipTypeGroup(); continue; }
      if (t.type === 'punct' && t.value === '<') { next(); skipTypeAngles(); continue; }
      if (t.type === 'punct' && (t.value === '|' || t.value === '&')) { next(); skipTypePrimary(); continue; }
      if (t.type === 'punct' && t.value === '-') {
        const p = tokens[pos + 1];
        if (p && p.type === 'punct' && p.value === '>') { next(); next(); skipTypePrimary(); continue; }
      }
      break;
    }
  }

  function expectKeywordEnd() {
    expect('keyword', 'end');
  }

  function parseLocal() {
    expect('keyword', 'local');
    if (acceptKeyword('function')) {
      const name = expect('name').value;
      const fn = parseFunctionBody([name], false);
      return { type: 'LocalFunctionDeclaration', identifier: name, ...fn };
    }
    const names = [];
    while (true) {
      names.push(expect('name').value);
      // Luau type annotation: `local x: number = 1`
      if (acceptPunct(':')) skipType();
      if (!acceptPunct(',')) break;
    }
    const init = [];
    if (acceptPunct('=')) init.push(...parseExpressionList());
    return { type: 'LocalStatement', names, init };
  }

  function parseIf() {
    expect('keyword', 'if');
    const clauses = [];
    const condition = parseExpression();
    expect('keyword', 'then');
    const body = parseBlock(['elseif', 'else', 'end']);
    clauses.push({ condition, body });
    while (acceptKeyword('elseif')) {
      const c2 = parseExpression();
      expect('keyword', 'then');
      clauses.push({ condition: c2, body: parseBlock(['elseif', 'else', 'end']) });
    }
    let elseBody = null;
    if (acceptKeyword('else')) {
      elseBody = parseBlock(['end']);
    }
    expectKeywordEnd();
    return { type: 'IfStatement', clauses, elseBody };
  }

  function parseWhile() {
    expect('keyword', 'while');
    const condition = parseExpression();
    expect('keyword', 'do');
    const body = parseBlock(['end']);
    expectKeywordEnd();
    return { type: 'WhileStatement', condition, body };
  }

  function parseRepeat() {
    expect('keyword', 'repeat');
    const body = parseBlock(['until']);
    expect('keyword', 'until');
    const condition = parseExpression();
    return { type: 'RepeatStatement', body, condition };
  }

  function parseFor() {
    expect('keyword', 'for');
    const first = expect('name').value;
    if (acceptPunct('=')) {
      const start = parseExpression();
      expect('punct', ',');
      const end = parseExpression();
      let step = null;
      if (acceptPunct(',')) step = parseExpression();
      expect('keyword', 'do');
      const body = parseBlock(['end']);
      expectKeywordEnd();
      return { type: 'ForNumericStatement', variable: first, start, end, step, body };
    }
    const variables = [first];
    while (acceptPunct(',')) variables.push(expect('name').value);
    expect('keyword', 'in');
    const iterators = parseExpressionList();
    expect('keyword', 'do');
    const body = parseBlock(['end']);
    expectKeywordEnd();
    return { type: 'ForGenericStatement', variables, iterators, body };
  }

  function parseFunctionDecl() {
    expect('keyword', 'function');
    let namePath = [expect('name').value];
    let isMethod = false;
    while (acceptPunct('.')) namePath.push(expect('name').value);
    if (acceptPunct(':')) {
      namePath.push(expect('name').value);
      isMethod = true;
    }
    const fn = parseFunctionBody(namePath, isMethod);
    return { type: 'FunctionDeclaration', identifier: namePath, isMethod, ...fn };
  }

  function parseFunctionBody(namePath, isMethod) {
    // Luau generic parameter list: `function f<T, U>(...)`
    if (peek().type === 'punct' && peek().value === '<') {
      next();
      skipTypeAngles();
    }
    expect('punct', '(');
    const params = isMethod ? ['self'] : [];
    let isVararg = false;
    if (!acceptPunct(')')) {
      while (true) {
        const t = peek();
        if (t.type === 'name') {
          params.push(next().value);
          // Luau parameter type annotation: `function f(x: number)`
          if (acceptPunct(':')) skipType();
        } else if (t.type === 'punct' && t.value === '...') {
          next();
          isVararg = true;
          expect('punct', ')');
          break;
        } else {
          throw parseError('expected parameter name', t.line);
        }
        if (acceptPunct(')')) break;
        expect('punct', ',');
      }
    }
    // Luau return type annotation: `function f(): boolean`
    if (acceptPunct(':')) skipType();
    const body = parseBlock(['end']);
    expectKeywordEnd();
    return { params, isVararg, body };
  }

  function parseExpressionList() {
    const list = [parseExpression()];
    while (acceptPunct(',')) list.push(parseExpression());
    return list;
  }

  function parseExpressionStatement() {
    const first = parseSuffixed();
    let t = peek();
    let targets = null;
    if (t.type === 'punct' && t.value === ',') {
      targets = [first];
      while (acceptPunct(',')) targets.push(parseSuffixed());
      t = peek();
    }
    if (t.type === 'punct' && ['=', '+=', '-=', '*=', '/=', '//=', '%=', '..=', '^=', '<<=', '>>='].includes(t.value)) {
      const compound = t.value === '=' ? null : t.value.slice(0, -1);
      next();
      if (!targets) targets = [first];
      const init = parseExpressionList();
      return { type: 'AssignmentStatement', targets, init, compound };
    }
    if (!targets && (first.type === 'CallExpression' || first.type === 'TableCallExpression' || first.type === 'StringCallExpression')) {
      return { type: 'ExpressionStatement', expression: first };
    }
    throw parseError('unexpected expression as statement (' + first.type + ')', t.line);
  }

  function parsePrimary() {
    const t = peek();
    if (t.type === 'name') {
      next();
      return { type: 'Identifier', name: t.value };
    }
    if (t.type === 'punct' && t.value === '(') {
      next();
      const inner = parseExpression();
      expect('punct', ')');
      return { type: 'ParenExpression', expression: inner };
    }
    // Luau if-expression: `local x = if cond then a else b`
    if (t.type === 'keyword' && t.value === 'if') {
      return parseIfExpression();
    }
    return parseLiteral();
  }

  function parseIfExpression() {
    expect('keyword', 'if');
    const condition = parseExpression();
    expect('keyword', 'then');
    const consequent = parseExpression();
    // the `else` branch is optional in Luau — it defaults to nil
    let alternate = null;
    if (acceptKeyword('else')) alternate = parseExpression();
    return { type: 'IfExpression', condition, consequent, alternate };
  }

  function parseLiteral() {
    const t = peek();
    if (t.type === 'number') {
      next();
      return { type: 'NumericLiteral', value: t.value, raw: t.raw };
    }
    if (t.type === 'string') {
      next();
      return { type: 'StringLiteral', value: t.value, raw: t.raw };
    }
    if (t.type === 'keyword' && t.value === 'nil') {
      next();
      return { type: 'NilLiteral' };
    }
    if (t.type === 'keyword' && (t.value === 'true' || t.value === 'false')) {
      next();
      return { type: 'BooleanLiteral', value: t.value === 'true' };
    }
    if (t.type === 'punct' && t.value === '...') {
      next();
      return { type: 'VarargLiteral' };
    }
    if (t.type === 'punct' && t.value === '{') {
      return parseTableConstructor();
    }
    if (t.type === 'keyword' && ['function', 'not', '-'].includes(t.value)) {
      if (t.value === 'function') {
        next();
        const fn = parseFunctionBody([], false);
        return { type: 'FunctionExpression', ...fn };
      }
    }
    throw parseError('unexpected token ' + t.value, t.line);
  }

  function parseTableConstructor() {
    expect('punct', '{');
    const fields = [];
    while (true) {
      const t = peek();
      if (t.type === 'punct' && t.value === '}') {
        next();
        break;
      }
      if (t.type === 'eof') throw parseError('unterminated table constructor', t.line);
      if (t.type === 'punct' && t.value === '[') {
        next();
        const key = parseExpression();
        expect('punct', ']');
        expect('punct', '=');
        fields.push({ type: 'KeyValue', key, value: parseExpression(), computed: true });
      } else if (t.type === 'name' && tokens[pos + 1] && tokens[pos + 1].type === 'punct' && tokens[pos + 1].value === '=') {
        const key = { type: 'Identifier', name: next().value };
        next();
        fields.push({ type: 'KeyValue', key, value: parseExpression(), shorthand: true });
      } else {
        fields.push({ type: 'Value', value: parseExpression() });
      }
      if (!acceptPunct(',') && !acceptPunct(';')) {
        expect('punct', '}');
        break;
      }
    }
    return { type: 'TableConstructorExpression', fields };
  }

  function parseSuffixed() {
    let base = parsePrimary();
    while (true) {
      const t = peek();
      if (t.type === 'punct' && t.value === '.') {
        next();
        const name = expect('name').value;
        base = { type: 'MemberExpression', indexer: '.', identifier: name, base };
        continue;
      }
      if (t.type === 'punct' && t.value === '[') {
        next();
        const index = parseExpression();
        expect('punct', ']');
        base = { type: 'IndexExpression', base, index };
        continue;
      }
      if (t.type === 'punct' && t.value === ':') {
        next();
        const name = expect('name').value;
        // `a:b(args)` is `a.b(a, args)`: the receiver is the first argument.
        //
        // The method form keeps its own node type (the compiler has a
        // dedicated CALL_METHOD opcode for it), but the parenthesis-free
        // forms (`a:b"str"`, `a:b{}`) must produce the SAME node as the
        // parenthesised one. They used to produce a StringCallExpression
        // whose base was a `:` member expression — a method expression used
        // as a VALUE, which the compiler rejects.
        const method = { type: 'MemberExpression', indexer: ':', identifier: name, base };
        const args = parseCallArgs(method);
        if (args.type === 'CallExpression') {
          base = args;
        } else {
          // the parenthesis-free form: rebuild it as a method call
          base = {
            type: 'CallExpression',
            base: method,
            arguments: args.argument ? [args.argument] : (args.arguments || []),
            methodCall: true,
          };
        }
        continue;
      }
      // A call without parentheses: `f"literal"`, `f{...}`, `f(...)`.
      //
      // The string form was DEAD CODE until now: parseCallArgs handled a
      // `string` token, but this branch only ever fired for a `punct` token,
      // and a string literal is tokenised as `string`. So `error"boom"` — a
      // perfectly legal Lua call — was parsed as a bare identifier followed by
      // a string, and the statement was rejected. Real scripts use it
      // constantly (`error"..."`, `assert"..."`, `print"..."`).
      if ((t.type === 'punct' && (t.value === '(' || t.value === "'" || t.value === '{'))
        || t.type === 'string') {
        base = parseCallArgs(base);
        continue;
      }
      break;
    }
    // Luau type cast: `expr :: SomeType`. The cast is compile-time only, so
    // the expression is returned unchanged.
    while (acceptPunct('::')) skipType();
    return base;
  }

  function parseCallArgs(base) {
    const t = peek();
    if (t.type === 'punct' && t.value === '(') {
      next();
      const args = [];
      if (!(peek().type === 'punct' && peek().value === ')')) {
        args.push(...parseExpressionList());
      }
      expect('punct', ')');
      return { type: 'CallExpression', base, arguments: args };
    }
    if (t.type === 'punct' && t.value === '{') {
      return { type: 'TableCallExpression', base, arguments: [parseTableConstructor()] };
    }
    if (t.type === 'string') {
      next();
      return { type: 'StringCallExpression', base, argument: { type: 'StringLiteral', value: t.value, raw: t.raw } };
    }
    // NOTE: Luau accepts only the STRING and TABLE forms of a
    // parenthesis-free call. `f var` and `f 42` are NOT calls there — the
    // compiler rejects them with "Incomplete statement: expected assignment
    // or a function call". This was verified against the vendored Luau
    // compiler, so the parser refuses them the same way.
    throw parseError('expected call arguments', t.line);
  }

  function parseExpression(limitPrec = 0) {
    let left;
    const t = peek();
    if ((t.type === 'keyword' && t.value === 'not') || (t.type === 'punct' && (t.value === '-' || t.value === '#' || t.value === '~'))) {
      next();
      const operand = parseExpression(12);
      left = { type: 'UnaryExpression', operator: t.value, operand };
    } else {
      left = parseSuffixed();
    }
    while (true) {
      const op = peek();
      if (op.type === 'keyword' && (op.value === 'and' || op.value === 'or')) {
        const prec = BINARY_PREC[op.value];
        if (prec <= limitPrec) break;
        next();
        const right = parseExpression(prec);
        left = { type: 'LogicalExpression', operator: op.value, left, right };
        continue;
      }
      if (op.type === 'punct' && BINARY_PREC[op.value] !== undefined) {
        const prec = BINARY_PREC[op.value];
        if (prec <= limitPrec || (prec === 14 && limitPrec >= 14)) break;
        next();
        const right = parseExpression(RIGHT_ASSOC.has(op.value) ? prec - 1 : prec);
        left = { type: 'BinaryExpression', operator: op.value, left, right };
        continue;
      }
      break;
    }
    return left;
  }

  const body = parseBlock(null);
  const t = peek();
  if (t.type !== 'eof') throw parseError('unexpected ' + t.value, t.line);
  return { type: 'Chunk', body };
}

module.exports = { parse: parseChunk, tokenize };
