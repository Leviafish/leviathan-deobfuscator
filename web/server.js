'use strict';

const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const express = require('express');
const multer = require('multer');
const core = require('../core');
const store = require('./store');
const { getSource } = require('../core/fetchsource');
const { detect } = require('../core/detect');
const { fmtBytes } = require('../core/fmt');
const guard = require('../bot/guard');

const app = express();
const PORT = parseInt(process.env.WEB_PORT || '', 10) || 3000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 64 * 1024 * 1024, files: 1 },
});

app.disable('x-powered-by');
app.use(express.json({ limit: '16mb' }));
app.use(express.text({ limit: '16mb', type: ['text/*', 'application/octet-stream'] }));

const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir, { maxAge: '1h', extensions: ['html'] }));

const clients = new Map();

app.get('/api/engines', (req, res) => {
  const stats = core.stats();
  res.json({
    engines: stats.engines.map((e) => ({ id: e.id, label: e.label, heavy: e.heavy })),
    limits: core.LIMITS,
    version: '2.0',
  });
});

app.get('/api/stats', (req, res) => {
  const s = core.stats();
  res.json({
    total: s.total,
    active: s.active,
    heavy: s.heavy,
    fast: s.fast,
    uptimeSec: Math.floor(process.uptime()),
  });
});

function extractSource(req) {
  if (req.file && req.file.buffer) {
    return { source: req.file.buffer.toString('utf8'), filename: req.file.originalname || 'upload.lua' };
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return { source: req.body, filename: 'pasted.lua' };
  }
  if (req.body && typeof req.body.source === 'string' && req.body.source.trim()) {
    return { source: req.body.source, filename: req.body.filename || 'pasted.lua' };
  }
  return null;
}

app.post('/api/fetch-url', express.json({ limit: '1mb' }), async (req, res) => {
  const { url } = req.body || {};
  const r = await getSource(url);
  if (r.error) return res.status(400).json({ error: r.error });
  res.json({ source: r.source, url: r.url, kind: r.kind, note: r.note, size: Buffer.byteLength(r.source, 'utf8') });
});

app.post('/api/detect', upload.single('file'), async (req, res) => {
  let source = null;
  let filename = 'pasted.lua';
  if (req.file && req.file.buffer) {
    source = req.file.buffer.toString('utf8');
    filename = req.file.originalname || 'upload.lua';
  } else if (typeof req.body === 'string' && req.body.trim()) {
    source = req.body;
  } else if (req.body && typeof req.body.source === 'string' && req.body.source.trim()) {
    source = req.body.source;
  } else if (req.body && typeof req.body.url === 'string' && req.body.url.trim()) {
    const r = await getSource(req.body.url);
    if (r.error) return res.status(400).json({ error: r.error });
    source = r.source;
    filename = (r.url.split('/').pop() || 'fetched.lua').split('?')[0];
  }
  if (!source || !source.trim()) return res.status(400).json({ error: 'no input (file, source or url)' });
  const det = detect(source);
  res.json({ detected: det, filename, size: Buffer.byteLength(source, 'utf8') });
});

// Per-IP abuse quotas (the same limits the bot applies per user).
const ipQuota = new Map();
function checkIpQuota(ip, kind) {
  const now = Date.now();
  const day = Math.floor(now / 86400000);
  const hour = Math.floor(now / 3600000);
  let q = ipQuota.get(ip + ':' + kind);
  if (!q || q.day !== day) q = { day, hour, d: 0, h: 0 };
  if (q.hour !== hour) { q.hour = hour; q.h = 0; }
  ipQuota.set(ip + ':' + kind, q);
  if (q.d >= 120) return { ok: false, reason: 'daily limit reached for this address' };
  if (q.h >= 40) return { ok: false, reason: 'hourly limit reached for this address' };
  q.d++; q.h++;
  if (ipQuota.size > 5000) {
    const first = ipQuota.keys().next().value;
    if (first) ipQuota.delete(first);
  }
  return { ok: true };
}

app.post('/api/jobs', upload.single('file'), (req, res) => {
  const extracted = extractSource(req);
  if (!extracted) return res.status(400).json({ error: 'no input (attach a file or send source text)' });
  const apiKey = req.get('x-api-key') || '';
  const bonus = store.maxBytesForKey(apiKey);
  const limit = core.LIMITS.maxBytes + bonus;
  const size = Buffer.byteLength(extracted.source, 'utf8');
  if (size > limit) {
    return res.status(413).json({ error: `file too large: ${(size / 1048576).toFixed(2)} MB (limit ${(limit / 1048576).toFixed(0)} MB)` });
  }
  const q = checkIpQuota(req.ip || 'unknown', 'deobf');
  if (!q.ok) return res.status(429).json({ error: q.reason });
  let job;
  try {
    job = core.createJob(extracted.source, {
      engine: (req.body && req.body.engine) || (req.query.engine || 'auto'),
      fast: (req.body && (req.body.fast === true || req.body.fast === 'true' || req.body.fast === '1')) || false,
      meta: { ip: req.ip, via: 'web' },
    });
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
  store.pushJobRecord({ id: job.id, createdAt: job.createdAt, engine: job.engine, fast: job.fast, size, status: 'queued', via: 'web' });
  res.status(201).json({ id: job.id, job: job.job });
});

// ---- Obfuscate (JS Leviathan, unified) ----
app.get('/api/obfuscate/presets', (req, res) => {
  res.json({ presets: core.obfuscatePresets || {} });
});

// /api/obf — one-shot auto mode: strongest preset, random seed, no options needed.
app.post('/api/obf', upload.single('file'), async (req, res) => {
  const extracted = extractSource(req);
  if (!extracted) return res.status(400).json({ error: 'no input (attach a file or send source text)' });
  const limit = core.LIMITS.maxBytes + store.maxBytesForKey(req.get('x-api-key') || '');
  const size = Buffer.byteLength(extracted.source, 'utf8');
  if (size > limit) return res.status(413).json({ error: `file too large: ${(size / 1048576).toFixed(2)} MB` });
  const q = checkIpQuota(req.ip || 'unknown', 'obf');
  if (!q.ok) return res.status(429).json({ error: q.reason });
  let r;
  try {
    r = await core.obfuscateVerified(extracted.source, { preset: 'maximum', seed: undefined });
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
  if (!r.ok) return res.status(422).json({ error: r.error, stats: r.stats });
  res.json({
    ok: true, output: r.output, stats: r.stats, preset: r.preset,
    detected: detect(r.output),
    vm: r.stats.vm,
  });
});

app.post('/api/obfuscate', upload.single('file'), async (req, res) => {
  const extracted = extractSource(req);
  if (!extracted) return res.status(400).json({ error: 'no input (attach a file or send source text)' });
  const limit = core.LIMITS.maxBytes + store.maxBytesForKey(req.get('x-api-key') || '');
  const size = Buffer.byteLength(extracted.source, 'utf8');
  if (size > limit) return res.status(413).json({ error: `file too large: ${(size / 1048576).toFixed(2)} MB` });
  const body = req.body || {};
  // multipart fields come as strings; coerce booleans/ints
  const bool = (v) => v === true || v === 'true' || v === '1';
  // One obfuscation path: the strongest tier (bytecode VM). A weaker preset is
  // accepted for backwards compatibility but ignored — the build is always the
  // strongest one, so nobody can ship a weak build through the API by accident.
  const requested = body.preset || req.query.preset || null;
  const opts = {
    preset: 'maximum',
    seed: body.seed !== undefined && body.seed !== '' ? parseInt(body.seed, 10) : undefined,
    stringEncryption: body.stringEncryption !== undefined ? bool(body.stringEncryption) : undefined,
    numericEncryption: body.numericEncryption !== undefined ? bool(body.numericEncryption) : undefined,
    junkLevel: body.junkLevel !== undefined ? parseInt(body.junkLevel, 10) : undefined,
    wrapDepth: body.wrapDepth !== undefined ? parseInt(body.wrapDepth, 10) : undefined,
    vmLevel: body.vmLevel !== undefined ? parseInt(body.vmLevel, 10) : undefined,
    ast: body.ast !== undefined ? bool(body.ast) : undefined,
    astSecretHook: body.astSecretHook !== undefined ? bool(body.astSecretHook) : undefined,
    antiHook: body.antiHook !== undefined ? bool(body.antiHook) : undefined,
    antiTamper: body.antiTamper !== undefined ? bool(body.antiTamper) : undefined,
    antiDebug: body.antiDebug !== undefined ? bool(body.antiDebug) : undefined,
    protectionLevel: body.protectionLevel !== undefined ? parseInt(body.protectionLevel, 10) : undefined,
  };
  let r;
  try { r = await core.obfuscateVerified(extracted.source, opts); } catch (e) { return res.status(400).json({ error: e.message }); }
  if (!r.ok) return res.status(422).json({ error: r.error, stats: r.stats });
  const wantDownload = body.download === true || body.download === 'true' || req.query.download === '1';
  if (wantDownload) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="obfuscated.lua"`);
    return res.send(r.output);
  }
  const integrity = r.stats && r.stats.integrity ? core.verifyIntegrity(r.output) : null;
  res.json({
    ok: true, output: r.output, stats: r.stats, preset: r.preset,
    detected: detect(r.output),
    note: requested && requested !== 'maximum'
      ? 'one obfuscation path only — the requested preset "' + requested + '" was ignored, the build uses the strongest tier (bytecode VM)'
      : undefined,
    integrity: integrity && integrity.expected ? integrity : { digest: r.stats.integrity, embedded: false },
  });
});

app.get('/api/jobs/:id', (req, res) => {
  const job = core.getJob(req.params.id);
  if (!job) return res.status(404).json({ error: 'unknown job' });
  res.json({ job });
});

app.get('/api/jobs/:id/stream', (req, res) => {
  const id = req.params.id;
  if (!core.getJob(id)) return res.status(404).end();
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write(`event: hello\ndata: ${JSON.stringify(core.getJob(id))}\n\n`);
  const send = (evt) => {
    if (evt.id !== id) return;
    try {
      res.write(`event: ${evt.type}\ndata: ${JSON.stringify(evt.job || evt)}\n\n`);
    } catch {}
  };
  const off = core.onEvent(send);
  const ping = setInterval(() => res.write(': ping\n\n'), 15000);
  const close = () => {
    clearInterval(ping);
    off();
    try {
      res.end();
    } catch {}
  };
  req.on('close', close);
  res.on('error', close);
});

app.get('/api/jobs/:id/download', (req, res) => {
  const full = core.getJobFull(req.params.id);
  if (!full) return res.status(404).json({ error: 'unknown job' });
  if (!full.result || !full.result.ok) return res.status(409).json({ error: full.error || 'job not finished' });
  const name = 'deobfuscated.lua';
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.send(full.result.output || '');
});

app.get('/api/jobs/:id/download/:name', (req, res) => {
  const full = core.getJobFull(req.params.id);
  if (!full || !full.result) return res.status(404).json({ error: 'unknown job' });
  const art = (full.result.artifacts || []).find((a) => a.name === req.params.name);
  if (!art) return res.status(404).json({ error: 'unknown artifact' });
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${art.name}"`);
  res.send(art.content || '');
});

app.get('/api/jobs/:id/content', (req, res) => {
  const full = core.getJobFull(req.params.id);
  if (!full || !full.result || !full.result.ok) return res.status(409).json({ error: 'not ready' });
  res.type('text/plain').send(full.result.output || '');
});

app.get('/api/jobs/:id/artifact/:name', (req, res) => {
  const full = core.getJobFull(req.params.id);
  if (!full || !full.result) return res.status(404).json({ error: 'unknown job' });
  const art = (full.result.artifacts || []).find((a) => a.name === req.params.name);
  if (!art) return res.status(404).json({ error: 'unknown artifact' });
  res.type('text/plain').send(art.content || '');
});

app.post('/api/admin/login', (req, res) => {
  const { key } = req.body || {};
  if (!store.adminKeyOk(key)) return res.status(401).json({ error: 'invalid admin key' });
  res.json({ token: store.tokenFor() });
});

function requireAdmin(req, res, next) {
  const token = req.get('x-admin-token');
  if (!store.tokenOk(token)) return res.status(401).json({ error: 'unauthorized' });
  next();
}

app.get('/api/admin/overview', requireAdmin, (req, res) => {
  const s = core.stats();
  res.json({ stats: s, jobs: store.listJobs(150), keys: store.listKeys() });
});

app.post('/api/admin/keys', requireAdmin, (req, res) => {
  const { note, extraMb } = req.body || {};
  const k = store.addKey(note, extraMb ? parseInt(extraMb, 10) * 1024 * 1024 : 0);
  res.status(201).json(k);
});

app.delete('/api/admin/keys/:key', requireAdmin, (req, res) => {
  const k = store.revokeKey(req.params.key);
  if (!k) return res.status(404).json({ error: 'unknown key' });
  res.json({ ok: true });
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(publicDir, 'admin.html'));
});

app.use((err, req, res, _next) => {
  if (err && /file too large|LIMIT_FILE_SIZE/i.test(err.message || '')) {
    return res.status(413).json({ error: 'upload too large' });
  }
  console.error('[web] error:', err && err.message);
  res.status(500).json({ error: 'internal error' });
});

function startKeepAlive() {
  const url = process.env.KEEP_ALIVE_URL || process.env.RENDER_EXTERNAL_URL || '';
  if (!url) return;
  const target = url.replace(/\/$/, '') + '/api/stats';
  const min = parseInt(process.env.KEEP_ALIVE_MINUTES || '', 10) || 10;
  const ping = async () => {
    try {
      const r = await fetch(target, { signal: AbortSignal.timeout(20000) });
      console.log('[keepalive] ping ' + target + ' -> ' + r.status);
    } catch (e) {
      console.error('[keepalive] ping failed: ' + String(e.message).slice(0, 120));
    }
  };
  setTimeout(ping, 15000);
  setInterval(ping, min * 60 * 1000);
  console.log('[keepalive] active: pinging ' + target + ' every ' + min + ' min (anti-sleep)');
}

app.listen(PORT, () => {
  console.log(`[web] Leviathan Deobfuscator running → http://localhost:${PORT}`);
  console.log(`[web] admin panel → http://localhost:${PORT}/admin (set ADMIN_KEY in .env)`);
  startKeepAlive();
  if (process.env.START_BOT === '1' && process.env.DISCORD_TOKEN && !process.env.DISCORD_TOKEN.startsWith('paste-your')) {
    try {
      process.env.Leviathan_BOT_EMBEDDED = '1';
      require('../bot/index.js');
      console.log('[web] discord bot started in the same process (single-service mode)');
    } catch (e) {
      console.error('[web] bot failed to start (website stays up):', e.message);
    }
  } else if (process.env.START_BOT === '1') {
    console.error('[web] START_BOT=1 but DISCORD_TOKEN missing — bot not started');
  }
});

process.on('unhandledRejection', (r) => console.error('[web] unhandled rejection:', r));
process.on('uncaughtException', (e) => console.error('[web] uncaught exception:', e));
