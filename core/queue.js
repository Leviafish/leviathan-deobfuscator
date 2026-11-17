'use strict';

const DEFAULT_TIMEOUT_MS = 20 * 60 * 1000;
const MAX_TIMEOUT_MS = 60 * 60 * 1000;

function normalizeTimeout(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_TIMEOUT_MS;
  return Math.max(100, Math.min(MAX_TIMEOUT_MS, Math.floor(n)));
}

class JobQueue {
  constructor(name, concurrency = 1, delay = 0) {
    this.name = name;
    this.concurrency = Math.max(1, concurrency | 0);
    this.delay = delay;
    this.waiting = [];
    this.running = 0;
    this.waiters = 0;
    this.lastFinish = 0;
    this.done = 0;
    this.failed = 0;
    this.busySince = 0;
    this.drainScheduled = false;
  }

  get depth() {
    return this.waiting.length + this.running;
  }

  get busy() {
    return this.running > 0;
  }

  stats() {
    return { name: this.name, depth: this.depth, running: this.running, waiting: this.waiting.length, done: this.done, failed: this.failed };
  }

  run(fn, timeoutMs) {
    return new Promise((resolve, reject) => {
      if (typeof fn !== 'function') {
        reject(new TypeError('[' + this.name + '] queue task must be a function'));
        return;
      }
      const budget = normalizeTimeout(timeoutMs);
      const job = {
        fn,
        resolve,
        reject,
        timeoutMs: budget,
        deadline: Date.now() + budget,
        started: false,
        settled: false,
        timer: null,
      };
      job.timer = setTimeout(() => this._expireWaiting(job), budget);
      this.waiting.push(job);
      this.waiters = this.waiting.length;
      this._drain();
    });
  }

  _timeoutError(job) {
    const err = new Error('[' + this.name + '] job exceeded its ' + Math.round(job.timeoutMs / 1000) + 's budget — queue slot released');
    err.name = 'JobTimeoutError';
    err.code = 'ERR_JOB_TIMEOUT';
    err.timeoutMs = job.timeoutMs;
    err.queue = this.name;
    return err;
  }

  _expireWaiting(job) {
    if (job.settled || job.started) return;
    job.settled = true;
    if (job.timer) clearTimeout(job.timer);
    job.timer = null;
    const i = this.waiting.indexOf(job);
    if (i >= 0) this.waiting.splice(i, 1);
    this.waiters = this.waiting.length;
    this.failed++;
    job.reject(this._timeoutError(job));
    this._drain();
  }

  _scheduleDrain(delayMs) {
    if (this.drainScheduled) return;
    this.drainScheduled = true;
    const timer = setTimeout(() => {
      this.drainScheduled = false;
      this._drain();
    }, Math.max(0, delayMs));
  }

  _drain() {
    if (this.drainScheduled) return;
    while (this.running < this.concurrency && this.waiting.length) {
      const gap = this.delay > 0 && this.lastFinish > 0 ? Math.max(0, this.lastFinish + this.delay - Date.now()) : 0;
      if (gap > 0) {
        this._scheduleDrain(gap);
        return;
      }
      const job = this.waiting.shift();
      this.waiters = this.waiting.length;
      if (!job || job.settled) continue;
      this._start(job);
    }
  }

  _start(job) {
    if (job.settled) return;
    const remaining = job.deadline - Date.now();
    if (remaining <= 0) {
      this._expireWaiting(job);
      return;
    }
    job.started = true;
    if (job.timer) clearTimeout(job.timer);
    job.timer = null;
    this.running++;
    this.busySince = Date.now();

    let task;
    try {
      // Starting on a microtask turns a synchronous throw into a rejection and
      // guarantees that the queue always observes a settled task.
      task = Promise.resolve().then(() => job.fn());
    } catch (err) {
      task = Promise.reject(err);
    }

    let guardTimer = null;
    const guard = new Promise((_, reject) => {
      guardTimer = setTimeout(() => reject(this._timeoutError(job)), Math.max(1, remaining));
    });

    Promise.race([task, guard])
      .then((result) => {
        if (job.settled) return;
        job.settled = true;
        this.done++;
        job.resolve(result);
      })
      .catch((err) => {
        if (job.settled) return;
        job.settled = true;
        this.failed++;
        job.reject(err);
      })
      .finally(() => {
        if (guardTimer) clearTimeout(guardTimer);
        this.running--;
        this.lastFinish = Date.now();
        this._drain();
      });
  }
}

module.exports = { JobQueue, DEFAULT_TIMEOUT_MS, MAX_TIMEOUT_MS };
