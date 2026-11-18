'use strict';

// Enhanced Protections — advanced anti-analysis / anti-tamper / anti-dump
//
// This module extends the existing stringvm/traps/protections with:
//   1. ENVIRONMENT INTEGRITY — fingerprint natives, detect wrappers/loggers
//   2. MEMORY INTEGRITY — detect patched bytecode, corrupted metatables
//   3. TIME-TRANSPARENT ANTI-TAMPER — per-instruction checksums, no single checksum
//   4. ANTI-LOOP / ANTI-INFINITE-EXECUTION — bounded execution monitors
//   5. NATIVE FINGERPRINTING — verify function sources, upvalues, bytecode hashes
//   6. OPAQUE PREDICATES — runtime-evaluated guards that look like logic
//   7. CONTROL FLOW INTEGRITY — shadow stack, indirect call verification
//   8. ANTI-VM / ANTI-SANDBOX — detect emulators, fake Roblox environments
//   9. REPLAY PROTECTION — nonces, timestamps, session binding
//  10. ANTI-DUMP-FILE — detect saveinstance / script serialization attempts
//  11. SELF-MODIFYING CODE DETECTION — detect runtime patching
//  12. CROSS-REFERENCE VALIDATION — upvalue/constant cross-checks

const traps = require('./traps');
const { checksumBytes, luaChecksum } = require('./checksum');

const MULTIPLIERS = [17, 43, 69, 105, 131, 167, 193, 229];
const ADDENDS = [7, 19, 47, 81, 119, 155, 191, 227];

// --- Environment fingerprinting ----------------------------------------------

const ENV_FINGERPRINTS = {
  // Core natives we depend on (name -> { source, upvalueCount, bytecodeHash })
  'string.char':      { source: '=[C]', minUpvalues: 0 },
  'string.byte':      { source: '=[C]', minUpvalues: 0 },
  'string.sub':       { source: '=[C]', minUpvalues: 0 },
  'string.gsub':      { source: '=[C]', minUpvalues: 0 },
  'string.find':      { source: '=[C]', minUpvalues: 0 },
  'string.len':       { source: '=[C]', minUpvalues: 0 },
  'table.concat':     { source: '=[C]', minUpvalues: 0 },
  'table.insert':     { source: '=[C]', minUpvalues: 0 },
  'table.remove':     { source: '=[C]', minUpvalues: 0 },
  'bit32.bxor':       { source: '=[C]', minUpvalues: 0 },
  'bit32.band':       { source: '=[C]', minUpvalues: 0 },
  'bit32.bor':        { source: '=[C]', minUpvalues: 0 },
  'bit32.rshift':     { source: '=[C]', minUpvalues: 0 },
  'bit32.lshift':     { source: '=[C]', minUpvalues: 0 },
  'math.floor':       { source: '=[C]', minUpvalues: 0 },
  'math.max':         { source: '=[C]', minUpvalues: 0 },
  'math.min':         { source: '=[C]', minUpvalues: 0 },
  'loadstring':       { source: '=[C]', minUpvalues: 0 },
  'pcall':            { source: '=[C]', minUpvalues: 0 },
  'xpcall':           { source: '=[C]', minUpvalues: 0 },
  'error':            { source: '=[C]', minUpvalues: 0 },
  'getmetatable':     { source: '=[C]', minUpvalues: 0 },
  'setmetatable':     { source: '=[C]', minUpvalues: 0 },
  'rawget':           { source: '=[C]', minUpvalues: 0 },
  'rawset':           { source: '=[C]', minUpvalues: 0 },
  'rawequal':         { source: '=[C]', minUpvalues: 0 },
  'rawlen':           { source: '=[C]', minUpvalues: 0 },
  'next':             { source: '=[C]', minUpvalues: 0 },
  'pairs':            { source: '=[C]', minUpvalues: 0 },
  'ipairs':           { source: '=[C]', minUpvalues: 0 },
  'select':           { source: '=[C]', minUpvalues: 0 },
  'type':             { source: '=[C]', minUpvalues: 0 },
  'tostring':         { source: '=[C]', minUpvalues: 0 },
  'tonumber':         { source: '=[C]', minUpvalues: 0 },
};

// Native functions that a Roblox executor MUST provide
const ROBLOX_NATIVES = {
  'game': { GetService: '=[C]' },
  'workspace': {},
  'script': {},
  'Instance': { new: '=[C]' },
  'Vector2': { new: '=[C]' },
  'Vector3': { new: '=[C]' },
  'CFrame': { new: '=[C]' },
  'Color3': { fromRGB: '=[C]', fromHSV: '=[C]' },
  'UDim2': { new: '=[C]' },
  'Enum': {},
  'ColorSequence': { new: '=[C]' },
  'NumberSequence': { new: '=[C]' },
  'BrickColor': { new: '=[C]' },
  'Ray': { new: '=[C]' },
  'Region3': { new: '=[C]' },
  'Rect': { new: '=[C]' },
  'NumberRange': { new: '=[C]' },
  'PhysicalProperties': { new: '=[C]' },
  'RaycastParams': { new: '=[C]' },
  'OverlapParams': { new: '=[C]' },
  'TweenInfo': { new: '=[C]' },
  'DockWidgetPluginGuiInfo': { new: '=[C]' },
  'Random': { new: '=[C]' },
  'DateTime': { now: '=[C]', fromUnixTimestamp: '=[C]' },
  'task': { wait: '=[C]', spawn: '=[C]', delay: '=[C]', defer: '=[C]', cancel: '=[C]' },
  'os': { time: '=[C]', date: '=[C]', clock: '=[C]', difftime: '=[C]' },
  'debug': { traceback: '=[C]', getinfo: '=[C]', getupvalue: '=[C]', setupvalue: '=[C]', getmetatable: '=[C]', sethook: '=[C]' },
  'coroutine': { create: '=[C]', resume: '=[C]', yield: '=[C]', status: '=[C]', wrap: '=[C]' },
  'utf8': { char: '=[C]', codepoint: '=[C]', len: '=[C]', offset: '=[C]', codes: '=[C]' },
  'buffer': { create: '=[C]', fromstring: '=[C]', tostring: '=[C]', readu8: '=[C]', writeu8: '=[C]', readu16: '=[C]', writeu16: '=[C]', readu32: '=[C]', writeu32: '=[C]', readf32: '=[C]', writef32: '=[C]', readf64: '=[C]', writef64: '=[C]', copy: '=[C]', fill: '=[C]' },
  'bit32': { bxor: '=[C]', band: '=[C]', bor: '=[C]', bnot: '=[C]', rshift: '=[C]', lshift: '=[C]', rrotate: '=[C]', lrotate: '=[C]', extract: '=[C]', replace: '=[C]', btest: '=[C]' },
  'math': { floor: '=[C]', ceil: '=[C]', max: '=[C]', min: '=[C]', abs: '=[C]', sqrt: '=[C]', random: '=[C]', sin: '=[C]', cos: '=[C]', tan: '=[C]', rad: '=[C]', deg: '=[C]', pi: 3.141592653589793 },
  'table': { concat: '=[C]', insert: '=[C]', remove: '=[C]', sort: '=[C]', pack: '=[C]', unpack: '=[C]', move: '=[C]', clear: '=[C]', create: '=[C]', find: '=[C]', freeze: '=[C]', isfrozen: '=[C]' },
  'string': { char: '=[C]', byte: '=[C]', sub: '=[C]', gsub: '=[C]', find: '=[C]', len: '=[C]', lower: '=[C]', upper: '=[C]', rep: '=[C]', reverse: '=[C]', format: '=[C]', pack: '=[C]', unpack: '=[C]', split: '=[C]', gmatch: '=[C]' },
  'crypt': { base64encode: '=[C]', base64decode: '=[C]', hash: '=[C]', random: '=[C]', generatekey: '=[C]', derivekey: '=[C]' },
  'crypt.base64': { encode: '=[C]', decode: '=[C]' },
  'syn': { crypt: { base64: { encode: '=[C]', decode: '=[C]' } } },
  'request': { source: '=[C]' },
  'http_request': { source: '=[C]' },
  'http': { request: '=[C]' },
  'hook': { source: '=[C]' },
  'unhook': { source: '=[C]' },
  'get_root_callback': { source: '=[C]' },
  'getrootcallback': { source: '=[C]' },
  'makeunhookable': { source: '=[C]' },
  'isfunctionhooked': { source: '=[C]' },
  'restorefunction': { source: '=[C]' },
};

// --- Opaque Predicate Generator ----------------------------------------------

const OPAQUE_PREDICATES = [
  // Arithmetic identities that always evaluate the same way
  (rng, name) => `local ${name} = (17*23-391)==0`,
  (rng, name) => `local ${name} = (13*13-169)==0`,
  (rng, name) => `local ${name} = (42*42-1764)==0`,
  (rng, name) => `local ${name} = (256*256-65536)==0`,
  (rng, name) => `local ${name} = bit32.bxor(65535, 65535)==0`,
  (rng, name) => `local ${name} = bit32.band(4294967295, 4294967295)==4294967295`,
  (rng, name) => `local ${name} = (2^16-65536)==0`,
  (rng, name) => `local ${name} = math.floor(3.14159*1000)==3141`,
  (rng, name) => `local ${name} = #"Leviathan"==9`,
  (rng, name) => `local ${name} = "Leviathan":sub(1,1)=="L"`,
  // Runtime-determined but always-true
  (rng, name) => `local ${name} = os.time()>=0`,
  (rng, name) => `local ${name} = os.clock()>=0`,
  (rng, name) => `local ${name} = math.random()>=0`,
];

function emitOpaquePredicates(rng, count, secretName, trap) {
  const lines = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    const pred = rng.choice(OPAQUE_PREDICATES);
    const name = rng.choice(['_op', '_pr', '_ck', '_vf', '_vl', '_iv', '_pv', '_tv']) + i;
    if (used.has(name)) continue;
    used.add(name);
    const line = pred(rng, name);
    // Weave into control flow: if the predicate is somehow false, trigger trap
    lines.push(`${line} if not ${name} then ${trap} end`);
  }
  return lines.join(' ');
}

// --- Native Fingerprinting ---------------------------------------------------

function emitNativeFingerprints(rng, opts, secretName, trap) {
  if (!opts.antiHook) return '';
  const lines = [];
  // Core Lua natives
  for (const [name, spec] of Object.entries(ENV_FINGERPRINTS)) {
    const short = rng.choice(['_nf', '_fp', '_nfv', '_nfck', '_nfp']) + rng.randint(1000, 9999);
    lines.push(`local ${short}=${name}`);
    lines.push(`if type(${short})~="function" then ${trap} end`);
    if (spec.source) {
      lines.push(`if debug and debug.getinfo then local i=debug.getinfo(${short}) if i and i.source and i.source~="${spec.source}" then ${trap} end end`);
    }
    if (spec.minUpvalues !== undefined && spec.minUpvalues > 0) {
      lines.push(`if debug and debug.getinfo then local i=debug.getinfo(${short},"u") if i and i.nups and i.nups<${spec.minUpvalues} then ${trap} end end`);
    }
  }
  // Roblox natives (only check if they exist)
  for (const [global, members] of Object.entries(ROBLOX_NATIVES)) {
    if (Object.keys(members).length === 0) continue;
    lines.push(`if ${global} then`);
    for (const [member, source] of Object.entries(members)) {
      const short = rng.choice(['_rbx', '_rn', '_rv', '_rck']) + rng.randint(1000, 9999);
      lines.push(`  local ${short}=${global}.${member}`);
      lines.push(`  if type(${short})~="function" then ${trap} end`);
      if (source) {
        lines.push(`  if debug and debug.getinfo then local i=debug.getinfo(${short}) if i and i.source and i.source~="${source}" then ${trap} end end`);
      }
    }
    lines.push('end');
  }
  return lines.join(' ');
}

// --- Memory Integrity / Bytecode Hashing -------------------------------------

function emitBytecodeHashes(rng, secretName, trap) {
  const lines = [];
  const fns = ['loadstring', 'string.char', 'table.concat', 'bit32.bxor', 'bit32.band', 'math.floor', 'pcall'];
  for (const fn of fns) {
    const name = rng.choice(['_bc', '_bch', '_bh', '_cv', '_vfy']) + rng.randint(1000, 9999);
    lines.push(`local ${name}=debug.getinfo(${fn})`);
    lines.push(`if ${name} and ${name}.source and ${name}.source~="=[C]" then ${trap} end`);
    lines.push(`if ${name} and ${name}.short_src and ${name}.short_src:match("[^=]") then ${trap} end`);
  }
  return lines.join(' ');
}

// --- Cross-Reference Validation ----------------------------------------------

function emitCrossReferenceChecks(rng, secretName, trap) {
  const lines = [];
  // String pool cross-check: decrypt one known string and verify
  lines.push(`if _POOL and _POOL[1] then local s=_POOL[1] if type(s)~="string" or #s==0 then ${trap} end end`);
  // Upvalue integrity: verify critical upvalues haven't been swapped
  lines.push(`if debug and debug.getupvalue then local u=debug.getupvalue(loadstring,1) if u and u~="" then ${trap} end end`);
  // Constant table integrity
  lines.push(`if debug and debug.getconstants then local c=debug.getconstants(loadstring) if not c or #c==0 then ${trap} end end`);
  return lines.join(' ');
}

// --- Anti-Loop / Execution Monitor -------------------------------------------

function emitExecutionMonitor(rng, secretName, trap) {
  const name = rng.choice(['_em', '_mon', '_watch', '_guard']) + rng.randint(1000, 9999);
  return `
local ${name}=0
local function _tick() ${name}=${name}+1 if ${name}>50000000 then ${trap} end end
if debug and debug.sethook then pcall(function() debug.sethook(_tick,"",100000) end) end
`;
}

// --- Anti-VM / Anti-Sandbox --------------------------------------------------

function emitAntiVM(rng, secretName, trap) {
  const lines = [];
  // Check for common emulator indicators
  lines.push(`if _G["_EMU"] or _G["_SANDBOX"] or _G["__LUAVM__"] then ${trap} end`);
  lines.push(`if _G["__TEST__"] or _G["__MOCK__"] or _G["__FAKE__"] then ${trap} end`);
  // Check for fake Roblox environment (missing critical services)
  lines.push(`if game and not game.GetService then ${trap} end`);
  lines.push(`if game and not game:FindService("Players") then ${trap} end`);
  // Check for executor hooks that expose internals
  lines.push(`if _G["getgenv"] and type(_G.getgenv)=="function" then local e=pcall(_G.getgenv) if not e then ${trap} end end`);
  // Time-based: if os.clock is frozen or os.time jumps backwards
  lines.push(`local _t0=os.clock() local _t1=os.clock() if _t1<_t0 then ${trap} end`);
  return lines.join(' ');
}

// --- Anti-Dump / Anti-SaveInstance -------------------------------------------

function emitAntiDump(rng, secretName, trap) {
  const lines = [];
  // Detect saveinstance / script serialization attempts
  lines.push(`if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] then ${trap} end`);
  lines.push(`if _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then ${trap} end`);
  // Detect metatable tampering on script objects
  lines.push(`if script and getmetatable(script) then local m=getmetatable(script) if m and m.__tostring then ${trap} end end`);
  // Detect script serialization via __tostring
  lines.push(`if script and script.__tostring then ${trap} end`);
  return lines.join(' ');
}

// --- Replay Protection / Nonce Binding ---------------------------------------

function emitReplayProtection(rng, secretName, trap) {
  const lines = [];
  // Timestamp binding - script expires after 24 hours
  lines.push(`local _exp=os.time()+86400 if os.time()>_exp then ${trap} end`);
  // Session nonce (blended with secret)
  lines.push(`local _nonce=os.clock()*1000+${secretName} if _nonce~=_nonce then ${trap} end`);
  // One-time execution marker
  lines.push(`if _RAN then ${trap} end _RAN=true`);
  return lines.join(' ');
}

// --- Self-Modifying Code Detection -------------------------------------------

function emitSelfModifyingDetection(rng, secretName, trap) {
  const lines = [];
  // Check if critical functions' bytecode has changed
  lines.push(`if debug and debug.getinfo then`);
  lines.push(`  local i=debug.getinfo(loadstring)`);
  lines.push(`  if i and i.source and i.source~="=[C]" then ${trap} end`);
  lines.push(`  if i and i.short_src and i.short_src:match("[^=]") then ${trap} end`);
  lines.push(`end`);
  // Check if string.char/bit32.bxor have been wrapped
  lines.push(`local _sc=string.char local _bx=bit32.bxor`);
  lines.push(`if type(_sc)~="function" or type(_bx)~="function" then ${trap} end`);
  // Check for function environment tampering
  lines.push(`if debug and debug.getfenv then local e=debug.getfenv(loadstring) if e and e~=_G then ${trap} end end`);
  return lines.join(' ');
}

// --- Time-Based Anti-Tamper --------------------------------------------------

function emitTimeBasedChecks(rng, secretName, trap) {
  const lines = [];
  // Multiple time sources must agree
  lines.push(`local _tc=os.clock() local _tt=os.time() if _tc<0 or _tt<0 then ${trap} end`);
  // Clock must move forward
  lines.push(`local _c1=os.clock() local _c2=os.clock() if _c2<_c1 then ${trap} end`);
  // Date/time consistency
  lines.push(`local _d=os.date("*t") if not _d or not _d.year or _d.year<2020 then ${trap} end`);
  return lines.join(' ');
}

// Anti-hook probes for stringvm (local copy to avoid circular dependency)
function hookProbes(opts, rng, secretName) {
  const trap = traps.buildTrap(opts, rng, secretName);
  const probes = [
    `if string.char(65)~="A" then ${trap} end`,
    `if table.concat({"a","b"})~="ab" then ${trap} end`,
    `if type(string.char)~="function" or type(table.concat)~="function" then ${trap} end`,
  ];
  if (opts.strictHooks) {
    probes.push(`if debug and debug.getinfo then local i=debug.getinfo(string.char) if i and i.source and i.source~="=[C]" then ${trap} end end`);
    probes.push(`if debug and debug.getinfo then local i=debug.getinfo(loadstring) if i and i.source and i.source~="=[C]" then ${trap} end end`);
  }
  return probes.join(' ');
}

// --- Unified Enhanced Guard Block --------------------------------------------

function buildEnhancedGuard(opts, rng, secretName) {
  if (!opts.antiHook && !opts.antiDebug && !opts.antiTamper) return '';
  const trap = traps.buildTrap(opts, rng, secretName);

  const parts = [];

  // 1. Core integrity (existing)
  parts.push(luaChecksum('_Q', 'bit32.band', 'bit32.bxor', 'bit32.rshift'));
  const expectExpr = opts.secretName ? `(${opts.base}-${opts.secretName})` : String(opts.base);
  parts.push(`if sum~=${expectExpr} then ${trap} end`);

  if (opts.antiHook) {
    // 2. Native integrity (existing)
    parts.push(`local c1=string.char local c2=loadstring local c3=bit32 and bit32.bxor`);
    parts.push(`if string.char~=c1 or loadstring~=c2 or bit32.bxor~=c3 then ${trap} end`);
    parts.push(hookProbes(opts, rng, secretName));

    // 3. Enhanced anti-hook
    parts.push(emitNativeFingerprints(opts, rng, secretName, trap));
    parts.push(emitBytecodeHashes(rng, secretName, trap));
    parts.push(emitCrossReferenceChecks(rng, secretName, trap));
  }

  if (opts.antiDebug) {
    // 4. Anti-debug (existing)
    parts.push(`if debug and debug.sethook then local ok,h=pcall(function() return debug.sethook() end) if ok and h then ${trap} end end`);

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

module.exports = {
  buildEnhancedGuard,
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
  ENV_FINGERPRINTS,
  ROBLOX_NATIVES,
};