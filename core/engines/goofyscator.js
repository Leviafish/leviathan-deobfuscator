'use strict';

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { makeWorkspace, writeIn, cleanup } = require('../workspace');

const VENDOR = path.join(__dirname, '..', '..', 'vendor', 'goofyscator');

function run(source, opts, onProgress) {
  const timeoutMs = (opts && opts.timeoutMs) || 300000;
  return new Promise((resolve) => {
    if (!fs.existsSync(path.join(VENDOR, 'src', 'cli.js'))) {
      resolve({ ok: false, error: 'goofyscator vendor missing' });
      return;
    }
    const ws = makeWorkspace('goofy_');
    const inp = writeIn(ws, 'input.lua', source);
    const outp = path.join(ws, 'output.lua');
    onProgress && onProgress({ stage: 'goofyscator', note: 'v10 VM devirtualization', pct: 40 });
    const started = Date.now();
    const proc = spawn(process.execPath, [path.join(VENDOR, 'src', 'cli.js'), inp, '-o', outp], {
      cwd: VENDOR,
      windowsHide: true,
    });
    let errTail = '';
    const timer = setTimeout(() => proc.kill('SIGKILL'), timeoutMs);
    proc.stderr.on('data', (d) => (errTail = (errTail + d).slice(-32 * 1024)));
    proc.on('error', (e) => {
      clearTimeout(timer);
      cleanup(ws);
      resolve({ ok: false, error: 'spawn failed: ' + e.message });
    });
    proc.on('close', (code) => {
      clearTimeout(timer);
      let output = null;
      try {
        if (fs.existsSync(outp)) output = fs.readFileSync(outp, 'utf8');
      } catch {}
      cleanup(ws);
      if (output && output.length > 0) {
        onProgress && onProgress({ stage: 'goofyscator', note: 'done', pct: 95 });
        resolve({ ok: true, output, log: [], stats: { durationMs: Date.now() - started } });
      } else {
        const reason = errTail.split(/\r?\n/).filter((l) => l.trim()).slice(-2).join(' | ').slice(0, 240);
        resolve({ ok: false, rejected: true, error: 'not a Goofyfuscator build or unsupported (' + (reason || `exit ${code}`) + ')' });
      }
    });
  });
}

module.exports = { run, label: 'Goofyfuscator v10', id: 'goofyscator' };
