'use strict';

const { runInWorker } = require('../worker');

const MAX_SEC = parseInt(process.env.PROMETHEUS_MAX_SEC || '', 10) || 360;

async function run(source, opts, onProgress) {
  const timeoutMs = (opts && opts.timeoutMs) || MAX_SEC * 1000;
  onProgress && onProgress({ stage: 'prometheus', note: 'AST pipeline (wrap/fold/strings/lift)', pct: 40 });
  const started = Date.now();
  const skip = opts && opts.skipRename ? ['10-name'] : undefined;
  try {
    const r = await runInWorker('prometheus', { source, options: skip ? { skip } : {} }, timeoutMs);
    if (r.rejected) return { ok: false, rejected: true, error: 'not a Prometheus build (' + (r.reason || 'no match') + ')' };
    onProgress && onProgress({ stage: 'prometheus', note: 'done', pct: 95 });
    return { ok: true, output: r.output, log: [], stats: { durationMs: Date.now() - started, family: r.family } };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

module.exports = { run, label: 'Prometheus', id: 'prometheus' };
