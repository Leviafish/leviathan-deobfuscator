'use strict';
// luastruct.js — Lua/Luau structure helpers used by the Leviathan recovery engine:
// keyword scanner, balanced block finder, junk-block stripper, outer-wrapper unwrapping.

const KEYWORDS = new Set([
  'do', 'then', 'function', 'repeat', 'until', 'end', 'if', 'elseif', 'else',
  'while', 'for', 'return', 'break', 'goto', 'local', 'return',
]);

const MAX_SOURCE_BYTES = 32 * 1024 * 1024;
const MAX_WORDS = 2 * 1000 * 1000;
const MAX_NESTING_DEPTH = 2000;
const MAX_BLOCK_DEPTH = 2000;

function structLimitError(code, message, limit) {
  const err = new Error('[luastruct] ' + message);
  err.name = 'StabilityLimitError';
  err.code = code;
  err.limit = limit;
  return err;
}

function checkedSource(src) {
  const source = String(src || '');
  if (Buffer.byteLength(source, 'utf8') > MAX_SOURCE_BYTES) {
    throw structLimitError('ERR_SOURCE_TOO_LARGE', 'source exceeds the ' + (MAX_SOURCE_BYTES / 1024 / 1024) + ' MB structure limit', MAX_SOURCE_BYTES);
  }
  return source;
}

// Scan words (identifiers/keywords) outside strings and comments.
function scanWords(src) {
  src = checkedSource(src);
  const out = [];
  const n = src.length;
  let i = 0;
  let inStr = null;
  let inLong = null;
  let nestingDepth = 0;
  while (i < n) {
    const c = src[i];
    if (inStr) {
      if (c === '\\') { i += 2; continue; }
      if (c === inStr) inStr = null;
      i++; continue;
    }
    if (inLong) {
      if (src.startsWith(inLong, i)) { i += inLong.length; inLong = null; continue; }
      i++; continue;
    }
    if (c === '"' || c === "'") { inStr = c; i++; continue; }
    if (c === '`') { inStr = c; i++; continue; }
    if (c === '-' && src[i + 1] === '-') {
      const m = /^\[(=*)\[/.exec(src.slice(i + 2, i + 66));
      if (m) { inLong = ']' + m[1] + ']'; i += 2 + m[0].length; continue; }
      const nl = src.indexOf('\n', i);
      i = nl === -1 ? n : nl;
      continue;
    }
    if (c === '[') {
      const m = /^\[(=*)\[/.exec(src.slice(i, i + 64));
      if (m) { inLong = ']' + m[1] + ']'; i += m[0].length; continue; }
    }
    if (c === '(' || c === '{' || c === '[') {
      nestingDepth++;
      if (nestingDepth > MAX_NESTING_DEPTH) {
        throw structLimitError('ERR_NESTING_DEPTH', 'maximum nesting depth exceeded (limit ' + MAX_NESTING_DEPTH + ')', MAX_NESTING_DEPTH);
      }
    } else if (c === ')' || c === '}' || c === ']') {
      nestingDepth = Math.max(0, nestingDepth - 1);
    }
    if (/[A-Za-z_]/.test(c)) {
      const start = i;
      while (i < n && /[A-Za-z0-9_]/.test(src[i])) i++;
      if (out.length >= MAX_WORDS) {
        throw structLimitError('ERR_WORD_LIMIT', 'source contains more than ' + MAX_WORDS + ' words', MAX_WORDS);
      }
      out.push({ word: src.slice(start, i), start, end: i, keyword: KEYWORDS.has(src.slice(start, i)) });
      continue;
    }
    i++;
  }
  return out;
}

// Find the block structure: for every `do`/`then`/`repeat` opener, the matching `end`/`until`.
function blockTree(src) {
  const words = scanWords(src);
  const stack = [];
  const blocks = [];
  for (const w of words) {
    if (!w.keyword) continue;
    if (w.word === 'do' || w.word === 'then' || w.word === 'repeat' || w.word === 'function') {
      if (stack.length >= MAX_BLOCK_DEPTH) {
        throw structLimitError('ERR_NESTING_DEPTH', 'maximum nesting depth exceeded (limit ' + MAX_BLOCK_DEPTH + ')', MAX_BLOCK_DEPTH);
      }
      stack.push({ open: w, kind: w.word });
    } else if (w.word === 'end' || w.word === 'until') {
      const b = stack.pop();
      if (!b) continue;
      const block = { kind: b.kind, start: b.open.start, openEnd: b.open.end, end: w.end, bodyStart: b.open.end, bodyEnd: w.start };
      blocks.push(block);
    }
  }
  // keep only outermost-per-stack: return all blocks, caller filters by size
  blocks.sort((a, b) => a.start - b.start);
  return blocks;
}

// Remove a range [start,end) from src
function cut(src, start, end) {
  return src.slice(0, start) + src.slice(end);
}

const JUNK_PATTERNS = [
  /^\s*do\s*\(function\(\)\s*end\s*\)\(\)\s*;\s*local\s+[A-Za-z_]\w*\s*=\s*-?\d+\s*end;?\s*$/,
  /^\s*repeat\s+local\s+[A-Za-z_]\w*\s*=\s*-?\d+\s+until\s+true;?\s*$/,
  /^\s*\(function\(\)\s*end\s*\)\(\)\s*;?$/,
  /^\s*local\s+[A-Za-z_]\w*\s*=\s*\(function\(\)\s*return\s+-?\d+\s+end\)\(\)\s*;?$/,
  /^\s*local\s+[A-Za-z_]\w*\s*=\s*\{\};?\s*$/,
];

// Strip junk blocks produced by the obfuscator (opaque predicates, junk locals,
// dead dispatch arms, beautifier traps). Iterative until stable.
function stripJunk(src) {
  let out = checkedSource(src);
  let removed = 0;
  for (let pass = 0; pass < 12; pass++) {
    const before = out;
    // 1) opaque if-blocks: if ((a*b-a)%2==0|1) then ... end
    out = out.replace(/if\s*\(\((\d+)\*\1-\1\)%2==[01]\)\s*then[\s\S]*?end;/g, () => { removed++; return ''; });
    // 2) dead dispatch arms: if NAME==NUM then local T={} for I=1,2 do T[I]=I*N end end;
    out = out.replace(/if\s+[A-Za-z_]\w*==-?\d+\s*then\s*local\s+[A-Za-z_]\w*=\{\}\s*for\s+[A-Za-z_]\w*=1,2\s+do\s+[A-Za-z_]\w*\[[A-Za-z_]\w*\]=[A-Za-z_]\w*\*\d+\s*end\s*end;?/g, () => { removed++; return ''; });
    // 3) junk local blocks: do local X=<simple expr>; end;
    out = out.replace(/do\s+local\s+[A-Za-z_]\w*\s*=\s*(?:\(function\(\)\s*return\s+-?\d+\s+end\)\(\)|\{[^}]*\}|-?\d+|"[^"]*"|'[^']*')\s*;\s*end;?/g, () => { removed++; return ''; });
    // 4) do local X; X=...; end;
    out = out.replace(/do\s+local\s+[A-Za-z_]\w*\s*;\s*[A-Za-z_]\w*\s*=\s*(?:\(function\(\)\s*return\s+-?\d+\s+end\)\(\)|\{[^}]*\}|-?\d+|"[^"]*"|'[^']*')\s*;\s*end;?/g, () => { removed++; return ''; });
    // 5) standalone traps
    for (const re of JUNK_PATTERNS) {
      out = out.replace(new RegExp(re.source, 'gm'), () => { removed++; return ''; });
    }
    if (out === before) break;
  }
  return { code: out, removed };
}

// Unwrap the outermost wrapper emitted by the obfuscator.
// Handles: (function() BODY end)()  |  local function NAME() BODY end NAME()  |  do BODY end
function unwrapOuter(src) {
  let out = checkedSource(src).trim();
  let changed = false;
  // (function() ... end)()
  let m = /^\(function\s*\(\s*\)\s*([\s\S]*?)\bend\s*\)\s*\(\s*\)$/.exec(out);
  if (m) { out = m[1].trim(); changed = true; }
  // local function NAME() ... end NAME()
  m = /^local\s+function\s+([A-Za-z_]\w*)\s*\(\s*\)\s*([\s\S]*?)\bend\s*\1\s*\(\s*\)$/.exec(out);
  if (m) { out = m[2].trim(); changed = true; }
  // do ... end
  m = /^do\s*([\s\S]*?)\bend$/.exec(out);
  if (m && !/\bdo\b/.test(m[1].split(/\bend\b/)[0] || '')) { out = m[1].trim(); changed = true; }
  return { code: out, changed };
}

module.exports = { scanWords, blockTree, stripJunk, unwrapOuter, cut };
