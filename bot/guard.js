'use strict';
// guard.js — bot protection: atomic claims (no double counters), abuse quotas
// and an audit trail. Everything is in-process + file based, no extra deps.

const fs = require('fs');
const path = require('path');

const DATA_DIR = (globalThis.__LEVIATHAN_BUNDLED__ === true)
  ? path.join(process.cwd(), 'data')
  : path.join(__dirname, '..', 'data');
const AUDIT_FILE = path.join(DATA_DIR, 'audit.log');
const MAX_AUDIT_BYTES = 4 * 1024 * 1024;

// ---------------------------------------------------------------- mutex
// Promise-chain mutex: two concurrent /daily calls can no longer both pass the
// cooldown check (the classic "double counter" bug).
const chains = new Map();

function withLock(key, fn) {
  const prev = chains.get(key) || Promise.resolve();
  let release;
  const next = new Promise((r) => { release = r; });
  const chained = prev.then(() => next, () => next);
  chains.set(key, chained);
  return prev.then(fn).finally(() => {
    release();
    // last one out removes the chain
    if (chains.get(key) === chained) chains.delete(key);
  });
}

// ---------------------------------------------------------------- quotas
// Abuse protection: per-user daily + hourly caps so the bot cannot be used as a
// free unlimited service (and so a single user cannot burn the whole budget).
const quotas = new Map(); // key -> { day, hour, dayCount, hourCount }

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

function quotaState(key) {
  const now = Date.now();
  const day = Math.floor(now / DAY_MS);
  const hour = Math.floor(now / HOUR_MS);
  let q = quotas.get(key);
  if (!q || q.day !== day) q = { day, hour, dayCount: 0, hourCount: 0 };
  if (q.hour !== hour) { q.hour = hour; q.hourCount = 0; }
  quotas.set(key, q);
  return q;
}

// kind: 'job' (deobf/obf) | 'econ'
function checkQuota(key, kind, limits) {
  const q = quotaState(key + ':' + kind);
  const lim = limits || {};
  const maxDay = lim.maxDay === undefined ? 60 : lim.maxDay;
  const maxHour = lim.maxHour === undefined ? 20 : lim.maxHour;
  if (q.dayCount >= maxDay) return { ok: false, reason: 'daily limit reached (' + maxDay + '/day)', resetIn: (q.day + 1) * DAY_MS - Date.now() };
  if (q.hourCount >= maxHour) return { ok: false, reason: 'hourly limit reached (' + maxHour + '/h)', resetIn: (q.hour + 1) * HOUR_MS - Date.now() };
  return { ok: true };
}

function bumpQuota(key, kind) {
  const q = quotaState(key + ':' + kind);
  q.dayCount++;
  q.hourCount++;
  quotas.set(key + ':' + kind, q);
  // keep the map small
  if (quotas.size > 5000) {
    const first = quotas.keys().next().value;
    if (first) quotas.delete(first);
  }
  return q;
}

// ---------------------------------------------------------------- audit log
let auditBroken = false;

function audit(entry) {
  if (auditBroken) return;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const line = JSON.stringify({ ts: Date.now(), ...entry }) + '\n';
    // rotate when the file gets big
    try {
      const st = fs.statSync(AUDIT_FILE);
      if (st.size > MAX_AUDIT_BYTES) {
        const old = AUDIT_FILE + '.1';
        try { fs.unlinkSync(old); } catch {}
        fs.renameSync(AUDIT_FILE, old);
      }
    } catch {}
    fs.appendFileSync(AUDIT_FILE, line);
  } catch (e) {
    auditBroken = true;
    console.error('[audit] disabled:', e.message);
  }
}

function readAudit(limit) {
  const n = Math.max(1, Math.min(500, limit || 50));
  try {
    const txt = fs.readFileSync(AUDIT_FILE, 'utf8');
    const lines = txt.split('\n').filter(Boolean);
    const out = [];
    for (let i = lines.length - 1; i >= 0 && out.length < n; i--) {
      try { out.push(JSON.parse(lines[i])); } catch {}
    }
    return out;
  } catch {
    return [];
  }
}

function auditCount() {
  try { return fs.readFileSync(AUDIT_FILE, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; }
}

module.exports = { withLock, checkQuota, bumpQuota, audit, readAudit, auditCount, DATA_DIR };
