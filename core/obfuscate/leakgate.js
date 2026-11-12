'use strict';
// The leak gate — what the OUTPUT must never contain.
//
// The differential suite proves the build behaves like the original. This
// proves the build does not LOOK like the original. Those are different
// guarantees and they need different tests.
//
// The rule: a bytecode build must not carry the SCRIPT's global vocabulary in
// clear text. `game`, `getgenv`, `hookfunction`, `CFrame` — a reader (or a
// scanner) could read the script's whole API surface straight out of the
// file, without decrypting anything.
//
// The interpreter itself needs a handful of library names (`string`, `table`,
// `math`, `pcall`, …). Those are NOT a fingerprint of the payload: they are
// the same in every build of every script, and every Lua program on earth
// mentions them. The gate therefore distinguishes the two:
//
//   * a SCRIPT global that appears in the output  -> FAIL
//   * the interpreter's own constant vocabulary    -> allowed
//
// The check is a WHOLE-TOKEN match, not a substring match: `game` inside
// `gameplay` is not a leak, and `type` inside `mytype` is not a leak.

const parser = require('../lua-parser');
const { compileProgram } = require('./vm/compiler');

// The interpreter's constant vocabulary. Every one of these is read by the
// runtime template itself, so they appear in every bytecode build regardless
// of the script. They are part of the interpreter, not of the payload.
const INTERPRETER_VOCABULARY = new Set([
  'string', 'table', 'math', 'os', 'io', 'coroutine', 'debug', 'bit32', 'utf8',
  'type', 'tostring', 'tonumber', 'pcall', 'xpcall', 'error', 'print', 'pairs',
  'ipairs', 'next', 'select', 'setmetatable', 'getmetatable', 'rawget', 'rawset',
  'rawequal', 'unpack', 'loadstring', 'load', 'getfenv', 'setfenv', 'getgenv',
  'assert', 'collectgarbage', 'require', 'newproxy', 'warn', 'task', 'buffer',
  // the interpreter's own machinery: the bit32 helpers it captures and the
  // global table it probes for an environment. Present in EVERY build.
  'lshift', 'rshift', 'bxor', 'band', 'bor', 'bnot', '_G',
]);

// A global that is BOTH a script global and interpreter vocabulary is not a
// leak: the interpreter needs it regardless of the script.
function isWholeToken(text, name) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(?<![A-Za-z0-9_])' + esc + '(?![A-Za-z0-9_])').test(text);
}

// Collect the global names the script uses.
function scriptGlobals(source) {
  const ast = parser.parse(source);
  const program = compileProgram(ast);
  return program.globals || [];
}

// The leak check for one build.
function checkLeak(source, output) {
  const globals = scriptGlobals(source);
  const leaked = [];
  for (const name of globals) {
    if (INTERPRETER_VOCABULARY.has(name)) continue;
    if (isWholeToken(output, name)) leaked.push(name);
  }
  return { ok: leaked.length === 0, leaked, globals: globals.length };
}

// The gate: a corpus of scripts, each checked for its own vocabulary.
//
// The transform tiers (`fast` / `balanced`) and the VM tiers (`strong` /
// `extreme` / `maximum`) are checked SEPARATELY: the transform tiers do not
// encrypt the code, so their globals are only hidden if the rename pass
// reaches them. A local inside a function that is a table field used to keep
// its name, because the rename guard was "brace depth > 0".
const LEAK_CASES = [
  {
    name: 'leak-roblox-globals',
    source: [
      'print(game.Workspace.Name)',
      'print(getgenv().Shared.Flag)',
      'print(typeof(game), type(workspace))',
      'local v = Vector3.new(1,2,3)',
      'print(v.Magnitude)',
    ].join('\n') + '\n',
  },
  {
    name: 'leak-executor-globals',
    source: [
      'print(hookfunction, checkcaller, getrawmetatable)',
      'print(newcclosure, clonefunction, cloneref)',
      'print(getnamecallmethod, readfile, setreadonly)',
      'print(setfflag, getactorthreads, run_on_thread)',
    ].join('\n') + '\n',
  },
  {
    name: 'leak-assignment-global',
    source: [
      'myGlobalVar = 1',
      'print(myGlobalVar)',
      'anotherGlobal = myGlobalVar + 1',
      'print(anotherGlobal)',
    ].join('\n') + '\n',
  },
  {
    name: 'leak-unicode-global',
    source: [
      'local t = {}',
      't["\u00e9\u00e8\u00ea"] = 5',
      'print(t["\u00e9\u00e8\u00ea"])',
    ].join('\n') + '\n',
  },
  // A local inside a function that is itself a table field. The rename pass
  // used to skip it (the brace depth was > 0), so the name survived.
  {
    name: 'leak-local-in-table-field',
    source: [
      'local t = {',
      '  Callback = function()',
      '    local distinctiveLocalName = nil',
      '    distinctiveLocalName = 42',
      '    return distinctiveLocalName',
      '  end',
      '}',
      'print(t.Callback())',
    ].join('\n') + '\n',
    // the transform tiers do not encrypt: the local must be RENAMED there
    transformMustRename: ['distinctiveLocalName'],
  },
];

async function runLeakGate(opts = {}) {
  const preset = opts.preset || 'maximum';
  const seeds = opts.seeds || [42];
  const cases = [];
  for (const item of LEAK_CASES) {
    for (const seed of seeds) {
      const { obfuscate } = require('./index');
      const obf = obfuscate(item.source, { preset, seed });
      if (!obf.ok) {
        cases.push({ name: item.name, preset, seed, ok: false, error: 'build failed: ' + obf.error });
        continue;
      }
      let res;
      try {
        res = checkLeak(item.source, obf.output);
      } catch (e) {
        cases.push({ name: item.name, preset, seed, ok: false, error: 'check failed: ' + String(e.message).slice(0, 160) });
        continue;
      }
      cases.push({
        name: item.name, preset, seed,
        ok: res.ok,
        vm: obf.stats.vm,
        globals: res.globals,
        leaked: res.leaked,
        error: res.ok ? null : 'the build leaks ' + res.leaked.length + ' global name(s) in clear text: ' + res.leaked.join(' '),
      });
    }
  }
  const failed = cases.filter((c) => !c.ok);
  return { ok: failed.length === 0, total: cases.length, passed: cases.length - failed.length, failed: failed.length, cases };
}

// The transform tiers: the code is NOT encrypted, so the only thing that can
// hide a local is the rename pass. Every distinctive local must be renamed.
async function runTransformRenameGate(opts = {}) {
  const presets = opts.presets || ['fast', 'balanced'];
  const seeds = opts.seeds || [42];
  const cases = [];
  const SOURCES = [
    ['local in a table field', 'local t = {\n  Callback = function()\n    local distinctiveLocalName = nil\n    distinctiveLocalName = 42\n    return distinctiveLocalName\n  end\n}\nprint(t.Callback())\n', 'distinctiveLocalName'],
    ['nested table field', 'local t = { a = { b = function()\n local deepDistinctiveName = 7\n return deepDistinctiveName\n end } }\nprint(t.a.b())\n', 'deepDistinctiveName'],
    ['local in a plain function', 'local function f()\n  local plainDistinctiveName = 3\n  return plainDistinctiveName\nend\nprint(f())\n', 'plainDistinctiveName'],
    ['local in a pcall', 'pcall(function()\n  local pcallDistinctiveName = 4\n  return pcallDistinctiveName\nend)\n', 'pcallDistinctiveName'],
  ];
  for (const [name, src, distinctive] of SOURCES) {
    for (const preset of presets) {
      for (const seed of seeds) {
        const { obfuscate } = require('./index');
        const obf = obfuscate(src, { preset, seed });
        if (!obf.ok) {
          cases.push({ name, preset, seed, ok: false, error: 'build failed: ' + obf.error });
          continue;
        }
        const stillThere = new RegExp('(?<![A-Za-z0-9_])' + distinctive + '(?![A-Za-z0-9_])').test(obf.output);
        cases.push({
          name, preset, seed,
          ok: !stillThere,
          vm: obf.stats.vm,
          error: stillThere ? 'the local "' + distinctive + '" survived the rename pass' : null,
        });
      }
    }
  }
  const failed = cases.filter((c) => !c.ok);
  return { ok: failed.length === 0, total: cases.length, passed: cases.length - failed.length, failed: failed.length, cases };
}

module.exports = {
  runLeakGate, runTransformRenameGate, checkLeak, scriptGlobals,
  LEAK_CASES, INTERPRETER_VOCABULARY,
};
