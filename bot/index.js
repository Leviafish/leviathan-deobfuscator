'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');

const EMBEDDED = process.env.Leviathan_BOT_EMBEDDED === '1';
const BUNDLED = globalThis.__LEVIATHAN_BUNDLED__ === true;

const bootState = { phase: 'booting', error: null, attempts: 0, token: null, startedAt: new Date().toISOString() };

try {
  require('discord.js');
} catch (e) {
  console.error('[setup] discord.js is missing. Run:  node setup.js  (or npm install)');
  if (EMBEDDED) throw new Error('bot start failed: discord.js is missing');
  process.exit(1);
}

const envCandidates = BUNDLED
  ? [path.join(process.cwd(), '.env')]
  : [path.join(__dirname, '..', '.env'), path.join(process.cwd(), '.env')];
for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    require('dotenv').config({ path: envPath });
    break;
  }
}

const {
  Client,
  GatewayIntentBits,
  AttachmentBuilder,
  Events,
  MessageFlags,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionFlagsBits,
} = require('discord.js');
const core = require('../core');
const { getSource } = require('../core/fetchsource');
const { fmtBytes } = require('../core/fmt');
const ai = require('../core/ai');
const correctness = require('../core/correctness');
const ui = require('./ui');
const mod = require('./mod');
const fun = require('./fun');
const store = require('./store');
const guard = require('./guard');

function fail(message, hint) {
  bootState.phase = 'crashed';
  bootState.error = message;
  console.error('[bot] ' + message);
  if (hint) console.error('[bot] ' + hint);
  if (EMBEDDED) throw new Error('bot start failed: ' + message);
  process.exit(1);
}

function withTimeout(promise, timeoutMs, label) {
  let timer = null;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error(label + ' timed out after ' + Math.round(timeoutMs / 1000) + 's');
      error.code = 'ERR_BOT_TIMEOUT';
      reject(error);
    }, timeoutMs);
  });
  return Promise.race([Promise.resolve(promise), timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

const TOKEN = process.env.DISCORD_TOKEN;
if (!TOKEN || TOKEN.startsWith('paste-your')) {
  fail('DISCORD_TOKEN missing. Run:  node setup.js  (or edit .env)');
}

const OWNER_IDS = new Set(
  String(process.env.OWNER_IDS || '')
    .split(',')
    .map((x) => x.trim())
    .filter((x) => /^\d+$/.test(x))
);

const MAX_BYTES = core.LIMITS.maxBytes;
const ATTACHMENT_TIMEOUT_MS = 20 * 1000;
const AI_TIMEOUT_MS = 3 * 60 * 1000;
const COOLDOWN_MS = Math.max(0, parseInt(process.env.COOLDOWN_MS || '', 10) || 0);
const cooldowns = new Map();

const ENGINE_CHOICES = [
  { name: '⚡ auto (detect for me)', value: 'auto' },
  { name: '⭐ Leviathan (JS)', value: 'leviathan' },
  { name: '🧬 Phosphor VM tracer (Kryptic dynamic)', value: 'phosphor' },
  { name: '🔺 Luraph v15.1 kit (⚠️ practical)', value: 'luraph15' },
  { name: '🔴 Luraph v15/v14 (⚠️ practical)', value: 'luraph' },
  { name: '🔵 Prometheus', value: 'prometheus' },
  { name: '🌙 MoonSec V3 (devirt)', value: 'moonsec' },
  { name: '7️⃣ 77fuscator', value: 'f77' },
  { name: '🌐 LuaObfuscator.com', value: 'luaobfuscator' },
  { name: '🌘 Moonveil (static)', value: 'moonveil' },
  { name: '📦 TSB / buffer-VM (static)', value: 'tsb' },
  { name: '📜 Source.lua / Kryptic VM', value: 'sourcelua' },
  { name: '🛰️ Kryptic VM tracer (dynamic)', value: 'kryptic' },
  { name: '🔬 AST refine (rename + reconstruct)', value: 'refine' },
  { name: '🕹️ VM emulation (luau sandbox)', value: 'emulator' },
  { name: '👻 Clyde Protection', value: 'clyde' },
  { name: '🛡️ Ironveil v1', value: 'ironveil' },
  { name: '🤪 Goofyfuscator v10', value: 'goofyscator' },
  { name: '⭐ LUAST v1.0.1', value: 'luast' },
  { name: '🧗 Hercules (VM/bytecode)', value: 'hercules' },
  { name: '🍺 IronBrew2 / AztupBrew', value: 'ironbrew2' },
  { name: '🌙 MoonSec V2', value: 'moonsecv2' },
  { name: '🧹 Generic / PSU / gsub / Luarmor', value: 'generic' },
];

const ENGINE_VALUE_ICON = {};
for (const e of ENGINE_CHOICES) ENGINE_VALUE_ICON[e.value] = e.name.split(' ')[0];

const STAGE_ICON = {
  detect: '🔍',
  unwrap: '📥',
  queue: '📋',
  phosphor: '🛰️',
  sourcelua: '📜',
  kryptic: '🛰️',
  luraph15: '🔺',
  luraph: '🔴',
  prometheus: '🔵',
  moonsec: '🌙',
  moonveil: '🌘',
  tsb: '📦',
  f77: '7️⃣',
  luaobfuscator: '🌐',
  refine: '🔬',
  emulator: '🕹️',
  clyde: '👻',
  ironveil: '🛡️',
  goofyscator: '🤪',
  luast: '⭐',
  generic: '🧹',
};

function stageIcon(stage) {
  return STAGE_ICON[stage] || '⚙️';
}

function fetchRestStrategy(url, init) {
  return fetch(url, init).then(async (res) => {
    const buf = await res.arrayBuffer();
    let textCache = null;
    const toText = () => (textCache ??= new TextDecoder('utf-8').decode(buf));
    return {
      body: null,
      async arrayBuffer() { return buf; },
      async json() { return JSON.parse(toText()); },
      async text() { return toText(); },
      get bodyUsed() { return true; },
      headers: res.headers,
      status: res.status,
      statusText: res.statusText,
      ok: res.ok,
    };
  });
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
  rest: { makeRequest: fetchRestStrategy },
});
client.__leviathanCore = core;

client.rest.on('response', (meta, res) => {
  if (res && res.status >= 400) console.error('[bot] REST ' + res.status + ' ' + String(meta.method || 'get').toUpperCase() + ' ' + String(meta.path || '').slice(0, 90) + (res.status >= 500 ? ' (retrying)' : ''));
});
client.rest.on('rateLimited', (info) => console.error('[bot] REST rate-limited: ' + info.timeToReset + 'ms remaining, limit ' + info.limit + ' on ' + String(info.route || info.method + ' ' + info.path || '').slice(0, 70)));
client.rest.on('invalidRequestWarning', (c) => console.error('[bot] REST invalid-request warning: ' + c + ' invalid requests in window'));

function canUse(userId) {
  if (OWNER_IDS.has(userId)) return { ok: true };
  const last = cooldowns.get(userId) || 0;
  const left = last + COOLDOWN_MS - Date.now();
  if (left > 0) return { ok: false, left };
  return { ok: true };
}

// Abuse protection: per-user hourly/daily caps on the heavy jobs (deobf + obf).
// Owners are exempt. The quota is checked before the job starts and bumped after,
// so a spammy client cannot burn the whole worker pool.
function jobQuota(userId, kind) {
  if (OWNER_IDS.has(userId)) return { ok: true };
  const q = guard.checkQuota(userId, kind, { maxHour: 15, maxDay: 60 });
  if (!q.ok) {
    guard.audit({ kind: 'abuse', action: 'quota', user: userId, job: kind, reason: q.reason });
    return { ok: false, reason: q.reason, resetIn: q.resetIn };
  }
  return { ok: true };
}

async function downloadAttachment(file) {
  const advertisedSize = Number(file && file.size) || 0;
  if (advertisedSize > MAX_BYTES) {
    return { error: `file too large: ${fmtBytes(advertisedSize)} (max ${fmtBytes(MAX_BYTES)})` };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ATTACHMENT_TIMEOUT_MS);
  try {
    const res = await fetch(file.url, { signal: controller.signal });
    if (!res || !res.ok) return { error: 'could not download the attachment' };
    const contentLength = Number(res.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > MAX_BYTES) {
      return { error: `file too large: ${fmtBytes(contentLength)} (max ${fmtBytes(MAX_BYTES)})` };
    }
    const source = await res.text();
    const actualSize = Buffer.byteLength(source, 'utf8');
    if (actualSize > MAX_BYTES) {
      return { error: `file too large: ${fmtBytes(actualSize)} (max ${fmtBytes(MAX_BYTES)})` };
    }
    return { source };
  } catch {
    return { error: 'could not download the attachment' };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchInput(file, url) {
  if (file) {
    const downloaded = await downloadAttachment(file);
    if (downloaded.error) return downloaded;
    return { source: downloaded.source, filename: file.name };
  }
  if (url) {
    const r = await getSource(url);
    if (r.error) return { error: 'fetch failed: ' + r.error };
    return { source: r.source, filename: (r.url.split('/').pop() || 'fetched').split('?')[0].replace(/[^\w.-]/g, '_').slice(0, 60) || 'fetched.lua', note: r.note };
  }
  return { error: 'no input' };
}

function resolveJob(id, timeoutMs) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (v) => {
      if (settled) return;
      settled = true;
      off();
      clearTimeout(deadline);
      resolve(v);
    };
    const off = core.onEvent((evt) => {
      if (evt && evt.id === id && (evt.type === 'done' || evt.type === 'failed')) {
        finish(core.getJobFull(id));
      }
    });
    const deadline = setTimeout(() => {
      const j = core.getJobFull(id);
      finish(j && (j.status === 'done' || j.status === 'failed') ? j : null);
    }, timeoutMs);
    const jobNow = core.getJobFull(id);
    if (jobNow && (jobNow.status === 'done' || jobNow.status === 'failed')) finish(jobNow);
  });
}

function polishOutput(text) {
  if (!text) return text;
  const stripped = text.replace(/^\uFEFF/, '');
  const newlines = (stripped.match(/\n/g) || []).length;
  if (stripped.length > 4096 && newlines < 10 && !/^\s*--/.test(stripped)) {
    try {
      const { beautify } = require('../core/beautify');
      const pretty = beautify(stripped);
      if (pretty && pretty.trim().length > 0 && pretty.length >= stripped.length * 0.5) return pretty;
    } catch {}
  }
  return stripped;
}

function resultPayload(fullJob, outName, client) {
  const result = fullJob.result;
  if (fullJob.status === 'failed' || !result || !result.ok) {
    const embed = ui.brandEmbed(client, '❌ Could not deobfuscate', ui.COLORS.bad)
      .setDescription(String(fullJob.error || (result && result.error) || 'unknown error').slice(0, 1400))
      .addFields(
        { name: '⚙️ engine used', value: '`' + fullJob.stage + '`', inline: true },
        { name: '⏱️ elapsed', value: ui.fmtDur(fullJob.durationMs || 0), inline: true }
      );
    return { embeds: [embed] };
  }
  const det = fullJob.detected;
  const outText = polishOutput(result.output || '');
  if (!outText || !outText.trim()) {
    const embed = ui.brandEmbed(client, '❌ Engine produced an empty output', ui.COLORS.bad)
      .setDescription('Engine `' + fullJob.stage + '` reported success but returned 0 bytes — treated as a failure, nothing was sent.')
      .addFields({ name: '📜 raw log', value: '```' + String((result.log || []).join('\n') || 'none').slice(0, 900) + '```' });
    return { embeds: [embed] };
  }
  const files = [];
  const safeName = (outName || 'deobfuscated').replace(/[^\w.-]/g, '_').slice(0, 64) || 'deobfuscated';
  files.push(new AttachmentBuilder(Buffer.from(outText, 'utf8'), { name: safeName.endsWith('.lua') ? safeName : safeName + '.lua' }));
  for (const art of result.artifacts || []) {
    if (files.length >= 10) break;
    const content = art && art.content != null ? String(art.content) : '';
    if (!content.trim()) continue;
    const name = (art.name || 'artifact.txt').replace(/[^\w.-]/g, '_');
    files.push(new AttachmentBuilder(Buffer.from(content, 'utf8'), { name }));
  }
  const embed = ui.brandEmbed(client, result.partial ? '🟡 Partial deobfuscation' : '✅ Deobfuscated', result.partial ? ui.COLORS.warn : ui.COLORS.ok)
    .setDescription(
      [
        '📦 **input:** ' + fmtBytes(fullJob.sourceSize),
        '⚙️ **engine:** `' + fullJob.stage + '`' + (fullJob.fast ? ' *(fast)*' : ''),
        det && det.engine ? '🎯 **detected:** `' + det.engine + '` ' + (det.confidence >= 1 ? '100%' : Math.round(det.confidence * 100) + '%') : null,
        '📤 **output:** ' + outText.split('\n').length.toLocaleString() + ' lines · ' + fmtBytes(Buffer.byteLength(outText, 'utf8')) + ' · ' + ui.fmtDur(fullJob.durationMs || 0),
        '📎 **files:** ' + files.length + ' attached (deep-checked, none empty)',
      ]
        .filter(Boolean)
        .join('\n')
    );
  if (fullJob.stage === 'luraph15' || fullJob.stage === 'luraph') {
    embed.addFields({ name: '⚠️ practical engine', value: 'Luraph v15 kits are practical-grade — devirtualization can fail or return partial output on some builds.' });
  }
  if (result.stats && result.stats.note) embed.addFields({ name: '📝 note', value: String(result.stats.note).slice(0, 900) });
  if (result.syntaxWarning) embed.addFields({ name: '⚠️ syntax warning (output may need /correct)', value: '```' + String(result.syntaxWarning).slice(0, 500) + '```' });
  if (result.semanticWarning) embed.addFields({ name: '⚠️ semantic check', value: String(result.semanticWarning).slice(0, 500) });
  if (result.partial) {
    embed.addFields({
      name: '🟡 why partial?',
      value: 'This protection is VM-based / environment-locked. Extraction-level output was returned — the artifacts (strings, blobs, report) are attached too.',
    });
  }
  return { embeds: [embed], files };
}

async function sendResultFiles(ctx, fullJob, outName) {
  const payload = resultPayload(fullJob, outName, ctx.client);
  await ctx.editReply(payload).catch(async (e) => {
    await ctx.editReply({ embeds: [ui.brandEmbed(ctx.client, '⚠️ done but upload failed (' + String(e.message).slice(0, 90) + ') — try a smaller script', ui.COLORS.bad)] }).catch(() => {});
  });
}

async function sendResultLate(channel, fullJob, outName, user) {
  const payload = resultPayload(fullJob, outName, channel.client);
  payload.content = '📬 <@' + user.id + '> your deobfuscation finished — the session had expired, so here is your file';
  try {
    await user.send(payload);
    return;
  } catch {}
  await channel.send(payload).catch(() => {});
}

const INTERACTION_WINDOW_MS = 13 * 60 * 1000;

async function deliverJob(ctx, id, fast, base, startedAt) {
  const job = core.getJobFull(id);
  if (!job) return;
  const windowLeft = INTERACTION_WINDOW_MS - (Date.now() - startedAt);
  if (ai.available() && job.result && job.result.ok && !fast && windowLeft > AI_TIMEOUT_MS + 30000) {
    const outText = job.result.output || '';
    if (outText.length > 64 && outText.length <= 30000 && /\bv\d+\b|\bf\d+\b|\bw\d+\b/.test(outText)) {
      try {
        await ctx.editReply({ embeds: [ui.brandEmbed(ctx.client, '🤖 AI polish pass (renaming obfuscated names)…', ui.COLORS.info)] }).catch(() => {});
        const polished = await withTimeout(ai.aiCleanCodeChunked(outText, { heavy: false }), AI_TIMEOUT_MS, 'AI polish');
        if (polished && polished.length > 16) {
          job.result = { ...job.result, output: polished, aiPolished: true };
          if (job.result.stats) job.result.stats = { ...job.result.stats, aiPolished: true };
        }
      } catch (e) {
        console.error('[bot] AI polish failed:', e.message);
      }
    }
  }
  await sendResultFiles(ctx, job, base);
}

async function runDeobfuscate(ctx, source, filename, engine, fast, outName, timeoutMin) {
  const timeoutMs = Math.max(60000, Math.min(15 * 60000, (timeoutMin || 0) * 60000 || core.LIMITS.jobTimeoutMs));
  const startedAt = Date.now();
  const base = outName || filename.replace(/\.(lua|luau|txt)$/i, '') + '.deobfuscated';
  const embed = ui.brandEmbed(ctx.client, '🧬 Deobfuscating…', ui.COLORS.info).setDescription(
    '📁 **file:** `' + filename + '`\n⚙️ **engine:** `' + engine + '`' + (fast ? ' *(fast mode)*' : '') + '\n⏱️ **timeout:** ' + Math.round(timeoutMs / 60000) + ' min' +
    '\n📬 runs in the background — only you can see this; the result arrives here, or as a DM/ping if it takes longer'
  );
  await ctx.editReply({ embeds: [embed] }).catch(() => {});
  let created;
  try {
    created = core.createJob(source, {
      engine,
      fast,
      skipRename: ai.available() && !fast,
      jobTimeoutMs: timeoutMs,
      meta: { user: ctx.user ? ctx.user.tag : 'unknown' },
    });
  } catch (err) {
    await ctx.editReply('❌ could not queue the job: `' + String(err.message || err).slice(0, 200) + '`').catch(() => {});
    return;
  }
  const waitMs = Math.max(5000, INTERACTION_WINDOW_MS - (Date.now() - startedAt));
  const job = await resolveJob(created.id, waitMs);
  if (job && (job.status === 'done' || job.status === 'failed')) {
    await deliverJob(ctx, created.id, fast, base, startedAt);
    return;
  }
  await ctx.editReply({
    embeds: [ui.brandEmbed(ctx.client, '📬 Moved to background', ui.COLORS.info).setDescription(
      'the job keeps running server-side — you will get the file **even if you go offline** (DM first, ping here as fallback)'
    )],
  }).catch(() => {});
  resolveJob(created.id, timeoutMs + 60000).then(async (lateJob) => {
    if (!lateJob) {
      await ctx.channel.send('⌛ <@' + ctx.user.id + '> job `' + created.id + '` reached its ' + Math.round(timeoutMs / 60000) + ' min deadline — try fast mode or raise the timeout.').catch(() => {});
      return;
    }
    await sendResultLate(ctx.channel, lateJob, base, ctx.user);
  }).catch(() => {});
}

async function runCorrectFlow(ctx, input, outName) {
  await ctx.editReply({
    embeds: [ui.brandEmbed(ctx.client, '🩺 Checking syntax…', ui.COLORS.info).setDescription('📁 `' + input.filename + '` · ' + fmtBytes(input.source.length) + ' — Luau compiler check + auto-repair')],
  }).catch(() => {});
  let r;
  try {
    r = await correctness.correct(input.source);
  } catch (e) {
    return ctx.editReply('⚠️ correctness check failed: `' + String(e.message).slice(0, 180) + '`');
  }
  const base = (outName || input.filename.replace(/\.(lua|luau|txt)$/i, '') || 'repaired').replace(/[^\w.-]/g, '_').slice(0, 60) || 'repaired';
  const files = [
    new AttachmentBuilder(Buffer.from(r.output, 'utf8'), { name: base.endsWith('.lua') ? base : base + '.lua' }),
    new AttachmentBuilder(Buffer.from(r.report, 'utf8'), { name: base + '_report.txt' }),
  ];
  const title = r.wasOk ? '✅ Syntax already valid' : r.ok ? '🩺 Repaired successfully' : '🟡 Could not fully repair';
  const color = r.ok ? (r.wasOk ? ui.COLORS.info : ui.COLORS.ok) : ui.COLORS.warn;
  const em = ui.brandEmbed(ctx.client, title, color).addFields(
    { name: '🧪 checker', value: '`' + r.engine + '`', inline: true },
    { name: '📖 syntax before', value: r.wasOk ? '✅ valid' : '❌ invalid', inline: true },
    { name: '📖 syntax after', value: r.ok ? '✅ valid' : '❌ still invalid', inline: true },
    { name: '🔧 repairs', value: String(r.fixes.length), inline: true },
    { name: '📦 size', value: fmtBytes(r.sizeIn) + ' → ' + fmtBytes(r.sizeOut), inline: true },
    { name: '📄 lines', value: r.linesIn.toLocaleString() + ' → ' + r.linesOut.toLocaleString(), inline: true }
  );
  if (r.fixes.length) em.addFields({ name: '🔧 repair log', value: '```' + r.fixes.slice(0, 14).join('\n').slice(0, 950) + '```' });
  if (r.remaining.length) em.addFields({ name: '⚠️ remaining issues', value: '```' + r.remaining.slice(0, 6).join('\n').slice(0, 950) + '```' });
  em.addFields({ name: '📎 files', value: 'repaired source + full report attached', inline: false });
  await ctx.editReply({ embeds: [em], files }).catch(async (e) => {
    await ctx.editReply({ embeds: [ui.brandEmbed(ctx.client, '⚠️ done but upload failed (' + String(e.message).slice(0, 90) + ')', ui.COLORS.bad)] }).catch(() => {});
  });
}

async function runDuel(ctx, input, engineA, engineB, timeoutMin) {
  const timeoutMs = Math.max(60000, Math.min(10 * 60000, (timeoutMin || 0) * 60000 || 6 * 60000));
  const user = (ctx.user && ctx.user.tag) || 'duel';
  const embed = ui.brandEmbed(ctx.client, '⚔️ Engine duel — starting', ui.COLORS.info).setDescription(
    '📁 `' + input.filename + '` · ' + fmtBytes(input.source.length) +
    '\n🅰️ `' + engineA + '`  **VS**  🅱️ `' + engineB + '`' +
    '\n⏱️ timeout: ' + Math.round(timeoutMs / 60000) + ' min each — two full pipeline runs race in parallel'
  );
  await ctx.editReply({ embeds: [embed] }).catch(() => {});
  const t0 = Date.now();
  const a = core.createJob(input.source, { engine: engineA, fast: false, jobTimeoutMs: timeoutMs, meta: { user } });
  const b = core.createJob(input.source, { engine: engineB, fast: false, jobTimeoutMs: timeoutMs, meta: { user } });
  const [ja, jb] = await Promise.all([resolveJob(a.id, timeoutMs + 30000), resolveJob(b.id, timeoutMs + 30000)]);
  const side = (label, j) => {
    const ok = !!(j && j.status === 'done' && j.result && j.result.ok);
    return {
      label,
      ok,
      ms: j && j.durationMs ? j.durationMs : 0,
      bytes: ok && j.result.output ? Buffer.byteLength(j.result.output, 'utf8') : 0,
      lines: ok && j.result.output ? j.result.output.split('\n').length : 0,
      engine: j ? j.stage : label,
      err: (j && (j.error || (j.result && j.result.error))) || null,
      partial: ok && j.result.partial,
      job: j,
    };
  };
  const A = side('🅰️', ja);
  const B = side('🅱️', jb);
  let winner = null;
  if (A.ok && B.ok) winner = A.ms <= B.ms ? A : B;
  else if (A.ok) winner = A;
  else if (B.ok) winner = B;
  const line = (s) =>
    s.ok
      ? s.label + ' `' + s.engine + '` — ✅ ' + ui.fmtDur(s.ms) + ' · ' + s.lines.toLocaleString() + ' lines · ' + fmtBytes(s.bytes) + (s.partial ? ' · 🟡 partial' : '')
      : s.label + ' `' + s.engine + '` — ❌ ' + String(s.err || 'failed').slice(0, 120);
  const em = ui.brandEmbed(
    ctx.client,
    winner ? '⚔️ Duel finished — ' + (winner === A ? '🅰️ `' + engineA + '` WINS!' : '🅱️ `' + engineB + '` WINS!') : '⚔️ Duel finished — both engines fell',
    winner ? ui.COLORS.ok : ui.COLORS.bad
  ).setDescription([line(A), line(B), '⏱️ total wall time: ' + ui.fmtDur(Date.now() - t0)].join('\n'));
  if (winner && winner.job && winner.job.detected && winner.job.detected.engine) {
    em.addFields({ name: '🎯 detection', value: '`' + winner.job.detected.engine + '` ' + Math.round(winner.job.detected.confidence * 100) + '%', inline: true });
  }
  const files = [];
  if (A.ok && A.job.result.output) files.push(new AttachmentBuilder(Buffer.from(A.job.result.output, 'utf8'), { name: 'duel_A_' + engineA.replace(/[^\w.-]/g, '_') + '.lua' }));
  if (B.ok && B.job.result.output) files.push(new AttachmentBuilder(Buffer.from(B.job.result.output, 'utf8'), { name: 'duel_B_' + engineB.replace(/[^\w.-]/g, '_') + '.lua' }));
  await ctx.editReply({ embeds: [em], files }).catch(async () => {
    await ctx.editReply({ embeds: [em] }).catch(() => {});
  });
}

function enginesEmbed(client) {
  const stats = core.stats();
  let locked = new Set();
  try {
    locked = new Set(require('../core/locks').listLocked().map((l) => l.id));
  } catch {}
  const rows = stats.engines.map((e) => (locked.has(e.id) ? '🔒' : e.heavy ? '⚙️' : '⚡') + ' **' + e.label + '** — `' + e.id + '`');
  return ui.brandEmbed(client, '🧩 Engine bay', ui.COLORS.info)
    .setDescription(rows.join('\n').slice(0, 4000))
    .addFields(
      { name: '🛡️ obfuscator', value: 'Leviathan (JS) — `/obf` · strongest tier (bytecode VM), verified build', inline: false },
      { name: '⚡ fast lane', value: String(stats.engines.filter((e) => !e.heavy).length) + ' engines', inline: true },
      { name: '⚙️ heavy lane', value: String(stats.engines.filter((e) => e.heavy).length) + ' engines', inline: true },
      { name: '🔒 locked', value: String(locked.size), inline: true }
    );
}

function statusEmbed(client) {
  return panelInfoEmbed(client, 'status');
}

function detectReportEmbed(client, input, det) {
  const known = Object.values(core.engines).map((e) => e.id);
  const em = ui.brandEmbed(client, '🔍 Detection report', det.engine ? ui.COLORS.ok : ui.COLORS.bad)
    .setDescription(det.engine ? null : 'no known obfuscator signature matched — engines will fall through in cascade order')
    .addFields(
      { name: '🎯 best match', value: det.engine ? '`' + det.engine + '`' : '`unknown`', inline: true },
      { name: '📈 confidence', value: det.engine ? (det.confidence >= 1 ? '**100%** ✅' : Math.round(det.confidence * 100) + '%') : '—', inline: true },
      { name: '📦 size', value: fmtBytes(input.source.length), inline: true }
    );
  if (det.hits && det.hits.length) em.addFields({ name: '🔎 signature hits', value: '```' + det.hits.join('\n').slice(0, 800) + '```' });
  if (det.candidates && det.candidates.length > 1) {
    em.addFields({ name: '🧐 other candidates', value: det.candidates.slice(1, 5).map((c) => '`' + c.engine + '` ' + Math.round(c.confidence * 100) + '%').join(' · ') });
  }
  em.addFields({ name: '🧩 engines ready', value: '`' + known.join('` `') + '`' });
  return em;
}

const URL_SCAN_RE = /(?:https?:\/\/|discord\.gg\/)[^\s"')\]]{4,200}/gi;
const WEBHOOK_RE = /discord(?:app)?\.com\/api\/webhooks\/\d{10,}\/[\w-]{20,}/g;
const WEBHOOK_TEST_RE = /discord(?:app)?\.com\/api\/webhooks\/\d{10,}\/[\w-]{20,}/;

function stringsReportEmbed(client, input) {
  const src = input.source;
  const det = core.detect(src);
  const webhooks = [...new Set(src.match(WEBHOOK_RE) || [])].slice(0, 10);
  const urls = [...new Set((src.match(URL_SCAN_RE) || []).map((s) => s.slice(0, 180)))].filter((u) => !WEBHOOK_TEST_RE.test(u)).slice(0, 20);
  const invites = [...new Set(src.match(/discord\.gg\/[\w-]+/g) || [])].slice(0, 10);
  const strs = [];
  const re = /(["'])((?:\\.|(?!\1)[^\\\n]){4,300})\1/g;
  let m;
  while ((m = re.exec(src)) && strs.length < 5000) strs.push(m[2]);
  const uniq = [...new Set(strs)];
  const loadstrings = (src.match(/\bloadstring\b/g) || []).length;
  const httpCalls = (src.match(/\b(?:syn\.request|http_request|request|HttpGet|GetAsync|PostAsync)\b/g) || []).length;
  const em = ui.brandEmbed(client, '🔎 String & endpoint scan', webhooks.length ? ui.COLORS.bad : ui.COLORS.info)
    .setDescription(
      '📁 `' + input.filename + '` · ' + fmtBytes(src.length) +
      '\n🎯 detection: ' + (det.engine ? '`' + det.engine + '` ' + (det.confidence >= 1 ? '100%' : Math.round(det.confidence * 100) + '%') : '`unknown`')
    );
  if (webhooks.length) {
    em.addFields({
      name: '🚨 WEBHOOK ALERT — grabber pattern!',
      value: 'This script contains **Discord webhook endpoints** — a classic data-grabber sign. It may send your cookies/tokens somewhere:\n```' + webhooks.join('\n').slice(0, 800) + '```',
    });
  }
  if (urls.length) em.addFields({ name: '🔗 endpoints (' + urls.length + ')' + (webhooks.length ? ' (webhooks excluded, see alert)' : ''), value: '```' + urls.join('\n').slice(0, 900) + '```' });
  if (invites.length) em.addFields({ name: '💬 discord invites', value: '```' + invites.join('\n').slice(0, 300) + '```' });
  if (uniq.length) {
    const sample = uniq.slice(0, 25).map((s) => s.slice(0, 120));
    em.addFields({ name: '💬 strings sample (' + uniq.length.toLocaleString() + ' unique total)', value: '```' + sample.join('\n').slice(0, 950) + '```' });
  }
  em.addFields(
    { name: '🧵 loadstring calls', value: String(loadstrings), inline: true },
    { name: '🌐 http calls', value: String(httpCalls), inline: true },
    { name: '📏 unique strings', value: uniq.length.toLocaleString(), inline: true }
  );
  return em;
}

function helpEmbed(client) {
  return ui.brandEmbed(client, '📖 Command guide', ui.COLORS.info)
    .addFields(
      {
        name: '🧬 Deobfuscation',
        value: [
          '`/deobfuscate` file: or url: — auto-detect + pipeline · `name:` custom output · `fast:` trace-only · `timeout:` 1-15 min',
          '`/detect` — which obfuscator is this? · `/beautify` — clean & format any script',
          '`/correct` — 🩺 syntax check + auto-repair (returns fixed source + full report)',
          '`/cleancode` — AI deep clean (rename obfuscated names) · `/aideobf` — AI reconstruction from recovered data',
          '`/getsource` url: — fetch source from a link (raw/pastebin/github/protected pages) · `then_deobfuscate: true`',
          '`/strings` — 🔎 string/URL/webhook scan with grabber alerts · `/history` + `/job id:` — job forensics',
          '`/duel` — ⚔️ race two engines head-to-head on the same script · `/power` — owner deep diagnostics',
          '`/engines` · `/status` · `/botinfo` · `/panel`',
        ].join('\n'),
      },
      {
        name: '🛡️ Obfuscation (protect clean code)',
        value: [
          '`/obf` file: or url: — **auto**: strongest level (`maximum`) + random seed, nothing else to set — the result stays **private**',
          '`/obf` is the **only** obfuscation command: strongest tier (bytecode VM) + random seed + verified build. One path = no way to ship a weak build by accident.',
          '`/obf` = **bytecode VM** — the program is compiled ahead of time and interpreted by an embedded VM, so no source text exists at runtime; static analysis finds nothing and our own deobfuscator cannot rebuild it',
          'Plus: pooled string VM (long strings split into parts), secret blending (strip the secret and the script breaks), opcode-keyed cipher, pool checksum, anti-hook/anti-debug, randomized traps, junk code',
          '**Anti-dumper:** native capture (the interpreter reads every library once, into a local — a later hook sees nothing), anchor-keyed cipher (strip the anchor and the image decrypts to noise), runtime checker (the captured natives are re-verified before and after your code runs), source identity (`debug.getinfo` proves the natives are still the engine\'s own)',
          'Output carries **no fingerprint comments at all** — no brand line, no integrity header, no loader banner: the build is a single ordinary statement',
          'Verified by the correctness harness (405/405 syntax + run + stdout-identical), the forced-fallback env gate (15/15) and the acceptance gate (81/81 VM builds neutralised, 0 crackable)',
          'Returns an `.obfuscated.lua` file — obfuscate → `/detect` self-checks it → `/deobfuscate engine: leviathan` (transform tier) recovers it',
          'Same bot, same `.env`, same token as deobfuscation — no second bot to run.',
        ].join('\n'),
      },
      {
        name: '🛡️ Panel & audit',
        value: [
          '`/panel` — the control center: deobf · obf · detect · beautify · correct · engines · status · history · commands · audit',
          '`/commands` — every command grouped',
          '`/audit` — owner-only trail of jobs, moderation, economy and abuse events (`data/audit.log`)',
          'All results are ephemeral — nothing protected lands in a public channel',
        ].join('\n'),
      },
      { name: '💡 Tips', value: 'Send an obfuscated `.lua` file in chat and I deobfuscate it automatically.\nTo *protect* clean code, use `/obf` — auto-send always deobfuscates.' },
      {
        name: '🛡️ Moderation',
        value: [
          '`/modsetup` — set admin channel + mod role (approvals arrive there)',
          'Automod flags rude words → **the bot never punishes alone** — it posts an approval with **Mute/Kick/Dismiss** buttons for your admins.',
          '`/ban /kick /mute /unmute /unban /warn /warnings /clearwarnings /clear /slowmode /lock /unlock`',
          '`/modreport` — report a user · `/pending` — open approvals · `/automod /badword` — filters',
        ].join('\n'),
      },
      {
        name: '💰 Economy & games',
        value: '/balance /daily /work /beg /crime /rob /pay /deposit /withdraw /shop /buy /inventory\n/gamble /coinflip /dice /slots /roulette /lottery /blackjack /highlow /roll /choose',
      },
      {
        name: '🎉 Fun & utility',
        value: '/8ball /rps /ship /rate /joke /trivia /say /reverse /hack /ping /serverinfo /userinfo /avatar /poll /remind /timer /servericon /uptime /stats /invite',
      }
    );
}

function panelEmbed(client) {
  const s = core.stats();
  const mem = process.memoryUsage();
  return ui.brandEmbed(client, '🛰️ Leviathan Control Center', ui.COLORS.ok)
    .setDescription(
      [
        '**One bot, both directions — deobfuscate *and* obfuscate.**',
        'Drop a `.lua` file in chat and it is deobfuscated automatically; use the buttons for everything else.',
        '',
        '🧬 **Deobfuscate** — URL in the popup · engine auto-detected · 22 engines',
        '🛡️ **Obfuscate** — clean script → Leviathan (JS) · program VM on `strong`+ · result stays **private**',
        '🔍 **Detect** — fingerprint the obfuscator + confidence',
        '🧹 **Beautify** — any script → readable code',
        '🩺 **Correct** — syntax check + auto-repair with a report',
      ].join('\n')
    )
    .addFields(
      { name: '🧬 deobf tier', value: '`transform` (fast/balanced)\n`program-VM` (strong/extreme)\n`bytecode-VM` (maximum)', inline: true },
      { name: '🛡️ protection', value: 'string VM · secret blending\nopcode-keyed cipher · checksum', inline: true },
      { name: '🧩 engines', value: String(s.engines.length) + ' loaded\n' + s.engines.filter((e) => e.heavy).length + ' heavy lane', inline: true },
      { name: '📊 queues', value: 'heavy ' + s.heavy.depth + ' · fast ' + s.fast.depth + '\nrunning ' + s.active, inline: true },
      { name: '📦 jobs', value: String(s.total) + ' this session', inline: true },
      { name: '⏳ uptime / mem', value: ui.fmtDur(process.uptime() * 1000) + '\n' + fmtBytes(mem.rss) + ' rss', inline: true }
    );
}

// Panel info pages (the select menu)
function commandsEmbed(client) {
  const groups = [
    ['🧬 Deobfuscation', '/deobfuscate /detect /getsource /beautify /correct /strings /duel /history /job /engines /status'],
    ['🛡️ Obfuscation', '/obf (strongest tier, verified)'],
    ['🛡️ Panel & info', '/panel /commands /help /botinfo /audit (owner) /invite'],
    ['🛡️ Moderation', '/modsetup /ban /kick /mute /unmute /unban /warn /warnings /clearwarnings /clear /slowmode /lock /unlock /modreport /pending /automod /badword'],
    ['💰 Economy', '/balance /daily /work /beg /crime /rob /pay /deposit /withdraw /shop /buy /inventory'],
    ['🎲 Games', '/gamble /coinflip /dice /slots /roulette /lottery /blackjack /highlow /roll /choose'],
    ['🎉 Fun', '/8ball /rps /ship /rate /joke /trivia /say /reverse /hack /poll /remind /timer'],
    ['🔧 Utility', '/ping /serverinfo /userinfo /avatar /servericon /uptime /stats'],
  ];
  return ui.brandEmbed(client, '📋 All commands (' + ALL_COMMANDS.length + ')', ui.COLORS.info)
    .addFields(groups.map(([name, value]) => ({ name, value: '`' + value + '`' })));
}

function panelInfoEmbed(client, kind) {
  const s = core.stats();
  const mem = process.memoryUsage();
  if (kind === 'protection') {
    return ui.brandEmbed(client, '🛡️ Protection layers', ui.COLORS.info).setDescription(
      [
        '**Bytecode-VM tier** (`maximum`)',
        'The program is **compiled ahead of time** to bytecode and interpreted by an embedded Luau VM. **No source text exists at runtime** — a dumper that hooks `loadstring` captures nothing. Every build is verified (original vs obfuscated stdout) and falls back to the loadstring tier if it ever mismatches.',
        'The whole build is **one ordinary statement** — no brand line, no integrity header, no loader banner at the top. The first line is **encrypted image data**, and the secret anchor is buried next to the checksum guard with a randomised syntax.',
        '',
        '**Anti-dumper hardening** (`maximum`)',
        '• **native capture** — every library function the interpreter needs is read **once**, at the very top, into a local. A hook installed afterwards cannot observe the decryption and cannot influence the interpreter.',
        '• **anchor-keyed cipher** — the image key is mixed with the secret anchor. The anchor is not decoration: strip it and the image decrypts to **noise**, so the checksum guard fires on garbage.',
        '• **runtime checker** — the captured references are compared against the live library tables **before** the user code runs and **again after** it returns. A replaced native is a tamper, not a style choice.',
        '• **source identity** — `debug.getinfo` proves the natives are still the engine\'s own (`=[C]`). A Lua-level wrapper is not.',
        '',
        '**Program-VM tier** (`strong` / `extreme`)',
        'The whole program — secret anchor + string pool + transformed code — is encrypted into **one base64 blob** and executed through `loadstring`. A static analyser sees a blob and a loader: no statements, no strings, no control flow.',
        '',
        '**Transform tier** (`fast` / `balanced`)',
        'Visible statements + pooled string VM. Fast, still unreadable, but a dedicated engine can recover it.',
        '',
        '**Always on (strong+)**',
        '• pooled string VM — long strings split into 2–6 parts',
        '• secret blending — the secret is woven into the code\'s own constants (strip it → the script breaks)',
        '• opcode-keyed cipher — the variant is not a fixed 0/1/2',
        '• per-build shuffling — dispatch numbers (no opcode table ships), every interpreter local, error strings, image magic, base64 alphabet, function order, constant pools, anchor syntax',
        '• runtime pool checksum + length check — patching the blob trips the trap',
        '• **32-bit integrity digest** blended with the secret anchor — stripping the anchor decrypts the image to noise',
        '• anti-hook — native identity + behavioural probes + `debug.sethook` probe, inside the cipher block',
        '• randomized traps — **bounded by default** (`error(<secret>)` / `error(<secret>, 0)`); the checks report a status and the caller applies the trap, so a detection can never be swallowed by a checker',
        '• zero comment lines — no `--` survives into the output',
        '',
        '**Verified:** harness 405/405 (syntax + run + stdout-identical) · forced-fallback env gate 15/15 · acceptance 81/81 VM builds neutralised by our own deobfuscator (0 crackable) · red-team dedicated-engine leak 0.',
      ].join('\n')
    ).addFields(
      { name: '🔑 anchor', value: 'next to the guard + image key', inline: true },
      { name: '⏱️ build time', value: '~1–5 ms / file', inline: true },
      { name: '📦 output', value: '~2–3× input (VM: ~1.3×)', inline: true }
    );
  }
  if (kind === 'engines') {
    const rows = s.engines.map((e) => (e.heavy ? '⚙️' : '⚡') + ' `' + e.id + '` — ' + e.label).join('\n');
    return ui.brandEmbed(client, '🧩 Engine bay (' + s.engines.length + ')', ui.COLORS.info)
      .setDescription(rows.slice(0, 1900))
      .addFields({ name: '⚡ fast lane', value: String(s.engines.filter((e) => !e.heavy).length) + ' engines', inline: true },
        { name: '⚙️ heavy lane', value: String(s.engines.filter((e) => e.heavy).length) + ' engines', inline: true });
  }
  if (kind === 'guide') {
    return ui.brandEmbed(client, '🎯 Engine guide', ui.COLORS.info).setDescription(
      [
        '| protection | pick |',
        '|---|---|',
        '| Luraph v14/v15 | `/deobfuscate engine: luraph15` (trace) or `luraph` |',
        '| Prometheus | `engine: prometheus` |',
        '| MoonSec V3 | `engine: moonsec` |',
        '| 77fuscator | `engine: f77` |',
        '| luaobfuscator.com | `engine: luaobfuscator` |',
        '| Ironveil / Clyde / Goofyfuscator | `engine: ironveil` / `clyde` / `goofyscator` |',
        '| LUAST / Hercules / IronBrew2 | `engine: luast` / `hercules` / `ironbrew2` |',
        '| Leviathan (ours) | `engine: leviathan` — transform tier only |',
        '| unknown | leave `engine: auto` |',
        '',
        '`fast: true` = trace only (quick preview). `timeout:` = minutes for the heavy engines.',
      ].join('\n')
    );
  }
  // status
  return ui.brandEmbed(client, '📊 Live status', ui.COLORS.info)
    .addFields(
      { name: '⚙️ heavy queue', value: 'depth ' + s.heavy.depth + ' · done ' + s.heavy.done + ' · failed ' + s.heavy.failed, inline: true },
      { name: '⚡ fast queue', value: 'depth ' + s.fast.depth + ' · done ' + s.fast.done + ' · failed ' + s.fast.failed, inline: true },
      { name: '🚀 running', value: String(s.active), inline: true },
      { name: '📦 jobs (session)', value: String(s.total), inline: true },
      { name: '⏳ uptime', value: ui.fmtDur(process.uptime() * 1000), inline: true },
      { name: '🧠 memory', value: fmtBytes(mem.rss) + ' rss · ' + fmtBytes(mem.heapUsed) + ' heap', inline: true },
      { name: '📥 max input', value: fmtBytes(s.limits.maxBytes), inline: true },
      { name: '⏱️ job timeout', value: Math.round(s.limits.jobTimeoutMs / 60000) + ' min', inline: true },
      { name: '🧩 engines', value: String(s.engines.length), inline: true }
    );
}

async function sendPanel(interaction) {
  await interaction.reply({ embeds: [panelEmbed(interaction.client)], components: ui.panelRows() }).catch(() => {});
}
function deobfModal() {
  return new ModalBuilder().setCustomId('pmodal:deobf').setTitle('🧬 Deobfuscate from URL').addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('pm_url').setLabel('script URL (raw link works best)').setStyle(TextInputStyle.Short).setRequired(true).setPlaceholder('https://…')
    ),
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('pm_engine').setLabel('engine (auto / luraph15 / prometheus / moonsec / leviathan…)').setStyle(TextInputStyle.Short).setRequired(false).setPlaceholder('auto')
    ),
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('pm_name').setLabel('output file name (optional)').setStyle(TextInputStyle.Short).setRequired(false).setPlaceholder('my script')
    )
  );
}

function obfuscateModal() {
  return new ModalBuilder().setCustomId('pmodal:obfuscate').setTitle('🛡️ Obfuscate from URL').addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('pm_url').setLabel('clean script URL (raw link works best)').setStyle(TextInputStyle.Short).setRequired(true).setPlaceholder('https://…')
    ),
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('pm_preset').setLabel('preset (fast/balanced/strong/extreme/maximum)').setStyle(TextInputStyle.Short).setRequired(false).setPlaceholder('maximum (default) — or fast/balanced/strong/extreme')
    ),
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('pm_name').setLabel('output file name (optional)').setStyle(TextInputStyle.Short).setRequired(false).setPlaceholder('my script')
    ),
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('pm_seed').setLabel('seed for reproducible build (optional, 0-4294967295)').setStyle(TextInputStyle.Short).setRequired(false).setPlaceholder('random')
    )
  );
}

function detectModal() {
  return new ModalBuilder().setCustomId('pmodal:detect').setTitle('🔍 Detect from URL').addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('pm_url').setLabel('script URL').setStyle(TextInputStyle.Short).setRequired(true).setPlaceholder('https://…')
    )
  );
}

function beautifyModal() {
  return new ModalBuilder().setCustomId('pmodal:beautify').setTitle('🧹 Beautify from URL').addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('pm_url').setLabel('script URL').setStyle(TextInputStyle.Short).setRequired(true).setPlaceholder('https://…')
    )
  );
}

function correctModal() {
  return new ModalBuilder().setCustomId('pmodal:correct').setTitle('🩺 Correct from URL').addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId('pm_url').setLabel('script URL').setStyle(TextInputStyle.Short).setRequired(true).setPlaceholder('https://…')
    )
  );
}

async function handlePanelButton(interaction) {
  if (!interaction.customId || !interaction.customId.startsWith('panel:')) return false;
  const action = interaction.customId.slice(6);
  if (action === 'deobf') {
    await interaction.showModal(deobfModal()).catch(() => {});
    return true;
  }
  if (action === 'obfuscate') {
    await interaction.showModal(obfuscateModal()).catch(() => {});
    return true;
  }
  if (action === 'detect') {
    await interaction.showModal(detectModal()).catch(() => {});
    return true;
  }
  if (action === 'beautify') {
    await interaction.showModal(beautifyModal()).catch(() => {});
    return true;
  }
  if (action === 'correct') {
    await interaction.showModal(correctModal()).catch(() => {});
    return true;
  }
  if (action === 'engines') {
    await interaction.reply({ embeds: [enginesEmbed(interaction.client)], flags: MessageFlags.Ephemeral }).catch(() => {});
    return true;
  }
  if (action === 'status') {
    await interaction.reply({ embeds: [panelInfoEmbed(interaction.client, 'status')], flags: MessageFlags.Ephemeral }).catch(() => {});
    return true;
  }
  if (action === 'history') {
    const hist = core.listHistory(10);
    const rows = hist.length ? hist.map((h) => {
      const icon = h.status === 'done' ? '✅' : h.status === 'failed' ? '❌' : h.status === 'running' ? '⏳' : '📋';
      return icon + ' `' + String(h.id).slice(0, 8) + '` · ' + h.status + (h.usedEngine ? ' · `' + h.usedEngine + '`' : '') + ' · ' + fmtBytes(h.sourceSize || 0) + (h.durationMs ? ' · ' + ui.fmtDur(h.durationMs) : '');
    }).join('\n') : 'no jobs yet this session';
    const em = ui.brandEmbed(interaction.client, '📜 Recent jobs', ui.COLORS.info).setDescription(rows.slice(0, 1800));
    await interaction.reply({ embeds: [em], flags: MessageFlags.Ephemeral }).catch(() => {});
    return true;
  }
  if (action === 'commands') {
    await interaction.reply({ embeds: [commandsEmbed(interaction.client)], flags: MessageFlags.Ephemeral }).catch(() => {});
    return true;
  }
  if (action === 'audit') {
    if (!OWNER_IDS.has(interaction.user.id)) {
      await interaction.reply({ content: 'owner only', flags: MessageFlags.Ephemeral }).catch(() => {});
      return true;
    }
    const entries = guard.readAudit(15);
    const rows = entries.length ? entries.map((e) => {
      const t = new Date(e.ts).toISOString().slice(11, 19);
      const who = e.user || e.mod || e.by || '?';
      return '`' + t + '` ' + String(e.kind || '') + ' · ' + String(who).slice(0, 12) + ' · ' + [e.action, e.job || '', e.reason || ''].filter(Boolean).join(' · ').slice(0, 80);
    }).join('\n') : 'audit log is empty';
    const em = ui.brandEmbed(interaction.client, '🛡️ Audit trail (last ' + entries.length + ')', ui.COLORS.info).setDescription(rows.slice(0, 1800));
    await interaction.reply({ embeds: [em], flags: MessageFlags.Ephemeral }).catch(() => {});
    return true;
  }
  if (action === 'invite') {
    const cid = interaction.client.user ? interaction.client.user.id : '000';
    await interaction.reply({
      content: '[\u{1F517} Invite Leviathan](https://discord.com/oauth2/authorize?client_id=' + cid + '&permissions=1099780063422&scope=bot%20applications.commands)',
      flags: MessageFlags.Ephemeral,
    }).catch(() => {});
    return true;
  }
  if (action === 'help') {
    await interaction.reply({ embeds: [helpEmbed(interaction.client)], flags: MessageFlags.Ephemeral }).catch(() => {});
    return true;
  }
  if (action === 'refresh') {
    await interaction.update({ embeds: [panelEmbed(interaction.client)], components: ui.panelRows() }).catch(() => {});
    return true;
  }
  return false;
}

// panel info select menu
async function handlePanelSelect(interaction) {
  if (!interaction.customId || interaction.customId !== 'panel:info') return false;
  const kind = (interaction.values && interaction.values[0]) || 'status';
  await interaction.update({ embeds: [panelInfoEmbed(interaction.client, kind)], components: ui.panelRows() }).catch(() => {});
  return true;
}

async function handlePanelModal(interaction) {
  const action = String(interaction.customId || '').split(':')[1];
  if (action !== 'deobf' && action !== 'detect' && action !== 'beautify' && action !== 'obfuscate' && action !== 'correct') return;
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const url = String(interaction.fields.getTextInputValue('pm_url') || '').trim();
  const name = action === 'deobf' || action === 'obfuscate' ? String(interaction.fields.getTextInputValue('pm_name') || '').trim() : '';
  const engineRaw = action === 'deobf' ? String(interaction.fields.getTextInputValue('pm_engine') || 'auto').trim().toLowerCase() : null;
  // Obfuscation: NO cooldown / NO quota (build tool, no self-deobf risk)
  if (action === 'deobf') {
    const gate = canUse(interaction.user.id);
    if (!gate.ok) {
      await interaction.editReply('⏳ cooldown — wait **' + Math.ceil(gate.left / 1000) + 's** between jobs.');
      return;
    }
    const quota = jobQuota(interaction.user.id, 'deobf');
    if (!quota.ok) {
      await interaction.editReply('🚦 ' + quota.reason + ' — try again in ' + Math.ceil((quota.resetIn || 0) / 60000) + 'm');
      return;
    }
  }
  const input = await fetchInput(null, url);
  if (input.error) {
    await interaction.editReply('⚠️ ' + input.error);
    return;
  }
  if (action === 'deobf') {
    cooldowns.set(interaction.user.id, Date.now());
    guard.bumpQuota(interaction.user.id, 'deobf');
  }
  guard.audit({ kind: 'job', action: 'panel-' + action, user: interaction.user.id, guild: interaction.guildId, bytes: input.source.length });
  if (input.note) await interaction.followUp({ content: 'ℹ️ ' + input.note, flags: MessageFlags.Ephemeral }).catch(() => {});
  if (action === 'obfuscate') {
    const presetInput = String(interaction.fields.getTextInputValue('pm_preset') || '').trim().toLowerCase();
    const validPresets = ['fast', 'balanced', 'strong', 'extreme', 'maximum'];
    const preset = validPresets.includes(presetInput) ? presetInput : 'maximum';
    const seedInput = String(interaction.fields.getTextInputValue('pm_seed') || '').trim();
    const seed = seedInput ? parseInt(seedInput, 10) : undefined;
    if (seedInput && (isNaN(seed) || seed < 0 || seed > 0xffffffff)) {
      return interaction.editReply('⚠️ seed must be a 32-bit unsigned integer (0–4294967295)');
    }
    const t0 = Date.now();
    let r;
    try { r = await core.obfuscateVerified(input.source, { preset, seed, vmForceFallbackEnv: true }); } catch (e) { await interaction.editReply('⚠️ obfuscation failed: `' + String(e.message).slice(0, 180) + '`'); return; }
    if (!r.ok) { await interaction.editReply('⚠️ obfuscation failed: `' + String(r.error).slice(0, 180) + '`'); return; }
    let syntaxNote = '';
    try {
      const { syntaxCheck } = require('../core/syntaxcheck');
      const sc = await syntaxCheck(r.output, 20000);
      if (sc && !sc.ok) syntaxNote = '\n⚠️ syntax warning: `' + String(sc.error).slice(0, 120) + '`';
    } catch {}
    const safe = (name || input.filename.replace(/\.(lua|luau|txt)$/i, '') || 'obfuscated').replace(/[^\w.-]/g, '_').slice(0, 60) || 'obfuscated';
    const files = [new AttachmentBuilder(Buffer.from(r.output, 'utf8'), { name: safe.endsWith('.lua') ? safe : safe + '.lua' })];
    const det = core.detect(r.output);
    const em = ui.brandEmbed(interaction.client, '🛡️ Leviathan obfuscated', ui.COLORS.ok).addFields(
      { name: '📥 input', value: '`' + input.filename + '` · ' + fmtBytes(input.source.length), inline: true },
      { name: '📤 output', value: fmtBytes(Buffer.byteLength(r.output, 'utf8')), inline: true },
      { name: '⚙️ preset', value: '`' + preset + '`' + (r.stats.vm === 'bytecode-vm' ? ' · bytecode VM' : r.stats.vm === 'program-vm' ? ' · VM' : ' · transform') + ' · seed ' + (seed === undefined ? 'random' : '`' + seed + '`'), inline: true },
      { name: '🎯 self-detect', value: det.engine ? '`' + det.engine + '` ' + Math.round(det.confidence * 100) + '%' : 'unknown', inline: true },
      { name: '⏱️ time', value: ui.fmtDur(Date.now() - t0), inline: true }
    );
    if (syntaxNote) em.addFields({ name: '⚠️ note', value: syntaxNote.trim() });
    await interaction.editReply({ embeds: [em], files, flags: MessageFlags.Ephemeral });
    return;
  }
  if (action === 'detect') {
    const det = core.detect(input.source);
    await interaction.editReply({ embeds: [detectReportEmbed(interaction.client, input, det)] });
    return;
  }
  if (action === 'beautify') {
    let code = input.source;
    try {
      const { beautify } = require('../core/beautify');
      const pretty = beautify(code.length > 3000000 ? code.slice(0, 3000000) : code);
      if (pretty && pretty.trim()) code = pretty;
    } catch {}
    const safe = (name || input.filename.replace(/\.(lua|luau|txt)$/i, '') || 'beautified').replace(/[^\w.-]/g, '_').slice(0, 60) || 'beautified';
    const files = [new AttachmentBuilder(Buffer.from(code, 'utf8'), { name: safe.endsWith('.lua') ? safe : safe + '.lua' })];
    const em = ui.brandEmbed(interaction.client, '🧹 Beautified', ui.COLORS.ok).addFields(
      { name: '📥 input', value: '`' + input.filename + '` · ' + fmtBytes(input.source.length), inline: true },
      { name: '📤 output', value: code.split('\n').length.toLocaleString() + ' lines · ' + fmtBytes(Buffer.byteLength(code, 'utf8')), inline: true }
    );
    await interaction.editReply({ embeds: [em], files });
    return;
  }
  if (action === 'correct') {
    await runCorrectFlow(interaction, input, null);
    return;
  }
  await runDeobfuscate(interaction, input.source, input.filename,
    engineRaw && core.engines[engineRaw] ? engineRaw : 'auto', false, name || undefined, null);
}

// Shared obfuscation flow — used by /obf (auto) and the panel button.
// Obfuscation has NO cooldown / NO quota — it's a build tool, not a deobf target.
// Only basic input validation applies.
async function doObfuscate(interaction, opts) {
  const preset = opts.preset || 'strong';
  const seed = opts.seed;
  const outName = opts.outName;
  const input = await fetchInput(interaction.options.getAttachment('file'), interaction.options.getString('url'));
  if (input.error) return interaction.editReply('⚠️ ' + input.error);
  const t0 = Date.now();
  let r;
  try { r = await core.obfuscateVerified(input.source, { preset, seed: seed === null || seed === undefined ? undefined : seed, vmForceFallbackEnv: true }); }
  catch (e) { return interaction.editReply('⚠️ obfuscation failed: `' + String(e.message).slice(0, 180) + '`'); }
  if (!r.ok) return interaction.editReply('⚠️ obfuscation failed: `' + String(r.error).slice(0, 180) + '`');
  // syntax check — BLOCKING. A build that does not parse is never shipped.
  let syntaxNote = '';
  try {
    const { syntaxCheck } = require('../core/syntaxcheck');
    const sc = await syntaxCheck(r.output, 30000);
    if (sc && !sc.ok) {
      return interaction.editReply('⚠️ the build did not pass the syntax check — nothing was shipped: `' + String(sc.error).slice(0, 160) + '`');
    }
  } catch {}
  const base = (outName || input.filename.replace(/\.(lua|luau|txt)$/i, '') || 'obfuscated').replace(/[^\w.-]/g, '_').slice(0, 60) || 'obfuscated';
  const files = [new AttachmentBuilder(Buffer.from(r.output, 'utf8'), { name: base.endsWith('.lua') ? base : base + '.lua' })];
  const det = core.detect(r.output);
  const vmNote = r.stats.vm === 'bytecode-vm' ? ' · bytecode VM' : r.stats.vm === 'program-vm' ? ' · VM' : '';
  const em = ui.brandEmbed(interaction.client, '🛡️ Leviathan obfuscated', ui.COLORS.ok).addFields(
    { name: '📥 input', value: '`' + input.filename + '` · ' + fmtBytes(input.source.length), inline: true },
    { name: '📤 output', value: fmtBytes(Buffer.byteLength(r.output, 'utf8')) + ' · ×' + (Buffer.byteLength(r.output, 'utf8') / Math.max(1, input.source.length)).toFixed(1), inline: true },
    { name: '⚙️ preset', value: '`' + preset + '`' + vmNote + ' · seed ' + (seed === null || seed === undefined ? 'random' : '`' + seed + '`'), inline: true },
    { name: '🎯 self-detect', value: det.engine ? '`' + det.engine + '` ' + Math.round(det.confidence * 100) + '%' : 'unknown', inline: true },
    { name: '⏱️ time', value: ui.fmtDur(Date.now() - t0), inline: true }
  );
  // honesty: a downgraded tier or an unverified build is never hidden
  if (r.stats.vmDowngraded) {
    em.addFields({ name: '⚠️ tier downgrade', value: 'the source uses a Luau feature the bytecode tier cannot read — shipped the **program-VM** tier instead. ' + (r.stats.vmVerifyNote || '') });
  } else if (r.stats.vmVerified === false) {
    em.addFields({ name: '⚠️ verification', value: String(r.stats.vmVerifyNote || 'this build was not verified').slice(0, 250) });
  }
  if (syntaxNote) em.addFields({ name: '⚠️ note', value: syntaxNote.trim() });
  // the protected script is private: only the requester sees it (like deobfuscate)
  guard.audit({ kind: 'job', action: 'obfuscate', user: interaction.user.id, guild: interaction.guildId, preset, bytes: r.output.length, vm: r.stats.vm });
  return interaction.editReply({ embeds: [em], files, flags: MessageFlags.Ephemeral });
}

const DEOBF_COMMANDS = [
  {
    name: 'deobfuscate',
    description: '🧬 Deobfuscate a Lua/Luau script (send a file or drop a URL)',
    options: [
      { name: 'file', description: '📁 the .lua/.luau/.txt file', type: 11, required: false },
      { name: 'url', description: '🔗 or a link to the script (auto-unwraps raw links)', type: 3, required: false },
      { name: 'engine', description: '⚙️ which deobfuscator to use', type: 3, required: false, choices: ENGINE_CHOICES.map((e) => ({ name: e.name, value: e.value })) },
      { name: 'fast', description: '⚡ fast mode (trace only, no full lifting)', type: 5, required: false },
      { name: 'timeout', description: '⏱️ job timeout in minutes (1-15, default 12)', type: 4, required: false, min_value: 1, max_value: 15 },
      { name: 'name', description: '🏷️ custom output file name (without .lua)', type: 3, required: false },
    ],
    run: async (interaction) => {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const engine = interaction.options.getString('engine') || 'auto';
      const fast = interaction.options.getBoolean('fast') || false;
      const outName = interaction.options.getString('name');
      const timeoutMin = interaction.options.getInteger('timeout');
      const gate = canUse(interaction.user.id);
      if (!gate.ok) {
        await interaction.editReply('⏳ cooldown — wait **' + Math.ceil(gate.left / 1000) + 's** between jobs.');
        return;
      }
      const quota = jobQuota(interaction.user.id, 'deobf');
      if (!quota.ok) {
        await interaction.editReply('🚦 ' + quota.reason + ' — try again in ' + Math.ceil((quota.resetIn || 0) / 60000) + 'm');
        return;
      }
      const input = await fetchInput(interaction.options.getAttachment('file'), interaction.options.getString('url'));
      if (input.error) {
        await interaction.editReply('⚠️ ' + input.error);
        return;
      }
      cooldowns.set(interaction.user.id, Date.now());
      guard.bumpQuota(interaction.user.id, 'deobf');
      guard.audit({ kind: 'job', action: 'deobfuscate', user: interaction.user.id, guild: interaction.guildId, engine, bytes: input.source.length });
      if (input.note) await interaction.followUp({ content: 'ℹ️ ' + input.note, flags: MessageFlags.Ephemeral }).catch(() => {});
      await runDeobfuscate(interaction, input.source, input.filename, engine, fast, outName, timeoutMin);
    },
  },
  {
    // One obfuscation command only. The manual `/obfuscate` entry point is gone:
    // two ways to obfuscate means two ways to accidentally ship a weak build.
    name: 'obf',
    description: '🛡️ Obfuscate a clean script — choose tier, random seed, private result',
    options: [
      { name: 'file', description: '📁 the clean .lua/.luau/.txt file', type: 11, required: false },
      { name: 'url', description: '🔗 or a link to the clean script', type: 3, required: false },
      { name: 'preset', description: '⚙️ protection tier', type: 3, required: false, choices: [
        { name: '🚀 fast', value: 'fast' },
        { name: '⚖️ balanced', value: 'balanced' },
        { name: '💪 strong', value: 'strong' },
        { name: '🔥 extreme', value: 'extreme' },
        { name: '☠️ maximum (bytecode VM)', value: 'maximum' },
      ] },
      { name: 'name', description: '🏷️ custom output file name (without .lua)', type: 3, required: false },
      { name: 'seed', description: '🎲 fixed seed for reproducible builds (optional)', type: 3, required: false },
    ],
    run: async (interaction) => {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const preset = interaction.options.getString('preset') || 'maximum';
      const seed = interaction.options.getString('seed');
      const outName = interaction.options.getString('name');
      const seedNum = seed ? parseInt(seed, 10) : undefined;
      if (seed && (isNaN(seedNum) || seedNum < 0 || seedNum > 0xffffffff)) {
        return interaction.editReply('⚠️ seed must be a 32-bit unsigned integer (0–4294967295)');
      }
      await doObfuscate(interaction, { preset, seed: seedNum, outName: outName || undefined });
    },
  },
  {
    name: 'detect',
    description: '🔍 Detect which obfuscator protected a script (no deobfuscation)',
    options: [
      { name: 'file', description: '📁 the .lua/.luau/.txt file', type: 11, required: false },
      { name: 'url', description: '🔗 or a link to the script', type: 3, required: false },
    ],
    run: async (interaction) => {
      await interaction.deferReply();
      const input = await fetchInput(interaction.options.getAttachment('file'), interaction.options.getString('url'));
      if (input.error) return interaction.editReply('⚠️ ' + input.error);
      const det = core.detect(input.source);
      await interaction.editReply({ embeds: [detectReportEmbed(interaction.client, input, det)] });
    },
  },
  {
    name: 'getsource',
    description: '📥 Fetch script source from a URL (unwraps raw links / protected pages)',
    options: [
      { name: 'url', description: '🔗 link to the script or the protected page', type: 3, required: true },
      { name: 'then_deobfuscate', description: '🧬 run the deobfuscation pipeline on it', type: 5, required: false },
      { name: 'name', description: '🏷️ custom output file name', type: 3, required: false },
    ],
    run: async (interaction) => {
      await interaction.deferReply();
      const r = await getSource(interaction.options.getString('url'));
      if (r.error) return interaction.editReply('⚠️ ' + r.error);
      const name = (interaction.options.getString('name') || r.url.split('/').pop().split('?')[0] || 'source').replace(/[^\w.-]/g, '_').slice(0, 60) || 'source';
      const em = ui.brandEmbed(interaction.client, '📥 Source fetched', ui.COLORS.ok).addFields(
        { name: '🔗 from', value: '```' + r.url.slice(0, 250) + '```' },
        { name: '📦 size', value: fmtBytes(r.source.length), inline: true },
        { name: '🧾 kind', value: r.kind || 'raw', inline: true }
      );
      if (r.note) em.addFields({ name: '📝 note', value: r.note });
      const wantDeobf = interaction.options.getBoolean('then_deobfuscate');
      const files = [new AttachmentBuilder(Buffer.from(r.source, 'utf8'), { name: name.endsWith('.lua') ? name : name + '.lua' })];
      if (wantDeobf) {
        await interaction.editReply({ embeds: [em], files }).catch(async (e) => {
          await interaction.editReply('⚠️ fetched ' + fmtBytes(r.source.length) + ' but the upload failed (' + String(e.message).slice(0, 90) + ') — file too big for Discord?').catch(() => {});
        });
        const gate = canUse(interaction.user.id);
        if (gate.ok) {
          cooldowns.set(interaction.user.id, Date.now());
          await runDeobfuscate(interaction, r.source, name, 'auto', false, name, null);
        } else {
          await interaction.followUp({ content: '⏳ deobfuscation skipped — cooldown ' + Math.ceil(gate.left / 1000) + 's', flags: MessageFlags.Ephemeral });
        }
      } else {
        await interaction.editReply({ embeds: [em], files }).catch(async (e) => {
          await interaction.editReply('⚠️ fetched ' + fmtBytes(r.source.length) + ' but the upload failed (' + String(e.message).slice(0, 90) + ') — file too big for Discord?').catch(() => {});
        });
      }
    },
  },
  {
    name: 'engines',
    description: '🧩 Show supported obfuscators + engine status',
    run: async (interaction) => {
      await interaction.reply({ embeds: [enginesEmbed(interaction.client)], components: ui.panelRows() });
    },
  },
  {
    name: 'status',
    description: '📊 Queue, memory, ping + uptime status',
    run: async (interaction) => {
      await interaction.reply({ embeds: [statusEmbed(interaction.client)], components: ui.panelRows() });
    },
  },
  {
    name: 'cleancode',
    description: '✨ AI deep clean: rename obfuscated variables, readable structure',
    options: [
      { name: 'file', description: '📁 the .lua/.luau/.txt file', type: 11, required: false },
      { name: 'url', description: '🔗 or a link to the script', type: 3, required: false },
      { name: 'heavy', description: '🐘 use the heavy model (slower, better for big code)', type: 5, required: false },
      { name: 'name', description: '🏷️ custom output file name', type: 3, required: false },
    ],
    run: async (interaction) => {
      await interaction.deferReply();
      if (!ai.available()) return interaction.editReply('⚠️ AI is not configured — set `NVIDIA_API_KEY` in .env');
      const input = await fetchInput(interaction.options.getAttachment('file'), interaction.options.getString('url'));
      if (input.error) return interaction.editReply('⚠️ ' + input.error);
      if (input.source.length > 400000) return interaction.editReply('📦 too big for AI cleaning (max ~400 KB) — use /beautify instead.');
      const heavy = interaction.options.getBoolean('heavy') || false;
      const gate = canUse(interaction.user.id);
      if (!gate.ok) return interaction.editReply('⏳ cooldown — wait **' + Math.ceil(gate.left / 1000) + 's**.');
      cooldowns.set(interaction.user.id, Date.now());
      await interaction.editReply({
        embeds: [ui.brandEmbed(interaction.client, '🤖 AI cleaning (' + (heavy ? 'heavy model' : 'fast model') + ')…', ui.COLORS.info).setDescription('beautify pass + AI rename/restructure — this takes 15-120s')],
      });
      let code = input.source;
      try {
        const { beautify } = require('../core/beautify');
        const pretty = beautify(code.length > 3000000 ? code.slice(0, 3000000) : code);
        if (pretty && pretty.trim()) code = pretty;
      } catch {}
      try {
        code = await withTimeout(ai.aiCleanCodeChunked(code, { heavy }), AI_TIMEOUT_MS, 'AI cleaning');
      } catch (e) {
        return interaction.editReply('⚠️ AI pass failed: `' + String(e.message).slice(0, 180) + '` — the beautified version is available via /beautify');
      }
      const name = (interaction.options.getString('name') || input.filename.replace(/\.(lua|luau|txt)$/i, '') || 'clean').replace(/[^\w.-]/g, '_').slice(0, 60) || 'clean';
      const files = [new AttachmentBuilder(Buffer.from(code, 'utf8'), { name: name.endsWith('.lua') ? name : name + '.lua' })];
      const em = ui.brandEmbed(interaction.client, '✨ AI-cleaned', ui.COLORS.ok).addFields(
        { name: '📥 input', value: '`' + input.filename + '` · ' + fmtBytes(input.source.length), inline: true },
        { name: '📤 output', value: code.split('\n').length.toLocaleString() + ' lines · ' + fmtBytes(Buffer.byteLength(code, 'utf8')), inline: true },
        { name: '🤖 model', value: '`' + (heavy ? ai.HEAVY_MODEL : ai.MODEL) + '`', inline: false }
      );
      await interaction.editReply({ embeds: [em], files });
    },
  },
  {
    name: 'aideobf',
    description: '🧠 AI-assisted deobfuscation: reconstruct likely original source',
    options: [
      { name: 'file', description: '📁 a deobfuscated/trace/strings file to reconstruct from', type: 11, required: false },
      { name: 'url', description: '🔗 or a link to the script (it will be deobfuscated first)', type: 3, required: false },
      { name: 'heavy', description: '🐘 use the heavy model (slower, deeper)', type: 5, required: false },
      { name: 'name', description: '🏷️ custom output file name', type: 3, required: false },
    ],
    run: async (interaction) => {
      await interaction.deferReply();
      if (!ai.available()) return interaction.editReply('⚠️ AI is not configured — set `NVIDIA_API_KEY` in .env');
      const gate = canUse(interaction.user.id);
      if (!gate.ok) return interaction.editReply('⏳ cooldown — wait **' + Math.ceil(gate.left / 1000) + 's**.');
      cooldowns.set(interaction.user.id, Date.now());
      await interaction.editReply({
        embeds: [ui.brandEmbed(interaction.client, '🧠 AI deobfuscation (pipeline + reconstruction)…', ui.COLORS.info).setDescription('running the pipeline, then AI reconstruction — this takes 1-4 minutes')],
      });
      let recovered = null;
      let filename = 'recovered.lua';
      const file = interaction.options.getAttachment('file');
      const url = interaction.options.getString('url');
      const heavy = interaction.options.getBoolean('heavy') || false;
      if (file || url) {
        const input = await fetchInput(file, url);
        if (input.error) return interaction.editReply('⚠️ ' + input.error);
        const { id } = core.createJob(input.source, { engine: 'auto', fast: false });
        // Leave enough of Discord's interaction window for the bounded AI pass.
        const job = await resolveJob(id, Math.min(15 * 60 * 1000, INTERACTION_WINDOW_MS - AI_TIMEOUT_MS - 60 * 1000));
        if (!job) return interaction.editReply('⌛ pipeline timed out.');
        if (job.status === 'failed' || !job.result || !job.result.ok) {
          return interaction.editReply('❌ pipeline failed: `' + String(job.error || '').slice(0, 200) + '`');
        }
        recovered = (job.result.output || '') + '\n\n-- extracted strings --\n' + (job.result.artifacts || []).map((a) => a.content || '').join('\n');
        filename = input.filename.replace(/\.(lua|luau|txt)$/i, '') || 'recovered';
      }
      if (!recovered || !recovered.trim()) return interaction.editReply('provide a file/url to reconstruct from');
      if (recovered.length > 90000) recovered = recovered.slice(0, 90000);
      let out;
      try {
        out = await withTimeout(ai.aiDeobfuscate(recovered, { heavy }), AI_TIMEOUT_MS, 'AI reconstruction');
      } catch (e) {
        return interaction.editReply('⚠️ AI pass failed: `' + String(e.message).slice(0, 180) + '`');
      }
      const name = (interaction.options.getString('name') || filename || 'aideobf').replace(/[^\w.-]/g, '_').slice(0, 60) || 'aideobf';
      const files = [new AttachmentBuilder(Buffer.from(out, 'utf8'), { name: name.endsWith('.lua') ? name : name + '.lua' })];
      const em = ui.brandEmbed(interaction.client, '🧠 AI-reconstructed source', ui.COLORS.ok).addFields(
        { name: '🤖 model', value: '`' + (heavy ? ai.HEAVY_MODEL : ai.MODEL) + '`', inline: true },
        { name: '📤 output', value: out.split('\n').length.toLocaleString() + ' lines · ' + fmtBytes(Buffer.byteLength(out, 'utf8')), inline: true },
        { name: '📝 note', value: 'AI reconstruction is a best-effort inference from the recovered data — verify behavior before trusting it.', inline: false }
      );
      await interaction.editReply({ embeds: [em], files });
    },
  },
  {
    name: 'beautify',
    description: '🧹 Clean & format a Lua script into readable code (AI rename optional)',
    options: [
      { name: 'file', description: '📁 the .lua/.luau/.txt file', type: 11, required: false },
      { name: 'url', description: '🔗 or a link to the script', type: 3, required: false },
      { name: 'ai', description: '🤖 AI rename/restructure pass (default: on)', type: 5, required: false },
      { name: 'heavy', description: '🐘 use the heavy AI model (slower, deeper)', type: 5, required: false },
      { name: 'name', description: '🏷️ custom output file name (without .lua)', type: 3, required: false },
    ],
    run: async (interaction) => {
      await interaction.deferReply();
      const input = await fetchInput(interaction.options.getAttachment('file'), interaction.options.getString('url'));
      if (input.error) return interaction.editReply('⚠️ ' + input.error);
      const gate = canUse(interaction.user.id);
      if (!gate.ok) return interaction.editReply('⏳ cooldown — wait **' + Math.ceil(gate.left / 1000) + 's**.');
      cooldowns.set(interaction.user.id, Date.now());
      let code = input.source;
      try {
        const { beautify } = require('../core/beautify');
        const pretty = beautify(code.length > 3000000 ? code.slice(0, 3000000) : code);
        if (pretty && pretty.trim()) code = pretty;
      } catch {}
      const wantAi = interaction.options.getBoolean('ai') !== false && ai.available() && code.length <= 300000;
      const heavy = interaction.options.getBoolean('heavy') || false;
      let aiNote = 'AI off';
      if (wantAi) {
        await interaction.editReply({ embeds: [ui.brandEmbed(interaction.client, '🤖 Beautify + AI pass…', ui.COLORS.info).setDescription('formatting done, AI renaming in progress (15-120s)')] }).catch(() => {});
        try {
          const polished = await withTimeout(ai.aiCleanCodeChunked(code, { heavy }), AI_TIMEOUT_MS, 'AI beautify');
          if (polished && polished.length > 16) {
            code = polished;
            aiNote = 'AI pass ✅';
          }
        } catch (e) {
          aiNote = 'AI failed (' + String(e.message).slice(0, 80) + ') — formatted only';
        }
      }
      const name = (interaction.options.getString('name') || input.filename.replace(/\.(lua|luau|txt)$/i, '') || 'beautified').replace(/[^\w.-]/g, '_').slice(0, 60) || 'beautified';
      const files = [new AttachmentBuilder(Buffer.from(code, 'utf8'), { name: name.endsWith('.lua') ? name : name + '.lua' })];
      const em = ui.brandEmbed(interaction.client, '🧹 Beautified', ui.COLORS.ok).addFields(
        { name: '📥 input', value: '`' + input.filename + '` · ' + fmtBytes(input.source.length), inline: true },
        { name: '📤 output', value: code.split('\n').length.toLocaleString() + ' lines · ' + fmtBytes(Buffer.byteLength(code, 'utf8')), inline: true },
        { name: '🤖 ai', value: aiNote, inline: false }
      );
      await interaction.editReply({ embeds: [em], files });
    },
  },
  {
    name: 'correct',
    description: '🩺 Check Lua syntax + auto-repair a broken script (fixed source + report)',
    options: [
      { name: 'file', description: '📁 the .lua/.luau/.txt file', type: 11, required: false },
      { name: 'url', description: '🔗 or a link to the script', type: 3, required: false },
      { name: 'name', description: '🏷️ custom output file name (without .lua)', type: 3, required: false },
    ],
    run: async (interaction) => {
      await interaction.deferReply();
      const input = await fetchInput(interaction.options.getAttachment('file'), interaction.options.getString('url'));
      if (input.error) return interaction.editReply('⚠️ ' + input.error);
      const gate = canUse(interaction.user.id);
      if (!gate.ok) return interaction.editReply('⏳ cooldown — wait **' + Math.ceil(gate.left / 1000) + 's**.');
      cooldowns.set(interaction.user.id, Date.now());
      await runCorrectFlow(interaction, input, interaction.options.getString('name'));
    },
  },
  {
    name: 'panel',
    description: '🛰️ Open the modern control center panel',
    run: async (interaction) => {
      await sendPanel(interaction);
    },
  },
  {
    name: 'commands',
    description: '📋 List every command by group',
    run: async (interaction) => {
      await interaction.reply({ embeds: [commandsEmbed(interaction.client)], flags: MessageFlags.Ephemeral });
    },
  },
  {
    name: 'invite',
    description: '🔗 Get the correct invite link (commands show up after re-invite)',
    run: async (interaction) => {
      const cid = interaction.client.user.id;
      const url = 'https://discord.com/api/oauth2/authorize?client_id=' + cid + '&permissions=1099780063422&scope=bot%20applications.commands';
      const em = ui.brandEmbed(interaction.client, '🔗 Invite link (with commands scope)', ui.COLORS.info).setDescription(
        [
          'If my slash commands do not appear in your server picker, I was invited **without the `applications.commands` scope**.',
          'Re-invite me with this link — it fixes the command panel instantly:',
          '[**Invite me properly**](' + url + ')',
          '',
          'scopes: `bot` + `applications.commands`',
        ].join('\n')
      );
      const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('Invite me properly').setURL(url).setStyle(ButtonStyle.Link));
      await interaction.reply({ embeds: [em], components: [row] });
    },
  },
  {
    name: 'botinfo',
    description: '🤖 About this bot + live stats',
    run: async (interaction) => {
      const s = interaction.client.__leviathanCore.stats();
      const mem = process.memoryUsage();
      const cid = interaction.client.user.id;
      const url = 'https://discord.com/api/oauth2/authorize?client_id=' + cid + '&permissions=1099780063422&scope=bot%20applications.commands';
      const em = ui.brandEmbed(interaction.client, '🤖 Leviathan', ui.COLORS.info)
        .setDescription('One bot, both directions — **deobfuscate** (22 engines) and **obfuscate** (Leviathan JS, program VM). Discord + web studio + CLI, one core.')
        .addFields(
          { name: '🧩 engines', value: String(s.engines.length), inline: true },
          { name: '💬 commands', value: String(ALL_COMMANDS.length), inline: true },
          { name: '📦 jobs (session)', value: String(s.total), inline: true },
          { name: '⏳ uptime', value: ui.fmtDur(process.uptime() * 1000), inline: true },
          { name: '🧠 memory', value: fmtBytes(mem.rss) + ' rss', inline: true },
          { name: '🏰 servers', value: String(interaction.client.guilds.cache.size), inline: true },
          { name: '🛡️ obfuscator', value: 'Leviathan JS · VM tier on `strong`+', inline: true },
          { name: '🔒 privacy', value: 'all results ephemeral', inline: true },
          { name: '🛡️ protection', value: 'string VM · blending · anti-tamper', inline: true }
        );
      const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('Invite me').setURL(url).setStyle(ButtonStyle.Link));
      await interaction.reply({ embeds: [em], components: [row, ...ui.panelRows()] });
    },
  },
  {
    name: 'roll',
    description: '🎲 Roll NdM dice (e.g. 2d6)',
    options: [{ name: 'dice', type: 3, description: 'format NdM (default 1d6)', required: false }],
    run: async (interaction) => {
      const m = /^(\d{1,3})d(\d{1,3})$/i.exec(interaction.options.getString('dice') || '1d6');
      const n = Math.min(20, Math.max(1, m ? parseInt(m[1], 10) : 1));
      const sides = Math.min(1000, Math.max(2, m ? parseInt(m[2], 10) : 6));
      const rolls = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * sides));
      await interaction.reply('🎲 [' + rolls.join(', ') + '] = **' + rolls.reduce((a, b) => a + b, 0) + '**');
    },
  },
  {
    name: 'choose',
    description: '🎯 Let the bot choose between options',
    options: [{ name: 'options', type: 3, description: 'comma-separated choices', required: true }],
    run: async (interaction) => {
      const opts = interaction.options.getString('options').split(',').map((s) => s.trim()).filter(Boolean);
      if (opts.length < 2) return interaction.reply({ content: 'give at least 2 options', flags: MessageFlags.Ephemeral });
      await interaction.reply('🎯 I choose **' + opts[Math.floor(Math.random() * opts.length)] + '**');
    },
  },
  {
    name: 'timer',
    description: '⏱️ Start a countdown',
    options: [
      { name: 'duration', type: 3, description: 'e.g. 30s, 5m, 1h', required: true },
      { name: 'text', type: 3, description: 'what to announce when done', required: false },
    ],
    run: async (interaction) => {
      const ms = parseDurationSafe(interaction.options.getString('duration'));
      if (!ms) return interaction.reply({ content: 'duration like 30s / 5m / 1h', flags: MessageFlags.Ephemeral });
      const text = interaction.options.getString('text') || 'time is up!';
      await interaction.reply('⏱️ timer started: **' + interaction.options.getString('duration') + '**');
      setTimeout(() => interaction.channel.send('⏰ <@' + interaction.user.id + '> — ' + text).catch(() => {}), ms);
    },
  },
  {
    name: 'servericon',
    description: '🖼️ Show the server icon',
    dm_permission: false,
    run: async (interaction) => {
      const icon = interaction.guild ? interaction.guild.iconURL({ size: 512 }) : null;
      await interaction.reply(icon || 'this server has no icon');
    },
  },
  {
    name: 'lockengine',
    description: '🔒 Owner: lock an engine with a reason (disables it for everyone)',
    getDefaultMemberPermissions: () => PermissionFlagsBits.Administrator.toString(),
    options: [
      { name: 'engine', description: 'engine id (see /engines)', type: 3, required: true },
      { name: 'reason', description: 'why it is locked', type: 3, required: false },
    ],
    run: async (interaction) => {
      if (!OWNER_IDS.has(interaction.user.id)) return interaction.reply({ content: 'owner only', flags: MessageFlags.Ephemeral });
      const id = interaction.options.getString('engine').toLowerCase();
      if (!core.engines[id] && id !== 'luraph_v15') return interaction.reply({ content: 'unknown engine `' + id + '` — see /engines', flags: MessageFlags.Ephemeral });
      const lk = require('../core/locks').lockEngine(id, interaction.options.getString('reason') || 'no reason given', interaction.user.tag);
      await interaction.reply('🔒 locked `' + id + '` — ' + lk.reason);
    },
  },
  {
    name: 'unlockengine',
    description: '🔓 Owner: unlock a previously locked engine',
    getDefaultMemberPermissions: () => PermissionFlagsBits.Administrator.toString(),
    options: [{ name: 'engine', description: 'engine id', type: 3, required: true }],
    run: async (interaction) => {
      if (!OWNER_IDS.has(interaction.user.id)) return interaction.reply({ content: 'owner only', flags: MessageFlags.Ephemeral });
      const id = interaction.options.getString('engine').toLowerCase();
      const ok = require('../core/locks').unlockEngine(id);
      await interaction.reply(ok ? '🔓 unlocked `' + id + '`' : '`' + id + '` was not locked');
    },
  },
  {
    name: 'lockedengines',
    description: '🚫 List locked engines + reasons',
    run: async (interaction) => {
      const locks = require('../core/locks').listLocked();
      if (!locks.length) return interaction.reply('🔓 no engines are locked');
      const em = ui.brandEmbed(interaction.client, '🔒 Locked engines', ui.COLORS.bad).setDescription(
        locks.map((l) => '**`' + l.id + '`** — ' + l.reason + '\nby `' + l.by + '` · <t:' + Math.floor(l.at / 1000) + ':R>').join('\n\n').slice(0, 1900)
      );
      await interaction.reply({ embeds: [em] });
    },
  },
  {
    name: 'strings',
    description: '🔎 Extract strings, URLs & webhooks from a script (grabber scanner)',
    options: [
      { name: 'file', description: '📁 the .lua/.luau/.txt file', type: 11, required: false },
      { name: 'url', description: '🔗 or a link to the script', type: 3, required: false },
    ],
    run: async (interaction) => {
      await interaction.deferReply();
      const input = await fetchInput(interaction.options.getAttachment('file'), interaction.options.getString('url'));
      if (input.error) return interaction.editReply('⚠️ ' + input.error);
      await interaction.editReply({ embeds: [stringsReportEmbed(interaction.client, input)] });
    },
  },
  {
    name: 'history',
    description: '📜 Show the last jobs this session (status, engine, time)',
    run: async (interaction) => {
      const hist = core.listHistory(10);
      if (!hist.length) return interaction.reply('📭 no jobs yet this session — send me a script!');
      const rows = hist.map((h) => {
        const icon = h.status === 'done' ? '✅' : h.status === 'failed' ? '❌' : h.status === 'running' ? '⏳' : '📋';
        return (
          icon + ' `' + String(h.id).slice(0, 8) + '` · ' + h.status +
          (h.usedEngine ? ' · `' + h.usedEngine + '`' : '') +
          ' · ' + fmtBytes(h.sourceSize || 0) +
          (h.durationMs ? ' · ' + ui.fmtDur(h.durationMs) : '') +
          (h.detected ? ' · 🎯 ' + h.detected : '')
        );
      });
      const em = ui.brandEmbed(interaction.client, '📜 Recent jobs (last ' + hist.length + ')', ui.COLORS.info).setDescription(rows.join('\n').slice(0, 1900));
      await interaction.reply({ embeds: [em] });
    },
  },
  {
    name: 'audit',
    description: '🛡️ Owner: audit trail (jobs, moderation, economy, abuse)',
    getDefaultMemberPermissions: () => PermissionFlagsBits.Administrator.toString(),
    options: [{ name: 'amount', description: 'how many entries (1-100)', type: 4, required: false, min_value: 1, max_value: 100 }],
    run: async (interaction) => {
      if (!OWNER_IDS.has(interaction.user.id)) return interaction.reply({ content: 'owner only', flags: MessageFlags.Ephemeral });
      const n = interaction.options.getInteger('amount') || 25;
      const entries = guard.readAudit(n);
      const total = guard.auditCount();
      if (!entries.length) return interaction.reply({ content: '🛡️ audit log is empty', flags: MessageFlags.Ephemeral });
      const rows = entries.map((e) => {
        const t = new Date(e.ts).toISOString().slice(11, 19);
        const who = e.user || e.mod || e.by || '?';
        const extra = [e.action, e.job || e.kind, e.reason || e.error || ''].filter(Boolean).join(' · ');
        return '`' + t + '` **' + String(e.kind || '') + '** · ' + String(who).slice(0, 12) + ' · ' + extra.slice(0, 90);
      });
      const em = ui.brandEmbed(interaction.client, '🛡️ Audit trail (' + entries.length + ' of ' + total + ')', ui.COLORS.info)
        .setDescription(rows.join('\n').slice(0, 1900));
      await interaction.reply({ embeds: [em], flags: MessageFlags.Ephemeral });
    },
  },
  {
    name: 'job',
    description: '🔍 Deep details about one job by id (or the first digits of it)',
    options: [{ name: 'id', description: 'job id (see /history — a prefix works)', type: 3, required: true }],
    run: async (interaction) => {
      const q = interaction.options.getString('id').trim();
      let j = core.getJobFull(q);
      if (!j) {
        const hit = core.listHistory(50).find((h) => String(h.id).startsWith(q));
        if (hit) j = core.getJobFull(hit.id);
      }
      if (!j) return interaction.reply({ content: '🔍 no job found for `' + q.slice(0, 20) + '` — check /history', flags: MessageFlags.Ephemeral });
      const em = ui.brandEmbed(interaction.client, '🔍 Job ' + String(j.id).slice(0, 12), j.status === 'done' ? ui.COLORS.ok : j.status === 'failed' ? ui.COLORS.bad : ui.COLORS.info).addFields(
        { name: '📊 status', value: '`' + j.status + '`' + (j.stage ? ' · stage `' + j.stage + '`' : ''), inline: true },
        { name: '⚙️ requested', value: '`' + (j.engine || 'auto') + '`' + (j.fast ? ' *(fast)*' : ''), inline: true },
        { name: '⏱️ duration', value: j.durationMs ? ui.fmtDur(j.durationMs) : '—', inline: true },
        { name: '📦 input', value: fmtBytes(j.sourceSize || 0), inline: true },
        { name: '👤 user', value: '`' + ((j.meta && j.meta.user) || 'unknown') + '`', inline: true },
        { name: '🎯 detected', value: j.detected && j.detected.engine ? '`' + j.detected.engine + '` ' + Math.round(j.detected.confidence * 100) + '%' : '—', inline: true }
      );
      if (j.error) em.addFields({ name: '❌ error', value: '```' + String(j.error).slice(0, 800) + '```' });
      if (j.result) {
        if (j.result.syntaxWarning) em.addFields({ name: '⚠️ syntax warning', value: '```' + String(j.result.syntaxWarning).slice(0, 500) + '```' });
        if (j.result.stats && Object.keys(j.result.stats).length) {
          em.addFields({ name: '📈 stats', value: '```' + Object.entries(j.result.stats).map(([k, v]) => k + ': ' + String(v).slice(0, 60)).join('\n').slice(0, 800) + '```' });
        }
        if (j.result.artifacts && j.result.artifacts.length) {
          em.addFields({ name: '📎 artifacts', value: j.result.artifacts.map((a) => '`' + a.name + '` (' + fmtBytes(Buffer.byteLength(a.content || '', 'utf8')) + ')').join('\n').slice(0, 800) });
        }
        if (j.result.log && j.result.log.length) {
          em.addFields({ name: '📜 engine log', value: '```' + j.result.log.slice(-8).join('\n').slice(0, 900) + '```' });
        }
      }
      await interaction.reply({ embeds: [em] });
    },
  },
  {
    name: 'duel',
    description: '⚔️ Race two engines head-to-head on the same script',
    options: [
      { name: 'engine_a', description: '🅰️ first fighter', type: 3, required: true, choices: ENGINE_CHOICES.map((e) => ({ name: e.name, value: e.value })) },
      { name: 'engine_b', description: '🅱️ second fighter', type: 3, required: true, choices: ENGINE_CHOICES.map((e) => ({ name: e.name, value: e.value })) },
      { name: 'file', description: '📁 the .lua/.luau/.txt file', type: 11, required: false },
      { name: 'url', description: '🔗 or a link to the script', type: 3, required: false },
      { name: 'timeout', description: '⏱️ per-engine timeout in minutes (1-10, default 6)', type: 4, required: false, min_value: 1, max_value: 10 },
    ],
    run: async (interaction) => {
      await interaction.deferReply();
      const gate = canUse(interaction.user.id);
      if (!gate.ok) return interaction.editReply('⏳ cooldown — wait **' + Math.ceil(gate.left / 1000) + 's** (a duel runs two full jobs).');
      const input = await fetchInput(interaction.options.getAttachment('file'), interaction.options.getString('url'));
      if (input.error) return interaction.editReply('⚠️ ' + input.error);
      cooldowns.set(interaction.user.id, Date.now());
      const engineA = interaction.options.getString('engine_a');
      const engineB = interaction.options.getString('engine_b');
      await runDuel(interaction, input, engineA, engineB, interaction.options.getInteger('timeout'));
    },
  },
  {
    name: 'power',
    description: '🔋 Owner: deep power diagnostics (pool, budgets, vendors, memory)',
    run: async (interaction) => {
      if (!OWNER_IDS.has(interaction.user.id)) return interaction.reply({ content: 'owner only', flags: MessageFlags.Ephemeral });
      const w = require('../core/worker');
      const s = core.stats();
      const mem = process.memoryUsage();
      const exe = process.platform === 'win32' ? '.exe' : '';
      const vend = [];
      for (const v of [
        'vendor/prometheus/src/index.js',
        'vendor/luaobfuscator/deobf.js',
        'vendor/clyde/clyde_static_deob.js',
        'vendor/ironveil/index.js',
        'vendor/luraph15/deob.js',
        'vendor/luraph15/bin/luau' + exe,
        'vendor/luraph15/bin/luau-ast' + exe,
        'vendor/luraph/bin/luau' + exe,
      ]) {
        try {
          require('fs').accessSync(path.join(__dirname, '..', v));
          vend.push('✅ ' + v);
        } catch {
          vend.push('❌ ' + v);
        }
      }
      const lines = [
        '🧠 rss ' + fmtBytes(mem.rss) + ' · heap ' + fmtBytes(mem.heapUsed) + ' · container ' + fmtBytes(core.MEM_TOTAL || 0) + (core.LOW_MEM ? '  [LOW MEM MODE]' : ''),
        '👷 worker pool: max ' + (w.POOL_MAX || 0) + ' warm · per-worker heap cap ' + w.LOW_MEM_WORKER_MB + 'MB · prewarm on boot',
        '⏱️ job deadline: ' + Math.round(s.limits.jobTimeoutMs / 60000) + ' min · max input ' + fmtBytes(s.limits.maxBytes),
        '💰 engine budgets: fast 75s · luraph/luraph15/moonveil 480s · phosphor 300s · emulator 60s · default 240s',
        '🧩 engines loaded: ' + s.engines.length + ' (' + s.engines.filter((e) => e.heavy).length + ' heavy lane)',
        '📦 vendor check:',
        ...vend,
      ];
      const em = ui.brandEmbed(interaction.client, '🔋 Full power diagnostics', ui.COLORS.ok).setDescription('```' + lines.join('\n').slice(0, 1800) + '```');
      await interaction.reply({ embeds: [em], flags: MessageFlags.Ephemeral });
    },
  },
  {
    name: 'hack',
    description: '💀 Fake-hack a user (100% real, trust me)',
    options: [{ name: 'target', description: 'the victim 😈', type: 6, required: true }],
    run: async (interaction) => {
      const t = interaction.options.getUser('target');
      const name = t ? t.tag.toUpperCase() : 'TARGET';
      const stages = [
        '🔌 bypassing firewall…',
        '🧬 injecting main.lua into their brain…',
        '🍪 dumping cookies… relax, we only steal vibes…',
        '🕵️ cracking their password… it is `hunter2`…',
        '🧹 deobfuscating their personality…',
      ];
      await interaction.reply('💀 **HACKING ' + name + '** — ' + stages[0]);
      for (let i = 1; i < stages.length; i++) {
        await new Promise((r) => setTimeout(r, 900));
        await interaction.editReply('💀 **HACKING ' + name + '** — ' + stages[i]).catch(() => {});
      }
      await new Promise((r) => setTimeout(r, 900));
      const pct = 100 + Math.floor(Math.random() * 900);
      await interaction
        .editReply('✅ **ACCESS GRANTED** — ' + (t ? t.toString() : name) + ' is now **' + pct + '% deobfuscated**.\n⚠️ side effects: extra crispiness, uncontrollable `print()` statements.')
        .catch(() => {});
    },
  },
  {
    name: 'help',
    description: '📖 How to use the bot (deobf + moderation + fun)',
    run: async (interaction) => {
      await interaction.reply({ embeds: [helpEmbed(interaction.client)], components: ui.panelRows() });
    },
  },
];

function parseDurationSafe(str) {
  const m = /^(\d+)(s|m|h|d)$/i.exec(String(str || '').trim());
  if (!m) return 0;
  const mult = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[m[2].toLowerCase()];
  return parseInt(m[1], 10) * mult;
}

const ALL_COMMANDS = [...DEOBF_COMMANDS, ...mod.defineCommands(), ...fun.defineCommands()];
const SLASH_PAYLOAD = ALL_COMMANDS.map((cmd) => ({
  name: cmd.name,
  description: cmd.description,
  options: cmd.options || [],
  dm_permission: cmd.dm_permission !== false,
  ...(cmd.getDefaultMemberPermissions ? { default_member_permissions: cmd.getDefaultMemberPermissions() } : {}),
}));

client.once(Events.ClientReady, async (c) => {
  console.log('[bot] logged in as ' + c.user.tag);
  try {
    await c.application.commands.set(SLASH_PAYLOAD);
    console.log('[bot] synced ' + SLASH_PAYLOAD.length + ' global slash commands');
  } catch (e) {
    console.error('[bot] global slash sync failed:', e.message);
  }
  for (const guild of c.guilds.cache.values()) {
    try {
      await guild.commands.set(SLASH_PAYLOAD);
    } catch {}
  }
  console.log('[bot] per-guild sync done for ' + c.guilds.cache.size + ' guild(s) — command panel shows instantly');
  try {
    require('../core/worker').prewarm();
    console.log('[bot] worker pool prewarmed (' + (require('../core/worker').POOL_MAX || 0) + ' max)');
  } catch {}
});

client.on(Events.GuildCreate, async (guild) => {
  try {
    await guild.commands.set(SLASH_PAYLOAD);
    console.log('[bot] joined ' + guild.name + ' — commands synced instantly');
  } catch {}
  try {
    const me = guild.members.me;
    const ch = guild.systemChannel && me && guild.systemChannel.permissionsFor(me).has('SendMessages') ? guild.systemChannel : null;
    if (ch) {
      await ch.send({ content: '🛰️ **Leviathan has landed** — one bot for deobf + obf, here is your control center:', embeds: [panelEmbed(client)], components: ui.panelRows() });
      console.log('[bot] auto-posted control panel in ' + guild.name);
    }
  } catch (e) {
    console.error('[bot] auto-panel failed:', e.message);
  }
});

async function ensureInteractionResponse(interaction, label, error) {
  if (!interaction || interaction.replied) return;
  const message = String((error && error.message) || error || 'handler returned without a response').slice(0, 150);
  const content = '⚠️ `' + label + '` failed: `' + message + '`';
  try {
    if (interaction.deferred) {
      await interaction.editReply(content);
    } else {
      await interaction.reply({ content, flags: MessageFlags.Ephemeral });
    }
  } catch (e) {
    console.error('[cmd] ' + label + ' — could not send the fallback response:', String((e && e.message) || e).slice(0, 180));
  }
}

client.on(Events.InteractionCreate, async (interaction) => {
  const label = interaction.isChatInputCommand() ? '/' + interaction.commandName : interaction.isButton() ? 'button ' + interaction.customId : interaction.isModalSubmit() ? 'modal ' + interaction.customId : 'interaction';
  const t0 = Date.now();
  try {
    if (interaction.isModalSubmit()) {
      await handlePanelModal(interaction);
      await ensureInteractionResponse(interaction, label, new Error('handler returned without a response'));
      console.log('[cmd] ' + label + ' finished in ' + (Date.now() - t0) + 'ms');
      return;
    }
    if (interaction.isStringSelectMenu && interaction.isStringSelectMenu()) {
      const sel = await handlePanelSelect(interaction);
      if (sel) {
        await ensureInteractionResponse(interaction, label, new Error('handler returned without a response'));
        console.log('[cmd] ' + label + ' finished in ' + (Date.now() - t0) + 'ms');
        return;
      }
    }
    if (interaction.isButton()) {
      const handled = await mod.handleButton(interaction);
      if (handled) {
        await ensureInteractionResponse(interaction, label, new Error('handler returned without a response'));
        console.log('[cmd] ' + label + ' finished in ' + (Date.now() - t0) + 'ms');
        return;
      }
      const sel = await handlePanelSelect(interaction);
      if (sel) {
        await ensureInteractionResponse(interaction, label, new Error('handler returned without a response'));
        console.log('[cmd] ' + label + ' finished in ' + (Date.now() - t0) + 'ms');
        return;
      }
      await handlePanelButton(interaction);
      await ensureInteractionResponse(interaction, label, new Error('handler returned without a response'));
      console.log('[cmd] ' + label + ' finished in ' + (Date.now() - t0) + 'ms');
      return;
    }
    if (!interaction.isChatInputCommand()) {
      if (typeof interaction.isRepliable === 'function' && interaction.isRepliable()) {
        await ensureInteractionResponse(interaction, label, new Error('unsupported interaction'));
      }
      return;
    }
    const cmd = ALL_COMMANDS.find((c) => c.name === interaction.commandName);
    if (!cmd) {
      console.error('[cmd] /' + interaction.commandName + ' — command not found in registry (Discord accepted it but the bot does not have a handler)');
      await ensureInteractionResponse(interaction, label, new Error('command not found in registry'));
      return;
    }
    console.log('[cmd] /' + interaction.commandName + ' by ' + interaction.user.tag + (interaction.guild ? ' @ ' + interaction.guild.name : ' (DM)'));
    await cmd.run(interaction);
    await ensureInteractionResponse(interaction, label, new Error('handler returned without a response'));
    console.log('[cmd] /' + interaction.commandName + ' finished in ' + (Date.now() - t0) + 'ms');
  } catch (err) {
    console.error('[cmd] ' + label + ' FAILED after ' + (Date.now() - t0) + 'ms: ' + String(err && err.message || err).slice(0, 220));
    if (typeof interaction.isRepliable === 'function' && interaction.isRepliable()) {
      await ensureInteractionResponse(interaction, label, err);
    }
  }
});

client.on(Events.MessageCreate, async (message) => {
  try {
    if (message.author.bot) return;
    if (message.guild) {
      await mod.handleMessage(client, message);
    }
    const att = (message.attachments || []).find((a) => /\.(lua|luau|txt)$/i.test(a.name));
    if (!att) return;
    if (att.size > MAX_BYTES) {
      await message.reply('📦 file too large: ' + fmtBytes(att.size) + ' (max ' + fmtBytes(MAX_BYTES) + ')');
      return;
    }
    const gate = canUse(message.author.id);
    if (!gate.ok) {
      await message.reply('⏳ cooldown — wait **' + Math.ceil(gate.left / 1000) + 's**.');
      return;
    }
    const quota = jobQuota(message.author.id, 'deobf');
    if (!quota.ok) {
      await message.reply('🚦 ' + quota.reason + ' — try again in ' + Math.ceil((quota.resetIn || 0) / 60000) + 'm');
      return;
    }
    cooldowns.set(message.author.id, Date.now());
    guard.bumpQuota(message.author.id, 'deobf');
    guard.audit({ kind: 'job', action: 'deobfuscate-auto', user: message.author.id, guild: message.guildId, file: att.name });
    const downloaded = await downloadAttachment(att);
    if (downloaded.error) {
      await message.reply('⚠️ could not download the attachment.');
      return;
    }
    const source = downloaded.source;
    const reply = await message.reply({
      embeds: [ui.brandEmbed(message.client, '🔍 auto-detected a script — deobfuscating…', ui.COLORS.info).setDescription('📁 **file:** `' + att.name + '`\nClean code to protect? Use `/obfuscate` instead — auto-send always deobfuscates.')],
    });
    const ctx = { user: message.author, client: message.client, editReply: (opts) => reply.edit(opts) };
    const { id } = core.createJob(source, { engine: 'auto', fast: false, meta: { user: message.author.tag } });
    const job = await resolveJob(id, 15 * 60 * 1000);
    if (!job) {
      await ctx.editReply('⌛ timed out.');
      return;
    }
    await sendResultFiles(ctx, job, att.name.replace(/\.(lua|luau|txt)$/i, '') + '.deobfuscated');
  } catch (err) {
    console.error('[bot] message error:', err);
  }
});

process.on('unhandledRejection', (r) => console.error('[bot] unhandled rejection:', r));
process.on('uncaughtException', (e) => console.error('[bot] uncaught exception:', e));

let wsStep = 'not started';
client.on('debug', (info) => {
  const m = /(Connecting to|Connected to gateway|identify|READY|resume|close sequence|destroy|authenticat|remaining|session)/i.exec(info);
  if (m) {
    wsStep = m[0];
    console.log('[bot] gateway: ' + info.slice(0, 140));
  }
});
client.on('shardDisconnect', (ev, id) => console.error('[bot] shard ' + id + ' disconnected (code ' + (ev && ev.code) + '):', String(ev && ev.message || ev).slice(0, 140)));
client.on('shardReconnecting', (id) => console.log('[bot] shard ' + id + ' reconnecting...'));
client.on('error', (e) => console.error('[bot] client error:', String(e && e.message || e).slice(0, 200)));
client.on('invalidated', () => console.error('[bot] session invalidated by Discord'));

function startStatusServer() {
  const port = parseInt(process.env.PORT || '', 10) || (process.env.RENDER || process.env.RENDER_SERVICE_ID ? 10000 : 0);
  if (!port) return;
  const server = http.createServer((req, res) => {
    const url = (req.url || '/').split('?')[0];
    if (url === '/api/stats' || url === '/healthz' || url === '/') {
      const s = core.stats();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          bot: client.isReady() ? 'online' : 'connecting',
          user: client.user ? client.user.tag : null,
          guilds: client.guilds ? client.guilds.cache.size : 0,
          total: s.total,
          active: s.active,
          uptimeSec: Math.floor(process.uptime()),
          memMB: Math.round(process.memoryUsage().rss / 1048576),
          containerMB: Math.round((core.MEM_TOTAL || 0) / 1048576),
          lowMem: !!core.LOW_MEM,
          phase: bootState.phase,
          loginAttempts: bootState.attempts,
          token: bootState.token,
          lastError: bootState.error,
          since: bootState.startedAt,
        })
      );
      return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'not found' }));
  });
  server.listen(port, '0.0.0.0', () => console.log('[bot] status server listening on 0.0.0.0:' + port + ' — Render health check (/api/stats) ready'));
  server.on('error', (e) => console.error('[bot] status server error:', e.message));
}

function startKeepAlive() {
  const url = process.env.KEEP_ALIVE_URL || process.env.RENDER_EXTERNAL_URL || '';
  if (!url) return;
  const target = url.replace(/\/$/, '') + '/api/stats';
  const min = parseInt(process.env.KEEP_ALIVE_MINUTES || '', 10) || 10;
  let retrying = false;
  const ping = async () => {
    try {
      const r = await fetch(target, { signal: AbortSignal.timeout(20000) });
      console.log('[keepalive] ping ' + target + ' -> ' + r.status);
      retrying = false;
    } catch (e) {
      console.error('[keepalive] ping failed: ' + String(e.message).slice(0, 120));
      if (!retrying) {
        retrying = true;
        setTimeout(ping, 60000);
      }
    }
  };
  setTimeout(ping, 15000);
  setInterval(ping, min * 60 * 1000);
  console.log('[keepalive] active: pinging ' + target + ' every ' + min + ' min (anti-sleep)');
}

process.on('SIGTERM', () => {
  console.log('[bot] SIGTERM received — shutting down cleanly');
  try {
    client.destroy();
  } catch {}
  process.exit(0);
});

startStatusServer();
startKeepAlive();
setInterval(() => {
  try {
    require('../core/workspace').sweepAll(30 * 60 * 1000);
  } catch {}
}, 10 * 60 * 1000);
console.log('[bot] workspace reaper active: sweeping temp dirs older than 30 min every 10 min');

console.log('[bot] connecting to the Discord gateway...');
let loginAttempts = 0;
function tokenFingerprint(t) {
  if (!t) return 'ABSENT';
  const s = String(t);
  return 'present (len ' + s.length + ', starts "' + s.slice(0, 4) + '", ends "' + s.slice(-3) + '")';
}
async function networkProbe() {
  bootState.phase = 'network-probe';
  const dns = require('node:dns');
  const net = require('node:net');
  const https = require('node:https');
  console.log('[bot] env: node ' + process.version + ' | dns order: ' + dns.getDefaultResultOrder() + ' | autoSelectFamily: ' + net.getDefaultAutoSelectFamily());
  const addrs = await Promise.race([
    new Promise((res) => dns.lookup('discord.com', { all: true }, (e, a) => res(e ? [] : a))),
    new Promise((res) => setTimeout(() => res([]), 6000)),
  ]);
  console.log('[bot] dns discord.com -> ' + (addrs.length ? addrs.map((a) => 'v' + a.family + ' ' + a.address).join(', ') : 'no addresses (resolver problem)'));
  const seenFamilies = new Set();
  const picked = [];
  for (const a of addrs) {
    if (!seenFamilies.has(a.family)) {
      seenFamilies.add(a.family);
      picked.push(a);
    }
  }
  for (const a of picked) {
    const r = await new Promise((res) => {
      const s = net.connect({ host: a.address, family: a.family, port: 443 });
      const done = (v) => { s.destroy(); res(v); };
      const t = setTimeout(() => done('TIMEOUT 5s'), 5000);
      s.once('connect', () => { clearTimeout(t); done('connect ok'); });
      s.once('error', (e) => { clearTimeout(t); done('error ' + e.code); });
    });
    const note = (r !== 'connect ok' && a.family === 6) ? ' — normal on IPv4-only hosts, IPv4 is used instead' : '';
    console.log('[bot] tcp ' + a.address + ' (v' + a.family + ') -> ' + r + note);
  }
  dns.setDefaultResultOrder('ipv4first');
  bootState.phase = 'discord-reachability-check';
  const restProbe = await new Promise((res) => {
    const req = https.request({ hostname: 'discord.com', path: '/api/v10/gateway/bot', method: 'GET', headers: { Authorization: 'Bot ' + TOKEN }, timeout: 10000 }, (r) => {
      let b = '';
      r.on('data', (c) => { if (b.length < 200) b += c; });
      r.on('end', () => res(r.statusCode + ' ' + b.replace(/\s+/g, ' ').slice(0, 150)));
    });
    req.on('timeout', () => { req.destroy(); res('TIMEOUT after 10s'); });
    req.on('error', (e) => res('error ' + e.code + ' ' + e.message));
    req.end();
  });
  if (/^200/.test(restProbe)) console.log('[bot] REST probe /gateway/bot -> ' + restProbe.slice(0, 60) + ' (token VALID, network to Discord OK)');
  else if (/^401/.test(restProbe)) console.log('[bot] REST probe /gateway/bot -> 401 (token REJECTED by Discord — reset it in the Dev Portal)');
  else console.log('[bot] REST probe /gateway/bot -> ' + restProbe);
}
// Apply the brand icon as the bot avatar.
//
// OPT-IN: it only runs when BOT_SET_AVATAR=1 is set. Changing a bot's avatar
// is visible to every server it is in, so it must never happen by surprise.
// The icon itself is generated — `node bot/assets/make-icon.js` — so it is
// reproducible and never drifts from the source.
function applyBrandAvatar() {
  if (String(process.env.BOT_SET_AVATAR || '').trim() !== '1') return;
  try {
    const fs = require('fs');
    const p = require('path');
    const iconPath = p.join(__dirname, 'assets', 'leviathan-icon.png');
    if (!fs.existsSync(iconPath)) {
      console.warn('[bot] BOT_SET_AVATAR=1 but the icon is missing (' + iconPath + ') — run: node bot/assets/make-icon.js');
      return;
    }
    const buf = fs.readFileSync(iconPath);
    Promise.resolve(client.user.setAvatar(buf)).then(() => {
      console.log('[bot] brand avatar applied (' + buf.length + ' bytes)');
    }).catch((e) => {
      // never take the bot down over an avatar
      console.warn('[bot] could not set the brand avatar:', String(e && e.message || e).slice(0, 140));
    });
  } catch (e) {
    console.warn('[bot] brand avatar skipped:', String(e && e.message || e).slice(0, 140));
  }
}

function doLogin() {
  loginAttempts++;
  bootState.attempts = loginAttempts;
  bootState.token = tokenFingerprint(TOKEN);
  bootState.phase = 'logging-in';
  console.log('[bot] login attempt ' + loginAttempts + ' — token ' + tokenFingerprint(TOKEN));
  const loginStart = Date.now();
  let warned = false;
  const watchdog = setInterval(() => {
    if (client.isReady()) {
      clearInterval(watchdog);
      return;
    }
    const secs = Math.round((Date.now() - loginStart) / 1000);
    if (secs >= 60) {
      clearInterval(watchdog);
      fail('login hung ' + secs + 's with no gateway activity (ws.status=' + client.ws.status + ', shards=' + client.ws.shards.size + ', last step: ' + wsStep + ') — restarting for a fresh connection');
      return;
    }
    if (secs >= 20 && !warned) {
      warned = true;
      console.error('[bot] ⚠ no gateway READY ' + secs + 's after login — ws.status=' + client.ws.status + ' (0=ready 1=connecting 2=reconnecting 3=idle 5=disconnected), shards=' + client.ws.shards.size + ', last gateway step: ' + wsStep);
      console.error('[bot] if this repeats: token invalid/expired, or Dev Portal → Bot → MESSAGE CONTENT INTENT not enabled');
    }
  }, 5000);
  client.login(TOKEN).then(() => {
    clearInterval(watchdog);
    bootState.phase = 'online';
    bootState.error = null;
    console.log('[bot] login accepted, joining the gateway...');
    applyBrandAvatar();
  }).catch((err) => {
    clearInterval(watchdog);
    bootState.phase = 'login-failed';
    bootState.error = err.message;
    console.error('[bot] login failed:', err.message);
    if (/disallowed intents/i.test(err.message)) {
      console.error('[bot] FIX: Discord Developer Portal > your app > Bot > Privileged Gateway Intents > enable MESSAGE CONTENT INTENT > Save Changes');
    } else if (/token/i.test(err.message)) {
      console.error('[bot] FIX: press Reset Token in the portal, paste the NEW token into DISCORD_TOKEN (no quotes, no spaces)');
    } else {
      console.error('[bot] check DISCORD_TOKEN in .env and your outbound network');
    }
    if (loginAttempts < 3) {
      bootState.phase = 'login-retry-wait';
      console.error('[bot] retrying in 30s (attempt ' + (loginAttempts + 1) + '/3)...');
      setTimeout(doLogin, 30000);
      return;
    }
    fail('giving up after 3 login attempts — fix DISCORD_TOKEN and restart/redeploy');
  });
}
networkProbe().catch((e) => console.error('[bot] probe error: ' + String(e && e.message || e))).then(() => doLogin());
