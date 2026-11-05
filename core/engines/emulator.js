'use strict';

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { makeWorkspace, writeIn, cleanup } = require('../workspace');
const { killTree, spawnDetachedGroup } = require('../killtree');

const LUAU = path.join(__dirname, '..', '..', 'vendor', 'luraph', 'bin', process.platform === 'win32' ? 'luau.exe' : 'luau');

const MAX_ENTRIES = parseInt(process.env.EMU_MAX_ENTRIES || '', 10) || 20000;
const MAX_STR = 4096;
const BUDGET_SECONDS = parseInt(process.env.EMU_BUDGET_SECONDS || '', 10) || 12;

function pickBracket(src) {
  for (let n = 0; n < 12; n++) {
    const open = '[' + '='.repeat(n) + '[';
    const close = ']' + '='.repeat(n) + ']';
    if (!src.includes(close)) return { open, close };
  }
  return null;
}

function buildHarness(source, budgetSeconds) {
  const br = pickBracket(source);
  if (!br) return null;
  return `-- OMNI emulation harness
local __LOG = {}
local __CALLS = 0
local __T0 = os.clock()
local __BUDGET = ${budgetSeconds}
local __COUNT = 0
local __CAPS = ${MAX_ENTRIES}
local __MAXSTR = ${MAX_STR}
local __VFS = {}

local HEXC = "0123456789ABCDEF"
local function hex(s)
  local out = table.create(#s * 2)
  for i = 1, #s do
    local b = string.byte(s, i)
    out[i * 2 - 1] = HEXC:sub(math.floor(b / 16) + 1, math.floor(b / 16) + 1)
    out[i * 2] = HEXC:sub(b % 16 + 1, b % 16 + 1)
  end
  return table.concat(out)
end

local function budget()
  __CALLS = __CALLS + 1
  if __CALLS % 128 == 0 then
    if os.clock() - __T0 > __BUDGET then
      error("__OMNI_BUDGET__", 0)
    end
  end
end

local function log(kind, s)
  if __COUNT >= __CAPS then return end
  if type(s) ~= "string" then return end
  if #s > __MAXSTR then s = s:sub(1, __MAXSTR) end
  __COUNT = __COUNT + 1
  print("\\1OMNI\\1L\\1" .. kind .. "\\1" .. hex(s))
end

local function logsafe(kind, ...)
  local args = { ... }
  for i = 1, #args do
    if type(args[i]) == "string" then log(kind, args[i]) end
  end
end

local function wraplib(t, kind)
  local w = {}
  for k, v in pairs(t) do
    if type(v) == "function" then
      w[k] = function(...)
        budget()
        local r = table.pack(pcall(v, ...))
        if r[1] then
          for i = 1, r.n do
            if type(r[i]) == "string" then log(kind .. "." .. tostring(k), r[i]) end
          end
        end
        return table.unpack(r, 2, r.n)
      end
    else
      w[k] = v
    end
  end
  return w
end

local realString = string
local realBuffer = buffer
local realTable = table

local proxy
proxy = function(depth)
  depth = depth or 24
  if depth <= 0 then return nil end
  local mt = {}
  local p = setmetatable({}, mt)
  local function child() return proxy(depth - 1) end
  mt.__index = function(t, k) return child() end
  mt.__call = child
  mt.__namecall = child
  mt.__newindex = function() end
  mt.__tostring = function() return "OmniProxy" end
  mt.__len = function() return 0 end
  mt.__concat = function() return "" end
  return p
end

local env = {}

env.print = function(...) logsafe("print", ...) end
env.warn = function(...) logsafe("warn", ...) end
env.error = error
env.assert = assert
env.pcall = function(f, ...)
  budget()
  return pcall(f, ...)
end
env.xpcall = function(f, h, ...) budget() return xpcall(f, h, ...) end
env.select = select
env.type = type
env.ipairs = ipairs
env.next = next
env.pairs = function(t, ...) budget() return pairs(t, ...) end
env.unpack = rawget(realTable, "unpack") or unpack
env.rawget = rawget
env.rawset = rawset
env.rawequal = rawequal
env.rawlen = rawlen
env.setmetatable = setmetatable
env.getmetatable = getmetatable
env.tonumber = tonumber
env.tostring = function(v) budget() local s = tostring(v) if type(v) ~= "string" then log("tostring", s) end return s end
env.require = function(m) log("require", tostring(m)) return proxy(8) end
env.getfenv = function(f) return env end
env.setfenv = function(f, t) return f end
env.tick = function() return os.clock() end
env.time = function() return math.floor(os.clock() * 1000) end
env.elapsedTime = function() return os.clock() end
env.wait = function(t) budget() return 0 end
env.task = {
  spawn = function(f, ...) budget() if type(f) == "function" then pcall(f, ...) end end,
  defer = function(f, ...) budget() if type(f) == "function" then pcall(f, ...) end end,
  delay = function(d, f, ...) budget() if type(f) == "function" then pcall(f, ...) end end,
  wait = function() return 0 end,
  cancel = function() end,
}
env.string = wraplib(realString, "string")
env.math = wraplib(math, "math")
env.os = { clock = os.clock, time = os.time, date = os.date }
env.bit32 = wraplib(bit32, "bit32")
env.table = {}
for k, v in pairs(realTable) do env.table[k] = v end
env.table.concat = function(t, sep, i, j)
  budget()
  local ok, r = pcall(realTable.concat, t, sep, i, j)
  if ok and type(r) == "string" then log("table.concat", r) end
  if ok then return r end
  return nil
end
env.buffer = {}
for k, v in pairs(realBuffer) do env.buffer[k] = v end
env.buffer.readstring = function(b, off, len)
  budget()
  local ok, r = pcall(realBuffer.readstring, b, off, len)
  if ok and type(r) == "string" then log("buffer.readstring", r) end
  if ok then return r end
  return ""
end
env.buffer.writestring = function(b, off, s)
  budget()
  if type(s) == "string" then log("buffer.writestring", s) end
  return pcall(realBuffer.writestring, b, off, s)
end
env.coroutine = { create = coroutine.create, resume = coroutine.resume, yield = coroutine.yield, status = coroutine.status, wrap = coroutine.wrap, isyieldable = coroutine.isyieldable, close = coroutine.close }

local shared = {}
env.getgenv = function() return shared end
env.getrenv = function() return env end
env.geths = function() return env end
env.identifyexecutor = function() return "Omni" end
env.hookfunction = function(old, new) return new end
env.hookmetamethod = function(o, n, f) return f end
env.restorefunction = function(f) return f end
env.getrawmetatable = function(o) return setmetatable({}, { __index = function(_, k) return nil end }) end
env.setreadonly = function() return true end
env.isreadonly = function() return false end
env.writefile = function(name, data) budget() __VFS[tostring(name)] = tostring(data) log("writefile.name", tostring(name)) return true end
env.readfile = function(name) budget() local d = __VFS[tostring(name)] if d then log("readfile", d) return d end return "" end
env.isfile = function(name) return __VFS[tostring(name)] ~= nil end
env.isfolder = function() return false end
env.makefolder = function() return true end
env.listfiles = function() return {} end
env.appendfile = function(name, data) __VFS[tostring(name)] = (__VFS[tostring(name)] or "") .. tostring(data) return true end
env.delfile = function(name) __VFS[tostring(name)] = nil return true end
env.loadstring = function(s, chunk)
  budget()
  if type(s) == "string" then
    if #s > 3000 then
      local n = 0
      local i = 1
      while i <= #s do
        local e2 = math.min(i + 3800 - 1, #s)
        print("\\1OMNI\\1SRC\\1" .. n .. "\\1" .. hex(s:sub(i, e2)))
        n = n + 1
        i = e2 + 1
        if n % 64 == 0 then budget() end
      end
      print("\\1OMNI\\1SRCLEN\\1" .. #s)
    else
      log("loadstring.INPUT", s)
    end
  end
  local f, e = loadstring(s, chunk)
  if not f then return nil, e end
  setfenv(f, env)
  return function(...)
    budget()
    return f(...)
  end
end
env.load = env.loadstring
env.game = proxy(20)
env.workspace = proxy(16)
env.script = proxy(8)
env.shared = shared
env._G = env
env.collectgarbage = function() return 0 end
env.gcinfo = function() return 0 end
env.newproxy = newproxy
env.Instance = proxy(14)
env.Players = proxy(10)
env.RequestService = proxy(8)
env.HttpService = { GetAsync = function(_, u) log("http.Get", tostring(u)) return "{}" end, PostAsync = function(_, u, d) log("http.Post", tostring(u)) return "" end, JSONEncode = function(_, x) return "{}" end, JSONDecode = function(_, s) return {} end }
env.request = function(o) if type(o) == "table" and o.Url then log("http.request", tostring(o.Url)) end return { StatusCode = 200, Body = "{}", Success = true } end
env.http_request = env.request
env.syn = { request = env.request }
env.writefile_log = nil

setmetatable(env, {
  __index = function(t, k)
    return proxy(12)
  end,
  __newindex = function() end,
})

local src = ${br.open}
${source}
${br.close}

local fn, err = loadstring(src, "target")
if not fn then
  print("\\1OMNI\\1ERR\\1parse:" .. (err or "?"))
  print("\\1OMNI\\1END\\1")
  return
end
setfenv(fn, env)

local ok, rerr = pcall(fn)
if not ok then
  local msg = tostring(rerr or "")
  if msg:find("__OMNI_BUDGET__") then
    print("\\1OMNI\\1ERR\\1budget")
  else
    print("\\1OMNI\\1ERR\\1runtime:" .. hex(msg:sub(1, 400)))
  end
end
print("\\1OMNI\\1END\\1calls=" .. __CALLS)
`;
}

function parseEmulation(stdout) {
  const strings = [];
  const captured = [];
  let err = null;
  let calls = 0;
  let srcChunks = new Map();
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.startsWith('\x01OMNI\x01')) continue;
    const parts = line.split('\x01');
    const kind = parts[2];
    const data = parts[3] || '';
    if (kind === 'L') {
      const sub = parts[3];
      const hexData = parts[4] || '';
      try {
        const s = Buffer.from(hexData, 'hex').toString('latin1');
        strings.push({ via: sub, value: s });
      } catch {}
    } else if (kind === 'SRC') {
      const seq = parseInt(parts[3], 10) || 0;
      srcChunks.set(seq, parts[4] || '');
    } else if (kind === 'SRCLEN') {
      srcChunks.set('len', parseInt(parts[3], 10) || 0);
    } else if (kind === 'ERR') {
      err = data;
      if (data.startsWith('runtime:')) {
        try { err = 'runtime: ' + Buffer.from(data.slice(8), 'hex').toString('latin1'); } catch {}
      }
    } else if (kind === 'END') {
      const m = /calls=(\d+)/.exec(data);
      if (m) calls = parseInt(m[1], 10);
    }
  }
  if (srcChunks.size > 0) {
    const sorted = [...srcChunks.entries()].filter(([k]) => k !== 'len').sort((a, b) => a[0] - b[0]);
    captured.push(Buffer.from(sorted.map(([, h]) => h).join(''), 'hex').toString('latin1'));
  }
  return { strings, captured, err, calls };
}

function runLuau(harnessPath, timeoutMs) {
  return new Promise((resolve) => {
    const proc = spawnDetachedGroup(LUAU, [harnessPath], { windowsHide: true });
    let out = '';
    const timer = setTimeout(() => killTree(proc), timeoutMs);
    proc.stdout.on('data', (d) => {
      out = (out + d).slice(-48 * 1024 * 1024);
    });
    proc.on('error', (e) => {
      clearTimeout(timer);
      resolve({ out, killed: true, error: e.message });
    });
    proc.on('close', (code) => {
      clearTimeout(timer);
      resolve({ out, code });
    });
  });
}

const URL_RE = /(?:https?:\/\/|discord\.gg\/|discord\.com\/api\/webhooks\/)[^\s"')\]]{4,200}/gi;

async function run(source, opts, onProgress) {
  if (process.platform !== 'win32' && !fs.existsSync(LUAU)) {
    return { ok: false, error: 'emulator needs the bundled luau binary' };
  }
  if (!fs.existsSync(LUAU)) return { ok: false, error: 'emulator: bundled luau missing' };
  const budgetSeconds = Math.min(600, Math.max(3, (opts && opts.budgetSeconds) || BUDGET_SECONDS));
  const timeoutMs = (opts && opts.timeoutMs) || (budgetSeconds + 25) * 1000;
  onProgress && onProgress({ stage: 'emulator', note: 'building sandbox harness', pct: 20 });
  const ws = makeWorkspace('emu_');
  try {
    const harness = buildHarness(String(source || ''), budgetSeconds);
    if (!harness) return { ok: false, error: 'emulator: could not find safe bracket for embedding' };
    const hp = writeIn(ws, 'harness.luau', harness);
    onProgress && onProgress({ stage: 'emulator', note: `running VM analysis (budget ${budgetSeconds}s)`, pct: 45 });
    const r = await runLuau(hp, timeoutMs);
    const parsed = parseEmulation(r.out);
    const allParsed = [parsed];
    const executedChunks = [];
    const seenChunks = new Set();
    const chunkBudgetMs = Math.max(4000, Math.floor(timeoutMs * 0.25));
    for (const chunk of parsed.captured) {
      if (executedChunks.length >= 2) break;
      if (!chunk || chunk.length < 20 || chunk.length > 400000) continue;
      const key = chunk.slice(0, 256);
      if (seenChunks.has(key)) continue;
      seenChunks.add(key);
      const subHarness = buildHarness(chunk, Math.max(3, Math.floor(chunkBudgetMs / 1000)));
      if (!subHarness) continue;
      const subPath = writeIn(ws, `chunk_${executedChunks.length}.luau`, subHarness);
      const sub = parseEmulation((await runLuau(subPath, chunkBudgetMs)).out);
      allParsed.push(sub);
      executedChunks.push({ index: executedChunks.length + 1, size: chunk.length, strings: sub.strings.length, nested: sub.captured.length });
    }
    const merged = {
      calls: allParsed.reduce((a, p) => a + p.calls, 0),
      strings: allParsed.flatMap((p) => p.strings),
      captured: allParsed.flatMap((p) => p.captured),
      err: parsed.err,
    };
    const parsed2 = merged;
    const uniq = [];
    const seen = new Set();
    for (const s of parsed2.strings) {
      if (s.value.length < 3) continue;
      const k = s.via + ':' + s.value;
      if (seen.has(k)) continue;
      seen.add(k);
      uniq.push(s);
      if (uniq.length >= MAX_ENTRIES) break;
    }
    const urls = [...new Set(uniq.map((s) => s.value).join('\n').match(URL_RE) || [])].slice(0, 80);
    const lines = [];
    lines.push(`OMNI VM analysis (emulation) report`);
    lines.push(`hooked calls       : ${parsed2.calls}`);
    lines.push(`strings observed   : ${uniq.length} (unique, via wrapped stdlib)`);
    if (executedChunks.length) lines.push(`nested stages run  : ${executedChunks.length} — loadstring'd payload(s) executed and analyzed`);
    if (parsed2.captured.length) lines.push(`loadstring captures: ${parsed2.captured.length} — the VM tried to compile code, input captured!`);
    if (urls.length) lines.push(`endpoints seen     : ${urls.length}`);
    if (parsed2.err) lines.push(`note               : ${parsed2.err}`);
    onProgress && onProgress({ stage: 'emulator', note: 'collecting results', pct: 85 });

    let output = null;
    const artifacts = [{ name: 'emulation_report.txt', content: lines.join('\n') }];
    if (uniq.length) {
      artifacts.push({
        name: 'emulated_strings.txt',
        content: uniq.map((s) => `[${s.via}] ${s.value.slice(0, 300).replace(/\n/g, '\\n')}`).join('\n'),
      });
    }
    if (urls.length) artifacts.push({ name: 'endpoints.txt', content: urls.join('\n') });
    if (parsed2.captured.length) {
      const best = parsed2.captured.reduce((a, b) => (b.length > a.length ? b : a), '');
      if (best.length > 40) {
        output = best;
        artifacts.push({ name: 'captured_source.lua', content: best });
      }
    }
    if (executedChunks.length) {
      artifacts.push({
        name: 'nested_stages.txt',
        content: executedChunks.map((c) => `stage ${c.index}: ${c.size} bytes -> ${c.strings} strings, ${c.nested} nested captures`).join('\n'),
      });
    }
    if (!output && parsed2.strings.length === 0 && parsed2.err) {
      return { ok: false, error: 'emulation produced nothing (' + parsed2.err + ')', log: lines };
    }
    onProgress && onProgress({ stage: 'emulator', note: 'done', pct: 95 });
    return {
      ok: true,
      partial: !output,
      output: output || lines.join('\n') + '\n\n' + (uniq.slice(0, 200).map((s) => s.value.slice(0, 200)).join('\n') || ''),
      log: lines,
      stats: { calls: parsed2.calls, strings: uniq.length, captured: parsed2.captured.length, nestedStages: executedChunks.length, note: 'dynamic VM analysis — works on unseen builds without engine updates' },
      artifacts,
    };
  } finally {
    cleanup(ws);
  }
}

module.exports = { run, label: 'VM Analysis (emulation)', id: 'emulator' };
