'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const BACKUP_DIR = path.join(ROOT, 'backups');
const INCLUDE = ['core', 'bot', 'web', 'package.json', 'package-lock.json', '.env'];
const NAME_RE = /^snapshot-(\d{4}-\d{2}-\d{2}-\d{6}|auto-\d+)\.(zip|tar\.gz)$/;

function ensureDir() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

function stamp() {
  const d = new Date();
  const p = (n, l = 2) => String(n).padStart(l, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function create(label) {
  ensureDir();
  const name = (label === 'auto' ? 'auto-' + Date.now() : 'snapshot-' + stamp()) + (process.platform === 'win32' ? '.zip' : '.tar.gz');
  const dest = path.join(BACKUP_DIR, name);
  const existing = INCLUDE.filter((p) => fs.existsSync(path.join(ROOT, p)));
  if (process.platform === 'win32') {
    execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path ${existing.map((p) => `"${p}"`).join(',')} -DestinationPath "${dest}" -Force`], { cwd: ROOT, stdio: 'ignore' });
  } else {
    execFileSync('tar', ['-czf', dest, ...existing], { cwd: ROOT, stdio: 'ignore' });
  }
  return { name, size: fs.statSync(dest).size };
}

function list() {
  ensureDir();
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => NAME_RE.test(f))
    .map((f) => ({ name: f, size: fs.statSync(path.join(BACKUP_DIR, f)).size, created: fs.statSync(path.join(BACKUP_DIR, f)).mtimeMs }))
    .sort((a, b) => b.created - a.created);
}

function restore(name) {
  if (!NAME_RE.test(name)) throw new Error('bad backup name');
  const src = path.join(BACKUP_DIR, name);
  if (!fs.existsSync(src)) throw new Error('backup not found: ' + name);
  const target = path.join(ROOT, 'restored-' + name.replace(/\.(zip|tar\.gz)$/, ''));
  fs.mkdirSync(target, { recursive: true });
  if (process.platform === 'win32') {
    execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -Path "${src}" -DestinationPath "${target}" -Force`], { stdio: 'ignore' });
  } else {
    execFileSync('tar', ['-xzf', src, '-C', target], { stdio: 'ignore' });
  }
  return target;
}

function prune(keep = 12) {
  const all = list();
  for (const b of all.slice(keep)) {
    try {
      fs.unlinkSync(path.join(BACKUP_DIR, b.name));
    } catch {}
  }
  return all.length - Math.min(all.length, keep);
}

const cmd = process.argv[2];
if (require.main === module) {
  try {
    if (cmd === 'create') {
      const r = create(process.argv[3] === '--auto' ? 'auto' : undefined);
      console.log(`backup created: backups/${r.name} (${(r.size / 1048576).toFixed(1)} MB)`);
      prune();
    } else if (cmd === 'list') {
      const all = list();
      console.log(all.length ? all.map((b) => `${b.name}  ${(b.size / 1048576).toFixed(1)} MB`).join('\n') : '(no backups yet)');
    } else if (cmd === 'restore') {
      const t = restore(process.argv[3]);
      console.log('restored to: ' + t);
      console.log('review it, then copy the folders back over core/ bot/ web/ if good.');
    } else {
      console.log('usage: node backup.js create [--auto] | list | restore <name>');
    }
  } catch (e) {
    console.error('backup error:', e.message);
    process.exit(1);
  }
}

module.exports = { create, list, restore, prune };
