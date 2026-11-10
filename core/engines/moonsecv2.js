'use strict';

const path = require('path');

const BASE = path.join(__dirname, '..', '..', 'vendor', 'luadeob');
const luamin = require(path.join(BASE, 'utility', 'luamin.js'));
const engine = require(path.join(BASE, 'obfuscators', 'moonsec', 'deobfuscate.js'));

const MARKER = /\.\.:::MoonSec:::\.\./;

function isMoonSecV2(source) {
  return MARKER.test(String(source || ''));
}

async function run(source, opts, onProgress) {
  const src = String(source || '');
  const marked = isMoonSecV2(src);
  if (!marked && !(opts && opts.engine === 'moonsecv2')) {
    return { ok: false, rejected: true, error: 'no MoonSec V2 markers in the source' };
  }
  onProgress && onProgress({ stage: 'moonsecv2', note: 'parsing + beautifying ast', pct: 35 });
  let parsed;
  try {
    parsed = luamin.Parse(src);
    parsed = luamin.BeautifyAst(parsed, { RenameVariables: true, Format: true });
  } catch (e) {
    if (!marked) return { ok: false, rejected: true, error: 'parse failed: ' + String(e.message || e).slice(0, 140) };
    return { ok: false, error: 'MoonSec V2 parse failed: ' + String(e.message || e).slice(0, 160) };
  }
  onProgress && onProgress({ stage: 'moonsecv2', note: 'devirtualizing VM bytecode', pct: 65 });
  let output;
  const origLog = console.log;
  const origWrite = process.stdout.write;
  console.log = () => {};
  process.stdout.write = () => true;
  try {
    output = engine.deobfuscate(parsed);
  } catch (e) {
    return { ok: false, rejected: marked ? false : true, error: 'MoonSec V2 devirt failed: ' + String(e.message || e).slice(0, 160) };
  } finally {
    console.log = origLog;
    process.stdout.write = origWrite;
  }
  if (!output || !String(output).trim()) {
    return { ok: false, rejected: true, error: 'MoonSec V2 devirt produced no output' };
  }
  onProgress && onProgress({ stage: 'moonsecv2', note: 'decompiled', pct: 95 });
  return {
    ok: true,
    output: String(output),
    log: ['MoonSec V2 devirtualized in-process (JS)'],
    stats: { mode: 'devirt', note: 'full static devirtualization' },
  };
}

module.exports = { run, label: 'MoonSec V2', id: 'moonsecv2', isMoonSecV2 };
