'use strict';

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { makeWorkspace, writeIn, cleanup } = require('../workspace');
const { findPython, pythonEnv } = require('../pyfind');

const VENDOR = path.join(__dirname, '..', '..', 'vendor', 'moonveil');
const LUAU_WIN = path.join(__dirname, '..', '..', 'vendor', 'luraph', 'bin', 'luau.exe');
const LUAU_LINUX = path.join(__dirname, '..', '..', 'vendor', 'luraph', 'bin', 'luau');
const LUAU = process.platform === 'win32' ? LUAU_WIN : (fs.existsSync(LUAU_LINUX) ? LUAU_LINUX : 'luau');
const PROC_TIMEOUT = 320000;

function pyRun(args, timeoutMs, extraEnv) {
  return new Promise((resolve) => {
    const py = findPython();
    const proc = spawn(py.cmd, [...py.args, ...args], {
      cwd: VENDOR,
      windowsHide: true,
      env: pythonEnv({ MOONVEIL_LUAU: LUAU, ...(extraEnv || {}) }),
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

function parseLog(out) {
  return (out || '')
    .split(/\r?\n/)
    .filter((l) => /^\[\*\]|\[!\]/.test(l.trim()))
    .slice(-10)
    .map((l) => l.trim().slice(0, 220));
}

async function staticRun(source, opts, onProgress) {
  const ws = makeWorkspace('mv_');
  try {
    const inp = writeIn(ws, 'input.lua', source);
    const outDir = path.join(ws, 'out');
    fs.mkdirSync(outDir, { recursive: true });
    const dec = path.join(outDir, 'moonveil_decompiled.lua');
    onProgress && onProgress({ stage: 'moonveil', note: 'strings + static disassembly', pct: 30 });
    let r = await pyRun(['moonveil_auto.py', inp], 200000);
    const stringsPath = inp.replace(/\.lua$/, '') + '_strings.txt';
    let strings = null;
    try {
      if (fs.existsSync(stringsPath)) strings = fs.readFileSync(stringsPath, 'utf8');
    } catch {}
    onProgress && onProgress({ stage: 'moonveil', note: 'luau structured decompile', pct: 60 });
    r = await pyRun(['moonveil_decompile.py', inp, dec], PROC_TIMEOUT, { MOONVEIL_OUT_DIR: outDir });
    const log = parseLog(r.out + '\n' + r.err);
    const artifacts = [];
    if (strings) artifacts.push({ name: 'strings.txt', content: strings });
    let output = null;
    try {
      if (fs.existsSync(dec) && fs.statSync(dec).size > 0) output = fs.readFileSync(dec, 'utf8');
    } catch {}
    for (const [srcName, outName] of [
      ['moonveil_opcodes.txt', 'opcodes.txt'],
      ['moonveil_disasm.txt', 'disasm.txt'],
    ]) {
      const p = path.join(outDir, srcName);
      try {
        if (fs.existsSync(p) && fs.statSync(p).size > 0) artifacts.push({ name: outName, content: fs.readFileSync(p, 'utf8') });
      } catch {}
    }
    if (/could not detect the interpreter/i.test(r.out || '')) {
      return { ok: false, rejected: true, error: 'not a recognized Moonveil build' };
    }
    if (!output && artifacts.length === 0) {
      return { ok: false, error: 'moonveil produced no output', log };
    }
    onProgress && onProgress({ stage: 'moonveil', note: 'done', pct: 95 });
    return {
      ok: true,
      partial: !output,
      output: output || (strings ? 'static analysis only — see artifacts (run the trace flow for full devirtualization)' : ''),
      log,
      stats: { mode: 'static', artifacts: artifacts.length },
      artifacts,
    };
  } finally {
    cleanup(ws);
  }
}

function buildHarness(source) {
  const ws = makeWorkspace('mvh_');
  return new Promise((resolve) => {
    const inp = writeIn(ws, 'input.lua', source);
    const outLuau = path.join(ws, 'moonveil_roblox_trace.luau');
    pyRun(['gen_roblox_trace.py', inp, outLuau], 150000).then((r) => {
      const log = parseLog(r.out);
      let harness = null;
      try {
        if (fs.existsSync(outLuau)) harness = fs.readFileSync(outLuau, 'utf8');
      } catch {}
      const result = harness
        ? { ok: true, harness, log }
        : { ok: false, error: (log[log.length - 1] || 'harness generation failed').slice(0, 400), log };
      resolve(result);
      cleanup(ws);
    });
  });
}

function reconstruct(source, traceText) {
  const ws = makeWorkspace('mvt_');
  return new Promise((resolve) => {
    const inp = writeIn(ws, 'input.lua', source);
    const trace = writeIn(ws, 'trace.txt', traceText);
    const outDir = path.join(ws, 'out');
    fs.mkdirSync(outDir, { recursive: true });
    const produced = path.join(outDir, 'moonveil_trace_devirt.lua');
    pyRun(['reconstruct_from_trace.py', inp, trace], PROC_TIMEOUT + 60000, {
      MOONVEIL_OUT_DIR: outDir,
    }).then((r) => {
      const log = parseLog(r.out + '\n' + r.err);
      let output = null;
      try {
        if (fs.existsSync(produced) && fs.statSync(produced).size > 0) output = fs.readFileSync(produced, 'utf8');
      } catch {}
      const stats = {};
      const m = /parsed (\d+) trace blocks, (\d+) total entries/.exec(r.out || '');
      if (m) {
        stats.blocks = m[1];
        stats.entries = m[2];
      }
      const m2 = /learned (\d+) opcodes, (\d+) transitions/.exec(r.out || '');
      if (m2) {
        stats.opcodes = m2[1];
        stats.transitions = m2[2];
      }
      resolve(output ? { ok: true, output, log, stats } : { ok: false, error: (log[log.length - 1] || 'no devirtualized output').slice(0, 400), log });
      cleanup(ws);
    });
  });
}

async function run(source, opts, onProgress) {
  if (process.platform !== 'win32') {
    try {
      if (fs.existsSync(LUAU_LINUX)) fs.chmodSync(LUAU_LINUX, 0o755);
    } catch {}
    if (!fs.existsSync(LUAU_LINUX) && !process.env.MOONVEIL_LUAU) {
      return { ok: false, error: 'moonveil engine needs a luau binary (bundled linux binary missing)' };
    }
  }
  if (!fs.existsSync(VENDOR)) return { ok: false, error: 'moonveil vendor missing' };
  return staticRun(source, opts, onProgress);
}

module.exports = { run, staticRun, buildHarness, reconstruct, label: 'Moonveil (trace devirtualizer)', id: 'moonveil' };
