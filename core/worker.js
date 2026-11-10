'use strict';

const path = require('path');
const consts = require('./worker-child');

const POOL_MAX = consts.LOW_MEM_WORKER_MB && consts.LOW_MEM_WORKER_MB <= 200 ? 0 : 2;
const REUSE_LIMIT = 10;
const READY_TIMEOUT_MS = 3000;

let entry = null;
// The embedded worker bundle is a build artifact — it can lag behind core/beautify.js
// and core/lua-gen.js. Prefer the live sources unless we are running from a bundle.
if (globalThis.__LEVIATHAN_BUNDLED__) {
  try { entry = require('./worker-child-source'); } catch {}
}

const pool = [];
let liveCount = 0;
let seq = 0;

function makeWorkerOptions() {
  const options = {};
  if (consts.LOW_MEM_WORKER_MB) {
    options.resourceLimits = { maxOldGenerationSizeMb: consts.LOW_MEM_WORKER_MB, maxYoungGenerationSizeMb: 32 };
  }
  return options;
}

function unpool(worker) {
  const i = pool.indexOf(worker);
  if (i >= 0) pool.splice(i, 1);
}

function markGone(worker) {
  unpool(worker);
  if (!worker.__gone) {
    worker.__gone = true;
    liveCount--;
  }
}

function retire(worker) {
  worker.__sick = true;
  markGone(worker);
  try { worker.terminate(); } catch {}
}

function spawnWarm() {
  const { Worker } = require('worker_threads');
  const worker = entry
    ? new Worker(entry, { eval: true, ...makeWorkerOptions() })
    : new Worker(path.join(__dirname, 'worker-child.js'), makeWorkerOptions());
  worker.__uses = 0;
  liveCount++;
  worker.on('error', () => markGone(worker));
  worker.on('exit', () => markGone(worker));
  return worker;
}

function acquireWarm() {
  const w = pool.pop();
  if (w) {
    if (w.__sick || w.__gone) retire(w);
    else return Promise.resolve(w);
  }
  if (liveCount >= POOL_MAX) return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const worker = spawnWarm();
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.removeListener('message', onReady);
      worker.removeListener('error', onFail);
      worker.removeListener('exit', onFail);
      if (val !== worker) retire(worker);
      resolve(val);
    };
    const onReady = (msg) => {
      if (msg && msg.type === 'ready') finish(worker);
    };
    const onFail = () => finish(null);
    timer = setTimeout(() => finish(null), READY_TIMEOUT_MS);
    worker.on('message', onReady);
    worker.on('error', onFail);
    worker.on('exit', onFail);
  });
}

function releaseWarm(worker) {
  if (!worker || worker.__gone) return;
  if (worker.__sick || (worker.__uses || 0) >= REUSE_LIMIT) {
    retire(worker);
    return;
  }
  pool.push(worker);
}

function runOn(worker, task, payload, timeoutMs, onLog) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    let done = false;
    let timer = null;
    const cleanup = () => {
      clearTimeout(timer);
      worker.removeListener('message', onMessage);
      worker.removeListener('error', onError);
      worker.removeListener('exit', onExit);
    };
    const onMessage = (msg) => {
      if (!msg) return;
      if (msg.type === 'log') {
        if (onLog) onLog(msg.line);
        return;
      }
      if (done || msg.type !== 'result' || msg.id !== id) return;
      done = true;
      cleanup();
      if (msg.ok) resolve(msg.result);
      else reject(new Error(msg.error || 'engine failed'));
    };
    const onError = (err) => {
      if (done) return;
      done = true;
      cleanup();
      worker.__sick = true;
      reject(err);
    };
    const onExit = (code) => {
      if (done) return;
      done = true;
      cleanup();
      worker.__sick = true;
      reject(new Error(`worker exited unexpectedly (code ${code})`));
    };
    timer = setTimeout(() => {
      if (done) return;
      done = true;
      cleanup();
      worker.__sick = true;
      try { worker.terminate(); } catch {}
      reject(new Error(`engine timeout after ${Math.round(timeoutMs / 1000)}s (worker terminated)`));
    }, timeoutMs);
    worker.on('message', onMessage);
    worker.on('error', onError);
    worker.on('exit', onExit);
    try {
      worker.postMessage({ type: 'task', id, task, payload });
    } catch (err) {
      done = true;
      cleanup();
      worker.__sick = true;
      reject(err);
    }
  });
}

function runCold(task, payload, timeoutMs, onLog) {
  const { Worker } = require('worker_threads');
  const workerOptions = { workerData: { task, payload } };
  if (consts.LOW_MEM_WORKER_MB) {
    workerOptions.resourceLimits = { maxOldGenerationSizeMb: consts.LOW_MEM_WORKER_MB, maxYoungGenerationSizeMb: 32 };
  }
  const worker = entry
    ? new Worker(entry, { eval: true, ...workerOptions })
    : new Worker(path.join(__dirname, 'worker-child.js'), workerOptions);
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      worker.terminate().catch(() => {});
      reject(new Error(`engine timeout after ${Math.round(timeoutMs / 1000)}s (worker terminated)`));
    }, timeoutMs);
    worker.on('message', (msg) => {
      if (!msg) return;
      if (msg.type === 'log' && onLog) onLog(msg.line);
      if (done || msg.type !== 'result') return;
      done = true;
      clearTimeout(timer);
      if (msg.ok) resolve(msg.result);
      else reject(new Error(msg.error || 'engine failed'));
    });
    worker.on('error', (err) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      reject(err);
    });
    worker.on('exit', (code) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      reject(new Error(`worker exited unexpectedly (code ${code})`));
    });
  });
}

async function runInWorker(task, payload, timeoutMs, onLog) {
  if (!POOL_MAX) return runCold(task, payload, timeoutMs, onLog);
  const worker = await acquireWarm();
  if (!worker || worker.__sick || worker.__gone) return runCold(task, payload, timeoutMs, onLog);
  try {
    const result = await runOn(worker, task, payload, timeoutMs, onLog);
    worker.__uses = (worker.__uses || 0) + 1;
    releaseWarm(worker);
    return result;
  } catch (err) {
    releaseWarm(worker);
    throw err;
  }
}

function prewarm() {
  if (!POOL_MAX) return;
  acquireWarm()
    .then((w) => {
      if (w) releaseWarm(w);
    })
    .catch(() => {});
}

module.exports = { runInWorker, WORKER_TASKS: consts.WORKER_TASKS, LOW_MEM_WORKER_MB: consts.LOW_MEM_WORKER_MB, POOL_MAX, prewarm };
