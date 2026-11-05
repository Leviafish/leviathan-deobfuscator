'use strict';

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { killTree, spawnDetachedGroup } = require('../killtree');

const VENDOR = path.join(__dirname, '..', '..', 'vendor', 'luraph15');
const MAX_SEC = parseInt(process.env.LURAPH15_MAX_SEC || '', 10) || 420;
const MEM_TOTAL = (() => {
  try {
    const v2 = fs.readFileSync('/sys/fs/cgroup/memory.max', 'utf8').trim();
    if (v2 !== 'max' && /^\d+$/.test(v2)) return parseInt(v2, 10);
  } catch {}
  try {
    const v1 = fs.readFileSync('/sys/fs/cgroup/memory/memory.limit_in_bytes', 'utf8').trim();
    const n = parseInt(v1, 10);
    if (n > 0 && n < 1e15) return n;
  } catch {}
  try { return os.totalmem(); } catch {}
  return 1024 * 1024 * 1024;
})();
const LOW_MEM = process.env.LOW_MEM === '1' || MEM_TOTAL < 1.2 * 1024 * 1024 * 1024;
const MAX_INPUT = LOW_MEM ? 1.0 * 1024 * 1024 : 4.0 * 1024 * 1024;

let pythonBinCache = null;
function findPython() {
  if (pythonBinCache !== null) return pythonBinCache;
  const candidates = process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python'];
  const { execFileSync } = require('child_process');
  for (const cmd of candidates) {
    try {
      execFileSync(cmd, ['--version'], { stdio: 'ignore', timeout: 8000 });
      pythonBinCache = cmd;
      return cmd;
    } catch {}
  }
  pythonBinCache = '';
  return '';
}

function available() {
  if (!fs.existsSync(path.join(VENDOR, 'deob.js'))) return false;
  const luauExe = process.platform === 'win32' ? 'luau.exe' : 'luau';
  if (!fs.existsSync(path.join(VENDOR, 'bin', luauExe))) return false;
  return !!findPython();
}

function run(source, opts, onProgress) {
  if (!available()) {
    return Promise.resolve({ ok: false, rejected: true, error: 'luraph15 vendor missing (needs deob.js + luau binary + python)' });
  }
  const src = String(source || '');
  if (src.length > MAX_INPUT) {
    return Promise.resolve({ ok: false, rejected: true, error: `script too big for luraph15 trace on this host (${(src.length / 1048576).toFixed(1)}MB > ${(MAX_INPUT / 1048576).toFixed(1)}MB cap)` });
  }

  const timeoutMs = (opts && opts.timeoutMs) || MAX_SEC * 1000;
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lph15-'));
  const inputPath = path.join(workDir, 'input.lua');
  const outputPath = path.join(workDir, 'output.lua');
  fs.writeFileSync(inputPath, src, 'latin1');

  onProgress && onProgress({ stage: 'luraph15', note: 'VM trace + devirtualizer (node deob.js)', pct: 30 });

  return new Promise((resolve) => {
    const started = Date.now();
    const args = [path.join(VENDOR, 'deob.js'), inputPath, '-o', outputPath, '--timeout', String(Math.floor(timeoutMs / 1000) - 15)];
    const proc = spawnDetachedGroup(process.execPath, args, {
      cwd: VENDOR,
      windowsHide: true,
      env: {
        ...process.env,
        DEVIRT_FULL_ROUNDS: '1',
        PYTHON_BIN: findPython(),
      },
    });

    let stderrTail = '';
    const cap = 4000;
    proc.stderr.on('data', (d) => {
      stderrTail += d.toString();
      if (stderrTail.length > cap) stderrTail = stderrTail.slice(-cap);
    });
    proc.stdout.on('data', () => {});

    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      killTree(proc);
      finish({ ok: false, error: `luraph15 timed out after ${Math.round(timeoutMs / 1000)}s` });
    }, timeoutMs);

    const finish = (result) => {
      clearTimeout(timer);
      try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
      resolve(result);
    };

    proc.on('error', (err) => {
      if (settled) return;
      settled = true;
      finish({ ok: false, error: 'luraph15 spawn failed: ' + err.message });
    });

    proc.on('exit', (code) => {
      if (settled) return;
      settled = true;
      let output = null;
      try {
        if (fs.existsSync(outputPath)) output = fs.readFileSync(outputPath, 'latin1');
      } catch {}
      if (output && output.trim()) {
        onProgress && onProgress({ stage: 'luraph15', note: 'done', pct: 95 });
        finish({
          ok: true,
          output,
          log: [],
          stats: { durationMs: Date.now() - started, family: 'luraph_v15_trace' },
        });
      } else {
        const tail = stderrTail.trim().split('\n').slice(-4).join(' | ').slice(0, 300);
        const rejected = /not prometheus|not luraph|unsupported|no valid/i.test(stderrTail);
        finish({
          ok: false,
          rejected,
          error: tail || `luraph15 exited code ${code} with no output`,
        });
      }
    });
  });
}

module.exports = { run, label: 'Luraph v15/v14 Trace', id: 'luraph15', available };
