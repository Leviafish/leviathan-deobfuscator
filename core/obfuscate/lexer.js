'use strict';
// Lexer — JS port of leviathan_lexer.py tokenize_leviathan_source (simplified but faithful).
// Tokens preserve raw text so lexed passes can reconstruct source exactly.

const LUA_KEYWORDS = new Set([
  'and','break','continue','do','else','elseif','end','export','false','for','function','goto',
  'if','in','local','nil','not','or','repeat','return','self','then','true','type','until','while',
]);

const THREE_CHAR = new Set(['...','<<=','>>=','//=','..=']);
const TWO_CHAR = new Set(['==','~=','<=','>=','..','//','::','->','=>','+=','-=','*=','/=','%=','^=','&=','|=','<<','>>']);

const WS = ' \t\r\n\v\f';

function bracketLevel(src, index) {
  let level = 0, pos = index + 1;
  while (pos < src.length && src[pos] === '=') { level++; pos++; }
  if (pos < src.length && src[pos] === '[') return level;
  return null;
}
function longBracketEnd(src, index) {
  const level = bracketLevel(src, index);
  if (level === null) return index + 1;
  const closer = ']' + '='.repeat(level) + ']';
  const found = src.indexOf(closer, index + 1 + level);
  if (found === -1) return src.length;
  return found + closer.length;
}
function shortStringEnd(src, index) {
  const q = src[index];
  let pos = index + 1;
  while (pos < src.length) {
    const cur = src[pos];
    if (cur === '\\') { pos += 2; continue; }
    if (cur === '\n') return pos;
    if (cur === q) return pos + 1;
    pos++;
  }
  return src.length;
}
function numberEnd(src, index) {
  let pos = index;
  if (src.startsWith('0x', pos) || src.startsWith('0X', pos)) {
    pos += 2;
    while (pos < src.length && (/[0-9a-fA-F_]/.test(src[pos]))) pos++;
    return [pos, 'number_hex'];
  }
  if (src.startsWith('0b', pos) || src.startsWith('0B', pos)) {
    pos += 2;
    while (pos < src.length && (/[01_]/.test(src[pos]))) pos++;
    return [pos, 'number_int'];
  }
  while (pos < src.length && (/[0-9_]/.test(src[pos]))) pos++;
  let isFloat = false;
  if (pos < src.length && src[pos] === '.' && !src.startsWith('..', pos)) {
    isFloat = true; pos++;
    while (pos < src.length && (/[0-9_]/.test(src[pos]))) pos++;
  }
  if (pos < src.length && (src[pos] === 'e' || src[pos] === 'E')) {
    let look = pos + 1;
    if (src[look] === '+' || src[look] === '-') look++;
    if (/[0-9]/.test(src[look] || '')) {
      isFloat = true; pos = look + 1;
      while (pos < src.length && (/[0-9]/.test(src[pos]))) pos++;
    }
  }
  return [pos, isFloat ? 'number_float' : 'number_int'];
}
function backtickEnd(src, index) {
  let pos = index + 1, depth = 0, instr = null;
  while (pos < src.length) {
    const c = src[pos];
    if (instr !== null) {
      if (c === '\\') { pos += 2; continue; }
      if (c === instr) { instr = null; pos++; continue; }
      pos++; continue;
    }
    if (c === '\\') { pos += 2; continue; }
    if (c === '"' || c === "'") { instr = c; pos++; continue; }
    if (c === '{') { depth++; pos++; continue; }
    if (c === '}') { if (depth > 0) depth--; pos++; continue; }
    if (c === '`') { if (depth === 0) return pos + 1; pos++; continue; }
    pos++;
  }
  return src.length;
}

function isAlpha(ch) { return ch === '_' || /[A-Za-z]/.test(ch); }
function isAlnum(ch) { return isAlpha(ch) || /[0-9]/.test(ch); }

function tokenize(src) {
  src = String(src || '');
  const tokens = [];
  let index = 0;
  const n = src.length;
  while (index < n) {
    const ch = src[index];
    if (WS.includes(ch)) {
      const start = index;
      while (index < n && WS.includes(src[index])) index++;
      tokens.push({ kind: 'space', value: src.slice(start, index), offset: start });
      continue;
    }
    if (ch === '-' && src[index + 1] === '-') {
      if (src.startsWith('--[[', index) || (src.startsWith('--[', index) && bracketLevel(src, index + 2) !== null)) {
        const end = longBracketEnd(src, index + 2);
        tokens.push({ kind: 'comment', value: src.slice(index, end), offset: index });
        index = end; continue;
      }
      const nl = src.indexOf('\n', index);
      const end = nl === -1 ? n : nl;
      tokens.push({ kind: 'comment', value: src.slice(index, end), offset: index });
      index = end; continue;
    }
    if (ch === '[') {
      const level = bracketLevel(src, index);
      if (level !== null) {
        const end = longBracketEnd(src, index);
        tokens.push({ kind: 'longstring', value: src.slice(index, end), offset: index });
        index = end; continue;
      }
    }
    if (ch === '"' || ch === "'") {
      const end = shortStringEnd(src, index);
      tokens.push({ kind: 'string', value: src.slice(index, end), offset: index });
      index = end; continue;
    }
    if (ch === '`') {
      const end = backtickEnd(src, index);
      tokens.push({ kind: 'interp', value: src.slice(index, end), offset: index });
      index = end; continue;
    }
    const three = src.slice(index, index + 3);
    if (THREE_CHAR.has(three)) { tokens.push({ kind: 'symbol', value: three, offset: index }); index += 3; continue; }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[index + 1] || ''))) {
      const [end, kind] = numberEnd(src, index);
      tokens.push({ kind, value: src.slice(index, end), offset: index });
      index = end; continue;
    }
    if (isAlpha(ch) || ch.charCodeAt(0) > 127) {
      const start = index;
      while (index < n && (isAlnum(src[index]) || src[index].charCodeAt(0) > 127)) index++;
      const word = src.slice(start, index);
      tokens.push({ kind: LUA_KEYWORDS.has(word) ? 'keyword' : 'name', value: word, offset: start });
      continue;
    }
    const two = src.slice(index, index + 2);
    if (TWO_CHAR.has(two)) { tokens.push({ kind: 'symbol', value: two, offset: index }); index += 2; continue; }
    tokens.push({ kind: 'symbol', value: ch, offset: index });
    index++;
  }
  return tokens;
}

function significantTokens(tokens) {
  return tokens.filter((t) => t.kind !== 'space' && t.kind !== 'comment');
}

function stripComments(src) {
  return tokenize(src).filter((t) => t.kind !== 'comment').map((t) => t.value).join('');
}

// collect_declared_locals — faithful port of the Python version (study it above).
function collectDeclaredLocals(tokens) {
  const sig = significantTokens(tokens);
  const declared = [];
  const seen = new Set();
  const add = (name) => {
    if (!name || name === '' || name === '...' || seen.has(name) || LUA_KEYWORDS.has(name)) return;
    seen.add(name); declared.push(name);
  };
  function collectParamNames(startIdx) {
    // startIdx points at '(' in sig; returns [names, endIdx]
    const names = [];
    let depth = 0, i = startIdx;
    while (i < sig.length) {
      const [k, v] = [sig[i].kind, sig[i].value];
      if (v === '(') { depth++; i++; continue; }
      if (v === ')') { depth--; i++; if (depth <= 0) break; continue; }
      if (depth === 1 && k === 'name') {
        // find prev significant
        let prev = null;
        for (let b = i - 1; b >= 0; b--) { prev = sig[b]; break; }
        let isParam = false;
        if (!prev) isParam = true;
        else if (prev.value === '(' || prev.value === ',') isParam = true;
        if (isParam) {
          const nxt = sig[i + 1];
          // skip type annotation : Type
          if (nxt && (nxt.value === ':' || nxt.value === '::')) {
            names.push(v);
            let j = i + 2, d2 = 0;
            while (j < sig.length) {
              const vv = sig[j].value;
              if (vv === '(' || vv === '{' || vv === '[') d2++;
              if (vv === ')' || vv === '}' || vv === ']') { if (d2 === 0) break; d2--; }
              if (d2 === 0 && (vv === ',' || vv === ')')) break;
              j++;
            }
            i = j; continue;
          }
          names.push(v);
        }
      }
      i++;
    }
    return [names, i];
  }

  let idx = 0;
  const total = sig.length;
  while (idx < total) {
    const { kind, value } = sig[idx] || {};
    if (kind === 'keyword' && value === 'local') {
      const nxt = sig[idx + 1];
      if (nxt && nxt.kind === 'keyword' && nxt.value === 'function') {
        const nt = sig[idx + 2];
        if (nt && nt.kind === 'name') add(nt.value);
        let pstart = idx + 3;
        while (pstart < total && (sig[pstart].value === '.' || sig[pstart].value === ':')) pstart += 2;
        if (pstart < total && sig[pstart].value === '(') {
          const [pnames, pend] = collectParamNames(pstart);
          pnames.forEach(add);
          idx = pend; continue;
        }
        idx = idx + 3; continue;
      }
      if (nxt && nxt.kind === 'keyword' && (nxt.value === 'type' || nxt.value === 'export')) { idx = idx + 2; continue; }
      let cur = idx + 1;
      while (cur < total && sig[cur].kind === 'name') {
        add(sig[cur].value); cur++;
        if (cur < total && sig[cur].value === ':') {
          cur++;
          let d2 = 0;
          while (cur < total) {
            const vv = sig[cur].value;
            if (vv === '(' || vv === '{' || vv === '[') d2++;
            if (vv === ')' || vv === '}' || vv === ']') { if (d2 === 0) break; d2--; }
            if (d2 === 0 && (vv === ',' || vv === '=')) break;
            if (d2 === 0 && sig[cur].kind === 'keyword' && ['for','while','do','if','then','else','elseif','end','return','local','function'].includes(vv)) break;
            cur++;
          }
          if (cur < total && sig[cur].value === ',') { cur++; continue; }
          break;
        }
        if (cur < total && sig[cur].value === ',') { cur++; continue; }
        break;
      }
      if (cur < total && sig[cur].value === '=') {
        cur++;
        if (cur < total && sig[cur].value === 'function' && cur + 1 < total && sig[cur + 1].value === '(') {
          const [pnames, pend] = collectParamNames(cur + 1);
          pnames.forEach(add);
          idx = pend; continue;
        }
      }
      idx = cur; continue;
    }
    if (kind === 'keyword' && value === 'for') {
      let cur = idx + 1;
      while (cur < total && sig[cur].kind === 'name') {
        add(sig[cur].value); cur++;
        if (cur < total && sig[cur].value === ':') {
          cur++;
          while (cur < total && !([',','=','in','do'].includes(sig[cur].value))) cur++;
        }
        if (cur < total && sig[cur].value === ',') { cur++; continue; }
        break;
      }
      idx = cur; continue;
    }
    if (kind === 'keyword' && value === 'function') {
      let cur = idx + 1;
      if (cur < total && sig[cur].kind === 'name') cur++;
      while (cur + 1 < total && (sig[cur].value === '.' || sig[cur].value === ':')) cur += 2;
      if (cur < total && sig[cur].value === '(') {
        const [pnames, pend] = collectParamNames(cur);
        pnames.forEach(add);
        idx = pend; continue;
      }
      idx = cur; continue;
    }
    idx++;
  }
  return declared;
}

function validateBalanced(src) {
  const sig = significantTokens(tokenize(src));
  let paren = 0, brace = 0, brack = 0;
  for (const t of sig) {
    if (t.value === '(') paren++;
    else if (t.value === ')') { paren--; if (paren < 0) return false; }
    else if (t.value === '{') brace++;
    else if (t.value === '}') { brace--; if (brace < 0) return false; }
    else if (t.value === '[') brack++;
    else if (t.value === ']') { brack--; if (brack < 0) return false; }
  }
  return paren === 0 && brace === 0 && brack === 0;
}

function interpretShortString(tokenText) {
  if (!tokenText || tokenText.length < 2) return null;
  const q = tokenText[0];
  if (tokenText[tokenText.length - 1] !== q) return null;
  const inner = tokenText.slice(1, -1);
  let out = '';
  let i = 0;
  while (i < inner.length) {
    const c = inner[i];
    if (c !== '\\') { out += c; i++; continue; }
    if (i + 1 >= inner.length) return null;
    const e = inner[i + 1];
    if (e === 'n') { out += '\n'; i += 2; }
    else if (e === 't') { out += '\t'; i += 2; }
    else if (e === 'r') { out += '\r'; i += 2; }
    else if (e === 'a') { out += '\x07'; i += 2; }
    else if (e === 'b') { out += '\x08'; i += 2; }
    else if (e === 'f') { out += '\x0c'; i += 2; }
    else if (e === 'v') { out += '\x0b'; i += 2; }
    else if (e === '\\') { out += '\\'; i += 2; }
    else if (e === '"') { out += '"'; i += 2; }
    else if (e === "'") { out += "'"; i += 2; }
    else if (e === '\n') { out += '\n'; i += 2; }
    else if (e === 'x') {
      const hx = inner.slice(i + 2, i + 4);
      if (hx.length !== 2 || !/^[0-9a-fA-F]{2}$/.test(hx)) return null;
      out += String.fromCharCode(parseInt(hx, 16)); i += 4;
    }
    else if (e >= '0' && e <= '9') {
      let digs = '', p = i + 1;
      while (p < inner.length && digs.length < 3 && /[0-9]/.test(inner[p])) { digs += inner[p]; p++; }
      if (!digs) return null;
      if (parseInt(digs, 10) > 255) return null;
      out += String.fromCharCode(parseInt(digs, 10)); i = p;
    }
    else if (e === 'z') {
      let p = i + 2;
      while (p < inner.length && ' \t\r\n\v\f'.includes(inner[p])) p++;
      i = p;
    }
    else return null;
  }
  return out;
}

function longStringContent(tokenText) {
  const level = bracketLevel(tokenText, 0);
  if (level === null) return [null, null];
  const opener = '[' + '='.repeat(level) + '[';
  const closer = ']' + '='.repeat(level) + ']';
  if (!tokenText.startsWith(opener) || !tokenText.endsWith(closer)) return [null, null];
  let content = tokenText.slice(opener.length, tokenText.length - closer.length);
  if (content.startsWith('\r\n')) content = content.slice(2);
  else if (content.startsWith('\n') || content.startsWith('\r')) content = content.slice(1);
  return [content, level];
}

function splitTopLevelStatements(src) {
  const tokens = tokenize(src);
  const statements = [];
  let current = [];
  const stack = [];
  let paren = 0, brace = 0, brack = 0;
  const flush = () => {
    const text = current.join('');
    if (text.trim() !== '') statements.push(text);
    current = [];
  };
  for (const t of tokens) {
    const { kind, value } = t;
    if (kind === 'space') {
      current.push(value);
      const hasNl = value.includes('\n') || value.includes('\r');
      if (hasNl && paren === 0 && brace === 0 && brack === 0 && stack.length === 0) flush();
      continue;
    }
    if (kind === 'comment') continue;
    if (kind === 'symbol') {
      if (value === '(') paren++;
      else if (value === ')') paren = Math.max(0, paren - 1);
      else if (value === '{') brace++;
      else if (value === '}') brace = Math.max(0, brace - 1);
      else if (value === '[') brack++;
      else if (value === ']') brack = Math.max(0, brack - 1);
    }
    if (kind === 'keyword') {
      if (value === 'function') stack.push('function');
      else if (value === 'for') stack.push('for');
      else if (value === 'while') stack.push('while');
      else if (value === 'do') {
        if (stack.length && (stack[stack.length - 1] === 'for' || stack[stack.length - 1] === 'while')) stack[stack.length - 1] = 'do';
        else stack.push('do');
      }
      else if (value === 'repeat') stack.push('repeat');
      else if (value === 'if') stack.push('if');
      else if (value === 'then') {
        if (!(stack.length && stack[stack.length - 1] === 'if')) {
          if (stack.length && (stack[stack.length - 1] === 'for' || stack[stack.length - 1] === 'while')) stack[stack.length - 1] = 'if';
          else stack.push('if');
        }
      }
      else if (value === 'end') { if (stack.length) stack.pop(); }
      else if (value === 'until') { if (stack.length && stack[stack.length - 1] === 'repeat') stack.pop(); }
    }
    current.push(value);
    if (kind === 'symbol' && value === ';' && paren === 0 && brace === 0 && brack === 0 && stack.length === 0) flush();
  }
  flush();
  return statements;
}

// Strip comments AND split into top-level statements in a SINGLE tokenization.
// (minifyLua used to tokenize twice — that was the hot spot on large files.)
function stripAndSplit(src) {
  const tokens = tokenize(src);
  const parts = [];
  let current = [];
  const stack = [];
  let paren = 0, brace = 0, brack = 0;
  const flush = () => {
    const text = current.join('');
    if (text.trim() !== '') parts.push(text);
    current = [];
  };
  for (const t of tokens) {
    const { kind, value } = t;
    if (kind === 'space') {
      current.push(value);
      if ((value.includes('\n') || value.includes('\r')) && paren === 0 && brace === 0 && brack === 0 && stack.length === 0) flush();
      continue;
    }
    if (kind === 'comment') continue;
    if (kind === 'symbol') {
      if (value === '(') paren++;
      else if (value === ')') paren = Math.max(0, paren - 1);
      else if (value === '{') brace++;
      else if (value === '}') brace = Math.max(0, brace - 1);
      else if (value === '[') brack++;
      else if (value === ']') brack = Math.max(0, brack - 1);
    }
    if (kind === 'keyword') {
      if (value === 'function') stack.push('function');
      else if (value === 'for') stack.push('for');
      else if (value === 'while') stack.push('while');
      else if (value === 'do') {
        if (stack.length && (stack[stack.length - 1] === 'for' || stack[stack.length - 1] === 'while')) stack[stack.length - 1] = 'do';
        else stack.push('do');
      }
      else if (value === 'repeat') stack.push('repeat');
      else if (value === 'if') stack.push('if');
      else if (value === 'then') {
        if (!(stack.length && stack[stack.length - 1] === 'if')) {
          if (stack.length && (stack[stack.length - 1] === 'for' || stack[stack.length - 1] === 'while')) stack[stack.length - 1] = 'if';
          else stack.push('if');
        }
      }
      else if (value === 'end') { if (stack.length) stack.pop(); }
      else if (value === 'until') { if (stack.length && stack[stack.length - 1] === 'repeat') stack.pop(); }
    }
    current.push(value);
    if (kind === 'symbol' && value === ';' && paren === 0 && brace === 0 && brack === 0 && stack.length === 0) flush();
  }
  flush();
  const code = tokens.filter((t) => t.kind !== 'comment').map((t) => t.value).join('');
  return { code, statements: parts };
}

// Strip comments AND check delimiter balance in a SINGLE tokenization.
// (The pipeline used to tokenize the file three times before the transforms.)
function stripCommentsCheck(src) {
  const tokens = tokenize(src);
  let paren = 0, brace = 0, brack = 0, balanced = true;
  for (const t of tokens) {
    if (t.kind !== 'symbol') continue;
    if (t.value === '(') paren++;
    else if (t.value === ')') { paren--; if (paren < 0) balanced = false; }
    else if (t.value === '{') brace++;
    else if (t.value === '}') { brace--; if (brace < 0) balanced = false; }
    else if (t.value === '[') brack++;
    else if (t.value === ']') { brack--; if (brack < 0) balanced = false; }
  }
  if (paren !== 0 || brace !== 0 || brack !== 0) balanced = false;
  const code = tokens.filter((t) => t.kind !== 'comment').map((t) => t.value).join('');
  return { code, balanced };
}

module.exports = {
  tokenize, significantTokens, stripComments, collectDeclaredLocals, validateBalanced,
  interpretShortString, longStringContent, splitTopLevelStatements, stripAndSplit, stripCommentsCheck,
  LUA_KEYWORDS,
};
