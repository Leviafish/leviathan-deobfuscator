'use strict';

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { makeWorkspace, writeIn, cleanup } = require('../workspace');

const VENDOR = path.join(__dirname, '..', '..', 'vendor', 'luraph');
const VENDOR_V150 = path.join(__dirname, '..', '..', 'vendor', 'luraph_v150');

function maxSec() {
  return parseInt(process.env.LURAPH_MAX_SEC || '', 10) || 1800;
}

function detectLuraphLayout(source) {
  const head = String(source || '').slice(0, 2048);
  if (/protected using Luraph Obfuscator v15/i.test(head)) {
    if (/\w+\s*=\s*\[==\[/.test(head)) return 'v150-blob';
    if (/\w+\s*=\s*\{\s*\["/.test(head) && /L\s*=\s*function\(/.test(head)) return 'v151-map';
  }
  return null;
}

function spawnTool(vendorDir, args, timeoutMs, extraEnv) {
  return new Promise((resolve) => {
    const proc = spawn(process.execPath, args, {
      cwd: vendorDir,
      windowsHide: true,
      env: {
        ...process.env,
        PYTHONNOUSERSITE: '1',
        PYTHONDONTWRITEBYTECODE: '1',
        ...(extraEnv || {}),
      },
    });
    let tail = '';
    let settled = false;
    const killTree = () => {
      try {
        if (process.platform === 'win32') {
          const { execFileSync } = require('child_process');
          execFileSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
        } else {
          try { process.kill(-proc.pid, 'SIGKILL'); } catch { proc.kill('SIGKILL'); }
        }
      } catch {}
    };
    const timer = setTimeout(() => {
      killTree();
      setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve({ code: -1, tail: tail + '\n[!] hard timeout: the lifter process tree was killed after ' + Math.round(timeoutMs / 1000) + 's' });
        }
      }, 10000);
    }, timeoutMs);
    proc.stderr.on('data', (d) => (tail = (tail + d).slice(-96 * 1024)));
    proc.stdout.on('data', (d) => (tail = (tail + d).slice(-96 * 1024)));
    proc.on('error', (e) => {
      clearTimeout(timer);
      if (!settled) { settled = true; resolve({ code: -1, tail: 'spawn failed: ' + e.message }); }
    });
    proc.on('close', (code) => {
      clearTimeout(timer);
      if (!settled) { settled = true; resolve({ code: code == null ? -1 : code, tail }); }
    });
  });
}

async function runLifter(liftName, vendorDir, source, opts, onProgress, salvage) {
  const fast = !!(opts && opts.fast);
  const timeoutMs = (opts && opts.timeoutMs) || (fast ? 180000 : maxSec() * 1000);
  const ws = makeWorkspace('lur_' + liftName + '_');
  try {
    const inp = writeIn(ws, 'input.lua', source);
    const outp = path.join(ws, 'output.lua');
    const args = [path.join(vendorDir, 'deob.js'), inp, '-o', outp, '--timeout', '1500', '--budget', '1200'];
    if (fast) args.push('--no-devirt');
        onProgress && onProgress({ stage: 'luraph', note: liftName + (salvage ? ' (salvage rounds)' : ''), pct: 30 });
    const started = Date.now();
    const r = await spawnTool(vendorDir, args, timeoutMs, salvage ? { DEVIRT_FULL_ROUNDS: '1' } : null);
    let output = null;
    try {
      if (fs.existsSync(outp)) output = fs.readFileSync(outp, 'utf8');
    } catch {}
    const unchanged = output && /protected using Luraph/i.test(output.slice(0, 800)) && Math.abs(output.length - source.length) < 4096;
    if (!output || !output.trim() || unchanged) {
      return {
        ok: false,
        rejected: true,
        error: summarize(r.tail) || (unchanged ? 'lifter returned the input unchanged' : liftName + ' produced no output'),
      };
    }
    onProgress && onProgress({ stage: 'luraph', note: liftName + ' done', pct: 92 });
    const cleaned = cleanTrace(output);
    const strs = collectSourceStrings(source);
    const artifacts = [{ name: 'strings.txt', content: strs.join('\n') }].filter((a) => a.content.trim());
    return {
      ok: true,
      output: cleaned,
      log: [],
      stats: {
        mode: fast ? 'trace-' + liftName : salvage ? 'devirt-' + liftName + '-salvage' : 'devirt-' + liftName,
        durationMs: Date.now() - started,
      },
      artifacts,
      _lift: liftName,
    };
  } finally {
    cleanup(ws);
  }
}

function summarize(tail) {
  if (!tail) return '';
  const lines = tail.split(/\r?\n/).filter((l) => l.trim() && !/^\[\+\]/.test(l.trim()));
  const joined = lines.slice(-6).join('\n').slice(0, 1800);
  if (/GLIBC[_\s]/i.test(joined)) {
    return joined + '\n\n[glibc mismatch: redeploy with the updated Dockerfile (luau compiled in-image)]';
  }
  return joined;
}

function cleanTrace(text) {
  let s = String(text || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .replace(/^\n+/, '');
  try {
    const { beautify } = require('../beautify');
    const pretty = beautify(s);
    if (pretty && pretty.trim().length > 0 && pretty.length >= s.length * 0.4) return pretty;
  } catch {}
  return s;
}

function collectSourceStrings(src) {
  const out = new Set();
  const re = /(["'])((?:\\.|(?!\1)[^\\\n]){4,200})\1/g;
  let m;
  while ((m = re.exec(src)) && out.size < 400) {
    try {
      const v = JSON.parse('"' + m[2].replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"');
      if (/[\x20-\x7e]/.test(v) && v.length >= 4) out.add(v);
    } catch {}
  }
  const urls = (String(src).match(/https?:\/\/[^\s"')\]]{8,200}/g) || []);
  for (const u of urls) if (out.size < 450) out.add(u);
  return [...out];
}

function detectFast(source) {
  return new Promise((resolve) => {
    const ws = makeWorkspace('lurd_');
    const inp = writeIn(ws, 'input.lua', source);
    const proc = spawn(process.execPath, [path.join(VENDOR, 'deob.js'), inp, '--detect'], {
      cwd: VENDOR,
      windowsHide: true,
    });
    let out = '';
    const timer = setTimeout(() => {
      proc.kill();
      cleanup(ws);
      resolve(null);
    }, 60000);
    proc.stdout.on('data', (d) => (out += d));
    proc.on('error', () => {
      clearTimeout(timer);
      cleanup(ws);
      resolve(null);
    });
    proc.on('close', () => {
      clearTimeout(timer);
      cleanup(ws);
      const m = /([\w.]+\.lua[\w.]*)\s+(\S+)\s+([\d.]+)\s+(.+)/.exec(out);
      if (m) resolve({ family: m[2], confidence: parseFloat(m[3]) || 0, label: m[4].trim() });
      else resolve(null);
    });
  });
}

async function runWithChain(source, opts, onProgress) {
  const layout = detectLuraphLayout(source);
  const lockMod = require('../locks');
  if (layout && lockMod.isLocked('luraph_v15')) {
    const lk = lockMod.getLock('luraph_v15');
    onProgress && onProgress({ stage: 'luraph', note: 'v15 locked: ' + (lk ? lk.reason : ''), pct: 10 });
    return { ok: false, rejected: true, error: 'Luraph v15/v15.1 handling is locked: ' + (lk ? lk.reason : 'unknown') };
  }
  const attempts = [];

  if (layout === 'v150-blob') {
    attempts.push(['v150', VENDOR_V150, true]);
  } else if (layout === 'v151-map') {
    attempts.push(['v150', VENDOR_V150, false]);
    attempts.push(['v150', VENDOR_V150, true]);
  } else {
    attempts.push(['primary', VENDOR, false]);
    attempts.push(['primary', VENDOR, true]);
    attempts.push(['v150', VENDOR_V150, false]);
  }

  let best = null;
  let lastError = 'no lifter produced output';
  for (const [liftName, vendorDir, salvage] of attempts) {
    if (!fs.existsSync(path.join(vendorDir, 'deob.js'))) continue;
    onProgress && onProgress({ stage: 'luraph', note: liftName + ' lifter' + (salvage ? ' (salvage)' : ''), pct: 25 + attempts.indexOf(attempts.find((a) => a[0] === liftName && a[2] === salvage)) * 15 });
    let res;
    try {
      res = await runLifter(liftName, vendorDir, source, opts, onProgress, salvage);
    } catch (e) {
      res = { ok: false, rejected: false, error: liftName + ' threw: ' + String((e && e.message) || e).slice(0, 300) };
    }
    if (res.ok) {
      if (!best || res.output.length > best.output.length) {
        best = res;
        if (salvage === false && res.output.length > 16384) break;
      }
      if (res.output.length > 16384) break;
    } else {
      lastError = res.error || lastError;
      if (res.rejected) continue;
    }
  }
  if (best) return best;
  return { ok: false, error: lastError };
}

async function run(source, opts, onProgress) {
  const fast = !!(opts && opts.fast);
  const layout = detectLuraphLayout(source);
  const lockMod = require('../locks');
  if (layout && lockMod.isLocked('luraph_v15')) {
    const lk = lockMod.getLock('luraph_v15');
    onProgress && onProgress({ stage: 'luraph', note: 'v15 locked: ' + (lk ? lk.reason : ''), pct: 10 });
    return { ok: false, rejected: true, error: 'Luraph v15/v15.1 handling is locked: ' + (lk ? lk.reason : 'unknown') };
  }
  if (layout && !fast) {
    onProgress && onProgress({ stage: 'luraph', note: layout + ' layout detected — direct route', pct: 15 });
    return runWithChain(source, opts, onProgress);
  }
  if (!fs.existsSync(path.join(VENDOR, 'deob.js'))) {
    return { ok: false, error: 'luraph vendor folder missing' };
  }
  if (!fs.existsSync(path.join(VENDOR_V150, 'deob.js'))) {
    onProgress && onProgress({ stage: 'luraph', note: 'v150 lifter missing — primary only', pct: 20 });
  }
  return runWithChain(source, opts, onProgress);
}

module.exports = { run, detectFast, detectLuraphLayout, label: 'Luraph v15/v14', id: 'luraph' };
