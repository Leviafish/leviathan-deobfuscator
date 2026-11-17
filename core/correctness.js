'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { makeWorkspace, writeIn, cleanup } = require('./workspace');
const { killTree } = require('./killtree');

const LUAU = [path.join(__dirname, '..', 'vendor', 'luraph', 'bin', 'luau.exe'), path.join(__dirname, '..', 'vendor', 'luraph', 'bin', 'luau')].find((p) => fs.existsSync(p)) || path.join(__dirname, '..', 'vendor', 'luraph', 'bin', 'luau.exe');
const MAX_PASSES = 16;
const CHECK_TIMEOUT_MS = 30000;
const MAX_TIMEOUT_MS = 5 * 60 * 1000;
const MAX_SOURCE_BYTES = 32 * 1024 * 1024;
const MAX_CHECKER_OUTPUT = 1024 * 1024;

function normalizeTimeout(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return CHECK_TIMEOUT_MS;
  return Math.max(1000, Math.min(MAX_TIMEOUT_MS, Math.floor(n)));
}

function correctnessError(code, message) {
  const err = new Error('[correctness] ' + message);
  err.name = 'StabilityLimitError';
  err.code = code;
  return err;
}

function pickBracket(src) {
  for (let n = 0; n < 64; n++) {
    const close = ']' + '='.repeat(n) + ']';
    if (!src.includes(close)) return { open: '[' + '='.repeat(n) + '[', close };
  }
  return null;
}

function buildHarness(src) {
  const b = pickBracket(src);
  if (!b) return null;
  return 'local src = ' + b.open + '\n' + src + '\n' + b.close + '\nlocal ok, err = loadstring(src)\nif ok then\n  print("@CORRECT_OK@")\nelse\n  print("@CORRECT_BAD@" .. tostring(err))\nend\n';
}

function runLuau(src, timeoutMs) {
  return new Promise((resolve) => {
    if (!fs.existsSync(LUAU)) return resolve({ available: false });
    let harness;
    try {
      harness = buildHarness(src);
    } catch (e) {
      return resolve({ available: true, ok: false, message: 'checker harness failed: ' + String((e && e.message) || e).slice(0, 200) });
    }
    if (!harness) return resolve({ available: false });

    let ws = null;
    let hp = null;
    let proc = null;
    let timer = null;
    let out = '';
    let settled = false;
    const appendOutput = (chunk) => {
      if (out.length >= MAX_CHECKER_OUTPUT) return;
      out += String(chunk || '');
      if (out.length > MAX_CHECKER_OUTPUT) out = out.slice(0, MAX_CHECKER_OUTPUT);
    };
    const finish = (r) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      try {
        cleanup(ws);
      } catch {}
      resolve(r);
    };
    try {
      ws = makeWorkspace('corr_');
      hp = writeIn(ws, 'check.lua', harness);
    } catch (e) {
      return finish({ available: true, ok: false, message: 'checker workspace failed: ' + String((e && e.message) || e).slice(0, 200) });
    }
    const budget = normalizeTimeout(timeoutMs);
    timer = setTimeout(() => {
      if (proc) killTree(proc);
      finish({ available: true, ok: false, timeout: true, message: 'syntax check timed out after ' + Math.round(budget / 1000) + 's' });
    }, budget);
    try {
      proc = spawn(LUAU, [hp], { windowsHide: true });
    } catch (e) {
      return finish({ available: true, ok: false, message: 'checker spawn failed: ' + String((e && e.message) || e).slice(0, 200) });
    }
    proc.stdout.on('data', (d) => appendOutput(d.toString()));
    proc.stderr.on('data', (d) => appendOutput(d.toString()));
    proc.on('close', () => {
      if (out.includes('@CORRECT_OK@')) return finish({ available: true, ok: true });
      const i = out.indexOf('@CORRECT_BAD@');
      if (i >= 0) {
        const raw = out.slice(i + 13).split(/\r?\n/).map((x) => x.trim()).filter(Boolean)[0] || 'syntax error';
        const m = /\]:(\d+):\s*(.*)$/.exec(raw);
        if (m) return finish({ available: true, ok: false, line: parseInt(m[1], 10), message: m[2].trim(), raw });
        return finish({ available: true, ok: false, message: raw, raw });
      }
      finish({ available: true, ok: false, message: out.split(/\r?\n/).map((x) => x.trim()).filter(Boolean)[0] || 'unknown checker output' });
    });
    proc.on('error', (e) => finish({ available: true, ok: false, message: 'checker failed: ' + String((e && e.message) || e).slice(0, 200) }));
  });
}

function parseLuauResult(r) {
  if (!r.available) return null;
  if (r.ok) return { ok: true, engine: 'luau' };
  return { ok: false, engine: 'luau', line: r.line, message: r.message || 'syntax error' };
}

const WORD_RE = /^[A-Za-z_]$/;
const WORD_TAIL_RE = /^[A-Za-z0-9_]$/;
const KEYWORDS = { function: 1, if: 1, for: 1, while: 1, do: 1, repeat: 1, end: 1, until: 1 };

function tokenize(src) {
  src = String(src || '');
  if (Buffer.byteLength(src, 'utf8') > MAX_SOURCE_BYTES) {
    throw correctnessError('ERR_SOURCE_TOO_LARGE', 'source exceeds the ' + (MAX_SOURCE_BYTES / 1024 / 1024) + ' MB correctness limit');
  }
  const events = [];
  const n = src.length;
  let i = 0;
  let line = 1;
  const longLevel = (p) => {
    if (src[p] !== '[') return -1;
    let j = p + 1;
    let lvl = 0;
    while (j < n && src[j] === '=') {
      lvl++;
      j++;
    }
    if (src[j] === '[') return lvl;
    return -1;
  };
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
      const lvl = longLevel(i + 2);
      if (lvl >= 0) {
        const close = ']' + '='.repeat(lvl) + ']';
        const end = src.indexOf(close, i + 2);
        if (end < 0) {
          events.push({ t: 'unclosed-long-comment', line, lvl });
          break;
        }
        for (let k = i; k < end + close.length; k++) if (src[k] === '\n') line++;
        i = end + close.length;
        continue;
      }
      i += 2;
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '"' || c === "'") {
      const q = c;
      const startLine = line;
      i++;
      let closed = false;
      while (i < n) {
        const d = src[i];
        if (d === '\\') {
          if (src[i + 1] === 'z') {
            i += 2;
            while (i < n && /\s/.test(src[i])) {
              if (src[i] === '\n') line++;
              i++;
            }
            continue;
          }
          i += 2;
          continue;
        }
        if (d === '\n') break;
        if (d === q) {
          closed = true;
          i++;
          break;
        }
        i++;
      }
      if (!closed) events.push({ t: 'unterminated-string', line: startLine, q });
      continue;
    }
    const lvl = longLevel(i);
    if (lvl >= 0) {
      const open = '[' + '='.repeat(lvl) + '[';
      const close = ']' + '='.repeat(lvl) + ']';
      const end = src.indexOf(close, i + open.length);
      if (end < 0) {
        events.push({ t: 'unclosed-long-string', line, lvl });
        break;
      }
      for (let k = i; k < end + close.length; k++) if (src[k] === '\n') line++;
      i = end + close.length;
      continue;
    }
    if (WORD_RE.test(c)) {
      let j = i;
      while (j < n && WORD_TAIL_RE.test(src[j])) j++;
      const word = src.slice(i, j);
      if (KEYWORDS[word]) events.push({ t: word, line });
      i = j;
      continue;
    }
    if (c === '(' || c === ')' || c === '{' || c === '}' || c === '[' || c === ']') {
      events.push({ t: 'char', ch: c, line });
    }
    i++;
  }
  return events;
}

function analyzeBlocks(events) {
  const stack = [];
  const extraEnds = [];
  const parens = [];
  const braces = [];
  const brackets = [];
  for (const e of events) {
    if (e.t === 'function') stack.push({ kind: 'function', line: e.line });
    else if (e.t === 'if') stack.push({ kind: 'if', line: e.line });
    else if (e.t === 'for' || e.t === 'while') stack.push({ kind: e.t, line: e.line, needsDo: true });
    else if (e.t === 'repeat') stack.push({ kind: 'repeat', line: e.line });
    else if (e.t === 'do') {
      const top = stack[stack.length - 1];
      if (top && top.needsDo) top.needsDo = false;
      else stack.push({ kind: 'do', line: e.line });
    } else if (e.t === 'end') {
      const top = stack[stack.length - 1];
      if (top && top.kind !== 'repeat') stack.pop();
      else extraEnds.push(e.line);
    } else if (e.t === 'until') {
      const top = stack[stack.length - 1];
      if (top && top.kind === 'repeat') stack.pop();
    } else if (e.t === 'char') {
      if (e.ch === '(') parens.push(e.line);
      else if (e.ch === ')') {
        if (parens.length) parens.pop();
      } else if (e.ch === '{') braces.push(e.line);
      else if (e.ch === '}') {
        if (braces.length) braces.pop();
      } else if (e.ch === '[') brackets.push(e.line);
      else if (e.ch === ']') {
        if (brackets.length) brackets.pop();
      }
    }
  }
  return { stack, extraEnds, parens, braces, brackets, events };
}

function normalizeChars(src) {
  const fixes = [];
  let s = String(src || '');
  if (s.charCodeAt(0) === 0xfeff) {
    s = s.slice(1);
    fixes.push('stripped BOM marker');
  }
  let q = 0;
  s = s.replace(/[\u201C\u201D\u2018\u2019]/g, (ch) => {
    q++;
    return ch === '\u2018' || ch === '\u2019' ? "'" : '"';
  });
  let ws = 0;
  s = s.replace(/[\u00A0\u202F\u2007]/g, () => {
    ws++;
    return ' ';
  });
  if (q || ws) fixes.push('replaced ' + (q + ws) + ' smart quote/NBSP char(s) with ASCII');
  let zw = 0;
  s = s.replace(/[\u200B\u200C\u200D\uFEFF]/g, () => {
    zw++;
    return '';
  });
  if (zw) fixes.push('removed ' + zw + ' zero-width char(s)');
  if (/\r/.test(s)) {
    s = s.replace(/\r\n?/g, '\n');
    fixes.push('normalized line endings to LF');
  }
  return { s, fixes };
}

function heuristicCheck(src) {
  const events = tokenize(src);
  const an = analyzeBlocks(events);
  const problems = [];
  for (const e of an.events) {
    if (e.t === 'unterminated-string') problems.push('unterminated string at line ' + e.line);
    else if (e.t === 'unclosed-long-comment') problems.push('unclosed long comment at line ' + e.line);
    else if (e.t === 'unclosed-long-string') problems.push('unclosed long string at line ' + e.line);
  }
  if (an.stack.length) {
    const names = an.stack.map((b) => '`' + b.kind + '`@' + b.line).join(', ');
    problems.push(an.stack.length + ' unclosed block(s): ' + names);
  }
  if (an.extraEnds.length) problems.push(an.extraEnds.length + ' extra `end` at line(s) ' + an.extraEnds.slice(0, 5).join(','));
  if (an.parens.length) problems.push(an.parens.length + ' unclosed `(`');
  if (an.braces.length) problems.push(an.braces.length + ' unclosed `{`');
  if (an.brackets.length) problems.push(an.brackets.length + ' unclosed `[`');
  if (problems.length) return { ok: false, engine: 'heuristic', message: problems[0], problems };
  return { ok: true, engine: 'heuristic' };
}

async function check(src, timeoutMs) {
  const r = await runLuau(src, timeoutMs);
  const parsed = parseLuauResult(r);
  if (parsed) return parsed;
  return heuristicCheck(src);
}

function closerFor(b) {
  if (b.kind === 'repeat') return 'until';
  if (b.needsDo) return 'do\nend';
  return 'end';
}

function planFix(err, src, an) {
  const msg = String(err.message || '');
  if (/goto/i.test(msg)) return null;
  const appendClosers = () => {
    if (!an.stack.length) return null;
    const closers = [...an.stack].reverse().map(closerFor);
    const desc = 'appended ' + closers.length + ' closer(s) for unclosed block(s): ' + [...an.stack].reverse().map((b) => '`' + b.kind + '`@' + b.line).join(', ');
    return {
      cls: 'closers',
      desc,
      apply: (s) => s.replace(/\n*$/, '\n') + closers.join('\n') + '\n',
    };
  };
  let m = /Expected 'end' \(to close '(\w+)' at line (\d+)\), got <eof>/.exec(msg);
  if (m) return appendClosers();
  if (/Expected 'end'.*got <eof>/.test(msg)) return appendClosers();
  if (/got <eof>/.test(msg) && an.stack.length) return appendClosers();
  m = /Expected 'do'.*?got/.exec(msg);
  if (m) {
    const lines = src.split('\n');
    const at = Math.min(Math.max(err.line || 1, 1), lines.length + 1) - 1;
    return {
      cls: 'insertdo',
      desc: 'inserted `do` before line ' + (at + 1) + ' (loop missing do)',
      apply: () => lines.slice(0, at).concat(['do'], lines.slice(at)).join('\n'),
    };
  }
  m = /Expected 'then'.*?got/.exec(msg);
  if (m) {
    const lines = src.split('\n');
    const at = Math.min(Math.max(err.line || 1, 1), lines.length + 1) - 1;
    return {
      cls: 'insertthen',
      desc: 'inserted `then` before line ' + (at + 1) + ' (if missing then)',
      apply: () => lines.slice(0, at).concat(['then'], lines.slice(at)).join('\n'),
    };
  }
  m = /Expected '\}' \(to close '\{' at line (\d+)\)/.exec(msg);
  if (m || an.braces.length) {
    const count = an.braces.length;
    if (count) {
      return {
        cls: 'braces',
        desc: 'appended ' + count + ' `}` for unclosed `{` at line ' + an.braces[an.braces.length - 1],
        apply: (s) => s.replace(/\n*$/, '\n') + '}'.repeat(count) + '\n',
      };
    }
  }
  m = /Expected '\)' \(to close '\(' at line (\d+)\)/.exec(msg);
  if (m || an.parens.length) {
    const count = an.parens.length;
    if (count) {
      return {
        cls: 'parens',
        desc: 'appended ' + count + ' `)` for unclosed `(` at line ' + an.parens[an.parens.length - 1],
        apply: (s) => s.replace(/\n*$/, '\n') + ')'.repeat(count) + '\n',
      };
    }
  }
  if (an.brackets.length) {
    const count = an.brackets.length;
    return {
      cls: 'brackets',
      desc: 'appended ' + count + ' `]` for unclosed `[` at line ' + an.brackets[an.brackets.length - 1],
      apply: (s) => s.replace(/\n*$/, '\n') + ']'.repeat(count) + '\n',
    };
  }
  if (/got 'end'/.test(msg) && an.extraEnds.length) {
    const target = err.line && an.extraEnds.includes(err.line) ? err.line : an.extraEnds[0];
    const lines = src.split('\n');
    for (let li = Math.max(0, target - 1); li < lines.length; li++) {
      if (/^\s*end\b/.test(lines[li])) {
        return {
          cls: 'extraend',
          desc: 'removed extra `end` at line ' + (li + 1),
          apply: () => lines.filter((_, idx) => idx !== li).join('\n'),
        };
      }
    }
    return null;
  }
  const us = an.events.find((e) => e.t === 'unterminated-string');
  if (us) {
    const lines = src.split('\n');
    const li = us.line - 1;
    if (li >= 0 && li < lines.length) {
      return {
        cls: 'string',
        desc: 'closed unterminated ' + (us.q === "'" ? "'" : '"') + ' string at line ' + us.line,
        apply: () => {
          lines[li] = lines[li].replace(/\s*$/, us.q);
          return lines.join('\n');
        },
      };
    }
  }
  const ulc = an.events.find((e) => e.t === 'unclosed-long-comment');
  if (ulc) {
    return {
      cls: 'longcomment',
      desc: 'closed unclosed long comment at line ' + ulc.line + ' with ' + ']' + '='.repeat(ulc.lvl) + ']',
      apply: (s) => s.replace(/\n*$/, '\n') + ']' + '='.repeat(ulc.lvl) + ']\n',
    };
  }
  const uls = an.events.find((e) => e.t === 'unclosed-long-string');
  if (uls) {
    return {
      cls: 'longstring',
      desc: 'closed unclosed long string at line ' + uls.line + ' with ' + ']' + '='.repeat(uls.lvl) + ']',
      apply: (s) => s.replace(/\n*$/, '\n') + ']' + '='.repeat(uls.lvl) + ']\n',
    };
  }
  m = /got Unicode character U\+([0-9A-Fa-f]+)/.exec(msg);
  if (m) {
    const code = parseInt(m[1], 16);
    const ch = String.fromCharCode(code);
    let count = 0;
    return {
      cls: 'unicode',
      desc: 'replaced ' + (count = (src.match(new RegExp(ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length) + ' U+' + m[1].toUpperCase() + ' char(s) with escaped form',
      apply: (s) => s.split(ch).join('\\u{' + m[1] + '}'),
    };
  }
  if (an.stack.length) return appendClosers();
  return null;
}

async function correct(source, opts) {
  let src0 = '';
  let cur = '';
  let norm = { s: '', fixes: [] };
  const fixes = [];
  const remaining = [];
  const timeoutMs = normalizeTimeout(opts && opts.timeoutMs);
  const deadline = Date.now() + timeoutMs;
  let before = { ok: false, engine: 'heuristic', message: 'syntax check did not run' };
  let last = before;
  let operationError = null;

  const checkWithinDeadline = async (text) => {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) throw correctnessError('ERR_CORRECTNESS_TIMEOUT', 'correctness deadline exceeded after ' + Math.round(timeoutMs / 1000) + 's');
    return check(text, Math.min(remainingMs, timeoutMs));
  };

  try {
    src0 = String(source || '');
    cur = src0;
    if (Buffer.byteLength(src0, 'utf8') > MAX_SOURCE_BYTES) {
      throw correctnessError('ERR_SOURCE_TOO_LARGE', 'source exceeds the ' + (MAX_SOURCE_BYTES / 1024 / 1024) + ' MB correctness limit');
    }
    norm = normalizeChars(src0);
    cur = norm.s;
    fixes.push(...norm.fixes);
    before = await checkWithinDeadline(cur);
    last = before;
    let lastClass = '';
    let sameClass = 0;
    for (let pass = 0; pass < MAX_PASSES; pass++) {
      if (last.ok) break;
      const remainingMs = deadline - Date.now();
      if (remainingMs <= 0) {
        remaining.push('correctness deadline exceeded after ' + Math.round(timeoutMs / 1000) + 's');
        break;
      }
      const events = tokenize(cur);
      const an = analyzeBlocks(events);
      const plan = planFix(last, cur, an);
      if (!plan) {
        remaining.push(last.message || 'unrecognized syntax error');
        break;
      }
      if (plan.cls === lastClass) {
        sameClass++;
        if (sameClass >= 2) {
          remaining.push(last.message || 'auto-repair loop guard triggered');
          break;
        }
      } else {
        sameClass = 0;
        lastClass = plan.cls;
      }
      let next;
      try {
        next = plan.apply(cur);
      } catch (e) {
        remaining.push('repair application failed: ' + plan.desc + ' (' + String((e && e.message) || e).slice(0, 120) + ')');
        break;
      }
      if (next === cur) {
        remaining.push('repair had no effect: ' + plan.desc);
        break;
      }
      cur = next;
      fixes.push(plan.desc);
      last = await checkWithinDeadline(cur);
    }
  } catch (e) {
    operationError = String((e && e.message) || e).slice(0, 300);
    remaining.push(operationError);
    if (!last || typeof last.ok !== 'boolean') last = { ok: false, engine: before.engine || 'heuristic', message: operationError };
  }

  const wasOk = !!(before && before.ok);
  const ok = !!(last && last.ok);
  const linesIn = src0 ? src0.split('\n').length : 0;
  const linesOut = cur ? cur.split('\n').length : 0;
  const report = buildReport({
    wasOk,
    ok,
    engine: (before && before.engine) || 'heuristic',
    errorBefore: (before && before.message) || operationError || null,
    fixes,
    remaining,
    sizeIn: Buffer.byteLength(src0, 'utf8'),
    sizeOut: Buffer.byteLength(cur, 'utf8'),
    linesIn,
    linesOut,
  });
  return {
    wasOk,
    ok,
    engine: (before && before.engine) || 'heuristic',
    fixes,
    remaining,
    report,
    output: cur,
    sizeIn: Buffer.byteLength(src0, 'utf8'),
    sizeOut: Buffer.byteLength(cur, 'utf8'),
    linesIn,
    linesOut,
    errorBefore: (before && before.message) || operationError || null,
    error: operationError,
  };
}

function buildReport(r) {
  const L = [];
  L.push('================ correctness report ================');
  L.push('size            : ' + r.sizeIn.toLocaleString() + ' B -> ' + r.sizeOut.toLocaleString() + ' B');
  L.push('lines           : ' + r.linesIn.toLocaleString() + ' -> ' + r.linesOut.toLocaleString());
  L.push('checker         : ' + r.engine);
  L.push('syntax before   : ' + (r.wasOk ? 'VALID' : 'INVALID'));
  if (!r.wasOk && r.errorBefore) L.push('  error         : ' + r.errorBefore);
  L.push('syntax after    : ' + (r.ok ? 'VALID' : 'STILL INVALID'));
  L.push('repairs applied : ' + r.fixes.length);
  r.fixes.forEach((f, i) => L.push('  [' + (i + 1) + '] ' + f));
  if (r.remaining.length) {
    L.push('remaining issues: ' + r.remaining.length);
    r.remaining.forEach((f, i) => L.push('  ![' + (i + 1) + '] ' + f));
  } else {
    L.push('remaining issues: none');
  }
  L.push('====================================================');
  return L.join('\n');
}

async function checkSyntax(source) {
  try {
    return await check(String(source || ''));
  } catch (e) {
    return {
      ok: false,
      engine: 'heuristic',
      message: String((e && e.message) || e).slice(0, 300),
      code: (e && e.code) || 'ERR_CORRECTNESS_CHECK',
    };
  }
}

module.exports = { correct, checkSyntax, tokenize, analyzeBlocks, normalizeChars };
