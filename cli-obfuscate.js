'use strict';
// Leviathan Obfuscator CLI (JS) — node cli-obfuscate.js <file.lua> [--preset strong] [--seed 123] [-o out.lua] [--selftest]
const fs = require('fs');
const path = require('path');
const core = require('./core');

const args = process.argv.slice(2);
function printUsage() {
  console.log('Leviathan Obfuscator (JS) CLI');
  console.log('usage: node cli-obfuscate.js <file.lua> [--preset fast|balanced|strong|extreme|maximum] [--seed N] [-o out.lua] [--selftest]');
  console.log('       node cli-obfuscate.js --verify <obfuscated.lua>');
  console.log('       node cli-obfuscate.js --harness [--presets fast,balanced,strong] [--seeds 42,7]');
  console.log('       node cli-obfuscate.js --bench --preset strong');
  console.log('       node cli-obfuscate.js --redteam <file.lua> [--preset strong]');
  console.log('       node cli-obfuscate.js --acceptance   (our own deobf must NOT rebuild a working script)');
  console.log('       node cli-obfuscate.js --regression   (differential suite: original vs obfuscated, stdout + exit code)');
  console.log('       node cli-obfuscate.js --leakgate     (the script\'s global vocabulary must not appear in the output)');
  console.log('       node cli-obfuscate.js --namegate     (the name space must be unbounded and the payload must survive the emit)');
  console.log('       node cli-obfuscate.js --hooks        (AST hook registry unit tests)');
  console.log('       node cli-obfuscate.js --vmbench      (bytecode-VM execution cost, median of 3)');
  console.log('extra: --anti-hook 0|1 --anti-tamper 0|1 --anti-debug 0|1 --ast 0|1 --ast-hook 0|1 --protection 0|1|2 --bytecode 0|1');
  console.log('presets: ' + Object.keys(core.obfuscatePresets || {}).join(', '));
  console.log('tiers:   fast/balanced = transform · strong/extreme = program VM (loadstring) · maximum = bytecode VM (no source text at runtime)');
  console.log('example: node cli-obfuscate.js script.lua --preset strong -o script.obfuscated.lua');
}
const flags = { preset: 'strong', seed: null, out: null, selftest: false, verify: null, harness: false, bench: false, redteam: false, acceptance: false, regression: false, leakgate: false, namegate: false, hooks: false, vmbench: false, presets: null, seeds: null, antiHook: undefined, antiTamper: undefined, antiDebug: undefined, ast: undefined, astHook: undefined, protection: undefined, bytecode: undefined };
const positional = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--preset') flags.preset = args[++i] || 'strong';
  else if (a === '--seed') flags.seed = parseInt(args[++i], 10);
  else if (a === '-o' || a === '--out') flags.out = args[++i];
  else if (a === '--selftest') flags.selftest = true;
  else if (a === '--verify') flags.verify = args[++i];
  else if (a === '--harness') flags.harness = true;
  else if (a === '--bench') flags.bench = true;
  else if (a === '--redteam') flags.redteam = true;
  else if (a === '--acceptance') flags.acceptance = true;
  else if (a === '--regression') flags.regression = true;
  else if (a === '--leakgate') flags.leakgate = true;
  else if (a === '--namegate') flags.namegate = true;
  else if (a === '--hooks') flags.hooks = true;
  else if (a === '--vmbench') flags.vmbench = true;
  else if (a === '--presets') flags.presets = String(args[++i]).split(',').map((s) => s.trim()).filter(Boolean);
  else if (a === '--seeds') flags.seeds = String(args[++i]).split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => !Number.isNaN(n));
  else if (a === '--anti-hook') flags.antiHook = args[++i] === '1';
  else if (a === '--anti-tamper') flags.antiTamper = args[++i] === '1';
  else if (a === '--anti-debug') flags.antiDebug = args[++i] === '1';
  else if (a === '--ast') flags.ast = args[++i] === '1';
  else if (a === '--ast-hook' || a === '--ast-secret-hook') flags.astHook = args[++i] === '1';
  else if (a === '--protection') flags.protection = parseInt(args[++i], 10);
  else if (a === '--bytecode') flags.bytecode = args[++i] === '1';
  else if (a === '--help' || a === '-h') { printUsage(); process.exit(0); }
  else positional.push(a);
}

async function main() {
  if (flags.verify) {
    const p = path.isAbsolute(flags.verify) ? flags.verify : path.join(process.cwd(), flags.verify);
    if (!fs.existsSync(p)) { console.error('[verify] file not found: ' + p); process.exit(1); }
    const code = fs.readFileSync(p, 'utf8');
    const v = core.verifyIntegrity(code);
    console.log('[verify] ' + p);
    console.log(JSON.stringify(v, null, 2));
    process.exit(v.ok ? 0 : 1);
  }
  if (flags.vmbench) {
    console.log('[vmbench] bytecode-VM execution cost (median of 3, timing taken inside the script)…');
    const rep = await core.runVmBench({ preset: flags.preset || 'maximum', seed: flags.seed === null ? 42 : flags.seed });
    for (const r of rep.rows) {
      if (!r.ok) { console.log(r.name.padEnd(13), 'BUILD FAIL', r.error); continue; }
      console.log(r.name.padEnd(13), 'native=' + String(r.nativeMs).padStart(8) + 'ms',
        'vm=' + String(r.vmMs).padStart(9) + 'ms', 'ratio=' + String(r.ratio).padStart(6) + 'x',
        '| runs: ' + r.runs.join(', '));
    }
    process.exit(0);
  }
  if (flags.hooks) {
    console.log('[hooks] AST hook registry unit tests…');
    const rep = await core.runHookTests();
    for (const r of rep.results) console.log((r.ok ? 'PASS ' : 'FAIL ') + r.name, r.error || '');
    console.log('[hooks] ' + rep.passed + '/' + rep.total + (rep.ok ? ' PASS' : ' FAIL'));
    process.exit(rep.ok ? 0 : 1);
  }
  if (flags.regression) {
    console.log('[regression] differential suite: original vs obfuscated (stdout + exit code)…');
    const rep = await core.runRegression({ preset: flags.preset || 'maximum', seeds: flags.seeds || [42] });
    console.log('[regression] ' + rep.passed + '/' + rep.total + (rep.ok ? ' PASS' : ' FAIL'));
    for (const c of rep.cases.filter((x) => !x.ok)) console.log('FAIL', c.name, c.seed, '|', c.error);
    process.exit(rep.ok ? 0 : 1);
  }
  if (flags.namegate) {
    console.log('[namegate] the name space must be unbounded, unique and safe; the payload must survive the emit…');
    const rep = await core.runNameGate({});
    for (const c of rep.results) console.log((c.ok ? 'PASS ' : 'FAIL ') + c.name + (c.detail ? ' — ' + c.detail : ''));
    console.log('[namegate] ' + rep.passed + '/' + rep.total + (rep.ok ? ' PASS' : ' FAIL'));
    process.exit(rep.ok ? 0 : 1);
  }
  if (flags.leakgate) {
    console.log('[leakgate] the script\'s global vocabulary must not appear in the output…');
    const rep = await core.runLeakGate({ preset: flags.preset || 'maximum', seeds: flags.seeds || [42] });
    for (const c of rep.cases) console.log((c.ok ? 'PASS ' : 'FAIL ') + c.name.padEnd(28), c.error || ('globals=' + c.globals));
    console.log('[leakgate] ' + rep.passed + '/' + rep.total + (rep.ok ? ' PASS' : ' FAIL'));
    // the transform tiers do not encrypt: the rename pass is the only thing
    // that can hide a local there
    const tr = await core.runTransformRenameGate({ presets: ['fast', 'balanced'], seeds: flags.seeds || [42] });
    for (const c of tr.cases.filter((x) => !x.ok)) console.log('FAIL rename', c.name, c.preset, c.seed, '|', c.error);
    console.log('[leakgate] transform rename: ' + tr.passed + '/' + tr.total + (tr.ok ? ' PASS' : ' FAIL'));
    process.exit(rep.ok && tr.ok ? 0 : 1);
  }
  if (flags.harness) {
    console.log('[harness] corpus x presets x seeds (syntax + luau run + stdout compare)…');
    const rep = await core.runHarness({ presets: flags.presets || ['fast', 'balanced', 'strong'], seeds: flags.seeds || [42], checkIntegrity: true });
    console.log(JSON.stringify({ ok: rep.ok, total: rep.total, passed: rep.passed, failed: rep.failed, byPreset: rep.byPreset }, null, 2));
    for (const c of rep.cases.filter((x) => x.error)) console.log('FAIL', c.case, c.preset, c.seed, c.error);
    // the global-accessor fallback path is forced on: it never runs on a
    // normal build, so without this it would never be tested
    const fb = await core.runFallbackEnvGate({ preset: 'maximum', seeds: flags.seeds || [42] });
    console.log('[harness] forced-fallback env:', fb.passed + '/' + fb.total, fb.ok ? 'PASS' : 'FAIL');
    for (const c of fb.cases.filter((x) => x.error)) console.log('FAIL fallback', c.case, c.seed, c.error);
    const out = process.env.HARNESS_OUT || 'harness-report.json';
    fs.writeFileSync(out, JSON.stringify({ ...rep, fallbackEnv: fb }, null, 2));
    console.log('[harness] full report -> ' + out);
    process.exit(rep.ok && fb.ok ? 0 : 1);
  }
  if (flags.bench) {
    const { CORPUS } = require('./core/obfuscate/harness');
    for (const p of (flags.presets || [flags.preset])) {
      const b = core.runBench(CORPUS, p, flags.seeds ? flags.seeds[0] : 42);
      console.log('[bench] preset=' + p, 'totalMs=' + b.totalMs, 'avgMs=' + b.avgMs);
    }
    process.exit(0);
  }
  if (flags.acceptance) {
    const { acceptanceTest } = require('./core/obfuscate/acceptance');
    console.log('[acceptance] obfuscate -> our own deobfuscator -> can the recovered script still run?');
    const rep = await acceptanceTest({ presets: flags.presets || ['balanced', 'strong', 'extreme', 'maximum'], seeds: flags.seeds || [42] });
    console.log('[acceptance] ' + rep.summary);
    console.log('[acceptance] VM builds still crackable:', rep.vmLeaked, rep.vmLeaked === 0 ? '-> PASS' : '-> FAIL');
    for (const r of rep.results.filter((x) => x.isVm && x.recoveredWorks)) console.log('  LEAK', r.preset, r.case, 'seed=' + r.seed);
    process.exit(rep.ok ? 0 : 1);
  }
  if (flags.redteam) {
    const { redTeam } = require('./core/obfuscate/redteam');
    const target = positional[0] || path.join(__dirname, 'samples', 'sample-clean.lua');
    const p = path.isAbsolute(target) ? target : path.join(process.cwd(), target);
    if (!fs.existsSync(p)) { console.error('[redteam] file not found: ' + p); process.exit(1); }
    const source = fs.readFileSync(p, 'utf8');
    for (const preset of (flags.presets || [flags.preset])) {
      const rep = await redTeam(source, { preset, seed: flags.seeds ? flags.seeds[0] : 42, engineTimeout: 30000 });
      console.log('===== ' + preset + ' | generic engines recovered ' + rep.staticEnginesRecovered + '/' + rep.staticEnginesTested +
        ' | resistance ' + rep.resistanceScore + ' | dedicated engine leak ' + rep.dedicatedRecovered + ' =====');
      for (const r of rep.results) {
        const tag = r.ok ? (r.semantic && r.semantic.same ? 'FULL ' : r.partial ? 'PART ' : 'WEAK ') : r.rejected ? 'SKIP ' : 'FAIL ';
        console.log(' ', tag, r.kind.padEnd(7), r.engine.padEnd(13), 'leak', String(r.leakRatio).padEnd(6), 'bytes', String(r.outputBytes).padEnd(7), (r.error || '').slice(0, 60));
      }
    }
    process.exit(0);
  }
  if (!positional.length) { printUsage(); process.exit(1); }
  const input = positional[0];
  const p = path.isAbsolute(input) ? input : path.join(process.cwd(), input);
  if (!fs.existsSync(p)) { console.error('[obfuscate] file not found: ' + p); process.exit(1); }
  const source = fs.readFileSync(p, 'utf8');
  console.log('[obfuscate] input: ' + path.basename(p) + ' (' + source.length + ' bytes, preset=' + flags.preset + ')');
  const opts = { preset: flags.preset, seed: flags.seed === null ? undefined : flags.seed };
  if (flags.antiHook !== undefined) opts.antiHook = flags.antiHook;
  if (flags.antiTamper !== undefined) opts.antiTamper = flags.antiTamper;
  if (flags.antiDebug !== undefined) opts.antiDebug = flags.antiDebug;
  if (flags.ast !== undefined) opts.ast = flags.ast;
  if (flags.astHook !== undefined) opts.astSecretHook = flags.astHook;
  if (flags.protection !== undefined) opts.protectionLevel = flags.protection;
  if (flags.bytecode !== undefined) opts.bytecodeVM = flags.bytecode;
  const r = await core.obfuscateVerified(source, opts);
  if (!r.ok) { console.error('[obfuscate] FAILED: ' + r.error); process.exit(1); }
  const outFile = flags.out
    ? path.resolve(flags.out)
    : path.join(process.cwd(), path.basename(p).replace(/\.(lua|luau|txt)$/i, '') + '.obfuscated.lua');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, r.output);
  console.log('[obfuscate] DONE -> ' + outFile + ' (' + r.output.length + ' bytes, seed=' + (flags.seed === null ? 'random' : flags.seed) + ')');
  console.log('[obfuscate] stats:', JSON.stringify(r.stats));
  if (r.stats && r.stats.integrity) {
    const v = core.verifyIntegrity(r.output);
    if (v.error === 'no integrity header') {
      console.log('[verify] digest ' + r.stats.integrity + ' computed (not embedded — no fingerprint comment in the file)');
    } else {
      console.log('[verify] integrity ' + r.stats.integrity + ' -> ' + (v.ok ? 'OK' : 'MISMATCH ' + JSON.stringify(v)));
    }
  }
  const det = core.detect(r.output);
  console.log('[obfuscate] self-detect: ' + (det.engine || 'unknown') + ' ' + Math.round((det.confidence || 0) * 100) + '%');
  if (flags.selftest) {
    const rep = await core.selfTestObfuscation(source, { preset: flags.preset, seed: flags.seed, tryDeobf: true, tryDeobfEngine: 'leviathan' });
    console.log('[selftest]', JSON.stringify(rep.resistance || rep, null, 2));
    if (rep.deobfAttempt) console.log('[selftest] deobf attempt:', JSON.stringify(rep.deobfAttempt));
  }
  // exit promptly (core job queues keep loop alive otherwise)
  setTimeout(() => process.exit(0), 200);
}
main().catch((e) => { console.error('[obfuscate] error:', e && e.message || e); process.exit(1); });
