'use strict';

const KW_START = { function: 8, local: 5, while: 5, return: 6, repeat: 6, elseif: 6, else: 4, if: 2, for: 3, end: 3, until: 5 };
const MAX_SOURCE_BYTES = 32 * 1024 * 1024;

function beautifyLimitError(message, limit) {
  const err = new Error('[beautify] ' + message);
  err.name = 'StabilityLimitError';
  err.code = 'ERR_SOURCE_TOO_LARGE';
  err.limit = limit;
  return err;
}

function beautify(src) {
  const input = String(src || '');
  if (Buffer.byteLength(input, 'utf8') > MAX_SOURCE_BYTES) {
    throw beautifyLimitError('source exceeds the ' + (MAX_SOURCE_BYTES / 1024 / 1024) + ' MB beautifier limit', MAX_SOURCE_BYTES);
  }
  const lines = chunk(input).split('\n');
  let indent = 0;
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    let t = lines[i].trim();
    if (!t) continue;
    t = spaceOps(t);
    if (!t) continue;
    if (/^(else|elseif|until)\b/.test(t) || /^end\b/.test(t)) indent = Math.max(0, indent - 1);
    out.push('    '.repeat(indent) + t);
    if (/^(function|local\s+function)\b/.test(t)) indent++;
    else if (/\b(then|do|repeat)$/.test(t)) indent++;
    else if (/^for\b.*\bdo$/.test(t)) indent++;
  }
  return out.join('\n');
}

function chunk(input) {
  const s = input;
  let res = '';
  let i = 0;
  let depth = 0;
  const n = s.length;
  while (i < n) {
    const c = s.charCodeAt(i);
    if (c === 45 && s.charCodeAt(i + 1) === 45) {
      const j = findCommentEnd(s, i);
      res += s.slice(i, j);
      i = j;
      continue;
    }
    if (c === 34 || c === 39) {
      const j = skipQuoted(s, i);
      res += s.slice(i, j);
      i = j;
      continue;
    }
    if (c === 91) {
      const m = /^\[(=*)\[/.exec(s.slice(i, i + 32));
      if (m) {
        const j = skipLong(s, i, m[1].length);
        res += s.slice(i, j);
        i = j;
        continue;
      }
    }
    if (c === 10) {
      res += '\n';
      i++;
      continue;
    }
    if (c === 59 && depth === 0) {
      // keep the ';' when the next statement starts with '(' — otherwise Lua/Luau
      // reads it as a call on the previous expression ("ambiguous syntax")
      let j = i + 1;
      while (j < s.length && (s[j] === ' ' || s[j] === '\t' || s[j] === '\n' || s[j] === '\r')) j++;
      res += (s[j] === '(') ? ';\n' : '\n';
      i++;
      continue;
    }
    if (depth === 0 && /[a-zA-Z_]/.test(s[i]) && (i === 0 || !isWord(s.charCodeAt(i - 1)))) {
      const kw = matchKw(s, i);
      if (kw) {
        const word = s.slice(i, i + kw);
        if (word === 'if' && /(?:^|\n)else[ \t]*$/.test(res)) {
          res = res.replace(/[ \t]+$/, ' ');
        } else if (res.length > 0 && !res.endsWith('\n')) {
          res += '\n';
        }
        res += s.slice(i, i + kw);
        i += kw;
        continue;
      }
    }
    if (c === 40 || c === 123) depth++;
    else if (c === 41 || c === 125) depth = Math.max(0, depth - 1);
    res += s[i];
    i++;
  }
  if (res.trim()) res += '\n';
  return res;
}

function spaceOps(line) {
  let out = '';
  let i = 0;
  const n = line.length;
  while (i < n) {
    const c = line[i];
    if (c === '"' || c === "'") {
      const j = skipQuoted(line, i);
      out += line.slice(i, j);
      i = j;
      continue;
    }
    if (c === '-' && line[i + 1] === '-') {
      out += line.slice(i);
      break;
    }
    if (c === '[') {
      const m = /^\[(=*)\[/.exec(line.slice(i, i + 32));
      if (m) {
        const j = skipLong(line, i, m[1].length);
        out += line.slice(i, j);
        i = j;
        continue;
      }
    }
    if ((c === '~' || c === '<' || c === '>') && line[i + 1] === '=') {
      const prev = out.slice(-1);
      if (prev && prev !== ' ') out += ' ';
      out += c + '=';
      i += 2;
      if (line[i] && line[i] !== ' ') out += ' ';
      continue;
    }
    if (c === '=') {
      const prev = out.slice(-1);
      const next = line[i + 1];
      if (next === '=') {
        if (prev && prev !== ' ' && prev !== '=' && prev !== '~' && prev !== '<' && prev !== '>') out += ' ';
        out += '==';
        i += 2;
        const after = line[i];
        if (after && after !== ' ') out += ' ';
        continue;
      }
      if (prev === '=' || prev === '~' || prev === '<' || prev === '>') {
        out += '=';
        i++;
        if (next && next !== ' ') out += ' ';
        continue;
      }
      if (prev && prev !== ' ' && prev !== '(' && prev !== '[' && prev !== ',') out += ' ';
      out += '=';
      if (next && next !== ' ' && next !== '=') out += ' ';
      i++;
      continue;
    }
    if ((c === '+' || c === '-' || c === '*' || c === '/' || c === '%' || c === '^') && line[i + 1] === '=') {
      const prev = out.slice(-1);
      if (prev && prev !== ' ') out += ' ';
      out += c + '=';
      i += 2;
      if (line[i] && line[i] !== ' ') out += ' ';
      continue;
    }
    if (c === '.' && line[i + 1] === '.' && line[i + 2] === '.') {
      out += '...';
      i += 3;
      continue;
    }
    if (c === '.' && line[i + 1] === '.' && line[i + 2] === '=') {
      const prev = out.slice(-1);
      if (prev && prev !== ' ') out += ' ';
      out += '..=';
      i += 3;
      if (line[i] && line[i] !== ' ') out += ' ';
      continue;
    }
    if (c === '.' && line[i + 1] === '.') {
      const prev = out.slice(-1);
      const next = line[i + 2];
      if (!/\d/.test(prev) || !/\d/.test(next)) {
        if (prev && prev !== ' ' && prev !== '.') out += ' ';
        out += '..';
        i += 2;
        if (next && next !== ' ' && next !== '.') out += ' ';
        continue;
      }
    }
    if (c === ',') {
      out += ',';
      i++;
      if (line[i] && line[i] !== ' ' && line[i] !== '\n') out += ' ';
      continue;
    }
    if (c === ' ' || c === '\t') {
      if (out && out.slice(-1) !== ' ' && out.slice(-1) !== '\n') out += ' ';
      i++;
      continue;
    }
    out += c;
    i++;
  }
  return out.trim();
}

function isWord(code) {
  return (code >= 97 && code <= 122) || (code >= 65 && code <= 90) || (code >= 48 && code <= 57) || code === 95;
}

function matchKw(str, i) {
  const head = str.slice(i, i + 9);
  let len = 0;
  for (const kw of Object.keys(KW_START)) {
    if (head.startsWith(kw)) {
      len = KW_START[kw];
      break;
    }
  }
  if (!len) return 0;
  const nxt = str.charCodeAt(i + len);
  if (nxt && isWord(nxt)) return 0;
  return len;
}

function skipQuoted(str, i) {
  const q = str.charCodeAt(i);
  let j = i + 1;
  while (j < str.length) {
    const c = str.charCodeAt(j);
    if (c === 92) j += 2;
    else if (c === q) return j + 1;
    else if (c === 10) return j;
    else j++;
  }
  return j;
}

function skipLong(str, i, eq) {
  const close = ']' + '='.repeat(eq) + ']';
  const j = str.indexOf(close, i);
  return j === -1 ? str.length : j + close.length;
}

function findCommentEnd(str, i) {
  const m = /^--\[(=*)\[/.exec(str.slice(i, i + 32));
  if (m) {
    const close = ']' + m[1] + ']';
    const j = str.indexOf(close, i);
    return j === -1 ? str.length : j + close.length;
  }
  const j = str.indexOf('\n', i);
  return j === -1 ? str.length : j;
}

module.exports = { beautify };
