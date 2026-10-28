'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
require('dotenv').config({ path: path.join(ROOT, '.env') });

const OK = '✅';
const BAD = '❌';
const WARN = '⚠️ ';

let problems = 0;

function log(status, msg, hint) {
  console.log(`${status} ${msg}`);
  if (hint) console.log(`     ↳ ${hint}`);
  if (status === BAD) problems++;
}

function line(t = '-') {
  console.log(t.repeat(58));
}

(async () => {
  console.log('\n  Leviathan doctor — why is the bot not online?\n' + '-'.repeat(58));

  log(fs.existsSync(path.join(ROOT, 'node_modules', 'discord.js')) ? OK : BAD, 'dependencies', fs.existsSync(path.join(ROOT, 'node_modules', 'discord.js')) ? null : 'run: node setup.js (or npm install)');

  const envPath = path.join(ROOT, '.env');
  const env = {};
  if (fs.existsSync(envPath)) {
    for (const l of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(l);
      if (m) env[m[1]] = m[2].trim();
    }
  } else {
    log(BAD, '.env file missing', 'run: node setup.js  (creates it)');
  }

  const token = process.env.DISCORD_TOKEN || env.DISCORD_TOKEN || '';
  const tokenRe = /^([\w-]{20,})\.([\w-]{5,})\.([\w-]{20,})$/;
  if (!token || token.startsWith('paste-your')) {
    log(BAD, 'DISCORD_TOKEN not set', 'Developer Portal > your app > Bot > Reset Token > copy into .env');
  } else if (!tokenRe.test(token)) {
    log(BAD, 'DISCORD_TOKEN format looks wrong', `got ${token.length} chars — expected like "MTAxxx.yyy.zzz" (3 parts, no quotes/spaces)`);
  } else {
    log(OK, `DISCORD_TOKEN format looks valid (${token.length} chars)`);
  }

  const owners = (process.env.OWNER_IDS || env.OWNER_IDS || '').trim();
  log(owners ? OK : WARN, owners ? `OWNER_IDS set (${owners.split(',').length} id(s))` : 'OWNER_IDS empty (optional — you just keep cooldowns)', owners ? null : 'your Discord ID bypasses queue+cooldown: Settings > Advanced > Developer Mode > right-click your name > Copy ID');

  if (token && tokenRe.test(token)) {
    line();
    console.log('  trying a real Discord login (with the same intents the bot uses)…\n');
    const { Client, GatewayIntentBits } = require('discord.js');
    const client = new Client({
      intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
    });
    const attempt = new Promise((resolve) => {
      const t = setTimeout(() => resolve({ code: 'timeout' }), 12000);
      client.once('ready', () => {
        clearTimeout(t);
        resolve({ code: 'ok', tag: client.user.tag });
      });
      client.login(token).catch((e) => {
        clearTimeout(t);
        resolve({ code: 'error', message: String(e.message || e) });
      });
    });
    const r = await attempt;
    try {
      client.destroy();
    } catch {}
    if (r.code === 'ok') {
      log(OK, `LOGIN SUCCESSFUL — bot identity: ${r.tag}`, 'if it still shows offline in Discord, restart the bot (node setup.js) and refresh Discord (Ctrl+R)');
    } else if (r.code === 'timeout') {
      log(WARN, 'no answer from Discord in 12s (network/firewall?)', 'check your internet, VPN, or try a hotspot');
    } else if (/disallowed intents/i.test(r.message)) {
      log(BAD, 'MESSAGE CONTENT INTENT is OFF in the Discord portal', 'THE most common cause: Developer Portal > your app > Bot > Privileged Gateway Intents > enable MESSAGE CONTENT INTENT > Save Changes');
    } else if (/tokeninvalid|invalid token/i.test(r.message)) {
      log(BAD, 'Discord says the token is invalid', 'press Reset Token in the portal and paste the NEW one — old tokens die when reset; no quotes, no spaces');
    } else if (/verify/i.test(r.message)) {
      log(BAD, 'account needs verification', 'confirm your email in the Discord developer portal');
    } else {
      log(BAD, 'login error: ' + r.message.slice(0, 200));
    }
  }

  line();
  console.log('  environment hints');
  line();
  if (process.env.RENDER === 'true' || process.env.RENDER_SERVICE_ID) {
    log(OK, 'Render detected — the bot runs as the main process with its own health server (/api/stats)');
  } else {
    log(OK, 'running locally — start with: start-bot.bat (or node bot/index.js)');
  }
  const adminKey = process.env.ADMIN_KEY || env.ADMIN_KEY || '';
  log(adminKey && adminKey !== 'change-me-to-a-secret-admin-key' ? OK : WARN, adminKey ? 'ADMIN_KEY set (website admin panel)' : 'ADMIN_KEY not set — setup.js generates one automatically');

  line();
  if (problems === 0) {
    console.log('  no blocking problems found — if the bot is still offline check the console output of `node bot/index.js` and the Render Logs tab.\n');
  } else {
    console.log(`  ${problems} blocking problem(s) found — fix the ❌ lines above, then start again.\n`);
  }
  process.exit(0);
})().catch((e) => {
  console.error('doctor crashed:', e);
  process.exit(1);
});
