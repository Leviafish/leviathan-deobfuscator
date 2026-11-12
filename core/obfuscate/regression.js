'use strict';
// Regression — the differential suite for the semantic fixes.
//
// Every case runs the ORIGINAL under plain Luau and the OBFUSCATED build
// under the same runner, then compares stdout AND the exit code. Comparing
// the exit code matters: a case whose original legitimately errors (a
// mismatched __lt handler, for example) is still a valid test — what must
// match is that the obfuscated build fails the same way.
//
// These are the cases that caught the V1..V6 divergences. They are kept as
// executable specification: a fix is only real when this file stays green.

const { obfuscate } = require('./index');
const { runLuau, normalizeOutput } = require('./runner');
const { syntaxCheck } = require('../syntaxcheck');

const CASES = [
  // --- V1: a protected metatable must not disable the metamethods -----------
  {
    name: 'vm-metatable-index',
    source: 'local mt={__index=function(_,k) return "D:"..k end,__metatable="Locked"}\n'
      + 'local t=setmetatable({},mt)\nprint(t.missing)\n',
  },
  {
    name: 'vm-metatable-newindex',
    source: 'local mt={__newindex=function(tb,k,v) rawset(tb,k,v*2) end,__metatable="L"}\n'
      + 'local t=setmetatable({},mt)\nt.x=21\nprint(t.x)\n',
  },
  {
    name: 'vm-metatable-call',
    source: 'local mt={__call=function(self,a) return "CALLED" end,__metatable="L"}\n'
      + 'local t=setmetatable({},mt)\nprint(t(1))\n',
  },
  {
    name: 'vm-metatable-len',
    source: 'local mt={__len=function() return 99 end,__metatable="L"}\n'
      + 'local t=setmetatable({},mt)\nprint(#t)\n',
  },
  {
    name: 'vm-metatable-index-chain',
    source: 'local base={deep="value"}\n'
      + 'local mt={__index=base,__metatable="L"}\nlocal t=setmetatable({},mt)\nprint(t.deep)\n',
  },

  // --- V2: the loop variable is not in scope in its own control expressions --
  {
    name: 'vm-for-var-scope',
    source: 'local i=5\nfor i=i,7 do print(i) end\n',
  },
  {
    name: 'vm-for-var-scope-step',
    source: 'local i=2\nfor i=i,10,3 do print(i) end\n',
  },
  {
    name: 'vm-for-generic-scope',
    source: 'local k="v"\nfor k in pairs({a=1}) do print(k) end\nprint(k)\n',
  },

  // --- V3: `function f()` binds like an assignment --------------------------
  {
    name: 'vm-function-binds-local',
    source: 'local f\nfunction f() end\nprint(type(f))\n',
  },
  {
    name: 'vm-function-binds-local-nested',
    source: 'local function outer() local g=nil function g() end return type(g) end\nprint(outer())\n',
  },
  {
    name: 'vm-function-recursive-local',
    source: 'local function fac(n) if n<=1 then return 1 end return n*fac(n-1) end\nprint(fac(6))\n',
  },
  {
    name: 'vm-function-mutual-local',
    source: 'local isodd, iseven\n'
      + 'function isodd(n) if n==0 then return false end return iseven(n-1) end\n'
      + 'function iseven(n) if n==0 then return true end return isodd(n-1) end\n'
      + 'print(isodd(7), iseven(7))\n',
  },
  {
    name: 'vm-function-shadowing',
    source: 'local x="outer"\ndo local x="inner" function x() end print(type(x)) end\nprint(type(x))\n',
  },

  // --- V4: __namecall belongs to non-table receivers -------------------------
  {
    name: 'vm-namecall-does-not-hijack-table',
    source: 'local nt={__namecall=function(self,n,...) return "NC:"..tostring(n) end}\n'
      + 'local t=setmetatable({foo=function(self) return "REAL" end},{__index=nt,__namecall=nt.__namecall})\n'
      + 'print(t:foo())\n',
  },

  // --- V5: ordering metamethods --------------------------------------------
  {
    name: 'vm-lt-shared-handler',
    source: 'local mt={__lt=function(a,b) return true end}\n'
      + 'local a=setmetatable({},mt) local b=setmetatable({},mt)\nprint(a<b)\n',
  },
  {
    // the original ERRORS here (mismatched handlers) — the build must too
    name: 'vm-lt-mismatched-handlers',
    source: 'local a=setmetatable({},{__lt=function(x,y) return true end})\n'
      + 'local b=setmetatable({},{__lt=function(x,y) return false end})\nprint(a<b)\n',
  },

  // --- V6: equality metamethods --------------------------------------------
  {
    name: 'vm-eq-one-sided-handler',
    source: 'local a=setmetatable({},{__eq=function(x,y) return true end})\n'
      + 'local b=setmetatable({},{})\nprint(a==b)\n',
  },
  {
    name: 'vm-eq-shared-handler',
    source: 'local mt={__eq=function(x,y) return true end}\n'
      + 'local a=setmetatable({},mt) local b=setmetatable({},mt)\nprint(a==b)\n',
  },
  {
    name: 'vm-eq-primitives',
    source: 'print(1==1, "a"=="a", nil==nil, 1=="1", {}=={})\n',
  },

  // --- Luau-only syntax (the parser must understand it) --------------------
  {
    name: 'luau-if-expression',
    source: 'local a=5\nprint(if a>3 then "big" else "small")\nprint(if a>9 then 1 else if a>2 then 2 else 3 end)\n',
  },
  {
    name: 'luau-type-annotations',
    source: 'local x: number = 3\nlocal function f(a: number, b: string?): boolean return true end\nprint(x, f(1,"s"))\n',
  },
  {
    name: 'luau-type-cast',
    source: 'local d = {} :: any\nprint(type(d))\n',
  },
  {
    name: 'luau-floor-div-assign',
    source: 'local h=7\nh //= 2\nprint(h)\n',
  },
  {
    name: 'luau-type-alias',
    source: 'type Pair = {number}\nlocal p: Pair = {1,2}\nprint(#p)\n',
  },

  // --- regression: the traps must never fire on a clean run -----------------
  {
    name: 'trap-clean-run-is-not-tripped',
    source: 'print("clean")\nlocal t={} for i=1,3 do t[i]=i end\nprint(#t)\n',
  },

  // --- `continue` must re-evaluate the loop condition ----------------------
  // These caught a real bug: the continue label sat AFTER the condition
  // check, so a continue re-entered the body and the condition was never
  // re-tested. The loop then ran one iteration too many — or forever.
  {
    name: 'vm-continue-condition-false',
    source: 'local i = 0\nwhile i < 3 do\n  i = i + 1\n  if i == 3 then continue end\n  print("A", i)\nend\nprint("A done", i)\n',
  },
  {
    name: 'vm-continue-skips-a-side-effect',
    source: 'local i = 0\nlocal hits = 0\nwhile i < 3 do\n  i = i + 1\n  hits = hits + 1\n  if i == 3 then continue end\nend\nprint("C done", i, hits)\n',
  },
  {
    name: 'vm-continue-then-break',
    source: 'local i = 0\nwhile i < 10 do\n  i = i + 1\n  if i == 3 then continue end\n  if i > 4 then break end\n  print("D", i)\nend\nprint("D done", i)\n',
  },
  {
    name: 'vm-continue-in-repeat',
    source: 'local i = 0\nrepeat\n  i = i + 1\n  if i == 2 then continue end\n  print("D", i)\nuntil i >= 3\nprint("D done")\n',
  },
  {
    name: 'vm-continue-nested-while',
    source: 'local i = 0\nwhile i < 3 do\n  i = i + 1\n  local j = 0\n  while j < 2 do\n    j = j + 1\n    if j == 1 then continue end\n    print("F", i, j)\n  end\nend\nprint("F done")\n',
  },

  // --- the standard-library behaviours a byte-level decoder depends on ------
  {
    name: 'stdlib-numeric-subtypes',
    source: 'print(7//2, math.type(7//2), 7/2, math.type(7/2), 3.0, math.type(3.0))\n',
  },
  {
    name: 'stdlib-modulo-mixed-signs',
    source: 'print(7%2, -7%2, 7%-2, -7%-2, 7.5%2, 7%2.5)\n',
  },
  {
    name: 'stdlib-string-offsets',
    source: 'local s = "abcdef"\nprint(s:byte(1), s:byte(-1), s:byte(0), s:sub(2,3), s:sub(-3), s:sub(-3,-2))\n',
  },
  {
    name: 'stdlib-bit32',
    source: 'print(bit32.bxor(255,15), bit32.band(12,10), bit32.bor(1,2), bit32.lshift(1,7), bit32.rshift(255,4), bit32.bnot(0))\n',
  },
  {
    name: 'stdlib-string-format',
    source: 'print(string.format("%d", 5), string.format("%.2f", 1.005), ("aXb"):gsub("X","-"))\n',
  },
  {
    name: 'stdlib-table-ops',
    source: 'local t = {1,2,3}\ntable.insert(t, 4) table.insert(t, 1, 0)\nprint(table.concat(t,","), table.remove(t), table.concat(t,","))\n',
  },
  {
    name: 'stdlib-error-objects',
    source: 'local ok, e = pcall(error, {code=1})\nprint(ok, type(e), e.code)\nlocal ok2, e2 = pcall(error, "msg", 0)\nprint(ok2, e2)\n',
  },

  // --- parenthesis-free calls ----------------------------------------------
  // Luau accepts `f"literal"` and `f{...}` — and ONLY those two forms. The
  // parser had the string case as DEAD CODE (the branch that triggers it
  // never fired), so every real script using `error"..."` failed to parse.
  // The accept/reject set was verified against the vendored Luau compiler:
  // 20/20 agreement.
  {
    name: 'call-string-no-parens',
    source: 'print"hello"\n',
  },
  {
    name: 'call-string-error',
    source: 'local ok, e = pcall(function() error"boom" end)\nprint(ok, tostring(e):find("boom") ~= nil)\n',
  },
  {
    name: 'call-table-no-parens',
    source: 'local o = {f = function(self, t) return t.x end}\nprint(o:f{x = 7})\n',
  },
  {
    name: 'call-method-string-no-parens',
    source: 'local o = {f = function(self, s) return self.tag .. s end}\nprint(o:f"!")\n',
  },
  {
    name: 'call-nested-method-string',
    source: 'local o = {g = {f = function(self, s) return s end}}\nprint(o.g:f"deep")\n',
  },

  // --- the engine\'s own error text must survive the VM ----------------------
  // The VM used to pre-empt the engine with a generic "attempt to index a nil
  // value"; the engine raises "attempt to index nil with 'x'" — the key
  // included. A script that reads the message sees the original text.
  {
    name: 'error-text-index-nil',
    source: 'local ok, e = pcall(function() local t = nil; return t.field end)\nprint(tostring(e):find("field") ~= nil)\n',
  },
  {
    name: 'error-text-index-nil-bracket',
    source: 'local ok, e = pcall(function() local t = nil; return t["myKey"] end)\nprint(tostring(e):find("myKey") ~= nil)\n',
  },
  {
    name: 'error-text-assign-nil',
    source: 'local ok, e = pcall(function() local t = nil; t.other = 1 end)\nprint(tostring(e):find("other") ~= nil)\n',
  },

  // --- the transform tier must rename locals inside table-field functions ----
  // The rename pass guarded every `name =` inside a brace with "brace depth >
  // 0". A `local` inside a function that is itself a table field is at brace
  // depth > 0 too, so the local kept its original name and leaked.
  {
    name: 'rename-local-in-table-field',
    source: 'local t = {\n  Callback = function()\n    local picked = nil\n    picked = 42\n    return picked\n  end\n}\nprint(t.Callback())\n',
  },
  {
    name: 'rename-table-field-key-survives',
    source: 'local t = {\n  picked = 1,\n  other = 2,\n}\nprint(t.picked, t.other)\n',
  },
  {
    name: 'rename-nested-table-field-local',
    source: 'local t = { a = { b = { c = function()\n local q = 9\n return q\n end } } }\nprint(t.a.b.c())\n',
  },
  {
    name: 'rename-key-and-local-same-name',
    source: 'local same = { same = 1 }\nlocal other = 2\nprint(same.same, other)\n',
  },
];

// Compare the original and the obfuscated build.
async function runRegression(opts = {}) {
  const preset = opts.preset || 'maximum';
  const seeds = opts.seeds || [42];
  const cases = [];
  for (const item of CASES) {
    for (const seed of seeds) {
      const t0 = Date.now();
      const obf = obfuscate(item.source, { preset, seed });
      if (!obf.ok) {
        cases.push({ name: item.name, preset, seed, ok: false, error: 'build failed: ' + obf.error });
        continue;
      }
      const sc = await syntaxCheck(obf.output, 15000);
      if (sc && !sc.ok) {
        cases.push({ name: item.name, preset, seed, ok: false, error: 'syntax: ' + sc.error });
        continue;
      }
      const orig = await runLuau(item.source, opts.runTimeout || 10000);
      const built = await runLuau(obf.output, opts.runTimeout || 10000);
      const sameOut = normalizeOutput(orig.stdout) === normalizeOutput(built.stdout);
      const sameExit = orig.exitCode === built.exitCode;
      const ok = sameOut && sameExit;
      cases.push({
        name: item.name, preset, seed, ok,
        ms: Date.now() - t0,
        vm: obf.stats.vm,
        origExit: orig.exitCode, buildExit: built.exitCode,
        origOut: normalizeOutput(orig.stdout).slice(0, 200),
        buildOut: normalizeOutput(built.stdout).slice(0, 200),
        error: ok ? null : 'mismatch: exit ' + orig.exitCode + '->' + built.exitCode
          + ' | orig=' + JSON.stringify(normalizeOutput(orig.stdout).slice(0, 120))
          + ' build=' + JSON.stringify(normalizeOutput(built.stdout).slice(0, 120)),
      });
    }
  }
  const failed = cases.filter((c) => !c.ok);
  return { ok: failed.length === 0, total: cases.length, passed: cases.length - failed.length, failed: failed.length, cases };
}

module.exports = { CASES, runRegression };
