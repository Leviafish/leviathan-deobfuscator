'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'github-payload');

const TREES = ['bot', 'core', 'web', 'deploy'];
const FILES = [
  'index.js',
  'package.json',
  'package-lock.json',
  '.env.example',
  '.gitignore',
  '.gitattributes',
  'README.md',
  'cli.js',
  'setup.js',
  'doctor.js',
  'backup.js',
  'Dockerfile',
  'render.yaml',
  'deobf.bat',
  'start.bat',
  'start-all.bat',
  'start-bot.bat',
  'start-web.bat',
];

const SKIP_DIRS = new Set(['node_modules', '.git', 'data', 'output', 'github-payload']);
const SKIP_FILES = /^(\.env$|dev_|tmp_|refdiag|refrun|devrun)/i;
const SKIP_EXT = /\.(log|zip)$/i;

function copyTree(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      copyTree(path.join(srcDir, entry.name), path.join(destDir, entry.name));
      continue;
    }
    if (SKIP_FILES.test(entry.name) || SKIP_EXT.test(entry.name)) continue;
    fs.copyFileSync(path.join(srcDir, entry.name), path.join(destDir, entry.name));
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const t of TREES) copyTree(path.join(ROOT, t), path.join(OUT, t));
for (const f of FILES) {
  const src = path.join(ROOT, f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT, f));
}

let count = 0;
let bytes = 0;
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else {
      count++;
      bytes += fs.statSync(p).size;
    }
  }
};
walk(OUT);
console.log('github payload ready: ' + OUT);
console.log('files: ' + count + ' | total: ' + (bytes / 1024).toFixed(0) + ' KB');
