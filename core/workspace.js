'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const ROOTS = new Set();

function makeWorkspace(prefix = 'deo_') {
  const dir = path.join(os.tmpdir(), prefix + crypto.randomBytes(6).toString('hex'));
  fs.mkdirSync(dir, { recursive: true });
  ROOTS.add(dir);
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

function sweepAll() {
  for (const dir of [...ROOTS]) cleanup(dir);
}

process.on('exit', () => {
  for (const dir of ROOTS) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {}
  }
});

module.exports = { makeWorkspace, writeIn, cleanup, sweepAll };
