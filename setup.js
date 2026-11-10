'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, execSync } = require('child_process');

const ROOT = __dirname;
const ENV_PATH = path.join(ROOT, '.env');

const readline = require('readline');

function ask(rl, question, fallback) {
  return new Promise((resolve) => {
    const hint = fallback ? ` (${fallback})` : '';
    rl.question(`${question}${hint}: `, (ans) => resolve(ans.trim() || fallback || ''));
  });
}

function loadEnv() {
  const out = {};
  if (fs.existsSync(ENV_PATH)) {
    for (const line of fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)) {
      const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (m) out[m[1]] = m[2].trim();
    }
  }
  return out;
}

function saveEnv(env) {
  const order = ['DISCORD_TOKEN', 'OWNER_IDS', 'ADMIN_KEY', 'WEB_PORT', 'COOLDOWN_MS', 'MAX_INPUT_BYTES', 'PYTHON_BIN'];
  const seen = new Set();
  const lines = [];
  for (const key of order) {
    if (key in env) {
      lines.push(`${key}=${env[key]}`);
      seen.add(key);
    }
  }
  for (const key of Object.keys(env)) {
    if (!seen.has(key)) lines.push(`${key}=${env[key]}`);
  }
  fs.writeFileSync(ENV_PATH, lines.join('\n') + '\n', 'utf8');
}

function nodeModulesOk() {
  return fs.existsSync(path.join(ROOT, 'node_modules', 'discord.js')) && fs.existsSync(path.join(ROOT, 'node_modules', 'express'));
}

function tokenLooksValid(t) {
  return /^[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{20,}$/.test(t);
}

async function main() {
  console.log('\n  Leviathan — setup (one bot: deobf + obf)\n  ======================================\n');

  if (!nodeModulesOk()) {
    console.log('[1/4] installing dependencies (one time, ~30s)…');
    try {
      execSync('npm install --no-audit --no-fund', { cwd: ROOT, stdio: 'inherit' });
    } catch (e) {
      console.error('npm install failed — run it manually: npm install');
      process.exit(1);
    }
  } else {
    console.log('[1/4] dependencies: OK');
  }

  const env = loadEnv();
  let changed = false;

  console.log('[2/4] checking .env…');
  if (!env.DISCORD_TOKEN || env.DISCORD_TOKEN.startsWith('paste-your') || !tokenLooksValid(env.DISCORD_TOKEN)) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    console.log('      Discord bot token missing/invalid.');
    console.log('      Get it: https://discord.com/developers/applications > your app > Bot > Reset Token');
    const t = await ask(rl, '      paste DISCORD_TOKEN');
    if (!tokenLooksValid(t)) {
      console.log('      that does not look like a valid token (format xxx.yyy.zzz) — bot mode will be skipped, web still works.');
    } else {
      env.DISCORD_TOKEN = t;
      changed = true;
      console.log('      token saved.');
    }
    const ids = await ask(rl, '      your Discord user ID for OWNER_IDS (right-click your name > Copy ID)', env.OWNER_IDS || '');
    if (ids) {
      env.OWNER_IDS = ids.replace(/[^\d,]/g, '');
      changed = true;
    }
    rl.close();
  } else {
    console.log('      DISCORD_TOKEN: OK');
    console.log(`      OWNER_IDS: ${env.OWNER_IDS || '(none — set your ID to bypass cooldowns)'}`);
  }

  if (!env.ADMIN_KEY || env.ADMIN_KEY === 'change-me-to-a-secret-admin-key') {
    env.ADMIN_KEY = crypto.randomBytes(12).toString('hex');
    changed = true;
    console.log(`      ADMIN_KEY: generated  ->  ${env.ADMIN_KEY}`);
  } else {
    console.log('      ADMIN_KEY: set');
  }
  if (!env.WEB_PORT) {
    env.WEB_PORT = '3000';
    changed = true;
  }
  if (!('COOLDOWN_MS' in env)) {
    env.COOLDOWN_MS = '15000';
    changed = true;
  }
  if (!('MAX_INPUT_BYTES' in env)) {
    env.MAX_INPUT_BYTES = String(8 * 1024 * 1024);
    changed = true;
  }
  if (changed) saveEnv(env);

  console.log('[3/4] engines: checking binaries…');
  const bins = [
    ['vendor/f77/deobfuscator.exe', '77fuscator'],
    ['vendor/luraph/bin/luau.exe', 'Luraph/Moonveil luau'],
    ['vendor/moonsec/bin/lua5.1.exe', 'MoonSec lua5.1'],
  ];
  for (const [rel, label] of bins) {
    const ok = fs.existsSync(path.join(ROOT, rel));
    console.log(`      ${ok ? 'OK' : 'MISSING'}  ${label}`);
  }

  console.log('[4/4] pick what to start:');
  console.log('      1) Discord bot (THE single bot — does BOTH /deobfuscate and /obfuscate)');
  console.log('      2) Web studio (http://localhost:' + (env.WEB_PORT || '3000') + ')');
  console.log('      3) Both');
  const rl2 = readline.createInterface({ input: process.stdin, output: process.stdout });
  const choice = await ask(rl2, '      choice', '3');
  rl2.close();

  const jobs = [];
  const tokenOk = env.DISCORD_TOKEN && tokenLooksValid(env.DISCORD_TOKEN);
  if (choice === '1' || choice === '3') {
    if (tokenOk) jobs.push(['bot', ['bot/index.js']]);
    else console.log('      (bot skipped — token not set)');
  }
  if (choice === '2' || choice === '3') jobs.push(['web', ['web/server.js']]);

  const procs = jobs.map(([name, args]) => {
    console.log(`      starting ${name}…`);
    const p = spawn(process.execPath, args, { cwd: ROOT, stdio: 'inherit' });
    p.on('exit', (code) => {
      if (code && code !== 0) console.error(`      [${name}] exited with code ${code}`);
    });
    return p;
  });

  if (procs.length === 0) {
    console.log('      nothing to start. edit .env and run setup again.');
    process.exit(0);
  }
  console.log('\n  running — press Ctrl+C to stop everything\n');
  const killAll = () => {
    for (const p of procs) {
      try {
        p.kill('SIGKILL');
      } catch {}
    }
    process.exit(0);
  };
  process.on('SIGINT', killAll);
  setInterval(() => {}, 60000);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
