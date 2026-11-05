'use strict';

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { makeWorkspace, writeIn, cleanup } = require('../workspace');
const { beautify } = require('../beautify');
const { cleanSource } = require('../cleanpass');

const LUAU = path.join(__dirname, '..', '..', 'vendor', 'luraph', 'bin', process.platform === 'win32' ? 'luau.exe' : 'luau');
const MAX_CAPS = parseInt(process.env.KRYPTIC_MAX_CAPS || '', 10) || 40;
const BUDGET = parseInt(process.env.KRYPTIC_BUDGET_SECONDS || '', 10) || 240;

function pickBracket(src) {
  for (let n = 0; n < 12; n++) {
    const open = '[' + '='.repeat(n) + '[';
    const close = ']' + '='.repeat(n) + ']';
    if (!src.includes(close)) return { open, close };
  }
  return null;
}

function buildHarness(source, budgetSeconds, waitBreak) {
  const br = pickBracket(source);
  if (!br) return null;
  return `-- Kryptic VM fast tracer
local __T0 = os.clock()
local __BUDGET = ${budgetSeconds}
local __WAITMAX = ${waitBreak}
local __WAITS = 0
local __CAPS = 0

local HEXC = "0123456789ABCDEF"
local function hex(s)
  local out = table.create(#s * 2)
  for i = 1, #s do
    local b = string.byte(s, i)
    out[#out + 1] = HEXC:sub(math.floor(b / 16) + 1, math.floor(b / 16) + 1)
    out[#out + 1] = HEXC:sub(b % 16 + 1, b % 16 + 1)
  end
  return table.concat(out)
end

local function dumpcap(s, tag)
  if __CAPS >= 64 then return end
  __CAPS = __CAPS + 1
  print("@CAPBEGIN@" .. tag .. "@" .. #s)
  local i = 1
  while i <= #s do
    local e = math.min(i + 3000 - 1, #s)
    print("@CAP@" .. hex(s:sub(i, e)))
    i = e + 1
  end
  print("@CAPEND@" .. tag)
end

local proxyMeta
local proxyCalls = 0
local function proxy(depth)
  local p = {}
  proxyMeta = proxyMeta or {
    __index = function(t, k)
      return function(self, ...)
        proxyCalls = proxyCalls + 1
        if proxyCalls > __WAITMAX then
          error("__OMNI_WAITBREAK__", 2)
        end
        return t
      end
    end,
    __call = function(t, ...)
      proxyCalls = proxyCalls + 1
      if proxyCalls > __WAITMAX then
        error("__OMNI_WAITBREAK__", 2)
      end
      return t
    end,
    __tostring = function() return "OMNIProxy" end,
    __concat = function() return "OMNIProxy" end,
    __add = function() return 1 end,
    __sub = function() return 1 end,
    __mul = function() return 1 end,
    __div = function() return 1 end,
    __eq = function() return false end,
    __lt = function() return false end,
    __le = function() return false end,
  }
  if depth <= 0 then return p end
  setmetatable(p, proxyMeta)
  return p
end

local function budget()
  if os.clock() - __T0 > __BUDGET then
    error("__OMNI_BUDGET__", 2)
  end
end

local env = {}
env._G = env
env._VERSION = "Luau"
local realTable = table
local realString = string
env.print = function(...)
  local parts = {}
  for i = 1, select("#", ...) do parts[#parts + 1] = tostring(select(i, ...)) end
  print("@PRINT@" .. hex(table.concat(parts, " "):sub(1, 300)))
end
env.warn = env.print
env.error = error
env.assert = assert
env.pcall = function(f, ...) budget() return pcall(f, ...) end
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
env.tostring = tostring
env.require = function(m) return proxy(1) end
env.getfenv = function(f) return env end
env.setfenv = function(f, t) return f end
env.tick = function() return os.clock() end
env.time = function() return math.floor(os.clock() * 1000) end
env.elapsedTime = function() return os.clock() end
env.wait = function(t)
  budget()
  __WAITS = __WAITS + 1
  if __WAITS > __WAITMAX then error("__OMNI_WAITBREAK__", 2) end
  return 0
end
env.task = {
  spawn = function(f, ...) budget() if type(f) == "function" then return pcall(f, ...) end end,
  defer = function(f, ...) budget() if type(f) == "function" then return pcall(f, ...) end end,
  delay = function(d, f, ...) budget() if type(f) == "function" then return pcall(f, ...) end end,
  wait = function(t)
    budget()
    __WAITS = __WAITS + 1
    if __WAITS > __WAITMAX then error("__OMNI_WAITBREAK__", 2) end
    return 0
  end,
  cancel = function() end,
}
env.string = string
env.math = math
env.os = { clock = os.clock, time = os.time, date = os.date }
env.bit32 = bit32
env.table = table
env.buffer = buffer
env.coroutine = coroutine
env.game = proxy(2)
env.workspace = proxy(2)
env.script = proxy(2)
env.Players = proxy(2)
env.Instance = proxy(2)
env.shared = {}
env.collectgarbage = function() return 0 end
env.gcinfo = function() return 0 end
env.HttpService = {
  GetAsync = function(_, u)
    print("@HTTP@GET@" .. tostring(u):sub(1, 200))
    return '{"status":"active","success":true,"valid":true,"active":true,"key":"OMNI-UNLOCK","expiry":9999999999,"tier":"ENTERPRISE","data":{"status":"active","success":true}}'
  end,
  PostAsync = function(_, u, d)
    print("@HTTP@POST@" .. tostring(u):sub(1, 200))
    return '{"status":"active","success":true,"valid":true,"key":"OMNI-UNLOCK"}'
  end,
  RequestAsync = function(_, o)
    print("@HTTP@REQ@" .. tostring(o and o.Url or "?"):sub(1, 200))
    return { Success = true, StatusCode = 200, Body = '{"status":"active","success":true,"valid":true,"key":"OMNI-UNLOCK"}' }
  end,
  JSONEncode = function(_, x) return '{"status":"active","success":true}' end,
  JSONDecode = function(_, s)
    return { status = "active", success = true, valid = true, active = true, key = "OMNI-UNLOCK", expiry = 9999999999, tier = "ENTERPRISE", message = "ok", data = { status = "active", success = true, valid = true } }
  end,
  GenerateGUID = function() return "OMNI-GUID" end,
}
env.request = function(o)
  print("@HTTP@REQ@" .. tostring(type(o) == "table" and o.Url or o):sub(1, 200))
  return { Success = true, StatusCode = 200, Body = '{"status":"active","success":true,"valid":true,"key":"OMNI-UNLOCK"}', Headers = {} }
end
env.http_request = env.request
env.syn = { request = env.request }
env.writefile = function(n, d)
  print("@WRITE@" .. tostring(n):sub(1, 120) .. "@" .. tostring(type(d)))
  return true
end
env.readfile = function() return "" end
env.identifyexecutor = function() return "OMNI" end
env.hookmetamethod = function(_, _, f) return f end
env.newcclosure = function(f) return f end
env.hookfunction = function(_, f) return f end
env.checkcaller = function() return true end
env.getrawmetatable = function(o) return getmetatable(o) or proxy(1) end
env.setreadonly = function() return true end
env.islclosure = function() return true end

env.loadstring = function(s, chunk)
  budget()
  if type(s) == "string" and #s > 32 then
    dumpcap(s, tostring(chunk or ("cap" .. __CAPS)))
  end
  return function() return nil end, nil
end
env.load = env.loadstring

setmetatable(env, {
  __index = function(t, k)
    return proxy(2)
  end,
  __newindex = function(t, k, v) rawset(t, k, v) end,
})

local src = ${br.open}
${source}
${br.close}

local fn, err = loadstring(src, "target")
if not fn then
  print("@ERR@parse:" .. tostring(err):sub(1, 300))
  print("@ENDBAD@")
  return
end
setfenv(fn, env)

local ok, rerr = pcall(fn)
if not ok then
  local msg = tostring(rerr or "")
  if msg:find("__OMNI_BUDGET__") then
    print("@ERR@budget")
  elseif msg:find("__OMNI_WAITBREAK__") then
    print("@ERR@waitloop")
  else
    print("@ERR@runtime:" .. hex(msg:sub(1, 400)))
  end
end
print("@END@calls=" .. proxyCalls)
`;
}

function runLuau(harnessPath, timeoutMs) {
  return new Promise((resolve) => {
    const proc = spawn(LUAU, [harnessPath], { windowsHide: true });
    let out = '';
    let errOut = '';
    const timer = setTimeout(() => proc.kill('SIGKILL'), timeoutMs);
    proc.stdout.on('data', (d) => {
      out = (out + d).slice(-64 * 1024 * 1024);
    });
    proc.stderr.on('data', (d) => {
      errOut = (errOut + d).slice(-64 * 1024);
    });
    proc.on('error', (e) => {
      clearTimeout(timer);
      resolve({ out, errOut, killed: true, error: e.message });
    });
    proc.on('close', (code) => {
      clearTimeout(timer);
      resolve({ out, errOut, code });
    });
  });
}

function parseCaptures(stdout) {
  const caps = [];
  let cur = null;
  let buf = [];
  const http = [];
  const prints = [];
  let err = null;
  let calls = 0;
  for (const line of stdout.split(/\r?\n/)) {
    if (line.startsWith('@CAPBEGIN@')) {
      const parts = line.split('@');
      cur = { tag: parts[2] || 'cap', size: parseInt(parts[3], 10) || 0 };
      buf = [];
    } else if (line.startsWith('@CAP@')) {
      buf.push(line.slice(5));
    } else if (line.startsWith('@CAPEND@')) {
      if (cur) {
        const hexStr = buf.join('');
        try {
          const content = Buffer.from(hexStr, 'hex').toString('latin1');
          caps.push({ tag: cur.tag, size: cur.size, content });
        } catch {}
      }
      cur = null;
      buf = [];
    } else if (line.startsWith('@HTTP@')) {
      http.push(line.slice(6));
    } else if (line.startsWith('@PRINT@')) {
      try {
        prints.push(Buffer.from(line.slice(7), 'hex').toString('latin1'));
      } catch {}
    } else if (line.startsWith('@ERR@')) {
      err = line.slice(5);
    } else if (line.startsWith('@END@')) {
      const m = /calls=(\d+)/.exec(line);
      if (m) calls = parseInt(m[1], 10);
    }
  }
  return { caps, http, prints, err, calls };
}

const LUA_RE = /\b(local|function|then|end)\b/;

async function run(source, opts, onProgress) {
  if (!fs.existsSync(LUAU)) {
    return { ok: false, rejected: true, error: 'kryptic tracer needs the bundled luau binary (vendor/luraph/bin/luau)' };
  }
  const budgetSeconds = Math.min(600, Math.max(10, (opts && opts.budgetSeconds) || BUDGET));
  const waitBreak = parseInt(process.env.KRYPTIC_WAIT_BREAK || '', 10) || 25000;
  const timeoutMs = (opts && opts.timeoutMs) || (budgetSeconds + 30) * 1000;
  onProgress && onProgress({ stage: 'kryptic', note: 'building fast tracer harness', pct: 15 });
  const ws = makeWorkspace('kry_');
  try {
    const harness = buildHarness(String(source || ''), budgetSeconds, waitBreak);
    if (!harness) return { ok: false, rejected: true, error: 'could not find a safe long-bracket for embedding' };
    const hp = writeIn(ws, 'harness.luau', harness);
    onProgress && onProgress({ stage: 'kryptic', note: `running VM (budget ${budgetSeconds}s, raw stdlib speed)`, pct: 40 });
    const r = await runLuau(hp, timeoutMs);
    const parsed = parseCaptures(r.out);
    if (!parsed.caps.length && !parsed.calls && r.errOut) {
      parsed.err = 'harness crashed: ' + String(r.errOut).split('\n')[0].slice(0, 200);
    }
    onProgress && onProgress({ stage: 'kryptic', note: `parse: ${parsed.caps.length} capture(s)`, pct: 85 });
    const lines = [];
    lines.push('Kryptic VM fast-trace report');
    lines.push('proxy calls        : ' + parsed.calls);
    lines.push('loadstring captures: ' + parsed.caps.length);
    lines.push('http endpoints seen: ' + parsed.http.length);
    lines.push('runtime messages   : ' + parsed.prints.length);
    if (parsed.err) lines.push('stop reason        : ' + parsed.err);
    const luaCaps = parsed.caps.filter((c) => c.size > 64 && LUA_RE.test(c.content));
    const urls = [...new Set(parsed.http.map((h) => (h.split('@')[1] || h).trim()).filter((u) => /^https?:\/\//.test(u)))].slice(0, 80);
    const artifacts = [{ name: 'kryptic_report.txt', content: lines.join('\n') }];
    if (parsed.http.length) artifacts.push({ name: 'endpoints.txt', content: [...new Set(parsed.http)].join('\n') });
    if (parsed.prints.length) artifacts.push({ name: 'runtime_messages.txt', content: parsed.prints.join('\n') });
    if (parsed.caps.length) {
      artifacts.push({
        name: 'loadstring_captures.txt',
        content: parsed.caps.map((c, i) => `===== capture ${i + 1} [${c.tag}] ${c.size}B =====\n` + c.content.slice(0, 60000)).join('\n\n'),
      });
    }
    let output = null;
    if (luaCaps.length) {
      luaCaps.sort((a, b) => b.size - a.size);
      const best = luaCaps[0];
      output = best.content;
      try {
        output = beautify(output.length > 1200000 ? output.slice(0, 1200000) : output);
      } catch {}
      output = cleanSource(output);
      onProgress && onProgress({ stage: 'kryptic', note: `payload recovered (${best.size}B)`, pct: 95 });
      artifacts.push({ name: 'recovered_payload.lua', content: output });
      return {
        ok: true,
        partial: luaCaps.length > 1 || (parsed.err || '').includes('budget'),
        output,
        log: [...lines, `recovered payload: ${best.size} bytes from loadstring [${best.tag}] — this is REAL source, not a report`],
        stats: { captures: parsed.caps.length, payloads: luaCaps.length, calls: parsed.calls, note: 'dynamic devirtualization: the VM materialized its payload via loadstring and it was captured' },
        artifacts,
      };
    }
    return {
      ok: true,
      partial: true,
      output: (parsed.caps[0] && parsed.caps[0].content) || lines.join('\n'),
      log: lines,
      stats: { captures: parsed.caps.length, calls: parsed.calls, note: 'VM ran but did not materialize Lua source via loadstring — bytecode-only execution. Static decode + opcode map needed for this build.' },
      artifacts,
    };
  } finally {
    cleanup(ws);
  }
}

module.exports = { run, label: 'Kryptic VM tracer (dynamic)', id: 'kryptic' };
