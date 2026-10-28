'use strict';

const { runInWorker } = require('../worker');

async function run(source, opts, onProgress) {
  const timeoutMs = (opts && opts.timeoutMs) || 300000;
  onProgress && onProgress({ stage: 'clyde', note: 'static VM lift (cfg/symexec/resugar)', pct: 40 });
  const started = Date.now();
  try {
    const r = await runInWorker('clyde', { source }, timeoutMs);
    if (r.rejected) return { ok: false, rejected: true, error: 'not a Clyde Protection build (' + (r.reason || 'no match') + ')' };
    onProgress && onProgress({ stage: 'clyde', note: 'done', pct: 95 });
    return { ok: true, output: r.output, log: [], stats: { durationMs: Date.now() - started } };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

module.exports = { run, label: 'Clyde Protection', id: 'clyde' };
