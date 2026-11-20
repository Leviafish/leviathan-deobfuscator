'use strict';
// JS pipeline stress: real-script corpus across presets x seeds, output-diffed
// against the luau baseline.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const core = require('./core');

const LUAU = path.join('vendor', 'luraph', 'bin', 'luau.exe');
const CORPUS = 'stress_corpus.lua';
const TMP = 'stress_out_js';
if (!fs.existsSync(TMP)) fs.mkdirSync(TMP, { recursive: true });

const source = fs.readFileSync(CORPUS, 'utf8');
let expected;
try {
  expected = execFileSync(LUAU, [CORPUS], { encoding: 'utf8', timeout: 30000 });
  console.log('BASELINE OK:\n' + expected);
} catch (e) {
  console.log('BASELINE FAIL:', (e.stderr || '').slice(0, 400));
  process.exit(1);
}

const presets = ['fast', 'balanced', 'strong', 'extreme', 'maximum'];
const seeds = [1, 7, 42, 99, 123, 777, 2024, 31337];
let total = 0;
const fails = [];

for (const preset of presets) {
  for (const seed of seeds) {
    total++;
    let out;
    try {
      const r = core.obfuscate(source, { preset, seed });
      if (!r || !r.ok) { fails.push([preset, seed, 'OBFAIL', String(r && r.error).slice(0, 150)]); continue; }
      out = r.output;
    } catch (e) {
      fails.push([preset, seed, 'THROW', String(e).slice(0, 160)]); continue;
    }
    const file = path.join(TMP, `${preset}_${seed}.lua`);
    fs.writeFileSync(file, out, 'utf8');
    try {
      const got = execFileSync(LUAU, [file], { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'pipe'] });
      if (got !== expected) {
        fails.push([preset, seed, 'DIFF', `got ${JSON.stringify(got.slice(0, 60))} want ${JSON.stringify(expected.slice(0, 60))}`]);
      }
    } catch (e) {
      const msg = (e.stderr || e.stdout || String(e)).split('\n')[0];
      fails.push([preset, seed, 'LUAU', msg.slice(0, 160)]);
    }
  }
}
console.log(`STRESS JS TOTAL: ${total}  FAIL: ${fails.length}`);
for (const f of fails.slice(0, 25)) console.log('FAIL:', f.join(' | '));
process.exit(fails.length ? 1 : 0);
