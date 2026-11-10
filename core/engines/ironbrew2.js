'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const BASE = path.join(__dirname, '..', '..', 'vendor', 'luadeob');
const luamin = require(path.join(BASE, 'utility', 'luamin.js'));
const engine = require(path.join(BASE, 'obfuscators', 'ironbrew', 'deobfuscate.js'));
const UNLUAC = path.join(__dirname, '..', '..', 'vendor', 'unluac', 'unluac.jar');

const MARKERS = [
  /return table\.concat\([_\-a-zA-Z0-9]+\)/,
  /return [_\-a-zA-Z0-9]+\(true, ?\{\}, ?[_\-a-zA-Z0-9]+\(\)\)\(\)/,
  /bit and bit\.bxor or function\([_\-a-zA-Z0-9]+, ?[_\-a-zA-Z0-9]+\)/,
];

function isIronBrew2(source) {
  const src = String(source || '');
  return MARKERS.some((re) => re.test(src));
}

function findJava() {
  const candidates = [];
  if (process.env.JAVA_BIN) candidates.push(process.env.JAVA_BIN);
  if (process.env.JAVA_HOME) candidates.push(path.join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java'));
  candidates.push(process.platform === 'win32' ? 'java.exe' : 'java');
  for (const candidate of candidates) {
    try {
      fs.accessSync(candidate.includes(path.sep) ? candidate : candidate, fs.constants.X_OK);
      return candidate;
    } catch {}
  }
  return null;
}

function execJava(java, args, timeoutMs) {
  return new Promise((resolve) => {
    const proc = spawn(java, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    const timer = setTimeout(() => proc.kill('SIGKILL'), timeoutMs);
    proc.stdout.on('data', (d) => (out += d));
    proc.stderr.on('data', (d) => (err = (err + d).slice(-4096)));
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
  const marked = isIronBrew2(src);
  if (!marked && !(opts && opts.engine === 'ironbrew2')) {
    return { ok: false, rejected: true, error: 'no IronBrew2 markers in the source' };
  }
  onProgress && onProgress({ stage: 'ironbrew2', note: 'parsing + beautifying ast', pct: 30 });
  let parsed;
  try {
    parsed = luamin.Parse(src);
    parsed = luamin.BeautifyAst(parsed, { RenameVariables: true, Format: true });
  } catch (e) {
    if (!marked) return { ok: false, rejected: true, error: 'parse failed: ' + String(e.message || e).slice(0, 140) };
    return { ok: false, error: 'IronBrew2 parse failed: ' + String(e.message || e).slice(0, 160) };
  }
  onProgress && onProgress({ stage: 'ironbrew2', note: 'devirtualizing VM bytecode', pct: 60 });
  let bytecode;
  const origLog = console.log;
  const origWrite = process.stdout.write;
  console.log = () => {};
  process.stdout.write = () => true;
  try {
    bytecode = engine.deobfuscate(parsed);
  } catch (e) {
    return { ok: false, rejected: marked ? false : true, error: 'IronBrew2 devirt failed: ' + String(e.message || e).slice(0, 160) };
  } finally {
    console.log = origLog;
    process.stdout.write = origWrite;
  }
  if (!bytecode || !bytecode.length) {
    return { ok: false, rejected: true, error: 'IronBrew2 devirt produced no bytecode' };
  }
  const java = findJava();
  if (java) {
    onProgress && onProgress({ stage: 'ironbrew2', note: 'decompiling bytecode (unluac)', pct: 85 });
    const wsPath = path.join(require('os').tmpdir(), 'ib2_' + Date.now() + '.luac');
    try {
      fs.writeFileSync(wsPath, bytecode, 'latin1');
      const r = await execJava(java, ['-jar', UNLUAC, wsPath], Math.max(30000, (opts && opts.timeoutMs) || 60000));
      const text = r.out;
      if (r.code === 0 && text && text.trim()) {
        return {
          ok: true,
          output: text,
          log: ['IronBrew2 devirtualized (JS) + decompiled via unluac'],
          stats: { mode: 'devirt', note: 'full static decompilation' },
        };
      }
    } catch {} finally {
      try { fs.unlinkSync(wsPath); } catch {}
    }
  }
  onProgress && onProgress({ stage: 'ironbrew2', note: 'bytecode recovered (java/unluac unavailable for final source pass)', pct: 90 });
  return {
    ok: true,
    partial: true,
    output: src.length <= 400000 ? src : src.slice(0, 400000),
    log: [
      'IronBrew2 VM devirtualized — recovered Lua 5.1 bytecode (' + bytecode.length + ' bytes)',
      'final source pass needs java + unluac on the host (Render gets this automatically)',
    ],
    stats: { mode: 'bytecode', note: 'bytecode-level recovery (java/unluac missing on this host)' },
    artifacts: [{ name: 'ironbrew2_bytecode.luac', content: bytecode.toString('latin1') }],
  };
}

module.exports = { run, label: 'IronBrew2', id: 'ironbrew2', isIronBrew2 };
