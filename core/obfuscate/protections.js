'use strict';
// Protections — anti-tamper, anti-hook, anti-debug runtime prologues (Luau 5.1 safe).
// All generated names come from rng; the prologue is plain Lua, no syntax tricks.
// It caches critical globals, checks they have not been hooked at load time,
// and exposes a secret + checker that AST function guards call on entry.
// If a check fails we trap with `while true do end` (Luau-safe; `task.wait` may not exist).
// IMPORTANT: nothing here may break a clean run — every check is guarded with pcall/type.

const { genObfuscatedIdentifier } = require('./transforms');

function createContext(rng) {
  const seen = new Set();
  const fresh = () => {
    for (let i = 0; i < 50; i++) {
      const n = genObfuscatedIdentifier(rng);
      if (!seen.has(n)) { seen.add(n); return n; }
    }
    const n = genObfuscatedIdentifier(rng) + 'Z';
    seen.add(n); return n;
  };
  return {
    secretName: fresh(),
    secretValue: rng.randint(100000, 999999999),
    checkerName: fresh(),
    cacheChar: fresh(),
    cacheConcat: fresh(),
    cacheByte: fresh(),
    cacheXor: fresh(),
    cacheBand: fresh(),
    cacheType: fresh(),
    hookLevel: 1,
  };
}

// Build the runtime Lua prologue. Returns { code, context }.
// level: 0=off, 1=load-time checks, 2=must also re-check on every guard call (checker is total).
function buildPrologue(rng, opts, ctx) {
  const level = Math.max(0, Math.min(2, Number(opts.protectionLevel) || (opts.antiTamper || opts.antiHook || opts.antiDebug ? 1 : 0)));
  if (level === 0) return { code: '', context: ctx };
  const S = ctx.secretName, SV = ctx.secretValue;
  const C = ctx.checkerName;
  const lines = [];
  lines.push(`local ${S} = ${SV};`);
  // cache globals (captured at load; decoders still use globals, checker detects later swapping)
  if (opts.antiHook || opts.antiTamper || opts.antiDebug) {
    lines.push(`local ${ctx.cacheChar} = string.char;`);
    lines.push(`local ${ctx.cacheConcat} = table.concat;`);
    lines.push(`local ${ctx.cacheByte} = string.byte;`);
    lines.push(`local ${ctx.cacheType} = type;`);
    lines.push(`local ${ctx.cacheXor} = bit32 and bit32.bxor;`);
    lines.push(`local ${ctx.cacheBand} = bit32 and bit32.band;`);
  }
  // checker function
  const checks = [];
  checks.push(`if ${S} ~= ${SV} then while true do end end`);
  if (opts.antiHook || opts.antiTamper) {
    checks.push(`if string.char ~= ${ctx.cacheChar} or table.concat ~= ${ctx.cacheConcat} or string.byte ~= ${ctx.cacheByte} then while true do end end`);
    // hooked sethook detection, pcall-guarded (debug may be nil/filtered in Roblox)
    checks.push(`if debug and debug.sethook then local ok,h = pcall(function() return debug.sethook() end); if ok and h then while true do end end end`);
    // executor hook function / metamethod presence (false on clean Roblox, true under most executors)
    if (opts.antiHook) {
      checks.push(`if _G.hookfunction or _G.hookmetamethod or _G.getgenv then while true do end end`);
    }
  }
  if (opts.antiDebug) {
    // debug.getinfo should not exist as a C function hook trap; treat missing debug lib as OK.
    // We only trap on obvious tracer: getinfo returns our checker itself when probed from outside?
    // Keep it light: verify debug.getinfo is a function if debug exists.
    checks.push(`if debug and debug.getinfo and type(debug.getinfo) ~= "function" then while true do end end`);
  }
  const inner = checks.join(' ');
  lines.push(`local function ${C}() ${inner} end;`);
  lines.push(`${C}();`);
  return { code: lines.join('\n') + '\n', context: ctx };
}

// Guard statement (text form) used by astpass if AST generation fails — fallback.
function guardStatementText(ctx) {
  return `if ${ctx.secretName} ~= ${ctx.secretValue} then while true do end end; ${ctx.checkerName}();`;
}

module.exports = { createContext, buildPrologue, guardStatementText };
