'use strict';

function unescapeLuaString(inner) {
  return inner
    .replace(/\\(\d{1,3})/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, '\\');
}

function luaEscape(str) {
  if (typeof str === 'number') return String(str);
  if (typeof str === 'boolean') return str ? 'true' : 'false';
  if (str == null) return 'nil';
  return '"'
    + String(str)
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\r/g, '\\r')
      .replace(/\n/g, '\\n')
      .replace(/\0/g, '\\0')
      .replace(/[^\x20-\x7e]/g, (ch) => '\\' + String(ch.charCodeAt(0)).padStart(3, '0'))
    + '"';
}

function luaEval(input) {
  const s = String(input);
  let i = 0;
  const n = s.length;
  const skip = () => {
    while (i < n && /\s/.test(s[i])) i += 1;
  };
  const parseAtom = () => {
    skip();
    if (s[i] === '(') {
      i += 1;
      const v = parseExpr();
      skip();
      if (s[i] !== ')') throw new Error('bad paren');
      i += 1;
      return v;
    }
    const m = /^\d+(?:\.\d+)?/.exec(s.slice(i));
    if (!m) throw new Error('bad number');
    i += m[0].length;
    return Number(m[0]);
  };
  const parsePower = () => {
    const base = parseAtom();
    skip();
    if (s[i] === '^') {
      i += 1;
      return Math.pow(base, parseUnary());
    }
    return base;
  };
  const parseUnary = () => {
    skip();
    if (s[i] === '-') {
      i += 1;
      return -parseUnary();
    }
    if (s[i] === '+') {
      i += 1;
      return parseUnary();
    }
    return parsePower();
  };
  const parseTerm = () => {
    let v = parseUnary();
    for (;;) {
      skip();
      if (s[i] === '*') {
        i += 1;
        v *= parseUnary();
      } else if (s[i] === '/') {
        i += 1;
        v /= parseUnary();
      } else if (s[i] === '%') {
        i += 1;
        const r = parseUnary();
        v -= Math.floor(v / r) * r;
      } else {
        return v;
      }
    }
  };
  const parseExpr = () => {
    let v = parseTerm();
    for (;;) {
      skip();
      if (s[i] === '+') {
        i += 1;
        v += parseTerm();
      } else if (s[i] === '-') {
        i += 1;
        v -= parseTerm();
      } else {
        return v;
      }
    }
  };
  const v = parseExpr();
  skip();
  if (i !== n) throw new Error('trailing input');
  return v;
}

function evalSimpleExpr(expr) {
  const e = String(expr).trim();
  if (/^-?\d+(\.\d+)?$/.test(e)) return Number(e);
  if (!/^[\d\s+\-*/%().^]+$/.test(e)) return null;
  try {
    const v = luaEval(e);
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

function findMatchingBrace(src, openIdx) {
  let depth = 0;
  let inStr = null;
  for (let i = openIdx; i < src.length; i += 1) {
    const c = src[i];
    if (inStr) {
      if (c === '\\' && i + 1 < src.length) {
        i += 1;
        continue;
      }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'") {
      inStr = c;
      continue;
    }
    if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findMatchingEnd(src, doStart) {
  const kw = src.slice(doStart, doStart + 6) === 'repeat' ? 'repeat' : 'do';
  let i = doStart + kw.length;
  let depth = 1;
  const n = src.length;
  while (i < n && depth > 0) {
    const c = src[i];
    if (c === '-' && src[i + 1] === '-') {
      if (src[i + 2] === '[' && src[i + 3] === '[') {
        const close = src.indexOf(']]', i + 4);
        i = close < 0 ? n : close + 2;
        continue;
      }
      while (i < n && src[i] !== '\n') i += 1;
      continue;
    }
    if (c === '"' || c === "'") {
      const q = c;
      i += 1;
      while (i < n) {
        if (src[i] === '\\') {
          i += 2;
          continue;
        }
        if (src[i] === q) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (c === '[' && src[i + 1] === '[') {
      const close = src.indexOf(']]', i + 2);
      i = close < 0 ? n : close + 2;
      continue;
    }
    const rest = src.slice(i);
    if (/^do\b/.test(rest) || /^function\b/.test(rest) || /^then\b/.test(rest) || /^repeat\b/.test(rest)) {
      const m = rest.match(/^(do|function|then|repeat)\b/);
      depth += 1;
      i += m[1].length;
      continue;
    }
    if (/^end\b/.test(rest)) {
      depth -= 1;
      i += 3;
      if (depth === 0) return i;
      continue;
    }
    if (/^until\b/.test(rest)) {
      depth -= 1;
      i += 5;
      if (depth === 0) return i;
      continue;
    }
    i += 1;
  }
  return -1;
}

function isBareDo(src, doIdx) {
  if (src.slice(doIdx, doIdx + 2) !== 'do' || !/\bdo\b/.test(src.slice(doIdx, doIdx + 3))) return false;
  const before = src.slice(Math.max(0, doIdx - 40), doIdx);
  if (/\b(while|for|function)\s*[\s\S]*$/.test(before) && !/\bend\b[\s\S]*$/.test(before)) {
    const lastNl = before.lastIndexOf('\n');
    const line = before.slice(lastNl + 1);
    if (/\b(while|for)\b/.test(line) || /function\s*$/.test(line.trim())) return false;
  }
  if (/\)\s*$/.test(before) && /\b(while|for)\b/.test(before.slice(-80))) return false;
  return true;
}

function stripSafeAtBlocks(src, needle, maxBytes = 12000) {
  let out = src;
  let guard = 0;
  while (guard++ < 10) {
    const idx = out.indexOf(needle);
    if (idx < 0) break;
    let start = -1;
    let kind = null;
    const rIdx = out.lastIndexOf('repeat', idx);
    if (rIdx >= 0 && idx - rIdx < maxBytes && /\brepeat\b/.test(out.slice(rIdx, rIdx + 7))) {
      const end = findMatchingEnd(out, rIdx);
      if (end > rIdx && end - rIdx <= maxBytes) {
        const block = out.slice(rIdx, end);
        if (/valid|sethook|allowedLine|Tamper Detected!/.test(block)) {
          start = rIdx;
          kind = 'repeat';
        }
      }
    }
    if (start < 0) {
      let p = idx;
      while (p > 0 && idx - p < maxBytes) {
        const doIdx = out.lastIndexOf('do', p);
        if (doIdx < 0) break;
        if (isBareDo(out, doIdx)) {
          const end = findMatchingEnd(out, doIdx);
          if (end > doIdx && end - doIdx <= maxBytes) {
            const block = out.slice(doIdx, end);
            if ((/Tamper Detected!/.test(block) && /pcall|error|debug/.test(block))
              || (/allowedLine/.test(block) && /sethook/.test(block))) {
              start = doIdx;
              kind = 'do';
              break;
            }
          }
        }
        p = doIdx - 1;
      }
    }
    if (start < 0) break;
    const end = findMatchingEnd(out, start);
    if (end < 0) break;
    out = out.slice(0, start) + '-- [prom] stripped antitamper (' + kind + ')\n' + out.slice(end);
  }
  return out;
}

function neutralizeTamperLeaves(code, steps) {
  let out = code;
  out = out.replace(
    /\b([A-Za-z_]\w*)\s*=\s*"error"\s*;?\s*\r?\n\s*([A-Za-z_]\w*)\s*=\s*"Tamper Detected!"\s*;?\s*\r?\n\s*([A-Za-z_]\w*)\s*=\s*([A-Za-z_]\w*)\s*\[\s*\1\s*\]\s*;?\s*\r?\n\s*\1\s*=\s*\3\s*\(\s*\2\s*\)\s*;?/g,
    () => {
      steps.push('strip_tamper_error_leaf');
      return '-- [prom] stripped antitamper error leaf';
    },
  );
  out = out.replace(
    /\b([A-Za-z_]\w*)\s*=\s*"Tamper Detected!"\s*;?\s*((?:\r?\n[^\n]*){0,6}?)\b([A-Za-z_]\w*)\s*\(\s*\1\s*\)\s*;?/g,
    (_full, _v, mid) => {
      steps.push('strip_tamper_call');
      return '-- [prom] stripped antitamper' + mid;
    },
  );
  if (/"Tamper Detected!"/.test(out)) {
    out = out.replace(/"Tamper Detected!"/g, () => {
      steps.push('strip_tamper_string_lit');
      return 'nil';
    });
  }
  return out;
}

function stripAntitamper(source) {
  const steps = [];
  let code = String(source || '');
  const before = code.length;
  code = neutralizeTamperLeaves(code, steps);
  if (/Tamper Detected!/.test(code) || /allowedLine/.test(code)) {
    const prev = code;
    if (/allowedLine/.test(code) && /debug\.sethook/.test(code)) {
      code = stripSafeAtBlocks(code, 'allowedLine');
      if (code !== prev) steps.push('strip_sethook_block');
    }
    if (/Tamper Detected!/.test(code)) {
      const prev2 = code;
      code = stripSafeAtBlocks(code, 'Tamper Detected!');
      if (code !== prev2) steps.push('strip_tamper_detected_block');
    }
  }
  code = code.replace(/\brepeat\s+until\s+valid\s*;?/g, '-- [prom] stripped: repeat until valid\n');
  if (/\brepeat\s+until\s+valid/.test(code)) steps.push('strip_repeat_until_valid');
  code = code.replace(/\bvalid\s*=\s*false\b/g, 'valid = true');
  code = code.replace(
    /\bif\s+called\s*<\s*2\s+then\s*\n\s*valid\s*=\s*true\s*;?\s*\n\s*end/g,
    '-- [prom] neutralized called check\n',
  );
  if (code.length < before) steps.push('antitamper_bytes_' + (before - code.length));
  if (!steps.length) steps.push('antitamper_none');
  return { code, steps };
}

function stringSpans(code) {
  const spans = [];
  const n = code.length;
  let i = 0;
  while (i < n) {
    const c = code[i];
    if (c === '-' && code[i + 1] === '-') {
      if (code[i + 2] === '[') {
        const m = /^\[(=*)\[/.exec(code.slice(i + 2));
        if (m) {
          const close = code.indexOf(']' + m[1] + ']', i + 2 + m[0].length);
          const end = close < 0 ? n : close + m[1].length + 2;
          spans.push([i, end]);
          i = end;
          continue;
        }
      }
      const nl = code.indexOf('\n', i);
      const end = nl < 0 ? n : nl + 1;
      spans.push([i, end]);
      i = end;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n) {
        if (code[j] === '\\') {
          j += 2;
          continue;
        }
        if (code[j] === c) {
          j += 1;
          break;
        }
        j += 1;
      }
      const end = Math.min(j, n);
      spans.push([i, end]);
      i = end;
      continue;
    }
    if (c === '[' && (code[i + 1] === '[' || code[i + 1] === '=')) {
      const m = /^\[(=*)\[/.exec(code.slice(i));
      if (m) {
        const close = code.indexOf(']' + m[1] + ']', i + m[0].length);
        const end = close < 0 ? n : close + m[1].length + 2;
        spans.push([i, end]);
        i = end;
        continue;
      }
    }
    i += 1;
  }
  return spans;
}

function inSpans(spans, idx) {
  for (const span of spans) {
    if (idx >= span[0] && idx < span[1]) return true;
  }
  return false;
}

function luaNumber(v) {
  let text = String(v);
  if (text.startsWith('0.') && text.length > 2) text = text.slice(1);
  if (text.startsWith('-0.') && text.length > 3) text = '-' + text.slice(2);
  return text;
}

function foldNumbers(source) {
  const steps = [];
  let code = String(source || '');
  let folded = 0;
  const foldExpr = (expr) => {
    if (!/^[\d\s+\-*/%().^]+$/.test(expr)) return null;
    try {
      const v = luaEval(expr);
      return Number.isFinite(v) ? luaNumber(v) : null;
    } catch {
      return null;
    }
  };
  let spans = stringSpans(code);
  code = code.replace(/\(([\d\s+\-*/%().^]{3,80})\)/g, (...args) => {
    const full = args[0];
    const inner = args[1];
    const offset = args[args.length - 2];
    if (inSpans(spans, offset)) return full;
    const v = foldExpr(inner);
    if (v === null) return full;
    folded += 1;
    return '(' + v + ')';
  });
  spans = stringSpans(code);
  code = code.replace(
    /(?<![\w.])([-+]?\d+(?:\.\d+)?(?:\s*[+\-*/%^]\s*[+-]?\d+(?:\.\d+)?){1,12})(?![\w.])/g,
    (...args) => {
      const full = args[0];
      const offset = args[args.length - 2];
      if (inSpans(spans, offset)) return full;
      if (!/[+\-*/%^]/.test(full)) return full;
      const v = foldExpr(full);
      if (v === null || v === full.trim()) return full;
      folded += 1;
      return v;
    },
  );
  if (folded) steps.push('folded_exprs_' + folded);
  else steps.push('fold_numbers_none');
  return { code, steps };
}

function parseLookupTable(src) {
  const tables = [];
  const startRe = /=\s*\{/g;
  let sm;
  while ((sm = startRe.exec(src))) {
    const open = sm.index + sm[0].length - 1;
    const close = findMatchingBrace(src, open);
    if (close < 0) continue;
    const body = src.slice(open + 1, close);
    if (body.length < 40 || body.length > 12000) continue;
    if (!/=\s*-?\d+/.test(body)) continue;
    if (!/\[["']/.test(body) && !/(?:^|[,;{\s])[A-Za-z_]\s*=/.test(body)) continue;
    const map = Object.create(null);
    let count = 0;
    const qRe = /\[["']([^"']+)["']\]\s*=\s*(-?\d+)/g;
    let e;
    while ((e = qRe.exec(body))) {
      if (e[1].length === 1) {
        map[e[1]] = Number(e[2]);
        count += 1;
      }
    }
    const bRe = /(?:^|[,;{\s])([A-Za-z_])\s*=\s*(-?\d+)/g;
    while ((e = bRe.exec(body))) {
      if (map[e[1]] === undefined) {
        map[e[1]] = Number(e[2]);
        count += 1;
      }
    }
    if (count === 64 || count === 85) tables.push({ map, size: count, index: open, end: close + 1, body });
  }
  return tables;
}

function parseRotatePairs(src) {
  const p = src.search(/ipairs\s*\(\s*\{\s*\{/);
  if (p < 0) return null;
  const open = src.indexOf('{', p);
  if (open < 0) return null;
  const close = findMatchingBrace(src, open);
  if (close < 0) return null;
  const body = src.slice(open + 1, close);
  const pairs = [];
  const pairRe = /\{\s*([^,}]+)\s*[,;]\s*([^}]+)\s*\}/g;
  let m;
  while ((m = pairRe.exec(body))) {
    const a = evalSimpleExpr(m[1]);
    const b = evalSimpleExpr(m[2]);
    if (a == null || b == null) continue;
    pairs.push([a, b]);
  }
  return pairs.length ? pairs : null;
}

function reverseRange(t, i, j) {
  let a = i;
  let b = j;
  while (a < b) {
    const tmp = t[a];
    t[a] = t[b];
    t[b] = tmp;
    a += 1;
    b -= 1;
  }
}

function parseArrayEntries(body) {
  const entries = [];
  let cur = '';
  let inStr = null;
  let depth = 0;
  const flush = () => {
    const t = cur.trim();
    cur = '';
    if (!t) return;
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
      entries.push(unescapeLuaString(t.slice(1, -1)));
      return;
    }
    const n = evalSimpleExpr(t);
    if (n != null) entries.push(n);
    else entries.push(null);
  };
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i];
    if (inStr) {
      cur += c;
      if (c === '\\' && i + 1 < body.length) {
        cur += body[i + 1];
        i += 1;
        continue;
      }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'") {
      inStr = c;
      cur += c;
      continue;
    }
    if (c === '{' || c === '(') {
      depth += 1;
      cur += c;
      continue;
    }
    if (c === '}' || c === ')') {
      depth -= 1;
      cur += c;
      continue;
    }
    if ((c === ',' || c === ';') && depth === 0) {
      flush();
      continue;
    }
    cur += c;
  }
  flush();
  return [null, ...entries];
}

function parseConstArray(src) {
  const nameRe = /\blocal\s+(ARR|J|CONSTANTS|CONST_ARRAY|[A-Za-z_]\w*)\s*=\s*\{/g;
  let best = null;
  let m;
  while ((m = nameRe.exec(src))) {
    const open = m.index + m[0].length - 1;
    const close = findMatchingBrace(src, open);
    if (close < 0) continue;
    const body = src.slice(open + 1, close);
    if (/\[["']/.test(body) && /\]\s*=/.test(body)) continue;
    const entries = parseArrayEntries(body);
    if (entries.length < 1) continue;
    const score = entries.length
      + (m[1] === 'ARR' || m[1] === 'J' ? 1000 : 0)
      + (entries.filter((e) => typeof e === 'string').length > 0 ? 100 : 0);
    if (!best || score > best.score) {
      best = { name: m[1], entries, start: m.index, end: close + 1, score };
    }
  }
  return best;
}

function decodeBase64Custom(data, lookup) {
  const len = data.length;
  const parts = [];
  let index = 1;
  let value = 0;
  let count = 0;
  const sub = (s, i) => s.charAt(i - 1);
  while (index <= len) {
    const char = sub(data, index);
    const code = lookup[char];
    if (code !== undefined && code !== null) {
      value += code * 64 ** (3 - count);
      count += 1;
      if (count === 4) {
        count = 0;
        const c1 = Math.floor(value / 65536);
        const c2 = Math.floor((value % 65536) / 256);
        const c3 = value % 256;
        parts.push(String.fromCharCode(c1, c2, c3));
        value = 0;
      }
    } else if (char === '=') {
      parts.push(String.fromCharCode(Math.floor(value / 65536)));
      if (index >= len || sub(data, index + 1) !== '=') {
        parts.push(String.fromCharCode(Math.floor((value % 65536) / 256)));
      }
      break;
    }
    index += 1;
  }
  return parts.join('').replace(/\0+$/g, '');
}

function decodeBase85Custom(data, lookup) {
  const len = data.length;
  const parts = [];
  let index = 0;
  while (index < len) {
    const remain = len - index;
    const count = remain >= 5 ? 5 : remain;
    let value = 0;
    let valid = count > 1;
    for (let j = 0; j < 5; j += 1) {
      let code;
      if (j < count) {
        code = lookup[data[index + j]];
        if (code === undefined) {
          valid = false;
          break;
        }
      } else {
        code = 84;
      }
      value = value * 85 + code;
    }
    if (valid) {
      const b1 = Math.floor(value / 16777216) % 256;
      const b2 = Math.floor(value / 65536) % 256;
      const b3 = Math.floor(value / 256) % 256;
      const b4 = value % 256;
      if (count === 5) parts.push(String.fromCharCode(b1, b2, b3, b4));
      else if (count === 4) parts.push(String.fromCharCode(b1, b2, b3));
      else if (count === 3) parts.push(String.fromCharCode(b1, b2));
      else if (count === 2) parts.push(String.fromCharCode(b1));
    }
    index += count;
  }
  return parts.join('');
}

function looksPrintable(s) {
  if (!s || s.length === 0) return false;
  let good = 0;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    if (c === 9 || c === 10 || c === 13 || (c >= 32 && c < 127)) good += 1;
  }
  return good / s.length > 0.7;
}

function looksEncodedPayload(s, b64, b85) {
  if (!s || s.length < 8) return false;
  let hit = 0;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if ((b64 && b64.map[ch] !== undefined) || (b85 && b85.map[ch] !== undefined) || ch === '=') hit += 1;
  }
  return hit / s.length > 0.85;
}

function decodeEntry(v, b64, b85) {
  if (typeof v !== 'string' || !v) return v;
  let best = null;
  if (b64) {
    for (const payload of [v, v.slice(1)]) {
      if (!payload) continue;
      const d = decodeBase64Custom(payload, b64.map);
      if (looksPrintable(d) && d.length > 0 && (!best || d.length >= best.length)) best = d;
    }
  }
  if (b85) {
    for (const payload of [v, v.slice(1)]) {
      if (!payload) continue;
      const d = decodeBase85Custom(payload, b85.map);
      if (looksPrintable(d) && (!best || d.length > best.length)) best = d;
    }
  }
  return best && looksPrintable(best) ? best : v;
}

function decodeConstantArray(source) {
  const steps = [];
  let code = String(source || '');
  const tables = parseLookupTable(code);
  const b64 = tables.find((t) => t.size === 64);
  const b85 = tables.find((t) => t.size === 85);
  if (tables.length) steps.push('lookups_found_' + tables.length);
  const arr = parseConstArray(code);
  const pairs = parseRotatePairs(code);
  let decoded = null;
  const wrappers = [];
  if (arr && arr.entries.length > 1) {
    const t = arr.entries.slice();
    if (pairs && pairs.length) {
      for (const [a, b] of pairs) reverseRange(t, a, b);
      steps.push('constant_array_unrotated_' + pairs.length);
    }
    decoded = t.map((v) => {
      if (typeof v !== 'string' || !v) return v;
      if (b64) {
        const d = decodeBase64Custom(v, b64.map);
        if (d != null) return d;
      }
      if (b85) {
        const d = decodeBase85Custom(v, b85.map);
        if (d != null) return d;
      }
      return decodeEntry(v, b64, b85);
    });
    const strDecoded = decoded.filter((v, i) => i > 0
      && typeof arr.entries[i] === 'string'
      && arr.entries[i].length > 0
      && typeof v === 'string'
      && v !== arr.entries[i]).length;
    if (strDecoded) steps.push('constant_array_decoded_' + strDecoded);
    if (strDecoded > 0) {
      const rewritten = 'local ' + arr.name + ' = {\n'
        + decoded.slice(1).map((v) => '\t' + luaEscape(v) + ',').join('\n')
        + '\n}';
      code = code.slice(0, arr.start) + rewritten + code.slice(arr.end);
      steps.push('constant_array_rewritten');
    }
    const name = arr.name;
    let inlined = 0;
    const idxRe = new RegExp('\\b' + name + '\\s*\\[\\s*([\\d\\s+\\-*/%().^]+)\\s*\\]', 'g');
    code = code.replace(idxRe, (full, expr) => {
      const idx = evalSimpleExpr(expr);
      if (idx == null || decoded[idx] === undefined || decoded[idx] === null) return full;
      inlined += 1;
      return luaEscape(decoded[idx]);
    });
    const wrapRe = /\blocal\s+function\s+([A-Za-z_]\w*)\s*\(\s*([A-Za-z_]\w*)\s*\)\s*return\s+([A-Za-z_]\w*)\s*\[\s*\2\s*([+-]\s*\d+)\s*\]\s*;?\s*end\s*;?/g;
    let wm;
    while ((wm = wrapRe.exec(code))) {
      wrappers.push({ fn: wm[1], arrName: wm[3], offset: Number(String(wm[4]).replace(/\s/g, '')), full: wm[0] });
    }
    const wrapAssignRe = /\blocal\s+([A-Za-z_]\w*)\s*=\s*function\s*\(\s*([A-Za-z_]\w*)\s*\)\s*return\s+([A-Za-z_]\w*)\s*\[\s*\2\s*([+-]\s*\d+)\s*\]\s*;?\s*end\s*;?/g;
    while ((wm = wrapAssignRe.exec(code))) {
      wrappers.push({ fn: wm[1], arrName: wm[3], offset: Number(String(wm[4]).replace(/\s/g, '')), full: wm[0] });
    }
    for (const w of wrappers) {
      if (w.arrName !== name) continue;
      const callRe = new RegExp('\\b' + w.fn + '\\s*\\(\\s*([\\d\\s+\\-*/%().^]+)\\s*\\)', 'g');
      code = code.replace(callRe, (full, expr) => {
        const num = evalSimpleExpr(expr);
        if (num == null) return full;
        const idx = num + w.offset;
        if (decoded[idx] === undefined || decoded[idx] === null) return full;
        inlined += 1;
        return luaEscape(decoded[idx]);
      });
    }
    if (inlined) steps.push('constant_array_inlined_' + inlined);
    else steps.push('constant_array_no_index_inlines');
    if (pairs && pairs.length) {
      const beforeRotate = code;
      code = code.replace(
        /\bfor\s+([A-Za-z_]\w*)\s*,\s*([A-Za-z_]\w*)\s+in\s+ipairs\s*\(\s*\{[\s\S]*?\}\s*\)\s+do\s+while\s+[\s\S]*?\bend\s*;?\s*\bend\s*;?/g,
        (full, _i, v) => {
          if (!new RegExp('while\\s+' + v + '\\s*\\[').test(full)) return full;
          if (!new RegExp('\\b' + name + '\\s*\\[\\s*' + v + '\\s*\\[').test(full)) return full;
          steps.push('constant_array_rotate_stripped');
          return '';
        },
      );
      if (code === beforeRotate) {
        code = code.replace(
          /\bfor\s+[A-Za-z_]\w*\s*,\s*[A-Za-z_]\w*\s+in\s+ipairs\s*\(\s*\{[\s\S]*?\}\s*\)\s+do\s+while\s+[\s\S]*?\bend\s*;?\s*\bend\s*;?/g,
          (full) => {
            if (!new RegExp('\\b' + name + '\\s*\\[').test(full)) return full;
            if (!/while\s+[A-Za-z_]\w*\s*\[/.test(full)) return full;
            steps.push('constant_array_rotate_stripped');
            return '';
          },
        );
      }
    }
  } else {
    steps.push('constant_array_no_array');
  }
  let decodedCount = 0;
  if (b64 || b85) {
    code = code.replace(/"((?:\\.|[^"\\])*)"/g, (full, inner) => {
      if (inner.length < 8) return full;
      const raw = unescapeLuaString(inner);
      if (!/=$/.test(raw) && !looksEncodedPayload(raw, b64, b85)) return full;
      if (!/=$/.test(raw) && raw.length < 12) return full;
      if (looksPrintable(raw) && !/=$/.test(raw) && /[a-z]{3,}/i.test(raw) && raw.length < 20) return full;
      const best = decodeEntry(raw, b64, b85);
      if (best && best !== raw && looksPrintable(best) && best.length + 2 < raw.length) {
        decodedCount += 1;
        return luaEscape(best);
      }
      return full;
    });
  }
  if (decodedCount) steps.push('decoded_free_strings_' + decodedCount);
  if (pairs) steps.push('constant_array_rotate_present');
  if (!tables.length && !arr) steps.push('constant_array_no_lookup');
  return { code, steps, decoded, arrayName: (arr && arr.name) || null, wrappers };
}

const ENV_WHITELIST = new Set([
  'print', 'table', 'string', 'math', 'setmetatable', 'getmetatable', 'select', 'unpack',
  'pairs', 'ipairs', 'type', 'tostring', 'tonumber', 'error', 'assert', 'pcall', 'xpcall',
  'rawget', 'rawset', 'rawequal', 'next', 'require', 'getfenv', 'setfenv',
]);

function envNormalize(source) {
  const steps = [];
  let code = String(source || '');
  let n = 0;
  const spans = stringSpans(code);
  code = code.replace(
    /(?:_ENV|_G|getfenv\s*\(\s*\))\s*\[\s*["']([A-Za-z_]\w*)["']\s*\]/g,
    (...args) => {
      const full = args[0];
      const name = args[1];
      const offset = args[args.length - 2];
      if (inSpans(spans, offset)) return full;
      if (!ENV_WHITELIST.has(name)) return full;
      n += 1;
      return name;
    },
  );
  if (n) steps.push('env_normalize_' + n);
  else steps.push('env_normalize_none');
  return { code, steps };
}

function foldConcats(source) {
  const steps = [];
  let code = String(source || '');
  let folded = 0;
  for (let pass = 0; pass < 20; pass += 1) {
    const next = code.replace(
      /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*\.\.\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g,
      (_, a, b) => {
        const left = unescapeLuaString(a.slice(1, -1));
        const right = unescapeLuaString(b.slice(1, -1));
        folded += 1;
        return luaEscape(left + right);
      },
    );
    if (next === code) break;
    code = next;
  }
  code = code.replace(
    /table\s*\.\s*concat\s*\(\s*\{\s*((?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')(?:\s*,\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'))*)\s*\}\s*\)/g,
    (full, inner) => {
      const parts = [];
      const re = /"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'/g;
      let m;
      while ((m = re.exec(inner))) parts.push(unescapeLuaString(m[1] ?? m[2]));
      if (!parts.length) return full;
      folded += 1;
      return luaEscape(parts.join(''));
    },
  );
  if (folded) steps.push('fold_concats_' + folded);
  else steps.push('fold_concats_none');
  return { code, steps };
}

function tryCustom2(tableBody) {
  const nums = [];
  const strs = [];
  const parts = [];
  let cur = '';
  let inStr = null;
  let depth = 0;
  for (let i = 0; i < tableBody.length; i += 1) {
    const c = tableBody[i];
    if (inStr) {
      cur += c;
      if (c === '\\' && i + 1 < tableBody.length) {
        cur += tableBody[i + 1];
        i += 1;
        continue;
      }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'") {
      inStr = c;
      cur += c;
      continue;
    }
    if (c === '{' || c === '(') {
      depth += 1;
      cur += c;
      continue;
    }
    if (c === '}' || c === ')') {
      depth -= 1;
      cur += c;
      continue;
    }
    if (c === ',' && depth === 0) {
      parts.push(cur.trim());
      cur = '';
      continue;
    }
    cur += c;
  }
  if (cur.trim()) parts.push(cur.trim());
  if (parts.length < 2 || parts.length % 2 !== 0) return null;
  const half = parts.length / 2;
  for (let i = 0; i < half; i += 1) {
    if (!/^\d+$/.test(parts[i])) return null;
    nums.push(Number(parts[i]));
  }
  for (let i = half; i < parts.length; i += 1) {
    const p = parts[i];
    const m = p.match(/^"((?:\\.|[^"\\])*)"$/) || p.match(/^'((?:\\.|[^'\\])*)'$/);
    if (!m) return null;
    strs.push(unescapeLuaString(m[1]));
  }
  const out = [];
  for (const idx of nums) {
    if (idx < 1 || idx > strs.length) return null;
    out.push(strs[idx - 1]);
  }
  return out.join('');
}

function undoSplitStrings(source) {
  const steps = [];
  let code = String(source || '');
  let n = 0;
  const spans = stringSpans(code);
  code = code.replace(
    /([A-Za-z_]\w*)\s*\(\s*\{\s*([^}]{3,800})\s*\}\s*\)/g,
    (...args) => {
      const full = args[0];
      const fn = args[1];
      const body = args[2];
      const offset = args[args.length - 2];
      if (inSpans(spans, offset)) return full;
      if (/^(print|require|error|assert|pairs|ipairs|type)$/.test(fn)) return full;
      const joined = tryCustom2(body);
      if (joined === null) return full;
      n += 1;
      return luaEscape(joined);
    },
  );
  if (n) steps.push('undo_split_strings_' + n);
  else steps.push('undo_split_strings_none');
  return { code, steps };
}

function findMatchingKeywordBlock(src, doIdx) {
  let depth = 0;
  let i = doIdx;
  let inStr = null;
  let inLong = null;
  let lastKw = null;
  while (i < src.length) {
    if (inLong) {
      const close = src.indexOf(inLong, i);
      if (close < 0) return -1;
      i = close + inLong.length;
      inLong = null;
      continue;
    }
    const c = src[i];
    if (inStr) {
      if (c === '\\' && i + 1 < src.length) {
        i += 2;
        continue;
      }
      if (c === inStr) inStr = null;
      i += 1;
      continue;
    }
    if (c === '"' || c === "'") {
      inStr = c;
      i += 1;
      continue;
    }
    if (c === '[' && src[i + 1] === '[') {
      inLong = ']]';
      i += 2;
      continue;
    }
    if (c === '[' && src[i + 1] === '=') {
      const m = src.slice(i).match(/^\[(=*)\[/);
      if (m) {
        inLong = ']' + m[1] + ']';
        i += m[0].length;
        continue;
      }
    }
    if (/[A-Za-z_]/.test(c)) {
      const rest = src.slice(i);
      const wm = rest.match(/^(elseif|else|do|then|function|repeat|until|end)\b/);
      if (wm) {
        const w = wm[1];
        if (w === 'end' || w === 'until') {
          depth -= 1;
          if (depth === 0) return i + w.length;
        } else if (w === 'else' || w === 'elseif') {
        } else if (w === 'then' && lastKw === 'elseif') {
        } else {
          depth += 1;
        }
        lastKw = w;
        i += w.length;
        continue;
      }
      const id = rest.match(/^[A-Za-z_]\w*/);
      i += id ? id[0].length : 1;
      continue;
    }
    i += 1;
  }
  return -1;
}

function alphabetKeyCount(text) {
  return (text.match(/\[["'][^"']["']\]\s*=\s*-?\d+/g) || []).length
    + (text.match(/(?:^|[,;{\s])[A-Za-z_]\s*=\s*-?\d+/g) || []).length;
}

function cleanupScaffold(source) {
  const steps = [];
  let code = String(source || '');
  const before = code.length;
  {
    let searchFrom = 0;
    while (searchFrom < code.length) {
      const doMatch = code.slice(searchFrom).match(/\bdo\b/);
      if (!doMatch) break;
      const doIdx = searchFrom + doMatch.index;
      const endIdx = findMatchingKeywordBlock(code, doIdx);
      if (endIdx < 0) {
        searchFrom = doIdx + 2;
        continue;
      }
      const block = code.slice(doIdx, endIdx);
      const hasPow = /64\s*\^\s*\(\s*3\s*-/.test(block) || /85\s*\^/.test(block);
      const hasAlphabet = alphabetKeyCount(block) >= 30;
      const hasStringSub = /string\s*\.\s*sub/.test(block) || /string\s*\.\s*char/.test(block);
      if (hasPow && (hasAlphabet || hasStringSub) && block.length < 50000) {
        let trail = endIdx;
        if (code[trail] === ';') trail += 1;
        if (code[trail] === '\r') trail += 1;
        if (code[trail] === '\n') trail += 1;
        code = code.slice(0, doIdx) + code.slice(trail);
        steps.push('cleanup_decode_doblock');
        continue;
      }
      searchFrom = endIdx;
    }
  }
  code = code.replace(/\blocal\s+[A-Za-z_]\w*\s*=\s*\{[\s\S]*?\}/g, (full) => {
    const keyed = alphabetKeyCount(full);
    if (keyed < 30) return full;
    if ((full.match(/"/g) || []).length > 20 && keyed < 40) return full;
    steps.push('cleanup_lookup_table');
    return '';
  });
  code = code.replace(
    /\bfor\s+([A-Za-z_]\w*)\s*,\s*([A-Za-z_]\w*)\s+in\s+ipairs\s*\(\s*\{[\s\S]*?\}\s*\)\s+do\s+while\s+[\s\S]*?\bend\s*;?\s*\bend\s*;?/g,
    (full, _i, v) => {
      const vRe = new RegExp('\\[\\s*' + v + '\\s*\\[\\s*[\\d\\s+\\-*/%().^]+\\s*\\]\\s*\\]');
      const hits = full.match(new RegExp(vRe.source, 'g')) || [];
      if (hits.length < 2) return full;
      if (!new RegExp('while\\s+' + v + '\\s*\\[').test(full)) return full;
      if (!/,\s*[A-Za-z_]\w*\s*\[\s*/.test(full) && !/=\s*[A-Za-z_]\w*\s*\[/.test(full)) return full;
      steps.push('cleanup_rotate_loop');
      return '';
    },
  );
  code = code.replace(
    /\bfor\s+[A-Za-z_]\w*\s*,\s*[A-Za-z_]\w*\s+in\s+ipairs\s*\(\s*\{\s*\{\s*[^}]+\}\s*,[\s\S]*?\}\s*\)\s+do\s+[\s\S]*?ARR\s*\[\s*[A-Za-z_]\w*\s*\[[^\]]+\]\s*\]\s*,\s*ARR\s*\[[\s\S]*?\bend\b/g,
    (full) => {
      if (!/ARR\s*\[/.test(full)) return full;
      steps.push('cleanup_rotate_loop');
      return '';
    },
  );
  code = code.replace(
    /\blocal\s+function\s+[A-Za-z_]\w*\s*\(\s*value\s*,\s*count\s*\)\s*return\s+value\s*\*\s*64\s*\^\s*\(\s*3\s*-\s*count\s*\)\s*;?\s*end\s*;?/g,
    () => {
      steps.push('cleanup_decode_helper');
      return '';
    },
  );
  code = code.replace(
    /\blocal\s+function\s+[A-Za-z_]\w*\s*\(\s*value\s*,\s*count\s*\)\s*\r?\n\s*return\s+value\s*\*\s*64\s*\^\s*\(\s*3\s*-\s*count\s*\)\s*;?\s*\r?\n\s*end\s*;?/g,
    () => {
      steps.push('cleanup_decode_helper');
      return '';
    },
  );
  code = code.replace(
    /\blocal\s+function\s+([A-Za-z_]\w*)\s*\(\s*[A-Za-z_]\w*\s*\)\s*return\s+[A-Za-z_]\w*\s*\[\s*[A-Za-z_]\w*\s*[+-]\s*\d+\s*\]\s*;?\s*end\s*;?/g,
    (full, fn) => {
      const without = code.replace(full, '');
      const callRe = new RegExp('\\b' + fn + '\\s*\\(');
      if (callRe.test(without)) return full;
      steps.push('cleanup_wrapper_fn');
      return '';
    },
  );
  code = code.replace(/\blocal\s+([A-Za-z_]\w*)\s*=\s*\{[\s\S]*?\}\s*;?/, (full, name) => {
    const strs = (full.match(/"/g) || []).length;
    const nums = (full.match(/-?\d+/g) || []).length;
    if (strs < 6 && !(strs === 0 && nums >= 1 && full.length < 200)) return full;
    const rest = code.replace(full, '');
    if (rest.length > 20000 && /return\s*\(\s*function\s*\(/.test(rest) && /\bwhile\s+[A-Za-z_]\w*\s+do/.test(rest)) {
      return full;
    }
    const indexIdx = rest.search(new RegExp('\\b' + name + '\\s*\\['));
    if (indexIdx >= 0) {
      const paramIdx = rest.search(new RegExp('function\\s*\\([^)]*\\b' + name + '\\b|\\(\\s*' + name + '\\s*,'));
      if (!(paramIdx >= 0 && paramIdx < indexIdx)) return full;
    } else {
      const other = rest.search(new RegExp('\\b' + name + '\\b'));
      if (other >= 0) {
        const paramIdx = rest.search(new RegExp('function\\s*\\([^)]*\\b' + name + '\\b|\\(\\s*' + name + '\\s*,'));
        if (!(paramIdx >= 0 && paramIdx <= other)) return full;
      }
    }
    steps.push('cleanup_const_array');
    return '';
  });
  code = code.replace(/^[ \t]*--[ \t]*This Script is Part of the Prometheus Obfuscator[^\n]*\n?/gim, () => {
    steps.push('cleanup_watermark');
    return '';
  });
  code = code.replace(/^[ \t]*--\[\[.*?wearedevs\.net\/obfuscator.*?\]\]\s*/gim, () => {
    steps.push('cleanup_wrd_watermark');
    return '';
  });
  code = code.replace(/^[ \t]*-- \[prom\][^\n]*\n?/gm, () => {
    steps.push('cleanup_prom_marker');
    return '';
  });
  code = code.replace(/\n{3,}/g, '\n\n');
  if (code.length < before) steps.push('cleanup_bytes_' + (before - code.length));
  if (!steps.length) steps.push('cleanup_none');
  return { code, steps };
}

function decodeNumericEscapes(source) {
  const steps = [];
  let code = String(source || '');
  let n = 0;
  code = code.replace(/"((?:\\.|[^"\\])*)"/g, (full, inner) => {
    const next = inner.replace(/\\(\d{1,3})/g, (esc, d) => {
      const v = Number(d);
      if (v === 9) {
        n += 1;
        return '\\t';
      }
      if (v === 10) {
        n += 1;
        return '\\n';
      }
      if (v === 13) {
        n += 1;
        return '\\r';
      }
      if (v >= 32 && v <= 126 && v !== 34 && v !== 92) {
        n += 1;
        return String.fromCharCode(v);
      }
      return esc;
    });
    return '"' + next + '"';
  });
  if (n) steps.push('numeric_escapes_' + n);
  else steps.push('numeric_escapes_none');
  return { code, steps };
}

function prePassPrometheus(source, options = {}) {
  const full = options.full === true || process.env.PROMETHEUS_PREPASS === 'full';
  const steps = [];
  let code = String(source || '');
  let r = decodeNumericEscapes(code);
  code = r.code;
  steps.push(...r.steps);
  r = foldConcats(code);
  code = r.code;
  steps.push(...r.steps);
  if (!full) {
    return { code, steps };
  }
  r = foldNumbers(code);
  code = r.code;
  steps.push(...r.steps);
  r = decodeConstantArray(code);
  code = r.code;
  steps.push(...r.steps);
  r = foldNumbers(code);
  code = r.code;
  steps.push(...r.steps);
  r = envNormalize(code);
  code = r.code;
  steps.push(...r.steps);
  r = undoSplitStrings(code);
  code = r.code;
  steps.push(...r.steps);
  r = cleanupScaffold(code);
  code = r.code;
  steps.push(...r.steps);
  if (/Tamper Detected!|allowedLine/.test(code)) {
    r = stripAntitamper(code);
    code = r.code;
    steps.push('antitamper_second_pass');
  }
  r = cleanupScaffold(code);
  code = r.code;
  steps.push(...r.steps);
  r = decodeNumericEscapes(code);
  code = r.code;
  steps.push(...r.steps);
  return { code, steps };
}

module.exports = {
  prePassPrometheus,
  decodeNumericEscapes,
  foldConcats,
  foldNumbers,
  stripAntitamper,
  decodeConstantArray,
  envNormalize,
  undoSplitStrings,
  cleanupScaffold,
};
