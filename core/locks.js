'use strict';

const fs = require('fs');
const path = require('path');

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
  return !!locks[id];
}

function getLock(id) {
  return locks[id] || null;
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

module.exports = { isLocked, getLock, lockEngine, unlockEngine, listLocked, saveNow: save };
