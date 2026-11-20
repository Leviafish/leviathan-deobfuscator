'use strict';
// JS pipeline fuzz: obfuscate print("hi") across presets x seeds,
// luau-verify every output (parse + execute + expected stdout).
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const core = require('./core');

const LUAU = path.join('vendor', 'luraph', 'bin', 'luau.exe');
const TMP = path.join('fuzz_out_js');
if (!fs.existsSync(TMP)) fs.mkdirSync(TMP, { recursive: true });

const SCRIPT = 'print("hi")';
const presets = ['fast', 'balanced', 'strong', 'extreme', 'maximum'];
const seeds = [];
for (let i = 1; i <= 20; i++) seeds.push(i);

let total = 0, fails = 0;
const failLog = [];
for (const preset of presets) {
  for (const seed of seeds) {
    total++;
    let out;
    try {
      const r = core.obfuscate(SCRIPT, { preset, seed });
      if (!r || !r.ok) { fails++; failLog.push([preset, seed, 'OBFAIL', r && r.error]); continue; }
      out = r.output;
    } catch (e) {
      fails++; failLog.push([preset, seed, 'THROW', String(e).slice(0, 200)]); continue;
    }
    const file = path.join(TMP, `${preset}_${seed}.lua`);
    fs.writeFileSync(file, out, 'utf8');
    try {
      const r = execFileSync(LUAU, [file], { encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'] });
      if (!/hi/.test(r)) { fails++; failLog.push([preset, seed, 'NOOUT', JSON.stringify(r.slice(0, 80))]); }
    } catch (e) {
      const msg = (e.stderr || e.stdout || String(e)).split('\n')[0];
      fails++; failLog.push([preset, seed, 'LUAU', msg.slice(0, 160)]);
    }
  }
}
console.log(`JS FUZZ TOTAL: ${total}  FAIL: ${fails}`);
for (const f of failLog.slice(0, 30)) console.log('FAIL:', f.join(' | '));
process.exit(fails ? 1 : 0);
