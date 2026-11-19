'use strict';
// protections_enhanced.js - Enhanced protections for both bytecode VM and program VM

const traps = require('./traps');
const { luaChecksum } = require('./checksum');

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

// Native fingerprinting for strictHooks
function emitNativeFingerprints(opts, rng, secretName, trap) {
  if (!opts.strictHooks) return '';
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
  const parts = [];
  for (const nat of natives) {
    parts.push(`if C_DEBUG and C_TYPE(C_DEBUG.getinfo)=="function" then local i=C_DEBUG.getinfo(${nat}) if i and i.source and i.source~="=[C]" then ${trap} end end`);
  }
  // debug.gethook/getupvalue/setupvalue may not exist in plain Luau; check each is a function first
  for (const nat of debugNatives) {
    parts.push(`if C_DEBUG and C_TYPE(C_DEBUG.getinfo)=="function" then local _h=${nat} if C_TYPE(_h)=="function" then local i=C_DEBUG.getinfo(_h) if i and i.source and i.source~="=[C]" then ${trap} end end end`);
  }
  return parts.join(' ');
}

// Bytecode hash checks
function emitBytecodeHashes(rng, secretName, trap) {
  // Placeholder for bytecode hash verification
  return '';
}

// Cross-reference validation
function emitCrossReferenceChecks(rng, secretName, trap) {
  // Placeholder for cross-reference checks
  return '';
}

// Anti-VM / anti-sandbox checks
function emitAntiVM(rng, secretName, trap) {
  return `
if C_DEBUG and C_DEBUG.sethook then local ok,h=pcall(function() return C_DEBUG.sethook() end) if ok and h then ${trap} end end
if _G and (_G["_EMU"] or _G["_SANDBOX"] or _G["__LUAVM__"] or _G["__TEST__"] or _G["__MOCK__"] or _G["__FAKE__"]) then ${trap} end
if game and game.GetService and game.GetService~=game then local ok=pcall(function() return game:GetService("Players") end) if not ok then ${trap} end end
if _G and _G.getgenv and C_TYPE(_G.getgenv)=="function" then local ok=pcall(_G.getgenv) if not ok then ${trap} end end
`;
}

// Self-modifying code detection
function emitSelfModifyingDetection(rng, secretName, trap) {
  return `
if C_DEBUG and C_DEBUG.getinfo then local i=C_DEBUG.getinfo(loadstring) if i and i.source and i.source~="=[C]" then ${trap} end if i and i.short_src and i.short_src:match("[^=]") then ${trap} end end
if C_DEBUG and C_DEBUG.getinfo then local i=C_DEBUG.getinfo(string.char) if i and i.source and i.source~="=[C]" then ${trap} end end
if C_DEBUG and C_DEBUG.getinfo then local i=C_DEBUG.getinfo(C_TABLE.concat) if i and i.source and i.source~="=[C]" then ${trap} end end
if C_DEBUG and C_DEBUG.getupvalue then local u=C_DEBUG.getupvalue(loadstring,1) if u and u~="" then ${trap} end end
`;
}

// Time-based checks
function emitTimeBasedChecks(rng, secretName, trap) {
  return `
if C_OS and C_OS.time then local t=C_OS.time() if t<1000000000 or t>2000000000 then ${trap} end end
`;
}

// Replay protection
function emitReplayProtection(rng, secretName, trap) {
  return `if _RAN then ${trap} end _RAN=true`;
}

// Anti-dump
function emitAntiDump(rng, secretName, trap) {
  return `
if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then ${trap} end
if script and getmetatable and getmetatable(script) then local m=getmetatable(script) if m and m.__tostring then ${trap} end end
if script and script.__tostring then ${trap} end
`;
}

// Execution monitor (anti-infinite-loop)
function emitExecutionMonitor(rng, secretName, trap) {
  const monName = '_mon' + rng.randint(1000, 9999);
  return `
local ${monName}=0
local function _tick() ${monName}=${monName}+1 if ${monName}>50000000 then ${trap} end end
if C_DEBUG and C_DEBUG.sethook then pcall(function() return C_DEBUG.sethook(_tick,"",100000) end) end
`;
}

// Opaque predicates
function emitOpaquePredicates(rng, count, secretName, trap) {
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
  const parts = [];
  for (let i = 0; i < count; i++) {
    const predName = '_op' + rng.randint(1000, 9999);
    const pred = rng.choice(preds);
    parts.push(`local ${predName}=${pred} if not ${predName} then ${trap} end`);
  }
  return parts.join(' ');
}

// --- Unified Enhanced Guard Block --------------------------------------------

function buildEnhancedGuard(opts, rng, secretName) {
  if (!opts.antiHook && !opts.antiDebug && !opts.antiTamper) return '';
  const trap = traps.buildTrap(opts, rng, secretName);

  const parts = [];
  const decryptedArrayName = opts.decryptedArrayName || '_Q';

  // 1. Core integrity (existing)
  parts.push(luaChecksum(decryptedArrayName, 'C_BIT32.band', 'C_BIT32.bxor', 'C_BIT32.rshift'));
  if (opts.secretName) {
    // The expected value is base ^ secretName (XOR), where base = checksum ^ effectiveSecret
    // The runtime computes: (sum ^ __CIPHER[1]) ^ secretName
    // __CIPHER[1] = effectiveSecret, so (sum ^ effectiveSecret) ^ secretValue
    // This should equal base = checksum ^ effectiveSecret
    // So: (sum ^ effectiveSecret) ^ secretValue ~= checksum ^ effectiveSecret
    // => sum ^ secretValue ~= checksum
    // The correct expected value is: checksum ^ secretValue
    const expectedWithAnchor = `(${opts.base} ^ ${opts.secretName})`;
    parts.push(`if C_BIT32.bxor(C_BIT32.bxor(sum, __CIPHER[1]), ${opts.secretName})~=${expectedWithAnchor} then ${trap} end`);
  } else {
    parts.push(`if sum~=${opts.base} then ${trap} end`);
  }

  if (opts.antiHook) {
    // 2. Native integrity (existing)
    parts.push(`local c1=C_STRING.char local c2=loadstring local c3=C_BIT32 and C_BIT32.bxor`);
    parts.push(`if C_STRING.char~=c1 or loadstring~=c2 or C_BIT32.bxor~=c3 then ${trap} end`);
    parts.push(hookProbes(opts, rng, secretName));

    // 3. Enhanced anti-hook
    parts.push(emitNativeFingerprints(opts, rng, secretName, trap));
    // parts.push(emitBytecodeHashes(rng, secretName, trap));
    // parts.push(emitCrossReferenceChecks(rng, secretName, trap));
  }

  if (opts.antiDebug) {
    // 4. Anti-debug (existing)
    parts.push(`if C_DEBUG and C_DEBUG.sethook then local ok,h=pcall(function() return C_DEBUG.sethook() end) if ok and h then ${trap} end end`);

    // 5. Enhanced anti-debug
    parts.push(emitAntiVM(rng, secretName, trap));
    parts.push(emitSelfModifyingDetection(rng, secretName, trap));
    parts.push(emitTimeBasedChecks(rng, secretName, trap));
  }

  // 6. Anti-tamper / integrity (always on if antiTamper)
  if (opts.antiTamper) {
    parts.push(emitReplayProtection(rng, secretName, trap));
    parts.push(emitAntiDump(rng, secretName, trap));
  }

  // 7. Anti-loop / execution monitor
  parts.push(emitExecutionMonitor(rng, secretName, trap));

  // 8. Opaque predicates
  parts.push(emitOpaquePredicates(rng, 3, secretName, trap));

  return 'do ' + parts.join(' ') + ' end';
}

// --- Enhanced Pre/Post Body ----------------------------------------------------

function buildEnhancedPreBody(rng, opts, secretName, globals) {
  if (!opts.antiHook && !opts.antiDebug && !opts.antiTamper) return '';
  const trap = traps.buildTrap(opts, rng, secretName);
  const parts = [];
  const G = globals || {};

  const L = G.loadstring || 'loadstring';
  const PC = G.pcall || 'pcall';
  const XPC = G.xpcall || 'xpcall';
  const ER = G.error || 'error';
  const GM = G.getmetatable || 'getmetatable';
  const SM = G.setmetatable || 'setmetatable';
  const RG = G.rawget || 'rawget';
  const RS = G.rawset || 'rawset';
  const RE = G.rawequal || 'rawequal';
  const RL = G.rawlen || 'rawlen';
  const NX = G.next || 'next';
  const PAIRS = G.pairs || 'pairs';
  const IP = G.ipairs || 'ipairs';
  const SL = G.select || 'select';
  const TP = G.type || 'type';
  const TN = G.tonumber || 'tonumber';
  const TS = G.tostring || 'tostring';
  const PN = G.print || 'print';
  const GG = G.getgenv || 'getgenv';
  const GF = G.getfenv || 'getfenv';
  const DB = G.debug || 'debug';
  const U8 = G.utf8 || 'utf8';
  const CSTR = G.string || 'string';
  const CTAB = G.table || 'table';
  const CMTH = G.math || 'math';
  const CBIT = G.bit32 || 'bit32';
  const COS = G.os || 'os';
  const CSTR_CHAR = G.string_char || 'string.char';
  const CSTR_BYTE = G.string_byte || 'string.byte';
  const CSTR_SUB = G.string_sub || 'string.sub';
  const CSTR_FIND = G.string_find || 'string.find';
  const CSTR_LEN = G.string_len || 'string.len';
  const CTAB_CONCAT = G.table_concat || 'table.concat';
  const CTAB_INSERT = G.table_insert || 'table.insert';
  const CTAB_REMOVE = G.table_remove || 'table.remove';
  const CTAB_UNPACK = G.table_unpack || 'table.unpack';
  const CBIT_BXOR = G.bit32_bxor || 'bit32.bxor';
  const CBIT_BAND = G.bit32_band || 'bit32.band';
  const CBIT_BOR = G.bit32_bor || 'bit32.bor';
  const CBIT_BNOT = G.bit32_bnot || 'bit32.bnot';
  const CBIT_LSHIFT = G.bit32_lshift || 'bit32.lshift';
  const CBIT_RSHIFT = G.bit32_rshift || 'bit32.rshift';
  const CMTH_FLOOR = G.math_floor || 'math.floor';
  const CMTH_MAX = G.math_max || 'math.max';
  const CMTH_MIN = G.math_min || 'math.min';
  const CBIT_BXOR_FN = G.bit32_bxor || 'bit32.bxor';
  const CBIT_BAND_FN = G.bit32_band || 'bit32.band';
  const CBIT_BOR_FN = G.bit32_bor || 'bit32.bor';
  const CBIT_BNOT_FN = G.bit32_bnot || 'bit32.bnot';
  const CBIT_LSHIFT_FN = G.bit32_lshift || 'bit32.lshift';
  const CBIT_RSHIFT_FN = G.bit32_rshift || 'bit32.rshift';
  const CMTH_FLOOR_FN = G.math_floor || 'math.floor';
  const CMTH_MAX_FN = G.math_max || 'math.max';
  const CMTH_MIN_FN = G.math_min || 'math.min';
  const CTAB_INSERT_FN = G.table_insert || 'table.insert';
  const CTAB_REMOVE_FN = G.table_remove || 'table.remove';
  const CTAB_UNPACK_FN = G.table_unpack || 'table.unpack';
  const DB_GETINFO = G.debug_getinfo || 'debug.getinfo';
  const DB_GETHOOK = G.debug_gethook || 'debug.gethook';
  const DB_GETUPVALUE = G.debug_getupvalue || 'debug.getupvalue';
  const DB_SETUPVALUE = G.debug_setupvalue || 'debug.setupvalue';
  const DB_GETMT = G.debug_getmetatable || 'debug.getmetatable';
  const CG = G.getgenv || 'getgenv';
  const CF = G.getfenv || 'getfenv';
  const CMTH_FLOOR_G = G.math_floor || 'math.floor';
  const CMTH_MAX_G = G.math_max || 'math.max';
  const CMTH_MIN_G = G.math_min || 'math.min';
  const CTAB_INSERT_G = G.table_insert || 'table.insert';
  const CTAB_REMOVE_G = G.table_remove || 'table.remove';
  const CTAB_UNPACK_G = G.table_unpack || 'table.unpack';
  const CBIT_BXOR_G = G.bit32_bxor || 'bit32.bxor';
  const CBIT_BAND_G = G.bit32_band || 'bit32.band';
  const CBIT_BOR_G = G.bit32_bor || 'bit32.bor';
  const CBIT_BNOT_G = G.bit32_bnot || 'bit32.bnot';
  const CBIT_LSHIFT_G = G.bit32_lshift || 'bit32.lshift';
  const CBIT_RSHIFT_G = G.bit32_rshift || 'bit32.rshift';
  const CMTH_TOSTR_FN = G.tostring || 'tostring';
  const CP_CALL_FN = G.pcall || 'pcall';
  const C_ERROR_FN = G.error || 'error';
  const C_GETMT_FN = G.getmetatable || 'getmetatable';
  const C_SETMT_FN = G.setmetatable || 'setmetatable';
  const OS_CLOCK = G.os_clock || 'os.clock';
  const OS_TIME = G.os_time || 'os.time';

  if (opts.antiHook) {
    parts.push(identityBody(CRYPTO_CHECKS_EXTENDED));
    if (opts.strictHooks) {
      const li = 'li' + rng.randint(1000, 9999);
      let n = 0;
      parts.push(`if ${DB} and ${TP}(${DB})=="table" and ${TP}(${DB}.getinfo)=="function" then`);
      for (const held of ['CSTR_CHAR', 'CSTR_BYTE', 'CSTR_SUB', 'CTAB_CONCAT', 'CBIT_BXOR_FN', 'CBIT_BAND_FN', 'CMTH_FLOOR_FN', 'CMTH_TOSTR_FN', 'CP_CALL_FN', 'C_ERROR_FN', 'C_GETMT_FN', 'C_SETMT_FN']) {
        n += 1;
        parts.push(`local ${li}${n}=${DB}.getinfo(${held},"S") if ${li}${n} and ${li}${n}.source and ${li}${n}.source~="=[C]" then return false end`);
      }
      // DB_GETINFO_FN/DB_GETHOOK_FN/DB_GETUPVALUE_FN may not exist in plain Luau; check each is a function first
      for (const held of ['DB_GETINFO_FN', 'DB_GETHOOK_FN', 'DB_GETUPVALUE_FN']) {
        n += 1;
        parts.push(`local _h${n}=${held} if C_TYPE(_h${n})=="function" then local ${li}${n}=${DB}.getinfo(_h${n},"S") if ${li}${n} and ${li}${n}.source and ${li}${n}.source~="=[C]" then return false end end`);
      }
      parts.push('end');
    }
    parts.push(`if ${DB} and ${TP}(${DB})=="table" and ${TP}(${DB}.gethook)=="function" then if ${DB}.gethook()~=nil then return false end end`);
  }

  if (opts.antiDebug) {
    parts.push(`if ${DB} and ${DB}.sethook then local ok,h=${PC}(function() return ${DB}.sethook() end) if ok and h then return false end end`);
    parts.push(`if _G and (_G["_EMU"] or _G["_SANDBOX"] or _G["__LUAVM__"] or _G["__TEST__"] or _G["__MOCK__"] or _G["__FAKE__"]) then return false end`);
    parts.push(`if game and game.GetService and game.GetService~=game then local ok=${PC}(function() return game:GetService("Players") end) if not ok then return false end end`);
  }

  if (opts.antiTamper) {
    parts.push('if _RAN then return false end _RAN=true');
    parts.push('if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then return false end');
    parts.push('if script and getmetatable and getmetatable(script) then local m=getmetatable(script) if m and m.__tostring then return false end end');
    parts.push(`if ${DB} and ${DB}.getinfo then local i=${DB}.getinfo(${L}) if i and i.source and i.source~="=[C]" then return false end if i and i.short_src and i.short_src:match("[^=]") then return false end end`);
  }

  const monName = '_mon' + rng.randint(1000, 9999);
  parts.push(`local ${monName}=0`);
  parts.push(`local function _tick() ${monName}=${monName}+1 if ${monName}>50000000 then return false end end`);
  parts.push('if C_DEBUG and C_DEBUG.sethook then pcall(function() return C_DEBUG.sethook(_tick,"",100000) end) end');

  for (let i = 0; i < 2; i++) {
    const predName = '_op' + rng.randint(1000, 9999);
    const preds = [
      `(17*23-391)==0`,
      `(13*13-169)==0`,
      `(42*42-1764)==0`,
      `(256*256-65536)==0`,
      `${CBIT_BXOR_G}(65535,65535)==0`,
      `${CBIT_BAND_G}(4294967295,4294967295)==4294967295`,
      `(2^16-65536)==0`,
      `${CMTH_FLOOR_G}(3.14159*1000)==3141`,
      `#"Leviathan"==9`,
      `${OS_TIME}()>=0`,
      `${OS_CLOCK}()>=0`,
      `math.random()>=0`,
    ];
    const pred = rng.choice(preds);
    parts.push(`local ${predName}=${pred} if not ${predName} then return false end`);
  }

  return parts.join('\n');
}

function buildEnhancedPostBody(rng, opts, secretName, globals) {
  if (!opts.antiHook && !opts.antiDebug && !opts.antiTamper) return '';
  const parts = [];
  const G = globals || {};

  const CG = G.getgenv || 'getgenv';
  const OS_TIME = G.os_time || 'os.time';
  const OS_CLOCK = G.os_clock || 'os.clock';
  const DB = G.debug || 'debug';

  if (opts.antiTamper) {
    parts.push(`local _exp=${OS_TIME}()+86400 if ${OS_TIME}()>_exp then return false end`);
    parts.push('if _RAN then return false end _RAN=true');
    parts.push('if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then return false end');
    parts.push('if script and getmetatable and getmetatable(script) then local m=getmetatable(script) if m and m.__tostring then return false end end');
  }

  if (opts.antiDebug) {
    parts.push(`if ${DB} and ${DB}.sethook then local ok,h=pcall(function() return ${DB}.sethook() end) if ok and h then return false end end`);
  }

  for (let i = 0; i < 2; i++) {
    const predName = '_op' + rng.randint(1000, 9999);
    const preds = [
      `(17*23-391)==0`,
      `(13*13-169)==0`,
      `(42*42-1764)==0`,
      `(256*256-65536)==0`,
      `${CBIT_BXOR_G}(65535,65535)==0`,
      `${CBIT_BAND_G}(4294967295,4294967295)==4294967295`,
      `(2^16-65536)==0`,
      `${CMTH_FLOOR_G}(3.14159*1000)==3141`,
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
  emitOpaquePredicates,
  emitNativeFingerprints,
  emitBytecodeHashes,
  emitCrossReferenceChecks,
  emitExecutionMonitor,
  emitAntiVM,
  emitAntiDump,
  emitReplayProtection,
  emitSelfModifyingDetection,
  emitTimeBasedChecks,
  ENV_FINGERPRINTS: [],
  ROBLOX_NATIVES: [],
};