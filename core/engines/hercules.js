'use strict';

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { makeWorkspace, writeIn, cleanup } = require('../workspace');
const { findPython, pythonEnv } = require('../pyfind');

const ENTRY = path.join(__dirname, '..', '..', 'vendor', 'hercules', 'deobfhercules.py');

const WATERMARK_RE = /Obfuscated by Hercules/i;
const VM_RE = /WrapState\s*\(\s*BcToState\s*\(/;
const BC_RE = /local\s+\w+\s*,\s*\w+\s*,\s*\w+\s*=\s*"[0-9a-fA-F]{200,}"\s*,\s*\d+\s*,\s*\{\}/;

function isHercules(source) {
  return WATERMARK_RE.test(source) || VM_RE.test(source) || BC_RE.test(source);
}

function exec(cmd, args, cwd, timeoutMs) {
  return new Promise((resolve) => {
    const proc = spawn(cmd, args, { cwd, windowsHide: true, env: pythonEnv() });
    let out = '';
    let err = '';
    const timer = setTimeout(() => proc.kill('SIGKILL'), timeoutMs);
    proc.stdout.on('data', (d) => (out = (out + d).slice(-256 * 1024)));
    proc.stderr.on('data', (d) => (err = (err + d).slice(-64 * 1024)));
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
  const src = String(source || '');
  const timeoutMs = (opts && opts.timeoutMs) || 120000;
  const marked = isHercules(src);

  if (!marked && !(opts && opts.engine === 'hercules')) {
    return { ok: false, rejected: true, error: 'no Hercules markers in the source' };
  }

  let py;
  try {
    py = findPython();
  } catch (e) {
    if (!marked) return { ok: false, rejected: true, error: e.message };
    return { ok: false, error: 'Hercules deobfuscator needs Python 3.10+ on the host (' + e.message + ')' };
  }

  const ws = makeWorkspace('herc_');
  try {
    const inp = writeIn(ws, 'input.lua', src);
    const out = path.join(ws, 'output.lua');
    onProgress && onProgress({ stage: 'hercules', note: 'static VM/bytecode decompilation', pct: 45 });
    const budget = Math.max(15, Math.floor(timeoutMs / 1000) - 10);
    const r = await exec(py.cmd, [...py.args, ENTRY, inp, out, '--timeout', String(budget)], ws, timeoutMs);
    let output = null;
    try {
      if (fs.existsSync(out)) output = fs.readFileSync(out, 'utf8');
    } catch {}
    if (!output || !output.trim()) {
      const why = (r.err || r.out || 'no output').split(/\r?\n/).filter(Boolean).slice(-2).join(' | ').slice(0, 200);
      if (!marked) return { ok: false, rejected: true, error: 'hercules tool produced no output (' + why + ')' };
      return { ok: false, rejected: true, error: 'Hercules lift failed: ' + why };
    }
    onProgress && onProgress({ stage: 'hercules', note: 'decompiled', pct: 95 });
    return {
      ok: true,
      output,
      log: ['Hercules devirtualized statically (VM/bytecode → Lua source)'],
      stats: { mode: 'devirt', note: 'full static decompilation' },
    };
  } finally {
    cleanup(ws);
  }
}

module.exports = { run, label: 'Hercules', id: 'hercules', isHercules };
