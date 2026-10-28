'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

let store = { keys: [], jobs: [] };
let saveTimer = null;

function load() {
  try {
    if (fs.existsSync(STORE_PATH)) store = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
    if (!store.keys) store.keys = [];
    if (!store.jobs) store.jobs = [];
  } catch {
    store = { keys: [], jobs: [] };
  }
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmp = STORE_PATH + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(store, null, 2));
      fs.renameSync(tmp, STORE_PATH);
    } catch (e) {
      console.error('[store] save failed:', e.message);
    }
  }, 800);
}

function apiKeyValid(key) {
  if (!key) return false;
  return store.keys.some((k) => k.key === key && !k.revoked);
}

function addKey(note, maxBytes) {
  const key = 'dk_' + crypto.randomBytes(16).toString('hex');
  store.keys.push({ key, note: note || '', maxBytes: maxBytes || 0, createdAt: Date.now(), revoked: false });
  scheduleSave();
  return store.keys[store.keys.length - 1];
}

function revokeKey(key) {
  const k = store.keys.find((x) => x.key === key);
  if (k) {
    k.revoked = true;
    scheduleSave();
  }
  return k;
}

function listKeys() {
  return store.keys.map((k) => ({ ...k }));
}

function maxBytesForKey(key) {
  const k = store.keys.find((x) => x.key === key && !x.revoked);
  return k && k.maxBytes ? k.maxBytes : 0;
}

function pushJobRecord(rec) {
  store.jobs.push(rec);
  if (store.jobs.length > 600) store.jobs.splice(0, store.jobs.length - 600);
  scheduleSave();
}

function listJobs(limit = 120) {
  return store.jobs.slice(-limit).reverse();
}

function adminKeyOk(provided) {
  const expected = process.env.ADMIN_KEY;
  if (!expected) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(String(provided)), Buffer.from(expected));
  } catch {
    return false;
  }
}

function sign(value) {
  const secret = process.env.ADMIN_KEY || 'pixeldev';
  return crypto.createHmac('sha256', secret).update(value).digest('hex').slice(0, 32);
}

function tokenFor() {
  return sign('admin:' + new Date().toDateString());
}

function tokenOk(token) {
  return token && token === tokenFor();
}

load();
module.exports = { apiKeyValid, addKey, revokeKey, listKeys, maxBytesForKey, pushJobRecord, listJobs, adminKeyOk, tokenFor, tokenOk };
