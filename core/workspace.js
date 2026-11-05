'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const ROOTS = new Map();

function makeWorkspace(prefix = 'deo_') {
  const dir = path.join(os.tmpdir(), prefix + crypto.randomBytes(6).toString('hex'));
  fs.mkdirSync(dir, { recursive: true });
  ROOTS.set(dir, Date.now());
  return dir;
}

function writeIn(dir, name, content, encoding = 'utf8') {
  const p = path.join(dir, name);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content, { encoding });
  return p;
}

function cleanup(dir) {
  if (!dir) return;
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {}
  ROOTS.delete(dir);
}

function sweepAll(maxAgeMs = 0) {
  const now = Date.now();
  for (const [dir, born] of [...ROOTS]) {
    if (maxAgeMs && now - born < maxAgeMs) continue;
    cleanup(dir);
  }
}

process.on('exit', () => {
  for (const dir of ROOTS.keys()) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {}
  }
});

module.exports = { makeWorkspace, writeIn, cleanup, sweepAll };
