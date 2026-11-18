'use strict';

const fs = require('fs');
const path = require('path');

const DATA = (globalThis.__LEVIATHAN_BUNDLED__ === true) ? path.join(process.cwd(), 'data', 'moderation.json') : path.join(__dirname, '..', 'data', 'moderation.json');
let store = { guilds: {} };
let saveTimer = null;

function load() {
  try {
    if (fs.existsSync(DATA)) store = JSON.parse(fs.readFileSync(DATA, 'utf8'));
    if (!store.guilds) store.guilds = {};
  } catch {
    store = { guilds: {} };
  }
}

function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.mkdirSync(path.dirname(DATA), { recursive: true });
      const tmp = DATA + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(store));
      fs.renameSync(tmp, DATA);
    } catch (e) {
      console.error('[modstore] save failed:', e.message);
    }
  }, 500);
}

function guild(id) {
  if (!store.guilds[id]) {
    store.guilds[id] = {
      settings: {
        adminChannel: null,
        modRole: null,
        automod: { enabled: false, action: 'report', words: [] },
        economy: { enabled: true },
      },
      warnings: {},
      economy: {},
      pending: [],
      pendingSeq: 0,
    };
    save();
  }
  const g = store.guilds[id];
  if (!g.settings.automod) g.settings.automod = { enabled: false, action: 'report', words: [] };
  if (!g.warnings) g.warnings = {};
  if (!g.economy) g.economy = {};
  if (!g.pending) g.pending = [];
  return g;
}

function saveNow() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  try {
    fs.mkdirSync(path.dirname(DATA), { recursive: true });
    fs.writeFileSync(DATA, JSON.stringify(store));
  } catch {}
}

const DEFAULT_WORDS = ['fuck', 'shit', 'bitch', 'asshole', 'cunt', 'nigger', 'nigga', 'faggot', 'whore', 'dickhead', 'motherfucker', 'bastard'];

function initDefaults(g) {
  if (!g.settings.automod.words || g.settings.automod.words.length === 0) {
    g.settings.automod.words = [...DEFAULT_WORDS];
    save();
  }
}

function addWarning(gid, uid, by, reason) {
  const g = guild(gid);
  if (!g.warnings[uid]) g.warnings[uid] = [];
  const w = { by, reason: String(reason || 'no reason').slice(0, 300), ts: Date.now() };
  g.warnings[uid].push(w);
  save();
  return { warnings: g.warnings[uid], thisOne: w };
}

function clearWarnings(gid, uid) {
  const g = guild(gid);
  const had = (g.warnings[uid] || []).length;
  delete g.warnings[uid];
  save();
  return had;
}

function getWarnings(gid, uid) {
  return guild(gid).warnings[uid] || [];
}

function addPending(gid, entry) {
  const g = guild(gid);
  g.pendingSeq = (g.pendingSeq || 0) + 1;
  const p = { id: g.pendingSeq, ts: Date.now(), status: 'pending', ...entry };
  g.pending.push(p);
  if (g.pending.length > 120) g.pending.splice(0, g.pending.length - 120);
  save();
  return p;
}

function resolvePending(gid, pid, status, by) {
  const g = guild(gid);
  const p = g.pending.find((x) => x.id === pid);
  if (p && p.status === 'pending') {
    p.status = status;
    p.resolvedBy = by;
    p.resolvedAt = Date.now();
    save();
    return p;
  }
  return null;
}

function listPending(gid) {
  return guild(gid).pending.filter((p) => p.status === 'pending');
}

function getBalance(gid, uid) {
  const g = guild(gid);
  if (!g.economy[uid]) g.economy[uid] = { bal: 100, bank: 0, lastDaily: 0, lastWork: 0, lastBeg: 0, lastCrime: 0, lastRob: 0, streak: 0 };
  return g.economy[uid];
}

function saveBalance() {
  save();
}

function setGiveaway(gid, data) {
  if (!store.giveaways) store.giveaways = {};
  store.giveaways[gid] = data;
  save();
}

function getGiveaway(gid) {
  if (!store.giveaways) return null;
  return store.giveaways[gid] || null;
}

function saveBalance() {
  save();
}

function settings(gid) {
  return guild(gid).settings;
}

function peek(gid) {
  return store.guilds[gid] || null;
}

load();
process.on('exit', saveNow);
module.exports = {
  guild,
  settings,
  peek,
  save,
  saveNow,
  initDefaults,
  addWarning,
  clearWarnings,
  getWarnings,
  addPending,
  resolvePending,
  listPending,
  getBalance,
  saveBalance,
  setGiveaway,
  getGiveaway,
  DEFAULT_WORDS,
};
