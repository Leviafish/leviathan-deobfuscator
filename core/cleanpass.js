'use strict';

const MAX_SCAN = 4 * 1024 * 1024;

function collectSpans(src) {
  const spans = [];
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
        spans.push([i, end]);
        i = end;
        continue;
      }
      const nl = src.indexOf('\n', i);
      const end = nl === -1 ? n : nl + 1;
      spans.push([i, end]);
      i = end;
      continue;
    }
    if (c === 91) {
      const m = /^\[(=*)\[/.exec(src.slice(i, i + 32));
      if (m) {
        const close = ']' + m[1] + ']';
        const j = src.indexOf(close, i);
        const end = j === -1 ? n : j + close.length;
        spans.push([i, end]);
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
      spans.push([i, j]);
      i = j;
      continue;
    }
    i++;
  }
  return spans;
}

function cleanSource(src) {
  let s = String(src || '');
  if (s.length > MAX_SCAN) s = s.slice(0, MAX_SCAN);
  s = s.replace(/^\uFEFF/, '');
  s = s.replace(/\r\n?/g, '\n');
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
  return out;
}

module.exports = { cleanSource, collectSpans };
