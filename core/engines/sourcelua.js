'use strict';

const { beautify } = require('../beautify');
const { buildOpcodeReport } = require('../vmmap');
const bypass = require('../bypass');
const mutation = require('../mutation');
const { cleanSource } = require('../cleanpass');
const { decodeStringBody } = require('../luascape');

const MAX_INPUT = 2 * 1024 * 1024;
const MAX_STRINGS = 5000;
const MAX_FOLD_PASSES = 40;
const MAX_FOLDS_PER_PASS = 20000;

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
        } else j++;
      }
      spans.push([i, j]);
      i = j;
      continue;
    }
    i++;
  }
  return spans;
}

function inSpan(spans, idx) {
  let lo = 0;
  let hi = spans.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const s = spans[mid];
    if (idx < s[0]) hi = mid - 1;
    else if (idx >= s[1]) lo = mid + 1;
    else return true;
  }
  return false;
}

function reEscapeBody(decoded, quote) {
  let out = '';
  for (const ch of decoded) {
    const c = ch.codePointAt(0);
    if (ch === '\\') out += '\\\\';
    else if (c === quote) out += '\\' + ch;
    else if (ch === '\n') out += '\\n';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\r') out += '\\r';
    else if (c < 32) out += '\\' + c;
    else out += ch;
  }
  return out;
}

function decodeStrings(src) {
  const spans = collectSpans(src);
  let out = '';
  let i = 0;
  const n = src.length;
  const strings = [];
  while (i < n) {
    const c = src.charCodeAt(i);
    if (c === 34 || c === 39) {
      let j = i + 1;
      while (j < n) {
        const k = src.charCodeAt(j);
        if (k === 92) j += 2;
        else if (k === c) break;
        else if (k === 10) break;
        else j++;
      }
      if (src.charCodeAt(j) === c) {
        const raw = src.slice(i + 1, j);
        const decoded = decodeStringBody(raw);
        if (strings.length < MAX_STRINGS && decoded.trim()) strings.push(decoded);
        out += src[i] + reEscapeBody(decoded, c) + src[i];
        i = j + 1;
        continue;
      }
      out += src[i];
      i++;
      continue;
    }
    out += src[i];
    i++;
  }
  return { text: out, strings };
}

const NUM_TOKEN = /0[xX][0-9a-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?\d+)?|\.[\d_]+/g;

function normalizeNumbers(src) {
  const spans = collectSpans(src);
  let out = '';
  let i = 0;
  const n = src.length;
  let count = 0;
  while (i < n) {
    if (inSpan(spans, i)) {
      const s = spans.find((sp) => idxIn(sp, i));
      out += src.slice(s[0], s[1]);
      i = s[1];
      continue;
    }
    const c = src[i];
    if (/[0-9.]/.test(c) && (i === 0 || !/[\w.]/.test(src[i - 1]))) {
      NUM_TOKEN.lastIndex = 0;
      const m = NUM_TOKEN.exec(src.slice(i, i + 64));
      if (m && m.index === 0) {
        const tok = m[0];
        out += normalizeNumToken(tok);
        count++;
        i += tok.length;
        continue;
      }
    }
    out += c;
    i++;
  }
  return { text: out, count };

  function idxIn(sp, x) {
    return x >= sp[0] && x < sp[1];
  }
}

function normalizeNumToken(tok) {
  const t = tok.replace(/_/g, '');
  if (/^0[xX]/.test(t)) {
    const v = parseInt(t.slice(2), 16);
    return Number.isFinite(v) ? String(v) : tok;
  }
  if (/^0[bB]/.test(t)) {
    const v = parseInt(t.slice(2), 2);
    return Number.isFinite(v) ? String(v) : tok;
  }
  return t;
}

const FOLD_RE = /(-?\d+(?:\.\d+)?)\s*([+*%])\s*(-?\d+(?:\.\d+)?)/g;

function foldConstants(src) {
  const spans = collectSpans(src);
  const gaps = [];
  let prev = 0;
  for (const s of spans) {
    if (s[0] > prev) gaps.push([prev, s[0]]);
    prev = s[1];
  }
  if (prev < src.length) gaps.push([prev, src.length]);
  let folded = 0;
  const parts = [];
  let cursor = 0;
  for (const [a, b] of gaps) {
    parts.push(src.slice(cursor, a));
    parts.push(foldGap(src.slice(a, b)));
    cursor = b;
  }
  parts.push(src.slice(cursor));
  return { text: parts.join(''), folded };

  function foldGap(seg) {
    for (let pass = 0; pass < MAX_FOLD_PASSES; pass++) {
      let local = 0;
      const next = seg.replace(FOLD_RE, (all, a, op, b) => {
        if (local >= MAX_FOLDS_PER_PASS) return all;
        const x = parseFloat(a);
        const y = parseFloat(b);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return all;
        let v;
        if (op === '+') v = x + y;
        else if (op === '*') v = x * y;
        else v = ((x % y) + y) % y;
        local++;
        if (Number.isInteger(v)) return String(v);
        return String(Math.round(v * 1e10) / 1e10);
      });
      if (next === seg) break;
      folded += local;
      seg = next;
    }
    return seg;
  }
}

const NOTNOT_RE = /\bnot\s*\(\s*not\s*((?:[\w.]+)(?:\s*\[[^\]\n]*\])?)\s*\)/g;

function unwrapNotNot(src) {
  let count = 0;
  const text = src.replace(NOTNOT_RE, (all, x) => {
    if (count >= 5000) return all;
    count++;
    return ' ' + x + ' ';
  });
  return { text, count };
}

const VM_MARKERS = /until\s+false|\w+=function\(|\\u\{|\\z|0[xX][0-9a-fA-F]*_|_G\.SlugID|pandauth|bit32\.(?:lshift|rshift|countlz)|buffer\.(?:create|readu8|readi32)/;
const ENDPOINTS_RE = /(?:https?:\/\/|discord\.gg\/|discord\.com\/api\/webhooks\/)[^\s"'`)\]]{4,200}/gi;

async function run(source, opts, onProgress) {
  const raw = String(source || '');
  const src = raw.length > MAX_INPUT ? raw.slice(0, MAX_INPUT) : raw;
  const markers = VM_MARKERS.test(src);
  if (!markers) {
    return { ok: false, rejected: true, error: 'no source.lua / Kryptic VM structures found (no state machines, no escaped-VM markers)' };
  }
  onProgress && onProgress({ stage: 'sourcelua', note: 'decoding escaped strings', pct: 25 });
  const dec = decodeStrings(src);
  onProgress && onProgress({ stage: 'sourcelua', note: 'normalizing numeric literals (hex/binary/underscore)', pct: 45 });
  const nums = normalizeNumbers(dec.text);
  onProgress && onProgress({ stage: 'sourcelua', note: 'folding constant arithmetic + opaque predicates', pct: 60 });
  const fold = foldConstants(nums.text);
  const nn = unwrapNotNot(fold.text);
  onProgress && onProgress({ stage: 'sourcelua', note: 'running bypass pass (anti-hook / anti-tamper)', pct: 66 });
  const bp = bypass.applyAll(nn.text);
  onProgress && onProgress({ stage: 'sourcelua', note: 'simulating gsub mutation decoders', pct: 74 });
  const mut = mutation.run(bp.code);
  onProgress && onProgress({ stage: 'sourcelua', note: 'extracting VM opcode map', pct: 84 });
  let vm = null;
  try {
    vm = buildOpcodeReport(mut.text);
  } catch {}

  const uniqStrings = [...new Set(dec.strings.map((s) => (s.length > 400 ? s.slice(0, 400) + '...' : s)))].slice(0, MAX_STRINGS);
  const endpoints = [...new Set((bp.code.match(ENDPOINTS_RE) || []).map((s) => s.slice(0, 200)))].slice(0, 80);

  const log = [];
  log.push('source.lua / Kryptic VM static deobfuscation');
  log.push('strings decoded   : ' + dec.strings.length + ' (\\ddd, \\xHH, \\u{...}, \\z resolved)');
  log.push('numbers normalized: ' + nums.count + ' (hex/binary/underscore literals -> decimal)');
  log.push('constants folded  : ' + fold.folded + ' arithmetic folds, ' + nn.count + ' not(not(x)) unwraps');
  log.push('bypass            : ' + bp.unwrapped + ' hook wrapper(s) unwrapped, ' + bp.guardRewrites.length + ' tamper flag(s) disabled, ' + bp.kicksDisabled + ' kick guard(s) bypassed');
  log.push('mutation          : ' + (mut.report.split('\n').find((l) => l.includes('statically decoded')) || 'no gsub mutations statically decodable'));
  if (bp.found.hookCalls.length) log.push('hook calls seen   : ' + [...new Set(bp.found.hookCalls)].join(', '));
  if (bp.found.tamper.length) log.push('tamper marks seen : ' + [...new Set(bp.found.tamper)].slice(0, 12).join(', '));
  if (vm) log.push('VM map            : ' + vm.handlers.length + ' handler(s), ' + vm.stateConsts.length + ' state constants, ' + vm.dispatchLoops + ' dispatch loop(s)');

  let output = mut.text;
  try {
    output = beautify(output.length > 1200000 ? output.slice(0, 1200000) : output);
  } catch {}
  output = cleanSource(output);

  const changed = output !== src && (fold.folded > 0 || nums.count > 0 || dec.strings.length > 0 || bp.unwrapped > 0 || bp.guardRewrites.length > 0);
  if (!changed) {
    return { ok: false, rejected: true, error: 'input matches the VM family but nothing could be transformed statically' };
  }
  if (output.length < 32 || !/\S/.test(output)) {
    return { ok: false, rejected: true, error: 'transform produced empty output' };
  }

  onProgress && onProgress({ stage: 'sourcelua', note: 'done', pct: 95 });
  const artifacts = [{ name: 'strings.txt', content: uniqStrings.join('\n') }];
  if (endpoints.length) artifacts.push({ name: 'endpoints.txt', content: endpoints.join('\n') });
  if (vm) artifacts.push({ name: 'opcode_map.txt', content: vm.report });
  if (bp.unwrapped || bp.guardRewrites.length || bp.kicksDisabled) {
    artifacts.push({
      name: 'bypass_report.txt',
      content: [
        'hook wrappers unwrapped: ' + bp.unwrapped,
        'tamper flags disabled: ' + (bp.guardRewrites.join(', ') || 'none'),
        'kick guards bypassed: ' + bp.kicksDisabled,
        'meta guards present: ' + ([...new Set(bp.found.metaGuards)].join(', ') || 'none'),
        'spin loops present: ' + bp.found.spins,
      ].join('\n'),
    });
  }

  return {
    ok: true,
    partial: true,
    output,
    log,
    stats: {
      strings: uniqStrings.length,
      endpoints: endpoints.length,
      handlers: vm ? vm.handlers.length : 0,
      note: 'source.lua VM family: strings decoded, literals normalized, constants folded, guards bypassed. The dispatch state machines are now readable â€” run the emulator engine alongside for dynamic trace recovery.',
    },
    artifacts,
  };
}

module.exports = { run, decodeStrings, normalizeNumbers, foldConstants, label: 'Source.lua / Kryptic VM', id: 'sourcelua' };
