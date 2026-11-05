'use strict';

const { runInWorker } = require('../worker');

const MAX_SEC = parseInt(process.env.PROMETHEUS_MAX_SEC || '', 10) || 360;
const BUDGET_SEC = parseInt(process.env.PROMETHEUS_BUDGET_SEC || '', 10) || 60;

async function run(source, opts, onProgress) {
  const hardMs = (opts && opts.timeoutMs) || MAX_SEC * 1000;
  const budgetMs = Math.min(hardMs, BUDGET_SEC * 1000);
  const deadlineMs = Date.now() + Math.max(15000, budgetMs - 4000);
  onProgress && onProgress({ stage: 'prometheus', note: 'AST pipeline (wrap/fold/strings/lift) — budget ' + Math.round(budgetMs / 1000) + 's', pct: 40 });
  const started = Date.now();
  const skip = opts && opts.skipRename ? ['10-name'] : undefined;
  const options = { deadlineMs };
  if (skip) options.skip = skip;
  try {
    const r = await runInWorker('prometheus', { source, options }, budgetMs + 30000);
    if (r.rejected) return { ok: false, rejected: true, error: 'not a Prometheus build (' + (r.reason || 'no match') + ')' };
    onProgress && onProgress({ stage: 'prometheus', note: 'done', pct: 95 });
    const deadlineHit = !!(r.stats && r.stats['deadline.skips']);
    return {
      ok: true,
      output: r.output,
      log: deadlineHit ? ['deadline reached — best-effort output within ' + Math.round(budgetMs / 1000) + 's budget'] : [],
      stats: { durationMs: Date.now() - started, family: r.family, budgetSec: Math.round(budgetMs / 1000), deadlineHit },
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

module.exports = { run, label: 'Prometheus', id: 'prometheus' };
