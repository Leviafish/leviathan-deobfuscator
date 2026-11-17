'use strict';

const MAX_CALLS = 400;
const MAX_STR = 2 * 1024 * 1024;
const MAX_APPLY = 20000;

function findStringEnd(s, i) {
  const q = s[i];
  let j = i + 1;
  while (j < s.length) {
    if (s[j] === '\\') j += 2;
    else if (s[j] === q) return j + 1;
    else if (s[j] === '\n') return j;
    else j++;
  }
  return j;
}

function findLongEnd(s, i) {
  const m = /^\[(=*)\[/.exec(s.slice(i, i + 32));
  if (!m) return -1;
  const close = ']' + m[1] + ']';
  const j = s.indexOf(close, i);
  return j === -1 ? s.length : j + close.length;
}

function matchParen(s, openIdx) {
  let depth = 0;
  let i = openIdx;
  const n = Math.min(s.length, openIdx + 400000);
  while (i < n) {
    const c = s.charCodeAt(i);
    if (c === 34 || c === 39) {
      i = findStringEnd(s, i);
      continue;
    }
    if (c === 91) {
      const long = findLongEnd(s, i);
      if (long > i) {
        i = long;
        continue;
      }
    }
    if (c === 40) depth++;
    else if (c === 41) {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  return -1;
}

function splitArgs(s, from, to) {
  const args = [];
  let depth = 0;
  let cur = '';
  let i = from;
  let inStr = 0;
  while (i < to) {
    const c = s.charCodeAt(i);
    if (inStr) {
      cur += s[i];
      if (c === 92) {
        cur += s[i + 1] || '';
        i += 2;
        continue;
      }
      if ((inStr === 1 && c === 34) || (inStr === 2 && c === 39)) inStr = 0;
      i++;
      continue;
    }
    if (c === 34 || c === 39) {
      inStr = c === 34 ? 1 : 2;
      cur += s[i];
      i++;
      continue;
    }
    if (c === 91) {
      const long = findLongEnd(s, i);
      if (long > i) {
        cur += s.slice(i, long);
        i = long;
        continue;
      }
    }
    if (c === 40 || c === 123 || c === 91) depth++;
    if (c === 41 || c === 125 || c === 93) depth--;
    if (c === 44 && depth === 0) {
      args.push(cur.trim());
      cur = '';
      i++;
      continue;
    }
    cur += s[i];
    i++;
  }
  if (cur.trim()) args.push(cur.trim());
  return args;
}

function parseLuaString(tok) {
  const m = /^"((?:\\.|[^"\\])*)"$|^'((?:\\.|[^'\\])*)'$/.exec(tok);
  if (!m) return null;
  const raw = m[1] !== undefined ? m[1] : m[2];
  return decodeStringBody(raw);
}

const { decodeStringBody } = require('./luascape');

const XOR_RE = /^(?:newcclosure\s*\(\s*)?function\s*\(\s*c\s*\)\s*return\s+string\.char\s*\(\s*bit32\.bxor\s*\(\s*string\.byte\s*\(\s*c\s*\)\s*,\s*(-?\d+)\s*\)\s*\)\s*end/i;
const ADD_RE = /^(?:newcclosure\s*\(\s*)?function\s*\(\s*c\s*\)\s*return\s+string\.char\s*\(\s*string\.byte\s*\(\s*c\s*\)\s*([+-])\s*(-?\d+)\s*\)\s*end/i;
const REV_RE = /^(?:newcclosure\s*\(\s*)?function\s*\(\s*c\s*\)\s*return\s+string\.reverse\s*\(\s*c\s*\)\s*end/i;

function simulateGsubMutation(src) {
  const out = [];
  let text = src;
  const re = /(?:string\s*\.\s*)?gsub\s*\(/g;
  let m;
  let calls = 0;
  while ((m = re.exec(text)) && calls < MAX_CALLS) {
    calls++;
    const openIdx = m.index + m[0].length - 1;
    const closeIdx = matchParen(text, openIdx);
    if (closeIdx === -1) continue;
    const args = splitArgs(text, openIdx + 1, closeIdx);
    if (args.length < 3) continue;
    const target = parseLuaString(args[0]);
    if (target == null || target.length < 8) continue;
    const repl = args[2];
    let decoded = null;
    let kind = null;
    const xk = XOR_RE.exec(repl);
    if (xk) {
      const k = parseInt(xk[1], 10) & 255;
      decoded = '';
      for (let i = 0; i < target.length; i++) decoded += String.fromCharCode(target.charCodeAt(i) ^ k);
      kind = 'xor(' + k + ')';
    } else {
      const ak = ADD_RE.exec(repl);
      if (ak) {
        const d = parseInt(ak[2], 10) * (ak[1] === '-' ? -1 : 1);
        decoded = '';
        for (let i = 0; i < target.length; i++) decoded += String.fromCharCode((target.charCodeAt(i) + d) & 255);
        kind = 'shift(' + (d >= 0 ? '+' : '') + d + ')';
      } else if (REV_RE.test(repl)) {
        decoded = target.split('').reverse().join('');
        kind = 'reverse';
      }
    }
    if (decoded != null && kind) {
      out.push({ at: m.index, target, decoded, kind });
      text = text.slice(0, m.index) + JSON.stringify(decoded.slice(0, 2000)).slice(0, 2002) + text.slice(closeIdx + 1);
      re.lastIndex = 0;
      if (out.length >= MAX_APPLY) break;
    }
  }
  return { text, applied: out };
}

function detectMutations(src) {
  const s = src.length > MAX_STR ? src.slice(0, MAX_STR) : src;
  const found = {
    gsubFn: 0,
    gsubTable: 0,
    setfenv: 0,
    reverse: 0,
    charRemap: 0,
    selfMutateWrappers: 0,
  };
  found.gsubFn = (s.match(/gsub\s*\([^,]+,[^,]+,\s*function\s*\(/g) || []).length;
  found.gsubTable = (s.match(/gsub\s*\([^,]+,[^,]+,\s*\{/g) || []).length;
  found.setfenv = (s.match(/\bsetfenv\s*\(/g) || []).length;
  found.reverse = (s.match(/string\s*\.\s*reverse\s*\(/g) || []).length;
  found.charRemap = (s.match(/string\s*\.\s*char\s*\(\s*string\s*\.\s*byte\s*\(/g) || []).length;
  found.selfMutateWrappers = (s.match(/(?:loadstring|load)\s*\(\s*(?:string\.reverse\s*\()?\s*(?:[A-Za-z_][\w.]*\s*\(\s*)?[^)]{0,80}table\.concat/g) || []).length;
  return found;
}

function run(src) {
  const found = detectMutations(src);
  let text = src;
  let applied = [];
  let analysisError = null;
  try {
    const r = simulateGsubMutation(text);
    text = r.text;
    applied = r.applied;
  } catch (e) {
    analysisError = String((e && e.message) || e).slice(0, 300);
  }
  const lines = [];
  lines.push('mutation analysis');
  lines.push('gsub with function repl : ' + found.gsubFn + ' (self-mutating decoders)');
  lines.push('gsub with table repl    : ' + found.gsubTable);
  lines.push('setfenv wrapping        : ' + found.setfenv);
  lines.push('string.reverse          : ' + found.reverse);
  lines.push('char/byte remap pairs   : ' + found.charRemap);
  lines.push('self-mutating loaders   : ' + found.selfMutateWrappers);
  if (applied.length) {
    lines.push('statically decoded      : ' + applied.length + ' gsub mutation(s) [' + [...new Set(applied.map((a) => a.kind))].join(', ') + ']');
  }
  if (analysisError) lines.push('analysis warning        : ' + analysisError);
  return { text, applied, found, report: lines.join('\n'), partial: !!analysisError, error: analysisError };
}

module.exports = { run, simulateGsubMutation, detectMutations };
