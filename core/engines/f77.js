'use strict';

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { makeWorkspace, writeIn, cleanup } = require('../workspace');

const EXE = path.join(__dirname, '..', '..', 'vendor', 'f77', 'deobfuscator.exe');
const LUA = path.join(__dirname, '..', '..', 'vendor', 'moonsec', 'bin', 'lua5.1.exe');
const DECOM = path.join(__dirname, '..', '..', 'vendor', 'moonsec', 'decom.lua');

function exec(bin, args, cwd, timeoutMs) {
  return new Promise((resolve) => {
    const proc = spawn(bin, args, { cwd, windowsHide: true });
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
  const timeoutMs = (opts && opts.timeoutMs) || 300000;
  if (process.platform !== 'win32') return { ok: false, error: '77fuscator engine requires Windows (bundled exe)' };
  if (!fs.existsSync(EXE)) return { ok: false, error: '77fuscator engine binary missing' };
  const ws = makeWorkspace('f77_');
  try {
    const inp = writeIn(ws, 'input.lua', source);
    const luac = path.join(ws, 'out.luac');
    onProgress && onProgress({ stage: 'f77', note: 'unwrapping LZW/base36 + XOR layers', pct: 35 });
    let r = await exec(EXE, [inp, '-o', luac, '--strings'], ws, timeoutMs);
    if (r.code !== 0 || !fs.existsSync(luac)) {
      return { ok: false, rejected: true, error: firstErr(r) || '77fuscator: blob extraction failed (not a 77fuscator build?)', log: tail(r.out) };
    }
    onProgress && onProgress({ stage: 'f77', note: 'decompiling Lua 5.1 bytecode', pct: 70 });
    const dec = path.join(ws, 'decompiled.lua');
    r = await exec(LUA, [DECOM, luac, dec], ws, timeoutMs);
    let output = null;
    try {
      if (fs.existsSync(dec)) output = fs.readFileSync(dec, 'utf8');
    } catch {}
    if (!output) {
      const strs = extractStrings(source);
      return {
        ok: false,
        error: 'bytecode decompile produced no output',
        log: tail(r.out),
        artifacts: strs.length ? [{ name: 'strings.txt', content: strs.join('\n') }] : [],
      };
    }
    onProgress && onProgress({ stage: 'f77', note: 'done', pct: 95 });
    const report = tail(r.out) || [];
    return { ok: true, output, log: report, stats: { pipeline: 'peel→xor→blob→lift→decompile' } };
  } finally {
    cleanup(ws);
  }
}

function firstErr(r) {
  const line = (r.err || '').split(/\r?\n/).find((l) => /error|exception|invalid/i.test(l));
  return line ? line.trim().slice(0, 300) : '';
}

function tail(out) {
  if (!out) return [];
  return out
    .split(/\r?\n/)
    .filter((l) => l.trim() && /^(Input|Compressed|XOR|Section|Constant|Wrote|Unliftable|WARNING|Blob|VM script)/.test(l.trim()))
    .slice(-12);
}

function extractStrings(src) {
  const set = new Set();
  const re = /(["'])((?:\\.|(?!\1)[^\\\n]){4,200})\1/g;
  let m;
  while ((m = re.exec(src)) && set.size < 400) {
    try {
      const v = JSON.parse('"' + m[2].replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"');
      if (/[\x20-\x7e]/.test(v)) set.add(v);
    } catch {}
  }
  return [...set];
}

module.exports = { run, label: '77fuscator', id: 'f77' };
