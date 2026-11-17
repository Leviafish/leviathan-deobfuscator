'use strict';

const MAX_SOURCE_BYTES = 32 * 1024 * 1024;
const MAX_SPANS = 250000;

function cleanLimitError(code, message, limit) {
  const err = new Error('[cleanpass] ' + message);
  err.name = 'StabilityLimitError';
  err.code = code;
  err.limit = limit;
  return err;
}

function collectSpans(src) {
  const spans = [];
  const pushSpan = (span) => {
    if (spans.length >= MAX_SPANS) {
      throw cleanLimitError('ERR_SPAN_LIMIT', 'source contains more than ' + MAX_SPANS + ' quoted/comment spans', MAX_SPANS);
    }
    spans.push(span);
  };
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src.charCodeAt(i);
    if (c === 45 && src.charCodeAt(i + 1) === 45) {
      const m = /^--\[(=*)\[/.exec(src.slice(i, i + 32));
      if (m) {
        const close = ']' + m[1] + ']';
        const j = src.indexOf(close, i);
        const end = j === -1 ? n : j + close.length;
        pushSpan([i, end]);
        i = end;
        continue;
      }
      const nl = src.indexOf('\n', i);
      const end = nl === -1 ? n : nl + 1;
      pushSpan([i, end]);
      i = end;
      continue;
    }
    if (c === 91) {
      const m = /^\[(=*)\[/.exec(src.slice(i, i + 32));
      if (m) {
        const close = ']' + m[1] + ']';
        const j = src.indexOf(close, i);
        const end = j === -1 ? n : j + close.length;
        pushSpan([i, end]);
        i = end;
        continue;
      }
    }
    if (c === 34 || c === 39) {
      let j = i + 1;
      while (j < n) {
        const k = src.charCodeAt(j);
        if (k === 92) j += 2;
        else if (k === c) {
          j++;
          break;
        } else if (k === 10) break;
        else j++;
      }
      pushSpan([i, j]);
      i = j;
      continue;
    }
    i++;
  }
  return spans;
}

function cleanSourceDetailed(src) {
  const original = String(src || '');
  try {
    if (Buffer.byteLength(original, 'utf8') > MAX_SOURCE_BYTES) {
      throw cleanLimitError('ERR_SOURCE_TOO_LARGE', 'source exceeds the ' + (MAX_SOURCE_BYTES / 1024 / 1024) + ' MB clean-pass limit', MAX_SOURCE_BYTES);
    }
    let s = original.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const spans = collectSpans(s);
    const segs = [];
    let prev = 0;
    for (const [a, b] of spans) {
      if (a > prev) segs.push({ text: s.slice(prev, a), safe: true });
      segs.push({ text: s.slice(a, b), safe: false });
      prev = b;
    }
    if (prev < s.length) segs.push({ text: s.slice(prev), safe: true });
    let out = '';
    for (const seg of segs) {
      if (!seg.safe) {
        out += seg.text;
        continue;
      }
      let t = seg.text.replace(/[ \t]+$/gm, '');
      t = t.replace(/;[ \t]*;/g, ';');
      t = t.replace(/\n{4,}/g, '\n\n\n');
      out += t;
    }
    return { ok: true, output: out };
  } catch (err) {
    return {
      ok: false,
      output: original,
      error: String((err && err.message) || err).slice(0, 300),
      code: err && err.code ? err.code : 'ERR_CLEAN_PASS',
    };
  }
}

function cleanSource(src) {
  return cleanSourceDetailed(src).output;
}

module.exports = { cleanSource, cleanSourceDetailed, collectSpans };
