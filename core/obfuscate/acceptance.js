'use strict';
// acceptance.js — the proof-of-resistance test.
//
// obfuscate -> deobfuscate with OUR OWN engine -> can the recovered script still run?
//   * VM builds (strong/extreme/maximum): the recovered script must NOT work
//   * transform builds (fast/balanced): the dedicated engine may recover them
//
// This is the regression gate for the obfuscator: if a future change makes our own
// deobfuscator able to rebuild a working script, this test fails.

const { obfuscate } = require('./index');
const { CORPUS } = require('./harness');

// Canonical form of a script: the *token stream* without comments, whitespace
// and statement separators. Used to tell "the deobfuscator produced new
// source" from "the deobfuscator returned the input (reformatted)" — a
// beautifier that adds semicolons or spaces around `=` is not a crack.
//
// The token stream keeps string literals intact: the space in "hello world"
// is data, not layout.
function canonical(src) {
  const lex = require('./lexer');
  try {
    const toks = lex.significantTokens(lex.tokenize(String(src || '')));
    return toks
      .filter((t) => t.value !== ';')
      .map((t) => t.kind + '\u0001' + t.value)
      .join('\u0002');
  } catch (e) {
    return String(src || '').replace(/;/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

async function acceptanceTest(opts = {}) {
  const presets = opts.presets || ['balanced', 'strong', 'extreme', 'maximum'];
  const seeds = opts.seeds || [42];
  const deobfuscate = opts.deobfuscate || (async () => { try { return require('../index'); } catch { return null; } });
  const runLuau = opts.runLuau || require('./runner').runLuau;
  const normalize = opts.normalize || require('./runner').normalizeOutput;

  const core = await deobfuscate();
  const results = [];
  let vmTotal = 0, vmNeutralised = 0, vmLeaked = 0, plainTotal = 0, plainRecovered = 0;

  for (const preset of presets) {
    for (const seed of seeds) {
      for (const item of CORPUS) {
        const obf = obfuscate(item.source, { preset, seed });
        if (!obf.ok) {
          results.push({ preset, seed, case: item.name, ok: false, error: obf.error });
          continue;
        }
        const isVm = obf.stats.vm === 'program-vm' || obf.stats.vm === 'bytecode-vm';
        let recovered = null, deobfError = null;
        if (core && typeof core.deobfuscate === 'function') {
          try {
            const res = await core.deobfuscate(obf.output, { engine: 'leviathan', fast: true });
            recovered = (res && res.output) || '';
          } catch (e) {
            deobfError = String(e.message || e).slice(0, 160);
          }
        }
        const orig = await runLuau(item.source, opts.runTimeout || 10000);
        let recoveredWorks = false;
        if (recovered) {
          // "cracked" = the deobfuscator produced NEW source that still behaves
          // like the original. Returning the input unchanged (or merely
          // reformatting it) is not a crack — compare the canonical forms.
          const changed = canonical(recovered) !== canonical(obf.output);
          if (changed) {
            const rec = await runLuau(recovered, opts.runTimeout || 10000);
            recoveredWorks = !!(rec.ok && normalize(orig.stdout) === normalize(rec.stdout));
          }
        }
        if (isVm) {
          vmTotal++;
          if (recoveredWorks) vmLeaked++; else vmNeutralised++;
        } else {
          plainTotal++;
          if (recoveredWorks) plainRecovered++;
        }
        results.push({
          preset, seed, case: item.name, ok: true, isVm,
          recoveredBytes: recovered ? recovered.length : 0,
          recoveredWorks, deobfError,
        });
      }
    }
  }

  return {
    ok: vmLeaked === 0,
    vmTotal, vmNeutralised, vmLeaked,
    plainTotal, plainRecovered,
    summary: 'VM builds: ' + vmNeutralised + '/' + vmTotal + ' neutralised (recovered script does NOT run); transform builds: ' + plainRecovered + '/' + plainTotal + ' recoverable by the dedicated engine',
    results,
  };
}

module.exports = { acceptanceTest };
