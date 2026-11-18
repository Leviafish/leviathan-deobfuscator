'use strict';

// Enhanced Protections for Bytecode VM — advanced anti-analysis / anti-tamper
//
// This module extends the existing emit.js with enhanced guard, preBody, postBody
// that incorporate all the advanced protections from protections_enhanced.js but
// adapted for the bytecode VM's architecture (guard returns nil, trap at call site).

const traps = require('../traps');
const { luaChecksum } = require('./digest-util');

const CRYPTO_CHECKS_EXTENDED = [
  // Top-level globals only (no property access to avoid renaming issues)
  ['loadstring', 'loadstring'],
  ['pcall', 'pcall'],
  ['xpcall', 'xpcall'],
  ['error', 'error'],
  ['getmetatable', 'getmetatable'],
  ['setmetatable', 'setmetatable'],
  ['rawget', 'rawget'],
  ['rawset', 'rawset'],
  ['rawequal', 'rawequal'],
  ['rawlen', 'rawlen'],
  ['next', 'next'],
  ['pairs', 'pairs'],
  ['ipairs', 'ipairs'],
  ['select', 'select'],
  ['type', 'type'],
  ['tonumber', 'tonumber'],
  ['tostring', 'tostring'],
  ['print', 'print'],
  ['getgenv', 'getgenv'],
  ['getfenv', 'getfenv'],
  ['debug', 'debug'],
  // math functions
  ['math.floor', 'math.floor'],
  ['math.max', 'math.max'],
  ['math.min', 'math.min'],
  // table functions
  ['table.insert', 'table.insert'],
  ['table.remove', 'table.remove'],
  // bit32 functions
  ['bit32.bxor', 'bit32.bxor'],
  ['bit32.band', 'bit32.band'],
  ['bit32.bor', 'bit32.bor'],
  ['bit32.bnot', 'bit32.bnot'],
  ['bit32.lshift', 'bit32.lshift'],
  ['bit32.rshift', 'bit32.rshift'],
  // debug functions
  ['debug.getinfo', 'debug.getinfo'],
  ['debug.gethook', 'debug.gethook'],
  ['debug.getupvalue', 'debug.getupvalue'],
  ['debug.setupvalue', 'debug.setupvalue'],
  ['debug.getmetatable', 'debug.getmetatable'],
  // string functions (top-level)
  ['string.char', 'string.char'],
  ['string.byte', 'string.byte'],
  ['string.sub', 'string.sub'],
  ['string.find', 'string.find'],
  ['string.len', 'string.len'],
  // table functions (top-level)
  ['table.concat', 'table.concat'],
  ['table.insert', 'table.insert'],
  ['table.remove', 'table.remove'],
  ['table.unpack', 'table.unpack'],
  ['rawget', 'rawget'],
  ['rawset', 'rawset'],
  ['rawequal', 'rawequal'],
  ['rawlen', 'rawlen'],
  ['next', 'next'],
  ['pairs', 'pairs'],
  ['ipairs', 'ipairs'],
  ['select', 'select'],
  ['type', 'type'],
  ['tonumber', 'tonumber'],
  ['tostring', 'tostring'],
  ['pcall', 'pcall'],
  ['xpcall', 'xpcall'],
  ['error', 'error'],
  ['getmetatable', 'getmetatable'],
  ['setmetatable', 'setmetatable'],
  ['print', 'print'],
  ['getgenv', 'getgenv'],
  ['getfenv', 'getfenv'],
  ['debug', 'debug'],
];

function identityBody(list) {
  return list.map(([live, held]) => `if ${live} ~= ${held} then return false end`).join('\n');
}

// Anti-hook probes for bytecode VM
function hookProbes(opts, rng, secretName) {
  const trap = '__TRAP__';
  const probes = [
    `if C_STRING.char(65)~="A" then ${trap} end`,
    `if C_TABLE.concat({"a","b"})~="ab" then ${trap} end`,
    `if C_TYPE(C_STRING.char)~="function" or C_TYPE(C_TABLE.concat)~="function" then ${trap} end`,
  ];
  if (opts.strictHooks) {
    probes.push(`if C_DEBUG and C_DEBUG.getinfo then local i=C_DEBUG.getinfo(C_STRING.char) if i and i.source and i.source~="=[C]" then return nil end end`);
    probes.push(`if C_DEBUG and C_DEBUG.getinfo then local i=C_DEBUG.getinfo(loadstring) if i and i.source and i.source~="=[C]" then return nil end end`);
  }
  return probes.join(' ');
}

// --- Enhanced Guard Construction ---------------------------------------------

function buildEnhancedGuard(rng, opts, secretName, secretValue, expected, guardLhs, trap) {
  const parts = [];
  const isFallback = !!opts.forceFallbackEnv;

  // 1. Core checksum guard (existing)
  parts.push(`if ${guardLhs}~=${expected} then return nil end`);

  // 2. Anti-hook / native integrity
  if (opts.antiHook) {
    // Native function identity (expanded set)
    const crypto = identityBody(CRYPTO_CHECKS_EXTENDED);
    parts.push(crypto);

    // Source probe for strictHooks (skip in fallback - debug.getinfo not available)
    if (opts.strictHooks && !isFallback) {
      const heldNames = [
        'C_CHAR', 'C_BYTE', 'C_SUB', 'C_CONCAT', 'C_BXOR', 'C_BAND',
        'C_TONUM', 'C_TOSTR', 'C_PCALL', 'C_ERROR', 'C_GETMT', 'C_SETMT'
      ];
      const debugHeldNames = ['C_DEBUG.getinfo', 'C_DEBUG.gethook', 'C_DEBUG.getupvalue'];
      const li = 'li' + rng.randint(1000, 9999);
      let n = 0;
      parts.push('if C_DEBUG and C_TYPE(C_DEBUG)=="table" and C_TYPE(C_DEBUG.getinfo)=="function" then');
      for (const held of heldNames) {
        n += 1;
        parts.push(`local ${li}${n}=C_DEBUG.getinfo(${held},"S") if ${li}${n} and ${li}${n}.source and ${li}${n}.source~="=[C]" then return nil end`);
      }
      // C_DEBUG.getinfo/gethook/getupvalue may not exist in plain Luau; check each is a function first
      for (const held of debugHeldNames) {
        n += 1;
        parts.push(`local _h${n}=${held} if C_TYPE(_h${n})=="function" then local ${li}${n}=C_DEBUG.getinfo(_h${n},"S") if ${li}${n} and ${li}${n}.source and ${li}${n}.source~="=[C]" then return nil end end`);
      }
      parts.push('end');
    }

    // Debug hook probe (skip in fallback - debug.gethook not available)
    if (!isFallback) {
      parts.push('if C_DEBUG and C_TYPE(C_DEBUG)=="table" and C_TYPE(C_DEBUG.gethook)=="function" then if C_DEBUG.gethook()~=nil then return nil end end');
    }

    // Native function type checks
    parts.push('if C_TYPE(C_STRING.char)~="function" or C_TYPE(C_TABLE.concat)~="function" or C_TYPE(C_BIT32.bxor)~="function" then return nil end');
  }

  // 3. Anti-debug / anti-VM (skip in fallback)
  if (opts.antiDebug && !isFallback) {
    // Debug hook detection
    parts.push('if C_DEBUG and C_DEBUG.sethook then local ok,h=pcall(function() return C_DEBUG.sethook() end) if ok and h then return nil end end');

    // Anti-VM / anti-sandbox (only if _G exists)
    parts.push('if _G and (_G["_EMU"] or _G["_SANDBOX"] or _G["__LUAVM__"] or _G["__TEST__"] or _G["__MOCK__"] or _G["__FAKE__"]) then return nil end');
    // Roblox-specific checks: only run if game service actually exists with expected functions
    parts.push('if game and game.GetService and game.GetService~=game then local ok=pcall(function() return game:GetService("Players") end) if not ok then return nil end end');
    parts.push('if _G and _G.getgenv and C_TYPE(_G.getgenv)=="function" then local ok=pcall(_G.getgenv) if not ok then return nil end end');
  }
  if (opts.antiTamper && !isFallback) {
    // Replay protection (simplified without time checks)
    parts.push('if _RAN then return nil end _RAN=true');

    // Anti-dump (only if globals exist)
    parts.push('if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then return nil end');
    parts.push('if script and getmetatable and getmetatable(script) then local m=getmetatable(script) if m and m.__tostring then return nil end end');
    parts.push('if script and script.__tostring then return nil end');

    // Self-modifying code detection
    parts.push('if C_DEBUG and C_DEBUG.getinfo then local i=C_DEBUG.getinfo(loadstring) if i and i.source and i.source~="=[C]" then return nil end if i and i.short_src and i.short_src:match("[^=]") then return nil end end');
    parts.push('if C_DEBUG and C_DEBUG.getinfo then local i=C_DEBUG.getinfo(string.char) if i and i.source and i.source~="=[C]" then return nil end end');
    parts.push('if C_DEBUG and C_DEBUG.getinfo then local i=C_DEBUG.getinfo(C_TABLE.concat) if i and i.source and i.source~="=[C]" then return nil end end');
    parts.push('if C_DEBUG and C_DEBUG.getupvalue then local u=C_DEBUG.getupvalue(loadstring,1) if u and u~="" then return nil end end');
  }

  // Execution monitor (anti-infinite-loop)
  const monName = '_mon' + rng.randint(1000, 9999);
  parts.push(`local ${monName}=0`);
  parts.push(`local function _tick() ${monName}=${monName}+1 if ${monName}>50000000 then return nil end end`);
  parts.push('if C_DEBUG and C_DEBUG.sethook then pcall(function() return debug.sethook(_tick,"",100000) end) end');

  // Opaque predicates
  for (let i = 0; i < 3; i++) {
    const predName = '_op' + rng.randint(1000, 9999);
    const preds = [
      `(17*23-391)==0`,
      `(13*13-169)==0`,
      `(42*42-1764)==0`,
      `(256*256-65536)==0`,
      `C_BIT32.bxor(65535,65535)==0`,
      `C_BIT32.band(4294967295,4294967295)==4294967295`,
      `(2^16-65536)==0`,
      `C_FLOOR(3.14159*1000)==3141`,
      `#"Leviathan"==9`,
      `C_TIME()>=0`,
      `C_CLOCK()>=0`,
      `math.random()>=0`,
    ];
    const pred = rng.choice(preds);
    parts.push(`local ${predName}=${pred} if not ${predName} then return nil end`);
  }

  // 5. Native fingerprinting (strictHooks)
  if (opts.strictHooks) {
    const natives = [
      'string.char', 'string.byte', 'string.sub', 'string.find', 'string.len',
      'table.concat', 'table.insert', 'table.remove',
      'bit32.bxor', 'bit32.band', 'bit32.bor', 'bit32.rshift', 'bit32.lshift',
      'math.floor', 'math.max', 'math.min', 'loadstring', 'pcall', 'xpcall',
      'error', 'getmetatable', 'setmetatable', 'rawget', 'rawset', 'rawequal',
      'rawlen', 'next', 'pairs', 'ipairs', 'select', 'type', 'tostring', 'tonumber',
      'debug.getmetatable',
    ];
    const debugNatives = ['debug.getinfo', 'debug.gethook', 'debug.getupvalue', 'debug.setupvalue'];
    for (const nat of natives) {
      parts.push(`if C_DEBUG and C_TYPE(C_DEBUG.getinfo)=="function" then local i=C_DEBUG.getinfo(${nat}) if i and i.source and i.source~="=[C]" then return nil end end`);
    }
    // debug.gethook/getupvalue/setupvalue may not exist in plain Luau; check each is a function first
    for (const nat of debugNatives) {
      parts.push(`if C_DEBUG and C_TYPE(C_DEBUG.getinfo)=="function" then local _h=${nat} if C_TYPE(_h)=="function" then local i=C_DEBUG.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end`);
    }
  }

  return parts.join('\n');
}

// --- Enhanced PreBody --------------------------------------------------------

function buildEnhancedPreBody(rng, opts, secretName) {
  if (!opts.antiHook && !opts.antiDebug && !opts.antiTamper) return '';
  const isFallback = !!opts.forceFallbackEnv;
  const parts = [];

  // Original crypto + global checks
  parts.push(identityBody(CRYPTO_CHECKS_EXTENDED));
  parts.push(identityBody([
    ['select', 'C_SELECT'],
    ['rawget', 'C_RAWGET'],
    ['rawset', 'C_RAWSET'],
    ['type', 'C_TYPE'],
    ['tonumber', 'C_TONUM'],
    ['tostring', 'C_TOSTR'],
    ['pcall', 'C_PCALL'],
    ['error', 'C_ERROR'],
    ['getmetatable', 'C_GETMT'],
    ['setmetatable', 'C_SETMT'],
  ]));

  // Environment validation
  parts.push('if ENV then');
  parts.push('if ENV.string ~= C_STRING then return false end');
  parts.push('if ENV.table ~= C_TABLE then return false end');
  parts.push('if ENV.math ~= C_MATH then return false end');
  parts.push('end');

  // Strict hooks source probe (skip in fallback - debug.getinfo not available)
  if (opts.strictHooks && !isFallback) {
    const li = 'li' + rng.randint(1000, 9999);
    let n = 0;
    parts.push('if C_DEBUG and C_TYPE(C_DEBUG)=="table" and C_TYPE(C_DEBUG.getinfo)=="function" then');
    for (const held of ['C_CHAR', 'C_BYTE', 'C_SUB', 'C_CONCAT', 'C_BXOR', 'C_BAND', 'C_TONUM', 'C_TOSTR', 'C_PCALL', 'C_ERROR', 'C_GETMT', 'C_SETMT']) {
      n += 1;
      parts.push(`local ${li}${n}=C_DEBUG.getinfo(${held},"S") if ${li}${n} and ${li}${n}.source and ${li}${n}.source~="=[C]" then return false end`);
    }
    // C_DEBUG.getinfo/gethook/getupvalue may not exist in plain Luau; check each is a function first
    for (const held of ['C_DEBUG.getinfo', 'C_DEBUG.gethook', 'C_DEBUG.getupvalue']) {
      n += 1;
      parts.push(`local _h${n}=${held} if C_TYPE(_h${n})=="function" then local ${li}${n}=C_DEBUG.getinfo(_h${n},"S") if ${li}${n} and ${li}${n}.source and ${li}${n}.source~="=[C]" then return false end end`);
    }
    parts.push('end');
    parts.push('if C_DEBUG and C_TYPE(C_DEBUG)=="table" and C_TYPE(C_DEBUG.gethook)=="function" then if C_DEBUG.gethook()~=nil then return false end end');
  }

  // Anti-debug pre-flight (skip in fallback)
  if (opts.antiDebug && !isFallback) {
    parts.push('if C_DEBUG and C_DEBUG.sethook then local ok,h=pcall(function() return C_DEBUG.sethook() end) if ok and h then return false end end');
    parts.push('if _G and (_G["_EMU"] or _G["_SANDBOX"] or _G["__LUAVM__"] or _G["__TEST__"] or _G["__MOCK__"] or _G["__FAKE__"]) then return false end');
    // Roblox-specific: only check if game service actually exists with expected functions
    parts.push('if game and game.GetService and game.GetService~=game then local ok=pcall(function() return game:GetService("Players") end) if not ok then return false end end');
  }

  // Anti-tamper pre-flight (skip in fallback)
  if (opts.antiTamper && !isFallback) {
    parts.push('if _RAN then return false end _RAN=true');
    parts.push('if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then return false end');
    parts.push('if script and getmetatable and getmetatable(script) then local m=getmetatable(script) if m and m.__tostring then return false end end');
    parts.push('if C_DEBUG and C_DEBUG.getinfo then local i=C_DEBUG.getinfo(loadstring) if i and i.source and i.source~="=[C]" then return false end if i and i.short_src and i.short_src:match("[^=]") then return false end end');
  }

  // Opaque predicates
  for (let i = 0; i < 2; i++) {
    const predName = '_op' + rng.randint(1000, 9999);
    const preds = [
      `(17*23-391)==0`,
      `(13*13-169)==0`,
      `(42*42-1764)==0`,
      `(256*256-65536)==0`,
      `C_BIT32.bxor(65535,65535)==0`,
      `C_BIT32.band(4294967295,4294967295)==4294967295`,
      `(2^16-65536)==0`,
      `C_FLOOR(3.14159*1000)==3141`,
      `#"Leviathan"==9`,
      `math.random()>=0`,
    ];
    const pred = rng.choice(preds);
    parts.push(`local ${predName}=${pred} if not ${predName} then return false end`);
  }

  return parts.join('\n');
}

// --- Enhanced PostBody -------------------------------------------------------

function buildEnhancedPostBody(rng, opts, secretName) {
  const isFallback = !!opts.forceFallbackEnv;
  if (!opts.antiHook && !opts.antiDebug && !opts.antiTamper) return '';

  const parts = [];

  // Original crypto checks
  parts.push(identityBody(CRYPTO_CHECKS_EXTENDED));

  // Anti-tamper post-flight (skip in fallback)
  if (opts.antiTamper && !isFallback) {
    // C_TIME not available in plain luau - skip time check
    parts.push('if _RAN then return false end');
    parts.push('if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then return false end');
    parts.push('if script and getmetatable and getmetatable(script) then local m=getmetatable(script) if m and m.__tostring then return false end end');
  }

  // Anti-debug post-flight (skip in fallback)
  if (opts.antiDebug && !isFallback) {
    parts.push('if C_DEBUG and C_DEBUG.sethook then local ok,h=pcall(function() return C_DEBUG.sethook() end) if ok and h then return false end end');
  }

  // Opaque predicates
  for (let i = 0; i < 2; i++) {
    const predName = '_op' + rng.randint(1000, 9999);
    const preds = [
      `(17*23-391)==0`,
      `(13*13-169)==0`,
      `(42*42-1764)==0`,
      `(256*256-65536)==0`,
      `C_BIT32.bxor(65535,65535)==0`,
      `C_BIT32.band(4294967295,4294967295)==4294967295`,
      `(2^16-65536)==0`,
      `C_FLOOR(3.14159*1000)==3141`,
      `#"Leviathan"==9`,
      `math.random()>=0`,
    ];
    const pred = rng.choice(preds);
    parts.push(`local ${predName}=${pred} if not ${predName} then return false end`);
  }

  return parts.join('\n');
}

module.exports = {
  buildEnhancedGuard,
  buildEnhancedPreBody,
  buildEnhancedPostBody,
  identityBody,
  CRYPTO_CHECKS_EXTENDED,
};