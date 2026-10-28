'use strict';

const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const core = require('./core');
const { getSource } = require('./core/fetchsource');
const { fmtBytes } = require('./core/fmt');

const args = process.argv.slice(2);
const flags = { engine: 'auto', fast: false, out: null, budget: null, timeout: 15 * 60 * 1000 };
const positional = [];

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--engine' || a === '-e') flags.engine = (args[++i] || 'auto').toLowerCase();
  else if (a === '--fast' || a === '-f') flags.fast = true;
  else if (a === '--rename' || a === '-r') flags.rename = true;
  else if (a === '--out' || a === '-o') flags.out = args[++i];
  else if (a === '--budget') flags.budget = parseInt(args[++i], 10) || null;
  else if (a === '--timeout') flags.timeout = (parseInt(args[++i], 10) || 15) * 60 * 1000;
  else if (a === '--help' || a === '-h') {
    printUsage();
    process.exit(0);
  } else positional.push(a);
}

function printUsage() {
  console.log('OMNI deobfuscator CLI');
  console.log('usage: node cli.js <file-or-url> [--engine auto|sourcelua|kryptic|luraph|...] [--fast] [--out dir]');
  console.log('engines: ' + Object.keys(core.engines).join(', '));
}

function resolveInput() {
  const input = positional[0];
  if (!input) {
    printUsage();
    process.exit(1);
  }
  if (/^https?:\/\//i.test(input)) {
    return getSource(input).then((r) => {
      if (r.error) throw new Error('fetch failed: ' + r.error);
      return { source: r.source, name: (r.url.split('/').pop() || 'fetched.lua').split('?')[0].replace(/[^\w.-]/g, '_').slice(0, 60) || 'fetched.lua' };
    });
  }
  const p = path.isAbsolute(input) ? input : path.join(process.cwd(), input);
  if (!fs.existsSync(p)) {
    console.error('[cli] file not found: ' + p);
    process.exit(1);
  }
  const source = fs.readFileSync(p, 'utf8');
  return Promise.resolve({ source, name: path.basename(p) });
}

async function main() {
  const t0 = Date.now();
  const { source, name } = await resolveInput();
  const det = core.detect(source);
  console.log('[cli] input: ' + name + ' (' + fmtBytes(Buffer.byteLength(source)) + ')');
  console.log('[cli] detected: ' + (det.engine || 'unknown') + (det.engine ? ' ' + Math.round(det.confidence * 100) + '%' : '') + (det.hits.length ? ' [' + det.hits.slice(0, 2).join('; ') + ']' : ''));
  console.log('[cli] engine: ' + flags.engine + (flags.fast ? ' (fast)' : '') + ' — running...');

  const opts = { engine: flags.engine, fast: flags.fast, rename: flags.rename };
  if (flags.budget) opts.jobTimeoutMs = flags.budget * 1000;
  const { id } = core.createJob(source, opts);
  const job = await new Promise((resolve) => {
    const started = Date.now();
    const timer = setInterval(() => {
      const j = core.getJobFull(id);
      if (!j) {
        clearInterval(timer);
        resolve(null);
      } else if (j.status === 'done' || j.status === 'failed') {
        clearInterval(timer);
        resolve(j);
      } else if (Date.now() - started > flags.timeout) {
        clearInterval(timer);
        resolve(null);
      }
    }, 800);
  });

  if (!job) {
    console.error('[cli] timed out after ' + Math.round(flags.timeout / 1000) + 's — try --fast or --engine <specific>');
    process.exit(1);
  }
  if (job.status === 'failed' || !job.result || !job.result.ok) {
    console.error('[cli] FAILED: ' + String(job.error || (job.result && job.result.error) || 'unknown').slice(0, 500));
    process.exit(1);
  }

  const outDir = flags.out ? path.resolve(flags.out) : path.join(process.cwd(), 'output');
  fs.mkdirSync(outDir, { recursive: true });
  const base = name.replace(/\.(lua|luau|txt)$/i, '');
  const outFile = path.join(outDir, base + '.deobfuscated.lua');
  fs.writeFileSync(outFile, job.result.output || '');
  console.log('');
  console.log('[cli] DONE in ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
  console.log('[cli] engines used: ' + (job.stage || '?') + (job.result.partial ? ' (partial)' : ' (full)'));
  for (const l of job.result.log || []) console.log('  ' + String(l).slice(0, 160));
  if (job.result.stats && job.result.stats.note) console.log('  note: ' + String(job.result.stats.note).slice(0, 200));
  console.log('');
  console.log('[cli] source  -> ' + outFile + ' (' + fmtBytes(Buffer.byteLength(job.result.output || '')) + ')');
  for (const a of job.result.artifacts || []) {
    if (!a || !a.content) continue;
    const af = path.join(outDir, base + '.' + (a.name || 'artifact.txt'));
    try {
      fs.writeFileSync(af, a.content);
      console.log('[cli] artifact-> ' + af + ' (' + fmtBytes(Buffer.byteLength(a.content)) + ')');
    } catch {}
  }
}

main().catch((e) => {
  console.error('[cli] error: ' + (e && e.message || e));
  process.exit(1);
});
