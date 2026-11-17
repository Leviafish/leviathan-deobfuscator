'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA = path.join(__dirname, '..', 'data', 'locks.json');

const DEFAULT_LOCKS = {
  luraph_v15: {
    reason: 'in development - the v15 full devirtualization is being tuned; v14 and fast traces still work',
    by: 'system',
    at: Date.now(),
  },
};

let locks = {};
let saveTimer = null;
const leases = new Map();
const MAX_LEASE_TTL_MS = 60 * 60 * 1000;

function pruneLeases(now = Date.now()) {
  for (const [id, lease] of leases) {
    if (!lease || lease.expiresAt <= now) leases.delete(id);
  }
}

function load() {
  try {
    if (fs.existsSync(DATA)) locks = JSON.parse(fs.readFileSync(DATA, 'utf8'));
    if (!locks || typeof locks !== 'object') locks = {};
  } catch {
    locks = {};
  }
  for (const [id, entry] of Object.entries(DEFAULT_LOCKS)) {
    if (!locks[id]) locks[id] = { ...entry };
  }
}

function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.mkdirSync(path.dirname(DATA), { recursive: true });
      fs.writeFileSync(DATA, JSON.stringify(locks, null, 2));
    } catch (e) {
      console.error('[locks] save failed:', e.message);
    }
  }, 300);
}

function isLocked(id) {
  pruneLeases();
  return !!locks[id] || leases.has(id);
}

function getLock(id) {
  pruneLeases();
  if (locks[id]) return locks[id];
  const lease = leases.get(id);
  if (!lease) return null;
  return {
    reason: 'busy: ' + (lease.owner || 'another job') + ' is running this engine',
    by: lease.owner || 'unknown',
    at: lease.acquiredAt,
    transient: true,
    expiresAt: lease.expiresAt,
  };
}

function acquireLease(id, owner, ttlMs) {
  const key = String(id || '');
  if (!key) return null;
  pruneLeases();
  if (locks[key] || leases.has(key)) return null;
  const n = Number(ttlMs);
  const ttl = Number.isFinite(n) && n > 0 ? Math.min(MAX_LEASE_TTL_MS, Math.max(1000, Math.floor(n))) : MAX_LEASE_TTL_MS;
  const token = crypto.randomBytes(12).toString('hex');
  const lease = {
    id: key,
    token,
    owner: String(owner || 'unknown').slice(0, 120),
    acquiredAt: Date.now(),
    expiresAt: Date.now() + ttl,
  };
  leases.set(key, lease);
  return {
    id: key,
    token,
    expiresAt: lease.expiresAt,
    release() {
      releaseLease(key, token);
    },
  };
}

function releaseLease(id, token) {
  const key = String(id || '');
  const lease = leases.get(key);
  if (!lease || (token && lease.token !== token)) return false;
  leases.delete(key);
  return true;
}

function lockEngine(id, reason, by) {
  locks[id] = { reason: String(reason || 'no reason given').slice(0, 500), by: by || 'unknown', at: Date.now() };
  save();
  return locks[id];
}

function unlockEngine(id) {
  if (!locks[id]) return false;
  delete locks[id];
  save();
  return true;
}

function listLocked() {
  return Object.entries(locks).map(([id, v]) => ({ id, ...v }));
}

load();

module.exports = { isLocked, getLock, lockEngine, unlockEngine, listLocked, acquireLease, releaseLease, saveNow: save };
