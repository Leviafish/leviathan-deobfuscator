'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const OUT_DIR = __dirname;
const STAGE = path.join(os.tmpdir(), 'leviathan_pack_' + Date.now());

const WITH_NODE_MODULES = process.argv.includes('--with-node-modules');

const COPY_TREES = [
  { src: path.join(ROOT, 'bot'), dest: 'bot' },
  { src: path.join(ROOT, 'core'), dest: 'core' },
  { src: path.join(ROOT, 'vendor', 'luraph15'), dest: 'vendor/luraph15' },
];

const COPY_FILES = [
  { src: path.join(ROOT, 'index.js'), dest: 'index.js' },
  { src: path.join(ROOT, 'package.json'), dest: 'package.json' },
  { src: path.join(ROOT, 'package-lock.json'), dest: 'package-lock.json' },
  { src: path.join(ROOT, '.env.example'), dest: '.env.example' },
  { src: path.join(__dirname, 'discloud.config'), dest: 'discloud.config' },
];

const SKIP_DIRS = new Set(['node_modules', '.git', 'data', 'output', 'tmp_test_out', '__pycache__']);
const SKIP_FILES = /^(\.env|dev_|tmp_|refdiag|refrun|devrun)/i;

function copyTree(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      copyTree(path.join(srcDir, entry.name), path.join(destDir, entry.name));
      continue;
    }
    if (SKIP_FILES.test(entry.name)) continue;
    fs.copyFileSync(path.join(srcDir, entry.name), path.join(destDir, entry.name));
  }
}

fs.rmSync(STAGE, { recursive: true, force: true });
fs.mkdirSync(STAGE, { recursive: true });

for (const t of COPY_TREES) copyTree(t.src, path.join(STAGE, t.dest));
for (const f of COPY_FILES) {
  if (fs.existsSync(f.src)) fs.copyFileSync(f.src, path.join(STAGE, f.dest));
}
if (WITH_NODE_MODULES && fs.existsSync(path.join(ROOT, 'node_modules'))) {
  fs.cpSync(path.join(ROOT, 'node_modules'), path.join(STAGE, 'node_modules'), { recursive: true });
}

const zipPath = path.join(OUT_DIR, 'leviathan-deploy.zip');
fs.rmSync(zipPath, { force: true });
execFileSync('powershell.exe', [
  '-NoProfile',
  '-Command',
  'Compress-Archive -Path "' + STAGE + '\\*" -DestinationPath "' + zipPath + '" -Force',
]);
fs.rmSync(STAGE, { recursive: true, force: true });

const size = fs.statSync(zipPath).size;
console.log('packed: ' + zipPath + ' (' + (size / 1024 / 1024).toFixed(2) + ' MB)' + (WITH_NODE_MODULES ? ' [with node_modules]' : ' [deps installed on host]'));
