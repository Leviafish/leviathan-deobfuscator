'use strict';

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
      this.waiting.push({ fn, resolve, reject, timeoutMs: timeoutMs > 0 ? timeoutMs : 0 });
      this._drain();
    });
  }

  async _drain() {
    if (this.running >= this.concurrency) return;
    const job = this.waiting.shift();
    if (!job) return;
    this.running++;
    this.busySince = Date.now();
    const gap = this.delay > 0 && this.lastFinish > 0 ? Math.max(0, this.lastFinish + this.delay - Date.now()) : 0;
    if (gap > 0) await new Promise((r) => setTimeout(r, gap));
    let task = job.fn();
    if (task && typeof task.catch === 'function') task.catch(() => {});
    let guard = null;
    if (job.timeoutMs) {
      guard = new Promise((_, rej) => {
        const t = setTimeout(() => rej(new Error('[' + this.name + '] attempt exceeded ' + Math.round(job.timeoutMs / 1000) + 's hard cap — slot released')), job.timeoutMs);
        if (typeof t.unref === 'function') t.unref();
      });
    }
    try {
      const result = guard ? await Promise.race([task, guard]) : await task;
      this.done++;
      job.resolve(result);
    } catch (err) {
      this.failed++;
      job.reject(err);
    } finally {
      this.running--;
      this.lastFinish = Date.now();
      this._drain();
    }
  }
}

module.exports = { JobQueue };
