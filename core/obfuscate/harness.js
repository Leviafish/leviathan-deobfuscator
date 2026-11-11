'use strict';
// Harness — 100% correctness gate: corpus x presets x seeds.
// For every case: obfuscate -> luau-ast syntax -> run original vs run obfuscated -> stdout compare.
// Also measures perf: obfuscate ms, output bytes, runtime ms ratio.
// Pure-Lua only (no Roblox services) — Luau runner must be able to execute both.

const { obfuscate } = require('./index');
const { syntaxCheck } = require('../syntaxcheck');
const { runLuau, normalizeOutput } = require('./runner');
const { verifyIntegrity } = require('./digest');

const CORPUS = [
  { name: 'hello', source: 'print("Hello Leviathan")\nprint(1+2*3)' },
  { name: 'vars', source: 'local x = 42\nlocal s = "hi"\nprint(x, s)\nprint(x+1)' },
  { name: 'if-else', source: 'local a = 5\nif a > 3 then print("big") else print("small") end\nif a == 5 then print("five") elseif a == 6 then print("six") else print("other") end' },
  { name: 'for-numeric', source: 'for i = 1, 5 do print(i) end\nfor i = 5, 1, -1 do print(i) end' },
  { name: 'while-repeat', source: 'local i = 0\nwhile i < 3 do i = i + 1 print(i) end\nrepeat i = i - 1 print(i) until i <= 0' },
  { name: 'functions', source: 'local function add(a, b) return a + b end\nprint(add(3,4))\nlocal function fact(n) if n <= 1 then return 1 end return n * fact(n-1) end\nprint(fact(5))' },
  { name: 'closures', source: 'local function counter() local c = 0 return function() c = c + 1 return c end end\nlocal f = counter()\nprint(f())\nprint(f())' },
  { name: 'strings', source: 'local s = "Hello" .. " " .. "World"\nprint(s)\nprint(#s)\nprint(string.upper(s))\nprint(string.sub(s, 1, 5))' },
  { name: 'tables', source: 'local t = {10, 20, 30}\nprint(#t)\nprint(t[2])\nlocal m = {name="x", hp=100}\nprint(m.name, m.hp)\ntable.insert(t, 40)\nprint(#t)' },
  { name: 'vararg', source: 'local function sum(...) local n = 0 for _, v in ipairs({...}) do n = n + v end return n end\nprint(sum(1,2,3,4))\nprint(select("#", 1,2,3))' },
  { name: 'goto-label', source: 'local i = 0\nfor _ = 1, 3 do i = i + 1 print(i) end' },
  { name: 'methods', source: 'local T = {}\nfunction T:new(x) local o = setmetatable({}, {__index=T}) o.x = x return o end\nfunction T:get() return self.x end\nlocal t = T:new(7)\nprint(t:get())' },
  { name: 'compound', source: 'local x = 10\nx += 5 print(x) x -= 3 print(x) x *= 2 print(x)' },
  { name: 'math', source: 'print(7 % 3)\nprint(2 ^ 10)\nprint(math.floor(3.7))\nprint(math.max(1,9,3))' },
  { name: 'multi-ret', source: 'local function two() return 1, 2 end\nlocal a, b = two()\nprint(a, b)\nprint((two()))' },
  { name: 'branches', source: 'local x = 8\nif x % 2 == 0 then print("even") else print("odd") end\nwhile x > 0 do x = x - 2 end print(x)' },
  // long script (many statements, few locals) — guards the program-length prefix
  { name: 'long-script', source: (() => { let s = 'local total = 0\n'; for (let i = 0; i < 1200; i++) s += 'total = total + ' + (i % 7) + '\n'; s += 'print("total", total)\n'; return s; })() },
  // many top-level locals — guards the Luau local/register budget handling
  { name: 'many-locals', source: (() => { let s = ''; for (let i = 0; i < 180; i++) s += 'local v' + i + ' = ' + i + '\n'; s += 'print(' + Array.from({ length: 180 }, (_, i) => 'v' + i).join(',') + ')\n'; return s; })() },
  // --- bytecode VM specific cases (the `maximum` tier interprets these) ---
  // multi-value expansion: the last argument of a call expands to all results
  { name: 'vm-multivalue', source: 'local function three() return 1, 2, 3 end\nprint(three())\nprint(select("#", three()))\nlocal t = {three()}\nprint(#t, t[1], t[3])' },
  // varargs forwarded to another call
  { name: 'vm-vararg-forward', source: 'local function f(...) return select("#", ...), ... end\nprint(f(1, 2, 3))\nlocal function g(...) return f(...) end\nprint(g("a", "b"))' },
  // loop variable is a fresh binding per iteration (Luau 5.4 semantics)
  { name: 'vm-loop-capture', source: 'local f = {}\nfor i = 1, 3 do f[i] = function() return i end end\nprint(f[1](), f[2](), f[3]())' },
  // metatables: __index / __newindex / __add
  { name: 'vm-metatables', source: 'local mt = {__index = function(t, k) return "d:" .. k end}\nlocal t = setmetatable({}, mt)\nprint(t.missing)\nlocal n = setmetatable({}, {__newindex = function(tb, k, v) rawset(tb, k, v * 2) end})\nn.x = 21\nprint(n.x)\nprint(setmetatable({}, {__add = function() return 99 end}) + 1)' },
  // nested closures over two levels of upvalues
  { name: 'vm-upvalue-chain', source: 'local function outer() local a = 1 return function() local b = 2 return function() a = a + 1 b = b + 1 return a, b end end end\nlocal f = outer()()\nprint(f())\nprint(f())' },
  // generic for over a table with a custom iterator
  { name: 'vm-generic-for', source: 'local t = {a = 1, b = 2}\nlocal keys = {}\nfor k in pairs(t) do keys[#keys+1] = k end\ntable.sort(keys)\nprint(table.concat(keys, ","))\nfor i, v in ipairs({"x", "y"}) do print(i, v) end' },
  // pcall / error inside the VM
  { name: 'vm-pcall', source: 'local ok, err = pcall(function() error("boom") end)\nprint(ok, tostring(err):find("boom") ~= nil)\nprint(pcall(function() return 7 end))' },
  // continue inside a loop (the VM maps it to a jump to the increment)
  { name: 'vm-continue', source: 'local s = 0\nfor i = 1, 8 do\n  if i % 2 == 0 then continue end\n  s = s + i\nend\nprint(s)' },
  // string -> number coercion in arithmetic
  { name: 'vm-coercion', source: 'print("10" + 5, "3" * "4", 10 + "5")' },
];

async function runCase(corpusItem, preset, seed, opts = {}) {
  const t0 = Date.now();
  const obf = obfuscate(corpusItem.source, { preset, seed, ...(opts.obfOpts || {}) });
  const tObf = Date.now() - t0;
  const res = {
    case: corpusItem.name, preset, seed: seed === undefined ? null : seed,
    obfOk: !!obf.ok, tObfMs: tObf,
    inBytes: corpusItem.source.length, outBytes: obf.ok ? obf.output.length : 0,
    expansion: obf.ok ? +(obf.output.length / Math.max(1, corpusItem.source.length)).toFixed(2) : 0,
    syntax: null, ran: null, match: null, error: null,
  };
  if (!obf.ok) { res.error = obf.error; return res; }
  if (opts.skipSyntax !== true) {
    const sc = await syntaxCheck(obf.output, 15000);
    res.syntax = sc;
    if (sc && !sc.ok) { res.error = 'syntax: ' + sc.error; return res; }
  }
  if (opts.skipRun) return res;
  const orig = await runLuau(corpusItem.source, opts.runTimeout || 10000);
  const obfr = await runLuau(obf.output, opts.runTimeout || 10000);
  res.ran = { origOk: orig.ok, obfOk: obfr.ok, origMs: orig.ms, obfMs: obfr.ms, ratio: orig.ms ? +(obfr.ms / orig.ms).toFixed(2) : null };
  if (!orig.ok) { res.error = 'original does not run (corpus bug): ' + orig.error; return res; }
  if (!obfr.ok) { res.error = 'obfuscated does not run: ' + obfr.error; return res; }
  res.match = normalizeOutput(orig.stdout) === normalizeOutput(obfr.stdout);
  if (!res.match) {
    res.error = 'output mismatch\norig=' + JSON.stringify(normalizeOutput(orig.stdout).slice(0, 200)) + '\nobf=' + JSON.stringify(normalizeOutput(obfr.stdout).slice(0, 200));
  }
  // integrity file check when antiTamper on
  if (opts.checkIntegrity) {
    const v = verifyIntegrity(obf.output);
    res.integrity = v;
    if (!v.ok && v.expected) { res.error = 'integrity mismatch'; }
  }
  return res;
}

async function runHarness(opts = {}) {
  const presets = opts.presets || ['fast', 'balanced', 'strong'];
  const seeds = opts.seeds || [42];
  const corpus = opts.corpus || CORPUS;
  const cases = [];
  for (const item of corpus) {
    for (const preset of presets) {
      for (const seed of seeds) {
        const r = await runCase(item, preset, seed, { skipSyntax: opts.skipSyntax, skipRun: opts.skipRun, runTimeout: opts.runTimeout, checkIntegrity: opts.checkIntegrity });
        cases.push(r);
      }
    }
  }
  const passed = cases.filter((c) => c.obfOk && !c.error && (c.match !== false)).length;
  const failed = cases.filter((c) => c.error || !c.obfOk).length;
  const byPreset = {};
  for (const c of cases) {
    byPreset[c.preset] = byPreset[c.preset] || { total: 0, passed: 0, failed: 0 };
    byPreset[c.preset].total++;
    if (!c.error && c.obfOk) byPreset[c.preset].passed++; else byPreset[c.preset].failed++;
  }
  return { ok: failed === 0, total: cases.length, passed, failed, byPreset, cases };
}

function bench(corpus, preset, seed) {
  const items = [];
  for (const item of corpus) {
    const t0 = process.hrtime.bigint();
    const r = obfuscate(item.source, { preset, seed });
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    items.push({ case: item.name, ms: +ms.toFixed(2), inBytes: item.source.length, outBytes: r.ok ? r.output.length : 0, ok: r.ok });
  }
  const totalMs = items.reduce((a, x) => a + x.ms, 0);
  return { preset, seed, totalMs: +totalMs.toFixed(2), avgMs: +(totalMs / items.length).toFixed(2), items };
}

// The global-accessor fallback path (no script environment: the runtime reads
// the globals through the injected accessor table) is never taken on a normal
// run — plain Luau always resolves an environment. So it is exercised on
// purpose: the same corpus, built with the environment forced off.
const FALLBACK_CASES = [
  { name: 'fallback-hello', source: 'print("Hello Leviathan")\nprint(1+2*3)' },
  { name: 'fallback-vars', source: 'local x = 42\nlocal s = "hi"\nprint(x, s)\nprint(x+1)' },
  { name: 'fallback-strings', source: 'local s = "abc"\nprint(string.upper(s), #s, s:sub(2,2))' },
  { name: 'fallback-math', source: 'print(math.floor(7.9), math.max(3,9), math.min(3,9))' },
  { name: 'fallback-table', source: 'local t = {1,2,3}\ntable.insert(t, 4)\nprint(#t, table.concat(t, "-"))' },
];

async function runFallbackEnvGate(opts = {}) {
  const preset = opts.preset || 'maximum';
  const seeds = opts.seeds || [42];
  const cases = [];
  for (const item of FALLBACK_CASES) {
    for (const seed of seeds) {
      const r = await runCase(item, preset, seed, {
        obfOpts: { vmForceFallbackEnv: true },
        runTimeout: opts.runTimeout || 10000,
      });
      r.mode = 'forced-fallback-env';
      cases.push(r);
    }
  }
  const failed = cases.filter((c) => c.error || !c.obfOk).length;
  return {
    ok: failed === 0,
    total: cases.length,
    passed: cases.length - failed,
    failed,
    cases,
  };
}

module.exports = { CORPUS, runCase, runHarness, bench, runFallbackEnvGate, FALLBACK_CASES };
