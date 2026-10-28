'use strict';

const { runInWorker } = require('../worker');

async function run(source, opts, onProgress) {
  const timeoutMs = (opts && opts.timeoutMs) || 300000;
  onProgress && onProgress({ stage: 'luaobfuscator', note: 'VM reconstruction (chaotic good/evil)', pct: 40 });
  const started = Date.now();
  try {
    const r = await runInWorker('luaobfuscator', { source }, timeoutMs);
    if (r.rejected) return { ok: false, rejected: true, error: 'not a LuaObfuscator.com build (' + (r.reason || 'no match') + ')' };
    onProgress && onProgress({ stage: 'luaobfuscator', note: 'done', pct: 95 });
    return { ok: true, output: r.output, log: [], stats: { durationMs: Date.now() - started, family: r.family, opcodes: r.vm ? r.vm.opcodeCount : null } };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

module.exports = { run, label: 'LuaObfuscator.com', id: 'luaobfuscator' };
