'use strict';
// dev-vxeze-decode-strings.js -- rewrite the sample's escaped string literals
// as plain readable strings, so the VM's builtin/hook tables can be read.
//
// The sample builds every sensitive identifier from escape sequences and
// concatenations. This folds each `"...".."..."` chain back into one literal.
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const OUT = path.resolve(__dirname, 'out', 'vxeze-decoded.lua');

const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

function decodePart(p) {
  let out = '';
  let i = 0;
  while (i < p.length) {
    const c = p[i];
    if (c !== '\\') { out += c; i++; continue; }
    const n = p[i + 1];
    if (n === 'x' || n === 'X') {
      const h = /^([0-9a-fA-F]{1,2})/.exec(p.slice(i + 2));
      if (h) { out += String.fromCharCode(parseInt(h[1], 16)); i += 2 + h[1].length; continue; }
    }
    if (n >= '0' && n <= '9') {
      // Luau reads \ddd as DECIMAL (not octal like Lua 5.1): "\095" is '_'.
      const o = /^[0-9]{1,3}/.exec(p.slice(i + 1));
      if (o) { out += String.fromCharCode(parseInt(o[0], 10) & 0xff); i += 1 + o[0].length; continue; }
    }
    const map = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v', '\\': '\\', '"': '"', "'": "'", '\n': '' };
    if (map[n] !== undefined) { out += map[n]; i += 2; continue; }
    out += n; i += 2;
  }
  return out;
}

function quote(s) {
  let out = '"';
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (c === 10) out += '\\n';
    else if (c === 13) out += '\\r';
    else if (c === 9) out += '\\t';
    else if (c < 32 || c > 126) out += '\\' + c.toString(10).padStart(3, '0');
    else out += ch;
  }
  return out + '"';
}

// fold chains of  "lit" .. "lit" ..  into one literal
function fold(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '"' || c === "'") {
      const q = c;
      // read one literal
      let j = i + 1;
      let raw = '';
      let closed = false;
      while (j < n) {
        if (src[j] === '\\') { raw += src[j] + (src[j + 1] || ''); j += 2; continue; }
        if (src[j] === q) { closed = true; j++; break; }
        raw += src[j]; j++;
      }
      if (!closed) { out += src[i]; i++; continue; }
      let value = decodePart(raw);
      let end = j;
      // look for `..` + another literal
      let k = end;
      while (true) {
        const m = /^\s*\.\.\s*/.exec(src.slice(k));
        if (!m) break;
        const p = k + m[0].length;
        if (src[p] !== '"' && src[p] !== "'") break;
        const q2 = src[p];
        let r = p + 1;
        let raw2 = '';
        let closed2 = false;
        while (r < n) {
          if (src[r] === '\\') { raw2 += src[r] + (src[r + 1] || ''); r += 2; continue; }
          if (src[r] === q2) { closed2 = true; r++; break; }
          raw2 += src[r]; r++;
        }
        if (!closed2) break;
        value += decodePart(raw2);
        k = r;
      }
      out += quote(value);
      i = k;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

// The sample separates statements with TABs; turn them into newlines so the
// result is greppable line-by-line (string-aware, so literals are untouched).
function splitTabs(s) {
  let out = '';
  let i = 0;
  const n = s.length;
  let quote = null;
  let longEq = -1;
  while (i < n) {
    const c = s[i];
    if (longEq >= 0) {
      const close = ']' + '='.repeat(longEq) + ']';
      if (s.startsWith(close, i)) { out += s.slice(i, i + close.length); i += close.length; longEq = -1; continue; }
      out += c; i++;
      continue;
    }
    if (quote) {
      out += c;
      if (c === '\\') { out += s[i + 1] || ''; i += 2; continue; }
      if (c === quote) quote = null;
      i++;
      continue;
    }
    if (c === '-' && s[i + 1] === '-') {
      if (s[i + 2] === '[') {
        const m = /^\[(=*)\[/.exec(s.slice(i + 2, i + 14));
        if (m) {
          const close = ']' + m[1] + ']';
          const j = s.indexOf(close, i + 2);
          if (j >= 0) { out += s.slice(i, j + close.length); i = j + close.length; continue; }
        }
      }
      let j = i;
      while (j < n && s[j] !== '\n') { out += s[j]; j++; }
      i = j;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; out += c; i++; continue; }
    if (c === '[') {
      const m = /^\[(=*)\[/.exec(s.slice(i, i + 14));
      if (m) { longEq = m[1].length; out += m[0]; i += m[0].length; continue; }
    }
    if (c === '\t') { out += '\n'; i++; continue; }
    out += c; i++;
  }
  return out;
}

const folded = splitTabs(fold(body));
fs.writeFileSync(OUT, folded, 'utf8');
console.log('wrote ' + OUT + ' (' + folded.length + ' bytes, ' + folded.split('\n').length + ' lines)');
