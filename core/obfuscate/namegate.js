'use strict';
// ---------------------------------------------------------------------------
// namegate.js — the gate for the two name-space failure modes.
//
// 1. THE NAME SPACE
//    Every generated name used to come out of a finite pool: a random draw
//    from a fixed alphabet (redrawn each time, no memory) or a fixed list of
//    50 word pairs. Two draws could return the same name (measured: 133
//    repeats in 200 000), the pool could be exhausted, and a drawn name was
//    never checked against the Lua/Luau keyword list or against the names the
//    script and the VM runtime already own.
//
//    The gate asserts the properties the new factory guarantees:
//      * UNBOUNDED   — 200 000 names from ONE factory, no repeats;
//      * SAFE        — not one of them is a keyword, and every one is a valid
//                      Lua identifier;
//      * AWARE       — not one of them is in the forbidden set;
//      * SHARED      — two components drawing from the same build's factory
//                      never produce the same name.
//
// 2. THE PAYLOAD
//    The runtime's identifier rename is a global /\bNAME\b/ replace. The
//    base64 alphabet contains '/' and '+', which are word boundaries, so a
//    runtime identifier can occur INSIDE the encrypted image. When the image
//    was injected before the rename, the rename rewrote it and the build died
//    at runtime ("bad vm image" / arithmetic on nil inside the interpreter).
//
//    The gate asserts the payload survives the emit EXACTLY, across many
//    seeds and across image sizes.
// ---------------------------------------------------------------------------

const { createRng } = require('./rng');
const names = require('./names');
const lexer = require('./lexer');
const transforms = require('./transforms');
const { RUNTIME_IDENTS } = require('./vm/emit');

const KEYWORDS = lexer.LUA_KEYWORDS;

// ---------------------------------------------------------------------------
// 1. the name space
// ---------------------------------------------------------------------------
function checkNameSpace(verbose) {
  const results = [];
  const fail = (name, detail) => results.push({ ok: false, name, detail });

  // --- unbounded + unique + safe ---
  {
    const N = 200000;
    const rng = createRng(20240613);
    const forbidden = new Set(['game', 'print', 'shared', 'script', 'plugin', 'workspace']);
    const factory = names.factoryFor(rng, forbidden);
    const seen = new Set();
    let dupes = 0;
    let keywordHits = 0;
    let forbiddenHits = 0;
    let badIdent = 0;
    for (let i = 0; i < N; i++) {
      const n = factory.next('mixed');
      if (seen.has(n)) dupes++;
      seen.add(n);
      if (KEYWORDS.has(n)) keywordHits++;
      if (forbidden.has(n)) forbiddenHits++;
      if (!names.isSafeIdentifier(n)) badIdent++;
    }
    if (dupes) fail('names are unique', dupes + ' repeats in ' + N + ' draws');
    if (keywordHits) fail('no name is a keyword', keywordHits + ' keywords');
    if (forbiddenHits) fail('no name is in the forbidden set', forbiddenHits + ' hits');
    if (badIdent) fail('every name is a valid identifier', badIdent + ' malformed');
    if (!dupes && !keywordHits && !forbiddenHits && !badIdent) {
      results.push({ ok: true, name: 'names are unique, safe and forbidden-aware (' + N + ' draws from one factory)' });
    }
  }

  // --- the factory is shared: two components, one build, no overlap ---
  {
    const rng = createRng(777);
    const factory = names.factoryFor(rng);
    const a = [];
    const b = [];
    for (let i = 0; i < 5000; i++) a.push(factory.next('mixed'));
    for (let i = 0; i < 5000; i++) b.push(factory.next('mixed'));
    const setA = new Set(a);
    const overlap = b.filter((n) => setA.has(n));
    if (overlap.length) fail('one factory per build', overlap.length + ' overlaps');
    else results.push({ ok: true, name: 'one factory per build — two components never collide' });
  }

  // --- the counter really is unbounded: a fresh factory with a high counter ---
  {
    const rng = createRng(31337);
    const factory = names.factoryFor(rng);
    for (let i = 0; i < 1000; i++) factory.next('mixed');
    const last = factory.next('mixed');
    if (!names.isSafeIdentifier(last)) fail('the counter is unbounded', 'malformed name after 1000 draws');
    else results.push({ ok: true, name: 'the counter is unbounded (1000+ draws stay valid)' });
  }

  // --- the rename never lands on a script identifier ---
  {
    const src = [
      'local shared = 1',
      'local function f()',
      '  local script = 2',
      '  return script + shared',
      'end',
      'print(f(), game, shared)',
    ].join('\n') + '\n';
    const tokens = lexer.tokenize(src);
    const scriptNames = new Set();
    for (const t of tokens) if (t.kind === 'name') scriptNames.add(t.value);
    const rng = createRng(99);
    names.factoryFor(rng).forbidAll(scriptNames);
    const nextId = transforms.makeNameFactory(rng, 'random', [...scriptNames]);
    const declared = lexer.collectDeclaredLocals(tokens);
    let hits = 0;
    for (const _ of declared) {
      const n = nextId('random');
      if (scriptNames.has(n)) hits++;
    }
    if (hits) fail('a generated name never shadows a script name', hits + ' collisions');
    else results.push({ ok: true, name: 'a generated name never shadows a script name' });
  }

  // --- the runtime's own identifiers can never be produced ---
  {
    const rng = createRng(4242);
    const factory = names.factoryFor(rng);
    factory.forbidAll(RUNTIME_IDENTS);
    let hits = 0;
    for (let i = 0; i < 50000; i++) {
      if (RUNTIME_IDENTS.includes(factory.next('mixed'))) hits++;
    }
    if (hits) fail('a generated name never equals a runtime identifier', hits + ' collisions');
    else results.push({ ok: true, name: 'a generated name never equals a runtime identifier' });
  }

  return results;
}

// ---------------------------------------------------------------------------
// 2. the payload survives the emit
// ---------------------------------------------------------------------------
function checkPayloadIntegrity(verbose) {
  const results = [];
  const fail = (name, detail) => results.push({ ok: false, name, detail });
  const parser = require('../lua-parser');
  const { compileProgram } = require('./vm/compiler');
  const { serializeProgram, emitVmChunk } = require('./vm/emit');
  const { permute } = require('./vm/opcodes');

  // A program big enough that the image is several chunks: the hit rate of
  // the old bug grew with the image size.
  const body = [];
  for (let i = 0; i < 220; i++) body.push('  t[' + i + '] = ' + i + ' * 3 + "padpadpad"');
  const SRC = 'local t = {}\n' + body.join('\n') + '\nprint(#t)\n';

  const SEEDS = 400;
  let checked = 0;
  let badChunks = 0;
  let badAlphabet = 0;
  let badMagic = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const rng = createRng(seed);
    let emitted;
    try {
      const program = compileProgram(parser.parse(SRC));
      const opMap = permute(rng);
      const image = serializeProgram(program, opMap, 'LVB2');
      emitted = emitVmChunk(image, rng, { globals: program.globals, opcodeMap: opMap, magic: 'LVB2' });
    } catch (e) {
      fail('the payload survives the emit', 'seed ' + seed + ' threw: ' + e.message);
      break;
    }
    checked++;
    const shipped = [];
    const re = /^\s*"([A-Za-z0-9+/=]*)",?\s*$/gm;
    let m;
    while ((m = re.exec(emitted.code)) !== null) shipped.push(m[1]);
    if (shipped.length !== emitted.chunks.length) {
      badChunks++;
      continue;
    }
    for (let i = 0; i < emitted.chunks.length; i++) {
      if (shipped[i] !== emitted.chunks[i]) { badChunks++; break; }
    }
    const alpha = (emitted.code.match(/local \w+ = "([A-Za-z0-9+/=]{64})"/) || [])[1];
    if (alpha !== undefined && alpha !== emitted.alphabet) badAlphabet++;
    // the magic is compared against the header check in the runtime; the
    // `raw` local is renamed per build, so the pattern anchors on the
    // comparison, not on the identifier
    const mg = (emitted.code.match(/~=\s*"([A-Za-z0-9]{4})"\s*then/) || [])[1];
    if (mg !== undefined && mg !== 'LVB2') badMagic++;
    if (mg === undefined) badMagic++;
  }
  if (badChunks) fail('the image chunk table survives the emit', badChunks + '/' + checked + ' builds corrupted');
  else results.push({ ok: true, name: 'the image chunk table survives the emit (' + checked + ' seeds, multi-chunk images)' });
  if (badAlphabet) fail('the base64 alphabet survives the emit', badAlphabet + '/' + checked + ' builds corrupted');
  else results.push({ ok: true, name: 'the base64 alphabet survives the emit (' + checked + ' seeds)' });
  if (badMagic) fail('the image magic survives the emit', badMagic + '/' + checked + ' builds corrupted');
  else results.push({ ok: true, name: 'the image magic survives the emit (' + checked + ' seeds)' });
  return results;
}

// ---------------------------------------------------------------------------
// 3. the opcode dispatch chain
// ---------------------------------------------------------------------------
function checkOpcodeCoverage(verbose) {
  const results = [];
  const fail = (name, detail) => results.push({ ok: false, name, detail });
  const fs = require('fs');
  const { OP, OP_NAMES, assertDispatchCoverage, UNIMPLEMENTED } = require('./vm/opcodes');
  const runtime = fs.readFileSync(require('path').join(__dirname, 'vm', 'runtime.js'), 'utf8');
  const chain = [];
  const re = /\bop\s*==\s*(\d+)/g;
  let m;
  while ((m = re.exec(runtime)) !== null) chain.push(Number(m[1]));

  try {
    assertDispatchCoverage(chain);
    results.push({ ok: true, name: 'the dispatch chain implements every opcode exactly once (' + chain.length + ' arms)' });
  } catch (e) {
    fail('the dispatch chain implements every opcode exactly once', e.message);
  }

  // every opcode the COMPILER can emit must be implemented
  const compiler = fs.readFileSync(require('path').join(__dirname, 'vm', 'compiler.js'), 'utf8');
  const harden = fs.readFileSync(require('path').join(__dirname, 'vm', 'harden.js'), 'utf8');
  const used = new Set();
  const useRe = /OP\.([A-Z_]+)/g;
  for (const text of [compiler, harden]) {
    let mm;
    while ((mm = useRe.exec(text)) !== null) used.add(mm[1]);
  }
  const implemented = new Set(chain);
  const missing = [...used].filter((n) => OP[n] !== undefined && !implemented.has(OP[n]));
  if (missing.length) {
    fail('every opcode the compiler can emit is implemented', missing.join(', ') + ' would die with "bad vm opcode"');
  } else {
    results.push({ ok: true, name: 'every opcode the compiler can emit is implemented (' + used.size + ' opcodes)' });
  }
  return results;
}

// ---------------------------------------------------------------------------
// 4. no seed can emit a broken build
// ---------------------------------------------------------------------------
//
// The name space is unbounded now, but "unbounded" is a claim, not a proof.
// This builds and RUNS the same program across many seeds and asserts that
// every build parses, passes the syntax check and produces byte-identical
// stdout and the same exit code as the original.
//
// A seed that emitted an unsupported token, a colliding name or a corrupted
// payload would show up here as a divergence.
async function checkSeedSweep(opts = {}) {
  const results = [];
  const fail = (name, detail) => results.push({ ok: false, name, detail });
  const { obfuscate } = require('./index');
  const { runLuau, normalizeOutput } = require('./runner');
  const { syntaxCheck } = require('../../core/syntaxcheck');

  const PROGRAMS = [
    {
      name: 'names-and-tables',
      source: [
        'local t = { a = 1, b = 2 }',
        'local function pick(k) return t[k] end',
        'for i = 1, 5 do t[i] = i * 3 end',
        'print(t.a, t.b, t[5], pick("a"))',
        'local same = { same = 7 }',
        'print(same.same)',
      ].join('\n') + '\n',
    },
    {
      name: 'metatables-and-errors',
      source: [
        'local mt = { __index = function(_, k) return k .. "!" end }',
        'local t = setmetatable({}, mt)',
        'print(t.hello)',
        'local ok, err = pcall(function() local n = nil; return n.x end)',
        'print(ok, tostring(err):match("attempt to index nil") ~= nil)',
      ].join('\n') + '\n',
    },
    {
      name: 'calls-and-strings',
      source: [
        'local function f(a, b) return a + b end',
        'print(f"x", f(1, 2))',
        'print(("a"):upper(), #"hello")',
        'local s = "world"',
        'print(s:lower(), s:sub(2, 3))',
      ].join('\n') + '\n',
    },
  ];

  const SEEDS = Number(opts.seeds) || 40;
  let builds = 0;
  let divergences = 0;
  const bad = [];
  for (const prog of PROGRAMS) {
    const original = await runLuau(prog.source, 20000);
    const expected = normalizeOutput(original.stdout);
    for (let seed = 1; seed <= SEEDS; seed++) {
      const built = obfuscate(prog.source, { preset: 'maximum', seed });
      if (!built.ok) { divergences++; bad.push(prog.name + ' seed ' + seed + ': build refused (' + built.error + ')'); continue; }
      builds++;
      const sc = await syntaxCheck(built.output, 20000);
      if (sc && !sc.ok) { divergences++; bad.push(prog.name + ' seed ' + seed + ': syntax ' + sc.error); continue; }
      const run = await runLuau(built.output, 20000);
      if (run.timedOut) { divergences++; bad.push(prog.name + ' seed ' + seed + ': timed out'); continue; }
      if (run.exitCode !== original.exitCode || normalizeOutput(run.stdout) !== expected) {
        divergences++;
        bad.push(prog.name + ' seed ' + seed + ': exit ' + original.exitCode + '->' + run.exitCode
          + ' stdout ' + JSON.stringify(expected) + ' -> ' + JSON.stringify(normalizeOutput(run.stdout)));
      }
    }
  }
  if (divergences) {
    fail('no seed emits a broken build (' + builds + ' builds)', divergences + ' divergences — ' + bad.slice(0, 4).join(' | '));
  } else {
    results.push({ ok: true, name: 'no seed emits a broken build (' + builds + ' builds across ' + SEEDS + ' seeds)' });
  }
  return results;
}

async function runNameGate(opts = {}) {
  const results = [];
  results.push(...checkNameSpace(opts.verbose));
  results.push(...checkPayloadIntegrity(opts.verbose));
  results.push(...checkOpcodeCoverage(opts.verbose));
  const sweep = await checkSeedSweep(opts);
  results.push(...sweep);
  const failed = results.filter((r) => !r.ok);
  if (opts.verbose !== false) {
    for (const r of results) {
      console.log((r.ok ? 'PASS ' : 'FAIL ') + r.name + (r.detail ? ' — ' + r.detail : ''));
    }
  }
  return { total: results.length, passed: results.length - failed.length, failed: failed.length, results, ok: failed.length === 0 };
}

module.exports = { runNameGate, checkNameSpace, checkPayloadIntegrity, checkOpcodeCoverage, checkSeedSweep };
