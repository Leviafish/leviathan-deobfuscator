'use strict';
// redteam.js — run the whole deobfuscator suite against a Leviathan build and
// measure what each engine recovers. This is the security feedback loop:
// every generic engine that can read the strings/structure is a hole to patch.

const path = require('path');
const { obfuscate } = require('./index');
const { runLuau, normalizeOutput } = require('./runner');

const ENGINES_DIR = path.join(__dirname, '..', 'engines');

function listEngines() {
  const fs = require('fs');
  let files = [];
  try { files = fs.readdirSync(ENGINES_DIR).filter((f) => f.endsWith('.js')); } catch { return []; }
  // An engine is a module that exposes a `run` entry point.  Helper modules
  // live beside them (decoders, IR builders, lifters, emitters, delivery
  // clients) and are not attack candidates -- listing them here would report a
  // phantom "not runnable" failure for each one.
  const out = [];
  for (const f of files) {
    const id = f.replace(/\.js$/, '');
    let mod;
    try { mod = require(path.join(ENGINES_DIR, id)); } catch { continue; }
    if (mod && typeof mod.run === 'function') out.push(id);
  }
  return out;
}

// Engines that execute the script to trace it. Whatever the script touches at
// runtime is visible to them by design — that is not a static-analysis leak.
const DYNAMIC_ENGINES = new Set(['luraph', 'luraph15', 'moonveil', 'moonsec', 'moonsecv2', 'phosphor', 'emulator', 'kryptic', 'sourcelua', 'hercules']);

function extractStrings(src) {
  const out = new Set();
  const re = /(["'])((?:\\.|(?!\1)[^\\\n]){2,200})\1/g;
  let m;
  while ((m = re.exec(src))) out.add(m[2]);
  return [...out];
}

// Only count a leak when the string shows up as a *quoted literal* in the output —
// a raw substring match would flag identifier names that merely contain the word.
function quotedLiterals(src) {
  const out = new Set();
  const re = /(["'])((?:\\.|(?!\1)[^\\\n]){2,400})\1/g;
  let m;
  while ((m = re.exec(src))) out.add(m[2]);
  return out;
}

async function runEngine(engineId, source, timeoutMs) {
  let eng;
  try { eng = require(path.join(ENGINES_DIR, engineId + '.js')); } catch (e) { return { engine: engineId, ok: false, error: 'load failed: ' + String(e.message).slice(0, 120) }; }
  if (!eng || typeof eng.run !== 'function') return { engine: engineId, ok: false, error: 'not runnable' };
  const t0 = Date.now();
  try {
    const res = await eng.run(source, { fast: true, timeoutMs: timeoutMs || 30000 }, null);
    return {
      engine: engineId,
      label: eng.label || engineId,
      ok: !!(res && res.ok),
      rejected: !!(res && res.rejected),
      partial: !!(res && res.partial),
      output: (res && res.output) || '',
      error: (res && res.error) || null,
      ms: Date.now() - t0,
    };
  } catch (e) {
    return { engine: engineId, label: eng.label || engineId, ok: false, error: String(e && e.message || e).slice(0, 200), ms: Date.now() - t0 };
  }
}

async function redTeam(source, opts = {}) {
  const preset = opts.preset || 'strong';
  const seed = opts.seed;
  const obf = obfuscate(source, { preset, seed });
  if (!obf.ok) return { ok: false, error: obf.error };
  const engines = opts.engines || listEngines();
  const originalStrings = extractStrings(source);
  const origRun = await runLuau(source, opts.runTimeout || 3000);
  const results = [];
  for (const id of engines) {
    if (opts.includeDedicated === false && id === 'leviathan') continue;
    const r = await runEngine(id, obf.output, opts.engineTimeout || 30000);
    const dynamic = DYNAMIC_ENGINES.has(id);
    const leaked = [];
    if (r.output && !dynamic) {
      const literals = quotedLiterals(r.output);
      for (const s of originalStrings) {
        if (literals.has(s)) leaked.push(s);
      }
    }
    let semantic = null;
    if (r.ok && r.output && origRun.ok) {
      const rec = await runLuau(r.output, opts.runTimeout || 3000);
      semantic = { ran: rec.ok, same: rec.ok && normalizeOutput(origRun.stdout) === normalizeOutput(rec.stdout), error: rec.error || null };
    }
    results.push({
      engine: id,
      label: r.label,
      kind: dynamic ? 'dynamic' : 'static',
      ok: r.ok,
      rejected: r.rejected,
      partial: r.partial,
      error: r.error,
      ms: r.ms,
      outputBytes: r.output ? r.output.length : 0,
      stringsLeaked: leaked.length,
      stringsTotal: originalStrings.length,
      leakRatio: (!dynamic && originalStrings.length) ? +(leaked.length / originalStrings.length).toFixed(3) : 0,
      leakedSample: leaked.slice(0, 5),
      semantic,
    });
  }
  const staticResults = results.filter((r) => r.kind === 'static');
  const dedicated = results.filter((r) => r.engine === 'leviathan');
  const genericStatic = staticResults.filter((r) => r.engine !== 'leviathan');
  const staticAttackers = genericStatic.filter((r) => r.ok);
  // The score measures the *generic* attack surface. The dedicated counter-engine
  // is expected to win — that is the cat-and-mouse game, not a failure.
  const score = staticAttackers.length
    ? +(staticAttackers.reduce((a, r) => a + r.leakRatio * (r.semantic && r.semantic.same ? 1 : 0.5), 0) / staticAttackers.length).toFixed(3)
    : 0;
  return {
    ok: true,
    preset,
    seed: seed === undefined ? null : seed,
    outputBytes: obf.output.length,
    enginesTested: results.length,
    enginesRecovered: results.filter((r) => r.ok).length,
    staticEnginesRecovered: staticAttackers.length,
    staticEnginesTested: genericStatic.length,
    dedicatedRecovered: dedicated.length ? dedicated[0].leakRatio : null,
    resistanceScore: score,
    results,
  };
}

module.exports = { redTeam, listEngines, runEngine };
