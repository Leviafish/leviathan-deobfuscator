'use strict';

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { makeWorkspace, writeIn, cleanup } = require('../workspace');
const { findPython, pythonEnv } = require('../pyfind');

const VENDOR = path.join(__dirname, '..', '..', 'vendor', 'luast');

function pyRun(args, timeoutMs) {
  return new Promise((resolve) => {
    const py = findPython();
    const proc = spawn(py.cmd, [...py.args, ...args], {
      cwd: VENDOR,
      windowsHide: true,
      env: pythonEnv(),
    });
    let out = '';
    let err = '';
    const timer = setTimeout(() => proc.kill('SIGKILL'), timeoutMs);
    proc.stdout.on('data', (d) => (out += d));
    proc.stderr.on('data', (d) => (err += d));
    proc.on('error', (e) => {
      clearTimeout(timer);
      resolve({ code: -1, out, err: String(e.message) });
    });
    proc.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: code == null ? -1 : code, out, err });
    });
  });
}

async function run(source, opts, onProgress) {
  const timeoutMs = (opts && opts.timeoutMs) || 420000;
  if (!fs.existsSync(path.join(VENDOR, 'deobfuscate.py'))) {
    return { ok: false, error: 'luast vendor missing' };
  }
  const ws = makeWorkspace('luast_');
  try {
    const inp = writeIn(ws, 'input.lua', source);
    const outp = path.join(ws, 'output.lua');
    onProgress && onProgress({ stage: 'luast', note: 'dispatcher recovery + payload decode', pct: 35 });
    const r = await pyRun(['deobfuscate.py', inp, '-o', outp, '--quiet'], timeoutMs);
    let output = null;
    try {
      if (fs.existsSync(outp)) output = fs.readFileSync(outp, 'utf8');
    } catch {}
    if (output && output.length > 0) {
      onProgress && onProgress({ stage: 'luast', note: 'done', pct: 95 });
      return { ok: true, output, log: [], stats: { mode: 'v1.0.1 incl. level-3' } };
    }
    const reason = (r.err || r.out || '').split(/\r?\n/).filter((l) => l.trim()).slice(-2).join(' | ').slice(0, 240);
    return { ok: false, rejected: true, error: 'not a LUAST build or unsupported (' + (reason || `exit ${r.code}`) + ')' };
  } finally {
    cleanup(ws);
  }
}

module.exports = { run, label: 'LUAST v1.0.1', id: 'luast' };
