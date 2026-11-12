'use strict';

const fs = require('fs');
const crypto = require('crypto');
const os = require('os');
const { detect, extractLoaderUrls, isLoader } = require('./detect');
const { fmtBytes } = require('./fmt');
const engineLocks = require('./locks');
const { JobQueue } = require('./queue');
const { makeWorkspace, writeIn, cleanup } = require('./workspace');
const { syntaxCheck } = require('./syntaxcheck');

function containerMemoryBytes() {
  try {
    const v2 = fs.readFileSync('/sys/fs/cgroup/memory.max', 'utf8').trim();
    if (v2 !== 'max' && /^\d+$/.test(v2)) return parseInt(v2, 10);
  } catch {}
  try {
    const v1 = fs.readFileSync('/sys/fs/cgroup/memory/memory.limit_in_bytes', 'utf8').trim();
    const n = parseInt(v1, 10);
    if (n > 0 && n < 1e15) return n;
  } catch {}
  return os.totalmem() || 1024 * 1024 * 1024;
}

const MEM_TOTAL = containerMemoryBytes();
const LOW_MEM = process.env.LOW_MEM === '1' || MEM_TOTAL < 1.2 * 1024 * 1024 * 1024;
const MEM_GUARD_BYTES = LOW_MEM ? Math.max(380 * 1024 * 1024, Math.floor(MEM_TOTAL * 0.6)) : Math.floor(MEM_TOTAL * 0.85);

const engines = {
  luraph15: require('./engines/luraph15'),
  luraph: require('./engines/luraph'),
  prometheus: require('./engines/prometheus'),
  luaobfuscator: require('./engines/luaobf'),
  f77: require('./engines/f77'),
  moonsec: require('./engines/moonsec'),
  moonveil: require('./engines/moonveil'),
  tsb: require('./engines/tsb'),
  sourcelua: require('./engines/sourcelua'),
  kryptic: require('./engines/kryptic'),
  phosphor: require('./engines/phosphor'),
  refine: require('./engines/refine'),
  clyde: require('./engines/clyde'),
  ironveil: require('./engines/ironveil'),
  goofyscator: require('./engines/goofyscator'),
  luast: require('./engines/luast'),
  hercules: require('./engines/hercules'),
  ironbrew2: require('./engines/ironbrew2'),
  moonsecv2: require('./engines/moonsecv2'),
  leviathan: require('./engines/leviathan'),
  emulator: require('./engines/emulator'),
  generic: require('./engines/generic'),
};

const HEAVY = new Set(['luraph', 'luraph15', 'moonveil', 'phosphor', 'moonsec']);
const JOB_DEADLINE_MS = parseInt(process.env.JOB_TIMEOUT_MS || '', 10) || 20 * 60 * 1000;
const HEAVY_QUEUE = new JobQueue('heavy', parseInt(process.env.HEAVY_CONCURRENCY || '', 10) || (LOW_MEM ? 1 : 4), 0);
const FAST_QUEUE = new JobQueue('fast', parseInt(process.env.FAST_CONCURRENCY || '', 10) || (LOW_MEM ? 2 : Math.max(2, Math.min(4, (require('os').cpus() || [{ length: 4 }]).length))), 0);

const JOBS = new Map();
const HISTORY = [];
const RESULT_CACHE = new Map();
const CACHE_TTL = 60 * 60 * 1000;
const CACHE_MAX = 60;
let listeners = [];

function cacheKey(source, engine, fast) {
  return crypto.createHash('sha256').update(source).update('|' + engine + '|' + (fast ? 'f' : 'd')).digest('hex');
}

function cacheGet(key) {
  const hit = RESULT_CACHE.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL) {
    RESULT_CACHE.delete(key);
    return null;
  }
  return hit;
}

function cachePut(key, entry) {
  if (!entry || !entry.result) return;
  RESULT_CACHE.set(key, { ...entry, at: Date.now() });
  if (RESULT_CACHE.size > CACHE_MAX) {
    const first = RESULT_CACHE.keys().next().value;
    RESULT_CACHE.delete(first);
  }
}

function emit(evt) {
  for (const l of listeners) {
    try {
      l(evt);
    } catch {}
  }
}

function onEvent(fn) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter((x) => x !== fn);
  };
}

const LIMITS = {
  maxBytes: parseInt(process.env.MAX_INPUT_BYTES || '', 10) || (LOW_MEM ? 1.5 * 1024 * 1024 : 8 * 1024 * 1024),
  jobTimeoutMs: JOB_DEADLINE_MS,
};

function validateSource(source) {
  if (typeof source !== 'string' || source.trim().length === 0) return 'empty input';
  if (Buffer.byteLength(source, 'utf8') > LIMITS.maxBytes) return `file too large (max ${(LIMITS.maxBytes / 1024 / 1024).toFixed(0)} MB)`;
  return null;
}

function queueFor(engine) {
  return HEAVY.has(engine) ? HEAVY_QUEUE : FAST_QUEUE;
}

function createJob(source, opts = {}) {
  const err = validateSource(source);
  if (err) throw new Error(err);
  const id = crypto.randomBytes(8).toString('hex');
  const job = {
    id,
    createdAt: Date.now(),
    status: 'queued',
    engine: opts.engine || 'auto',
    fast: !!opts.fast,
    sourceSize: Buffer.byteLength(source, 'utf8'),
    detected: null,
    progress: 0,
    stage: 'queued',
    result: null,
    error: null,
    durationMs: null,
    meta: opts.meta || {},
  };
  JOBS.set(id, job);
  HISTORY.push({
    id,
    createdAt: job.createdAt,
    engine: job.engine,
    fast: job.fast,
    sourceSize: job.sourceSize,
    status: 'queued',
  });
  if (HISTORY.length > 400) HISTORY.shift();
  const cached = cacheGet(cacheKey(source, job.engine, job.fast));
  if (cached && cached.result && cached.result.ok) {
    job.status = 'done';
    job.progress = 100;
    job.stage = cached.stage || 'cache';
    job.detected = cached.detected || null;
    job.result = cached.result;
    job.durationMs = 1;
    const h = HISTORY.find((x) => x.id === job.id);
    if (h) {
      h.status = 'done';
      h.usedEngine = job.stage;
      h.durationMs = 1;
      h.detected = job.detected ? job.detected.engine : null;
    }
    setImmediate(() => emit({ type: 'done', id: job.id, engine: job.stage, job: publicJob(job) }));
    return { id, job: publicJob(job), cached: true };
  }
  setImmediate(() => processJob(job, source, opts).catch(() => {}));
  return { id, job: publicJob(job), cached: false };
}

function publicJob(job) {
  const { ...rest } = job;
  return {
    id: rest.id,
    createdAt: rest.createdAt,
    status: rest.status,
    engine: rest.engine,
    fast: rest.fast,
    sourceSize: rest.sourceSize,
    detected: rest.detected,
    progress: rest.progress,
    stage: rest.stage,
    error: rest.error,
    durationMs: rest.durationMs,
    result: rest.result
      ? {
          ok: rest.result.ok,
          partial: rest.result.partial || false,
          outputSize: rest.result.output ? Buffer.byteLength(rest.result.output, 'utf8') : 0,
          lines: rest.result.output ? rest.result.output.split('\n').length : 0,
          log: rest.result.log || [],
          stats: rest.result.stats || {},
          artifacts: (rest.result.artifacts || []).map((a) => ({ name: a.name, size: Buffer.byteLength(a.content || '', 'utf8') })),
        }
      : null,
  };
}

function getJob(id) {
  const job = JOBS.get(id);
  return job ? publicJob(job) : null;
}

function getJobFull(id) {
  return JOBS.get(id) || null;
}

function listHistory(limit = 100) {
  return HISTORY.slice(-limit).reverse();
}

function normalizeForCompare(text) {
  return String(text || '')
    .replace(/\r\n?/g, '\n')
    .replace(/^\uFEFF/, '')
    .replace(/--\[\[[\s\S]*?\]\]/g, '')
    .replace(/--[^\n]*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function looksUnchanged(source, output) {
  if (!output) return true;
  const a = normalizeForCompare(source);
  const b = normalizeForCompare(output);
  if (!a || !b) return true;
  if (a === b) return true;
  if (a.length === b.length && a.length > 256) return true;
  return false;
}

function attemptBudget(engineId, fast, deadline) {
  const left = deadline - Date.now() - 2000;
  if (left <= 0) return 0;
  const cap = fast ? 75000 : engineId === 'luraph' || engineId === 'luraph15' || engineId === 'moonveil' ? 900000 : engineId === 'phosphor' ? 300000 : engineId === 'emulator' ? 60000 : 240000;
  return Math.max(15000, Math.min(cap, left));
}

async function processJob(job, originalSource, opts) {
  const cacheOriginalKey = cacheKey(originalSource, job.engine, job.fast);
  let source = originalSource;
  const started = Date.now();
  const deadline = started + (opts && opts.jobTimeoutMs ? opts.jobTimeoutMs : JOB_DEADLINE_MS);
  job.status = 'running';
  job.stage = 'detect';
  job.progress = 5;
  emit({ type: 'start', id: job.id, job: publicJob(job) });
  const ws = makeWorkspace('deo_');
  try {
    writeIn(ws, 'input.lua', source);
    if (!(opts && opts.noUnwrap)) {
      const wmMatch = /^\s*--[^\n]*protected (?:using|with)[^\n]*(?:obfuscator|Luraph|MoonSec|Prometheus|Ironveil)[^\n]*$/im.exec(source);
      if (wmMatch && wmMatch.index > 64) {
        const stripped = source.slice(wmMatch.index);
        emit({ type: 'progress', id: job.id, stage: 'unwrap', note: `loader wrapper stripped (${fmtBytes(wmMatch.index)} prefix) â€” payload starts at watermark`, pct: 8 });
        source = stripped;
        job.unwrappedFrom = 'embedded payload (loader prefix removed)';
      } else if (isLoader(source)) {
        const urls = extractLoaderUrls(source);
        emit({ type: 'progress', id: job.id, stage: 'unwrap', note: `loader detected â€” fetching real source (${urls.length} link(s))`, pct: 8 });
        let unwrapped = false;
        for (const u of urls.slice(0, 3)) {
          try {
            const { getSource } = require('./fetchsource');
            const r = await getSource(u);
            if (r.source && r.source.length > 40) {
              source = r.source;
              unwrapped = true;
              job.unwrappedFrom = u;
              emit({ type: 'progress', id: job.id, stage: 'unwrap', note: `unwrapped: ${u.slice(0, 80)}`, pct: 12 });
              break;
            }
          } catch {}
        }
        if (!unwrapped) emit({ type: 'progress', id: job.id, stage: 'unwrap', note: 'loader links unreachable â€” processing as-is', pct: 13 });
      }
    }
    const det = detect(source);
    job.detected = det;
    emit({ type: 'progress', id: job.id, stage: 'detect', note: det.engine ? `${det.engine} (${Math.round(det.confidence * 100)}%)` : 'unknown', pct: 15 });

    const order = buildOrder(det, opts.engine, opts.fast);
    let last = null;
    let deadlineHit = false;
    for (const engineId of order) {
      const budget = attemptBudget(engineId, opts.fast, deadline);
      if (budget <= 0) {
        deadlineHit = true;
        emit({ type: 'progress', id: job.id, stage: engineId, note: 'job deadline reached — skipping remaining engines', pct: 95 });
        break;
      }
      const rssNow = process.memoryUsage().rss;
      if (rssNow > MEM_GUARD_BYTES) {
        job.status = 'failed';
        job.durationMs = Date.now() - started;
        job.error = 'server memory guard: ' + fmtBytes(rssNow) + ' used of ' + fmtBytes(MEM_TOTAL) + ' container — job aborted to keep the bot alive, try fast mode or a smaller script';
        const hg = HISTORY.find((x) => x.id === job.id);
        if (hg) hg.status = 'failed';
        console.error('[core] memory guard hit on job ' + job.id + ' before engine ' + engineId);
        emit({ type: 'failed', id: job.id, error: job.error, job: publicJob(job) });
        return;
      }
      const eng = engines[engineId];
      if (engineLocks.isLocked(engineId)) {
        const lk = engineLocks.getLock(engineId);
        if (opts.engine === engineId) {
          job.status = 'failed';
          job.durationMs = Date.now() - started;
          job.error = 'engine ' + engineId + ' is locked: ' + (lk ? lk.reason : '');
          job.stage = engineId;
          emit({ type: 'failed', id: job.id, error: job.error, job: publicJob(job) });
          return;
        }
        emit({ type: 'progress', id: job.id, stage: engineId, note: 'engine locked: ' + (lk ? lk.reason : ''), pct: 20 });
        continue;
      }
      if (!eng) continue;
      job.stage = engineId;
      emit({ type: 'progress', id: job.id, stage: engineId, note: 'engine running', pct: 25 });
      let res;
      try {
        res = await queueFor(engineId).run(
          () =>
            eng.run(source, { fast: opts.fast, timeoutMs: budget, budgetSeconds: Math.max(10, Math.floor(budget / 1000) - 15), skipRename: opts.skipRename, rename: opts.rename, aggressiveRename: opts.aggressiveRename }, (p) => {
              job.stage = p.stage || engineId;
              job.progress = Math.max(job.progress, Math.min(95, p.pct || job.progress));
              emit({ type: 'progress', id: job.id, stage: job.stage, note: p.note, pct: job.progress });
            }),
          budget + 20000
        );
      } catch (e) {
        res = { ok: false, error: (e && e.message) || String(e) };
      }
      if (res && res.ok && engineId !== 'generic' && engineId !== 'tsb' && engineId !== 'moonsec' && looksUnchanged(source, res.output)) {
        res = { ok: false, rejected: true, error: 'engine returned the input unchanged (nothing to deobfuscate)' };
      }
      last = res;
      if (res && res.ok) {
        job.status = 'done';
        job.progress = 100;
        job.durationMs = Date.now() - started;
        try {
          const { cleanSource } = require('./cleanpass');
          res.output = cleanSource(res.output);
        } catch {}
        try {
          if (typeof res.output === 'string' && res.output.length <= 8 * 1024 * 1024) {
            const sc = await syntaxCheck(res.output, 20000);
            if (sc && !sc.ok) {
              res.syntaxWarning = sc.error;
              console.log('[core] job ' + job.id + ' syntax warning (' + engineId + '): ' + sc.error);
            }
          }
        } catch {}
        try {
          if (typeof res.output === 'string' && res.output.length > 0) {
            const inSize = source.length;
            const outSize = res.output.length;
            if (!res.partial && inSize > 10000 && outSize < inSize * 0.05) {
              res.semanticWarning = 'output is only ' + outSize + ' bytes from a ' + inSize + '-byte input (' + Math.round((outSize / inSize) * 100) + '%) — possible content loss';
              console.log('[core] job ' + job.id + ' semantic warning (' + engineId + '): ' + res.semanticWarning);
            }
          }
        } catch {}
        if (typeof res.output === 'string' && res.output.length && !res.output.startsWith('--Deobfuscated by Leviathan')) {
          res.output = '--Deobfuscated by Leviathan\n' + res.output;
        }
        job.result = res;
        cachePut(cacheOriginalKey, { result: res, stage: engineId, detected: det });

        const h = HISTORY.find((x) => x.id === job.id);
        if (h) {
          h.status = 'done';
          h.usedEngine = engineId;
          h.durationMs = job.durationMs;
          h.detected = det.engine;
        }
        emit({ type: 'done', id: job.id, engine: engineId, job: publicJob(job) });
        return;
      }
      if (res && res.rejected) {
        if (opts.engine && opts.engine !== 'auto' && engineId === opts.engine) {
          job.status = 'failed';
          job.durationMs = Date.now() - started;
        job.error = `engine \`${engineId}\` rejected this input` + (res && res.error ? ': ' + String(res.error).slice(0, 300) : ' - no other engines ran because you picked it explicitly');
          job.stage = engineId;
          const hf = HISTORY.find((x) => x.id === job.id);
          if (hf) hf.status = 'failed';
          emit({ type: 'failed', id: job.id, error: job.error, job: publicJob(job) });
          return;
        }
        emit({ type: 'progress', id: job.id, stage: engineId, note: 'engine rejected input, trying next', pct: 20 });
        continue;
      }
      if (det.engine === engineId && det.confidence >= 0.9) break;
      emit({ type: 'progress', id: job.id, stage: engineId, note: 'engine failed, trying next', pct: 20 });
    }
    job.status = 'failed';
    job.durationMs = Date.now() - started;
    job.error = deadlineHit
      ? 'job deadline exceeded (' + Math.round(JOB_DEADLINE_MS / 1000) + 's) before any engine succeeded — try fast mode or a specific engine'
      : (last && last.error) || 'no engine could process this input';
    const h = HISTORY.find((x) => x.id === job.id);
    if (h) h.status = 'failed';
    emit({ type: 'failed', id: job.id, error: job.error, job: publicJob(job) });
  } catch (err) {
    job.status = 'failed';
    job.durationMs = Date.now() - started;
    job.error = (err && err.message) || String(err);
    console.error('[core] job ' + job.id + ' threw:\n' + ((err && err.stack) || String(err)).slice(0, 1200));
    emit({ type: 'failed', id: job.id, error: job.error, job: publicJob(job) });
  } finally {
    console.log('[core] job ' + job.id + ' ended: ' + job.status + ' in ' + ((Date.now() - started) / 1000).toFixed(1) + 's, rss ' + Math.round(process.memoryUsage().rss / 1048576) + 'MB / ' + Math.round(MEM_TOTAL / 1048576) + 'MB container');
    cleanup(ws);
  }
}

function buildOrder(det, requested, fast) {
  let order;
  if (requested && requested !== 'auto' && engines[requested]) {
    order = [requested, ...fallbackOrder(det).filter((e) => e !== requested)];
  } else if (det.engine && det.confidence >= 0.6) {
    order = [det.engine, ...fallbackOrder(det).filter((e) => e !== det.engine)];
  } else {
    order = fallbackOrder(det);
  }
  if (fast) order = order.slice(0, 4);
  return order;
}

function fallbackOrder(det) {
  const base = ['leviathan', 'prometheus', 'luaobfuscator', 'luraph15', 'f77', 'tsb', 'sourcelua', 'kryptic', 'phosphor', 'moonsec', 'clyde', 'ironveil', 'goofyscator', 'luast', 'luraph', 'moonveil', 'emulator', 'refine', 'generic'];
  if (det.engine) {
    const idx = base.indexOf(det.engine);
    if (idx > 0) return [...base.slice(idx), ...base.slice(0, idx)];
  }
  return base;
}

async function deobfuscate(source, opts = {}) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let h;
    try {
      const { id } = createJob(source, opts);
      h = (evt) => {
        if (evt.id !== id || settled) return;
        if (evt.type === 'done') {
          settled = true;
          off();
          const full = getJobFull(id);
          resolve(full.result);
        } else if (evt.type === 'failed') {
          settled = true;
          off();
          reject(new Error(evt.error || 'deobfuscation failed'));
        }
      };
      const off = onEvent(h);
      if (opts.onProgress) opts.onProgress({ id });
    } catch (e) {
      reject(e);
    }
  });
}

function stats() {
  return {
    heavy: HEAVY_QUEUE.stats(),
    fast: FAST_QUEUE.stats(),
    active: [...JOBS.values()].filter((j) => j.status === 'running').length,
    total: HISTORY.length,
    engines: Object.entries(engines).map(([id, e]) => ({
      id,
      label: e.label,
      heavy: HEAVY.has(id),
    })),
    limits: LIMITS,
  };
}

module.exports = {
  detect, deobfuscate, createJob, getJob, getJobFull, listHistory, stats, onEvent, engines, LIMITS, MEM_TOTAL, LOW_MEM,
  // Unified obfuscator (JS port of Leviathan) — same process, same bot/web/CLI
  obfuscate: require('./obfuscate').obfuscate,
  obfuscateVerified: require('./obfuscate/verified').obfuscateVerified,
  obfuscatePresets: require('./obfuscate/presets').PRESETS,
  selfTestObfuscation: require('./obfuscate/selftest').selfTest,
  verifyIntegrity: require('./obfuscate/digest').verifyIntegrity,
  runHarness: require('./obfuscate/harness').runHarness,
  runFallbackEnvGate: require('./obfuscate/harness').runFallbackEnvGate,
  runRegression: require('./obfuscate/regression').runRegression,
  runLeakGate: require('./obfuscate/leakgate').runLeakGate,
  runTransformRenameGate: require('./obfuscate/leakgate').runTransformRenameGate,
  runHookTests: require('./obfuscate/hooktests').runHookTests,
  runVmBench: require('./obfuscate/vmbench').runVmBench,
  runBench: require('./obfuscate/harness').bench,
  runLuau: require('./obfuscate/runner').runLuau,
  redTeam: require('./obfuscate/redteam').redTeam,
};
