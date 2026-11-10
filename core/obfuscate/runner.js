'use strict';
// Runner — executes Lua/Luau with vendor luau.exe (same binary syntaxCheck uses).
// Returns { ok, stdout, stderr, exitCode, timedOut, ms }. Never throws.

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { makeWorkspace, writeIn, cleanup } = require('../workspace');
const { killTree } = require('../killtree');

function findLuau() {
  const exe = process.platform === 'win32' ? 'luau.exe' : 'luau';
  for (const vendor of ['luraph', 'luraph15']) {
    const p = path.join(__dirname, '..', '..', 'vendor', vendor, 'bin', exe);
    try { fs.accessSync(p, fs.constants.X_OK); return p; } catch {}
  }
  return null;
}

function runLuau(source, timeoutMs) {
  return new Promise((resolve) => {
    const bin = findLuau();
    if (!bin) return resolve({ ok: false, error: 'luau binary missing (vendor/luraph/bin)', stdout: '', stderr: '', exitCode: -1, timedOut: false, ms: 0 });
    const ws = makeWorkspace('run_');
    const file = writeIn(ws, 'run.lua', String(source || ''));
    const timeout = Math.max(500, Math.min(15000, Number(timeoutMs) || 3000));
    const t0 = Date.now();
    let stdout = '', stderr = '', settled = false, proc = null;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { cleanup(ws); } catch {}
      resolve({ ...val, ms: Date.now() - t0 });
    };
    const timer = setTimeout(() => {
      if (proc) try { killTree(proc); } catch {}
      finish({ ok: false, error: 'timeout after ' + timeout + 'ms', stdout: stdout.slice(0, 8192), stderr: stderr.slice(0, 2048), exitCode: -1, timedOut: true });
    }, timeout);
    try {
      proc = spawn(bin, [file], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
      return finish({ ok: false, error: String(e.message || e).slice(0, 200), stdout: '', stderr: '', exitCode: -1, timedOut: false });
    }
    proc.stdout.on('data', (d) => { if (stdout.length < 65536) stdout += d; });
    proc.stderr.on('data', (d) => { if (stderr.length < 8192) stderr += d; });
    proc.on('error', (e) => finish({ ok: false, error: String(e.message || e).slice(0, 200), stdout, stderr, exitCode: -1, timedOut: false }));
    proc.on('close', (code) => finish({
      ok: code === 0,
      error: code === 0 ? null : (stderr.split(/\r?\n/).map((s) => s.trim()).find(Boolean) || ('luau exit ' + code)).slice(0, 300),
      stdout, stderr, exitCode: code, timedOut: false,
    }));
  });
}

function normalizeOutput(s) {
  return String(s || '').replace(/\r\n?/g, '\n').replace(/\s+$/gm, '').trim();
}

module.exports = { runLuau, findLuau, normalizeOutput };
