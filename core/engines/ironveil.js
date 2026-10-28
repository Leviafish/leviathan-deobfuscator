'use strict';

const { runInWorker } = require('../worker');

async function run(source, opts, onProgress) {
  const timeoutMs = (opts && opts.timeoutMs) || 300000;
  onProgress && onProgress({ stage: 'ironveil', note: 'unpack (xor+lzw) → opcode lift → Lua emit', pct: 40 });
  const started = Date.now();
  try {
    const r = await runInWorker('ironveil', { source }, timeoutMs);
    if (r.rejected) return { ok: false, rejected: true, error: 'not an Ironveil build (' + (r.reason || 'no match') + ')' };
    onProgress && onProgress({ stage: 'ironveil', note: 'done', pct: 95 });
    return { ok: true, output: r.output, log: [], stats: { durationMs: Date.now() - started } };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

module.exports = { run, label: 'Ironveil v1', id: 'ironveil' };
