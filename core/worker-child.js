'use strict';

const { parentPort, workerData } = require('worker_threads');
const path = require('path');

const WORKER_TASKS = {
  prometheus: (payload) => {
    const { deobfuscate, NotPrometheusError } = require(path.join(__dirname, '..', 'vendor', 'prometheus', 'src', 'index.js'));
    try {
      const out = deobfuscate(payload.source, payload.options || {});
      const code = out && typeof out === 'object' ? out.code : out;
      return { output: typeof code === 'string' ? code : String(code || ''), family: 'prometheus', notes: out && out.notes };
    } catch (err) {
      if (err instanceof NotPrometheusError || /not prometheus/i.test(err.message || '')) {
        return { rejected: true, reason: 'not_prometheus' };
      }
      throw err;
    }
  },
  luaobfuscator: (payload) => {
    const { deobf } = require(path.join(__dirname, '..', 'vendor', 'luaobfuscator', 'deobf.js'));
    let r;
    try {
      r = deobf(payload.source, { log: false });
    } catch (err) {
      const det = err && err.detection;
      if (det && det.reason) return { rejected: true, reason: det.reason };
      return { rejected: true, reason: 'not_luaobfuscator' };
    }
    if (!r.detection || !r.detection.matched) {
      return { rejected: true, reason: (r.detection && r.detection.reason) || 'not_luaobfuscator' };
    }
    const isGood = r.detection.family === 'luaobfuscator-chaotic-good';
    const output = isGood ? r.reconstructed : `${r.disasm || ''}\n\n${r.reconstructed || ''}\n\n${r.lifted || ''}`.trim() || r.reconstructed;
    return { output, family: r.detection.family, vm: r.vm ? { opcodeCount: r.vm.opcodeCount } : null };
  },
  beautify: (payload) => {
    const { beautify } = require('./beautify');
    return { output: beautify(payload.source) };
  },
  clyde: (payload) => {
    const { detectClyde, deobfuscateClyde } = require(path.join(__dirname, '..', 'vendor', 'clyde', 'clyde_static_deob.js'));
    const det = detectClyde(payload.source);
    if (!det || !det.isClyde) return { rejected: true, reason: 'not_clyde' };
    const out = deobfuscateClyde(payload.source);
    return { output: typeof out === 'string' ? out : String(out) };
  },
  ironveil: (payload) => {
    const { deobfuscate } = require(path.join(__dirname, '..', 'vendor', 'ironveil', 'index.js'));
    try {
      const out = deobfuscate(payload.source);
      return { output: typeof out === 'string' ? out : String(out) };
    } catch (err) {
      return { rejected: true, reason: (err && err.message ? err.message : 'not_ironveil').slice(0, 120) };
    }
  },
};

if (parentPort && workerData) {
  const { task, payload } = workerData;
  const fn = WORKER_TASKS[task];
  Promise.resolve()
    .then(() => {
      if (!fn) throw new Error('unknown task: ' + task);
      return fn(payload);
    })
    .then((result) => parentPort.postMessage({ type: 'result', ok: true, result }))
    .catch((err) => parentPort.postMessage({ type: 'result', ok: false, error: (err && err.message) || String(err) }));
}

module.exports = { WORKER_TASKS };
