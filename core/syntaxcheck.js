'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { makeWorkspace, writeIn, cleanup } = require('./workspace');
const { killTree } = require('./killtree');

// A build that is never checked is a build that is never verified. The old
// 8 MB cap silently returned `null` ("no verdict") for huge outputs, which
// read as "fine" to every caller. 32 MB covers the biggest real script on
// the box (a 1.4 MB source expands to ~2.3 MB, a 4.6 MB source to ~8 MB).
const MAX_CHECK_BYTES = 32 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 20000;

let cachedBin = null;
let cachedChecked = false;

function findBinary() {
  if (cachedChecked) return cachedBin;
  cachedChecked = true;
  const exe = process.platform === 'win32' ? 'luau-ast.exe' : 'luau-ast';
  for (const vendor of ['luraph15', 'luraph']) {
    const p = path.join(__dirname, '..', 'vendor', vendor, 'bin', exe);
    try {
      fs.accessSync(p, fs.constants.X_OK);
      cachedBin = p;
      return p;
    } catch {}
  }
  return null;
}

function normalizeTimeout(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_TIMEOUT_MS;
  return Math.max(100, Math.min(5 * 60 * 1000, Math.floor(n)));
}

function syntaxCheck(source, timeoutMs) {
  return new Promise((resolve) => {
    const bin = findBinary();
    if (!bin) return resolve(null);
    const src = String(source || '');
    if (!src.trim()) return resolve({ ok: false, error: 'syntax check skipped: source is empty' });
    if (Buffer.byteLength(src, 'utf8') > MAX_CHECK_BYTES) {
      return resolve({ ok: false, error: 'syntax check skipped: source exceeds the ' + (MAX_CHECK_BYTES / 1024 / 1024) + ' MB limit' });
    }

    let ws = null;
    let file = null;
    let proc = null;
    let timer = null;
    let stderr = '';
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      try { cleanup(ws); } catch {}
      resolve(val);
    };
    try {
      ws = makeWorkspace('ast_');
      file = writeIn(ws, 'check.lua', src);
    } catch (e) {
      return finish({ ok: false, error: 'syntax check workspace failed: ' + String((e && e.message) || e).slice(0, 200) });
    }
    const budget = normalizeTimeout(timeoutMs);
    timer = setTimeout(() => {
      if (proc) killTree(proc);
      finish({ ok: false, error: 'syntax check timed out after ' + Math.round(budget / 1000) + 's' });
    }, budget);
    try {
      proc = spawn(bin, [file], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    } catch (e) {
      return finish({ ok: false, error: 'syntax checker spawn failed: ' + String((e && e.message) || e).slice(0, 200) });
    }
    proc.stderr.on('data', (d) => {
      stderr = (stderr + d).slice(-8192);
    });
    proc.on('error', (e) => finish({ ok: false, error: 'syntax checker failed: ' + String((e && e.message) || e).slice(0, 200) }));
    proc.on('close', (code) => {
      if (code === 0) return finish({ ok: true });
      const m = stderr.match(/\((\d+),\s*(\d+)\)\s*-\s*\((\d+),\s*(\d+)\)\s*-\s*([^\n]+)/);
      const msg = m
        ? `line ${m[1]}:${m[2]}: ${m[5].trim()}`
        : (stderr.split(/\r?\n/).map((s) => s.trim()).find(Boolean) || `luau-ast exit ${code}`);
      finish({ ok: false, error: msg.slice(0, 300) });
    });
  });
}

module.exports = { syntaxCheck };
