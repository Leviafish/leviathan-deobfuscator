'use strict';

const path = require('path');
const consts = require('./worker-child');

function runInWorker(task, payload, timeoutMs, onLog) {
  const { Worker } = require('worker_threads');
  return new Promise((resolve, reject) => {
    const worker = new Worker(path.join(__dirname, 'worker-child.js'), {
      workerData: { task, payload },
    });
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      worker.terminate().catch(() => {});
      reject(new Error(`engine timeout after ${Math.round(timeoutMs / 1000)}s (worker terminated)`));
    }, timeoutMs);
    worker.on('message', (msg) => {
      if (msg && msg.type === 'log' && onLog) onLog(msg.line);
    });
    worker.on('message', (msg) => {
      if (done) return;
      if (msg && msg.type === 'result') {
        done = true;
        clearTimeout(timer);
        if (msg.ok) resolve(msg.result);
        else reject(new Error(msg.error || 'engine failed'));
      }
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

module.exports = { runInWorker, WORKER_TASKS: consts.WORKER_TASKS };
