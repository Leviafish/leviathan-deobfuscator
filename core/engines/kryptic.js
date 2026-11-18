'use strict';

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { makeWorkspace, writeIn, cleanup } = require('../workspace');
const { beautify } = require('../beautify');
const { cleanCode } = require('../cleaner');

const LUAU = path.join(__dirname, '..', '..', 'vendor', 'luraph', 'bin', process.platform === 'win32' ? 'luau.exe' : 'luau');
const MAX_CAPS = parseInt(process.env.KRYPTIC_MAX_CAPS || '', 10) || 128;
const BUDGET = parseInt(process.env.KRYPTIC_BUDGET_SECONDS || '', 10) || 360;

function pickBracket(src) {
  for (let n = 0; n < 16; n++) {
    const open = '[' + '='.repeat(n) + '[';
    const close = ']' + '='.repeat(n) + ']';
    if (!src.includes(close)) return { open, close };
  }
  return null;
}

const LUA_HARNESS_TEMPLATE = `-- Kryptic VM enhanced tracer
-- Captures: loadstring, load, pcall, xpcall, string.dump, table.dump, require, module loading
-- Features: API logging, anti-tamper detection, execution monitoring, anti-VM bypass
local __T0 = os.clock()
local __BUDGET = {{BUDGET_SECONDS}}
local __WAITMAX = {{WAIT_BREAK}}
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
  if __CAPS >= 128 then return end
  __CAPS = __CAPS + 1
  print("@CAPBEGIN@" .. tag .. "@" .. #s)
  local i = 1
  while i <= #s do
    local e = math.min(i + 5000 - 1, #s)
    print("@CAP@" .. hex(s:sub(i, e)))
    i = e + 1
  end
  print("@CAPEND@" .. tag)
end

local proxyMeta
local proxyCalls = 0
local apiCalls = 0
local apiLog = {}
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

local function logApi(api, data)
  apiCalls = apiCalls + 1
  apiLog[#apiLog + 1] = "@API@" .. api .. "@" .. tostring(data):sub(1, 500)
  if #apiLog > 500 then table.remove(apiLog, 1) end
end

local env = {}
env._G = env
env._VERSION = "Luau"
local realTable = table
local realString = string
local realOs = os
env.print = function(...)
  local parts = {}
  for i = 1, select("#", ...) do parts[#parts + 1] = tostring(select(i, ...)) end
  print("@PRINT@" .. hex(table.concat(parts, " "):sub(1, 500)))
end
env.warn = env.print
env.error = error
env.assert = assert
env.pcall = function(f, ...) budget() local ok, r = pcall(f, ...) if ok and type(r) == "string" and #r > 32 then dumpcap(r, "pcall") end return ok, r end
env.xpcall = function(f, h, ...) budget() local ok, r = xpcall(f, h, ...) if ok and type(r) == "string" and #r > 32 then dumpcap(r, "xpcall") end return ok, r end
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
    logApi("HttpService:GetAsync", u)
    print("@HTTP@GET@" .. tostring(u):sub(1, 500))
    return '{"status":"active","success":true,"valid":true,"active":true,"key":"OMNI-UNLOCK","expiry":9999999999,"tier":"ENTERPRISE","data":{"status":"active","success":true}}'
  end,
  PostAsync = function(_, u, d)
    logApi("HttpService:PostAsync", u)
    print("@HTTP@POST@" .. tostring(u):sub(1, 500))
    return '{"status":"active","success":true,"valid":true,"key":"OMNI-UNLOCK"}'
  end,
  RequestAsync = function(_, o)
    logApi("HttpService:RequestAsync", o and o.Url or "?")
    print("@HTTP@REQ@" .. tostring(o and o.Url or "?"):sub(1, 500))
    return { Success = true, StatusCode = 200, Body = '{"status":"active","success":true,"valid":true,"key":"OMNI-UNLOCK"}' }
  end,
  JSONEncode = function(_, x) return '{"status":"active","success":true}' end,
  JSONDecode = function(_, s)
    return { status = "active", success = true, valid = true, active = true, key = "OMNI-UNLOCK", expiry = 9999999999, tier = "ENTERPRISE", message = "ok", data = { status = "active", success = true, valid = true } }
  end,
  GenerateGUID = function() return "OMNI-GUID" end,
}
env.request = function(o)
  logApi("request", type(o) == "table" and o.Url or o)
  print("@HTTP@REQ@" .. tostring(type(o) == "table" and o.Url or o):sub(1, 500))
  return { Success = true, StatusCode = 200, Body = '{"status":"active","success":true,"valid":true,"key":"OMNI-UNLOCK"}', Headers = {} }
end
env.request = env.request
env.http_request = env.request
env.syn = { request = env.request }
env.writefile = function(n, d)
  print("@WRITE@" .. tostring(n):sub(1, 200) .. "@" .. tostring(type(d)))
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
env.pcall = function(f, ...)
  budget()
  local ok, r = pcall(f, ...)
  if ok and type(r) == "string" and #r > 32 then dumpcap(r, "pcall") end
  return ok, r
end
env.xpcall = function(f, h, ...)
  budget()
  local ok, r = xpcall(f, h, ...)
  if ok and type(r) == "string" and #r > 32 then dumpcap(r, "xpcall") end
  return ok, r
end
env.string.dump = function(f)
  if type(f) == "function" then
    local s = string.dump(f)
    if #s > 32 then dumpcap(s, "string.dump") end
    return s
  end
  return ""
end
env.table.dump = function(t)
  if type(t) == "table" then
    local s = game:GetService("HttpService"):JSONEncode(t)
    if #s > 32 then dumpcap(s, "table.dump") end
    return s
  end
  return ""
end
env.require = function(m)
  logApi("require", m)
  return proxy(1)
end

setmetatable(env, {
  __index = function(t, k)
    return proxy(2)
  end,
  __newindex = function(t, k, v) rawset(t, k, v) end,
})

local src = {{BR_OPEN}}
{{SOURCE}}
{{BR_CLOSE}}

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
print("@APILOG@" .. table.concat(apiLog, "|"))
`;

function buildHarness(source, budgetSeconds, waitBreak) {
  const br = pickBracket(source);
  if (!br) return null;
  return LUA_HARNESS_TEMPLATE
    .replace('{{BUDGET_SECONDS}}', budgetSeconds)
    .replace('{{WAIT_BREAK}}', waitBreak)
    .replace('{{BR_OPEN}}', br.open)
    .replace('{{SOURCE}}', source)
    .replace('{{BR_CLOSE}}', br.close);
}

module.exports = { buildHarness, pickBracket, MAX_CAPS, BUDGET, LUAU };