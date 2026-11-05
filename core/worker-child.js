'use strict';

const { parentPort, workerData } = require('worker_threads');

const MEM_TOTAL = (() => {
  try {
    const v2 = require('fs').readFileSync('/sys/fs/cgroup/memory.max', 'utf8').trim();
    if (v2 !== 'max' && /^\d+$/.test(v2)) return parseInt(v2, 10);
  } catch {}
  try {
    const v1 = require('fs').readFileSync('/sys/fs/cgroup/memory/memory.limit_in_bytes', 'utf8').trim();
    const n = parseInt(v1, 10);
    if (n > 0 && n < 1e15) return n;
  } catch {}
  try { return require('os').totalmem(); } catch {}
  return 1024 * 1024 * 1024;
})();
const LOW_MEM_WORKER_MB = MEM_TOTAL < 1.2 * 1024 * 1024 * 1024 ? 200 : 800;

let prometheusMod = null;
let luaobfMod = null;
let clydeMod = null;
let ironveilMod = null;
try { prometheusMod = require('../vendor/prometheus/src/index.js'); } catch {}
try { luaobfMod = require('../vendor/luaobfuscator/deobf.js'); } catch {}
try { clydeMod = require('../vendor/clyde/clyde_static_deob.js'); } catch {}
try { ironveilMod = require('../vendor/ironveil/index.js'); } catch {}

const WORKER_TASKS = {
  prometheus: (payload) => {
    if (!prometheusMod) return { rejected: true, reason: 'vendor_missing' };
    try {
      const out = prometheusMod.deobfuscate(payload.source, payload.options || {});
      const code = out && typeof out === 'object' ? out.code : out;
      return { output: typeof code === 'string' ? code : String(code || ''), family: 'prometheus', notes: out && out.notes, stats: out && out.stats };
    } catch (err) {
      if (err instanceof prometheusMod.NotPrometheusError || /not prometheus/i.test(err.message || '')) {
        return { rejected: true, reason: 'not_prometheus' };
      }
      throw err;
    }
  },
  luaobfuscator: (payload) => {
    if (!luaobfMod) return { rejected: true, reason: 'vendor_missing' };
    let r;
    try {
      r = luaobfMod.deobf(payload.source, { log: false });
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
    if (!clydeMod) return { rejected: true, reason: 'vendor_missing' };
    const det = clydeMod.detectClyde(payload.source);
    if (!det || !det.isClyde) return { rejected: true, reason: 'not_clyde' };
    const out = clydeMod.deobfuscateClyde(payload.source);
    return { output: typeof out === 'string' ? out : String(out) };
  },
  ironveil: (payload) => {
    if (!ironveilMod) return { rejected: true, reason: 'vendor_missing' };
    try {
      const out = ironveilMod.deobfuscate(payload.source);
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

if (parentPort && !workerData) {
  parentPort.on('message', (msg) => {
    if (!msg || msg.type !== 'task') return;
    const fn = WORKER_TASKS[msg.task];
    Promise.resolve()
      .then(() => {
        if (!fn) throw new Error('unknown task: ' + msg.task);
        return fn(msg.payload);
      })
      .then((result) => parentPort.postMessage({ type: 'result', ok: true, id: msg.id, result }))
      .catch((err) => parentPort.postMessage({ type: 'result', ok: false, id: msg.id, error: (err && err.message) || String(err) }));
  });
  parentPort.postMessage({ type: 'ready' });
}

module.exports = { WORKER_TASKS, LOW_MEM_WORKER_MB };
