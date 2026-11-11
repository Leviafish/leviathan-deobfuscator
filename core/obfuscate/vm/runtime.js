'use strict';
// Bytecode VM — the Luau runtime that interprets the compiled program.
//
// The runtime is plain Lua (no `loadstring` anywhere): a static reader sees a
// generic interpreter plus an encrypted image, and a runtime dumper has no
// source string to capture — the program only exists as bytecode inside the
// encrypted blob.
//
// Hardening (this file carries no Lua comments on purpose — every `--` line
// in the output is a fingerprint, and the emitter asserts there are none):
//
//   * NATIVE CAPTURE — every library function the interpreter depends on is
//     captured into a local at the very top of the runtime. A hook installed
//     *after* the build starts therefore cannot observe the decryption, and
//     cannot influence the interpreter: the captured references are the
//     originals, the live table entries are the attacker's.
//   * ANCHOR-KEYED CIPHER — the image key is mixed with the secret anchor.
//     The anchor is not decoration any more: remove it and the image decrypts
//     to noise, so the checksum guard fires on garbage.
//   * IDENTITY CHECKER — the captured references are compared against the live
//     library tables before the user code runs and again after it returns. A
//     replaced native is a tamper, not a style choice.
//   * SOURCE CHECK — `debug.getinfo` proves the natives are still the engine's
//     own (`=[C]`), not Lua-level wrappers.
//
// The opcode mirror below is cross-checked against core/obfuscate/vm/opcodes.js
// by the emitter, so the two can never drift apart.

const RUNTIME_LUA = `
local __IMG = __IMAGECHUNKS__
local __CIPHER = __CIPHER__
local __ALPHABET = "__ALPHABET__"

local C_STRING = string
local C_TABLE = table
local C_MATH = math
local C_BIT32 = bit32
local C_CHAR = C_STRING.char
local C_BYTE = C_STRING.byte
local C_SUB = C_STRING.sub
local C_CONCAT = C_TABLE.concat
local C_TUNPACK = C_TABLE.unpack
local C_UNPACK = C_TUNPACK or unpack
local C_BXOR = C_BIT32.bxor
local C_BAND = C_BIT32.band
local C_BOR = C_BIT32.bor
local C_BNOT = C_BIT32.bnot
local C_LSHIFT = C_BIT32.lshift
local C_RSHIFT = C_BIT32.rshift
local C_FLOOR = C_MATH.floor
local C_TYPE = type
local C_TONUM = tonumber
local C_TOSTR = tostring
local C_SELECT = select
local C_PCALL = pcall
local C_ERROR = error
local C_RAWGET = rawget
local C_RAWSET = rawset
local C_GETMT = getmetatable
local C_SETMT = setmetatable
local C_PRINT = print
local C_GETGENV = getgenv
local C_GETFENV = getfenv
local C_DEBUG = debug

local function pack(...) return {n = C_SELECT('#', ...), ...} end

local function b64decode(s)
  local lut = {}
  for i = 0, 63 do lut[C_BYTE(__ALPHABET, i+1)] = i end
  local o = {}
  local n = 0
  local i = 1
  local t = s:gsub("=+$", "")
  local len = #t
  while i + 3 <= len do
    local a = lut[C_BYTE(t,i)] local b = lut[C_BYTE(t,i+1)] local c = lut[C_BYTE(t,i+2)] local d = lut[C_BYTE(t,i+3)]
    local v = a*262144 + b*4096 + c*64 + d
    o[n+1] = C_FLOOR(v/65536)%256 o[n+2] = C_FLOOR(v/256)%256 o[n+3] = v%256
    n = n + 3 i = i + 4
  end
  local rem = len - i + 1
  if rem == 3 then
    local a = lut[C_BYTE(t,i)] local b = lut[C_BYTE(t,i+1)] local c = lut[C_BYTE(t,i+2)]
    local v = a*4096 + b*64 + c
    o[n+1] = C_FLOOR(v/1024)%256 o[n+2] = C_FLOOR(v/4)%256 n = n + 2
  elseif rem == 2 then
    local a = lut[C_BYTE(t,i)] local b = lut[C_BYTE(t,i+1)]
    local v = a*64 + b
    o[n+1] = C_FLOOR(v/16)%256 n = n + 1
  end
  return o
end

local function decryptimg(raw, anchor)
  local secret = C_BXOR(__CIPHER[1], C_BAND(anchor, 255))
  local add = C_BAND(__CIPHER[4] + C_FLOOR(anchor / 256), 255)
  local variant = __CIPHER[2]
  local mult = __CIPHER[3]
  local rot = __CIPHER[5]
  local k1 = ((secret % 3) + 1)
  local k2 = ((secret % 3) + 2)
  local out = {}
  local k = secret
  for j = 1, #raw do
    local b = raw[j]
    local p
    if variant == k1 then p = C_BXOR(b, k) k = C_BAND(k*mult + b + add, 255)
    elseif variant == k2 then p = C_BAND(b - k, 255) k = C_BAND(k*mult + p + add, 255)
    else p = C_BAND(C_BXOR(b, k) + rot, 255) k = C_BAND(k + b, 255) end
    out[j] = p
  end
  return out
end

local ENV
local FORCEENV = __FORCEENV__
do
  local function tryenv(f) local ok, e = C_PCALL(f) if ok and C_TYPE(e) == "table" then return e end return nil end
  local candidates = {}
  if not FORCEENV then
    if C_TYPE(C_GETGENV) == "function" then candidates[#candidates+1] = tryenv(function() return C_GETGENV() end) end
    if C_TYPE(C_GETFENV) == "function" then candidates[#candidates+1] = tryenv(function() return C_GETFENV(0) end) end
    if C_TYPE(_G) == "table" then candidates[#candidates+1] = _G end
  end
  for i = 1, #candidates do
    local e = candidates[i]
    if e.string == C_STRING and e.table == C_TABLE and e.math == C_MATH then
      ENV = e
      break
    end
  end
end

local GGET, GSET

local function gget(name)
  if ENV then return ENV[name] end
  local f = GGET and GGET[name]
  if f then return f() end
  return nil
end

local function gset(name, value)
  if ENV then ENV[name] = value return end
  local f = GSET and GSET[name]
  if f then f(value) end
end

local ARITH_EVENT = {["+"]="__add",["-"]="__sub",["*"]="__mul",["/"]="__div",["//"]="__idiv",["%"]="__mod",["^"]="__pow",[".."]="__concat"}

local function mmethod(a, b, ev)
  local mt = C_GETMT(a)
  if C_TYPE(mt) == "table" then
    local h = C_RAWGET(mt, ev)
    if h ~= nil then return h end
  end
  mt = C_GETMT(b)
  if C_TYPE(mt) == "table" then
    local h = C_RAWGET(mt, ev)
    if h ~= nil then return h end
  end
  return nil
end

local function getindex(obj, key)
  if C_TYPE(obj) == "table" then
    local v = C_RAWGET(obj, key)
    if v ~= nil then return v end
    local mt = C_GETMT(obj)
    if C_TYPE(mt) == "table" then
      local h = C_RAWGET(mt, "__index")
      if h ~= nil then
        if C_TYPE(h) == "function" then return h(obj, key) end
        return getindex(h, key)
      end
    end
    return nil
  end
  if obj == nil then C_ERROR("attempt to index a nil value") end
  local ok, res = C_PCALL(function() return obj[key] end)
  if ok then return res end
  C_ERROR(res, 0)
end

local function setindex(obj, key, value)
  if C_TYPE(obj) == "table" then
    if C_RAWGET(obj, key) ~= nil then C_RAWSET(obj, key, value) return end
    local mt = C_GETMT(obj)
    if C_TYPE(mt) == "table" then
      local h = C_RAWGET(mt, "__newindex")
      if h ~= nil then
        if C_TYPE(h) == "function" then h(obj, key, value) else setindex(h, key, value) end
        return
      end
    end
    C_RAWSET(obj, key, value)
    return
  end
  if obj == nil then C_ERROR("attempt to index a nil value") end
  local ok, res = C_PCALL(function() obj[key] = value end)
  if ok then return end
  C_ERROR(res, 0)
end

local function arith2(op, a, b)
  local ta, tb = C_TYPE(a), C_TYPE(b)
  if op == ".." then
    if ta == "string" and tb == "string" then return a .. b end
    if ta == "number" and tb == "string" then return C_TOSTR(a) .. b end
    if ta == "string" and tb == "number" then return a .. C_TOSTR(b) end
    if ta == "number" and tb == "number" then return C_TOSTR(a) .. C_TOSTR(b) end
  else
    if ta == "string" and C_TONUM(a) ~= nil then a = C_TONUM(a) ta = "number" end
    if tb == "string" and C_TONUM(b) ~= nil then b = C_TONUM(b) tb = "number" end
    if ta == "number" and tb == "number" then
      if op == "+" then return a + b end
      if op == "-" then return a - b end
      if op == "*" then return a * b end
      if op == "/" then return a / b end
      if op == "//" then return C_FLOOR(a / b) end
      if op == "%" then return a - C_FLOOR(a / b) * b end
      if op == "^" then return a ^ b end
    end
  end
  local ok, res = C_PCALL(function()
    if op == "+" then return a + b end
    if op == "-" then return a - b end
    if op == "*" then return a * b end
    if op == "/" then return a / b end
    if op == "//" then return a // b end
    if op == "%" then return a % b end
    if op == "^" then return a ^ b end
    return a .. b
  end)
  if ok then return res end
  C_ERROR("attempt to perform arithmetic on a " .. ta .. " value")
end

local function unm(v)
  if C_TYPE(v) == "number" then return -v end
  local mt = C_GETMT(v)
  if C_TYPE(mt) == "table" then
    local h = C_RAWGET(mt, "__unm")
    if h ~= nil then return h(v, v) end
  end
  local ok, res = C_PCALL(function() return -v end)
  if ok then return res end
  C_ERROR("attempt to perform arithmetic on a " .. C_TYPE(v) .. " value")
end

local function eqv(a, b)
  if a == b then return true end
  if C_TYPE(a) == "table" and C_TYPE(b) == "table" then
    local h = mmethod(a, b, "__eq")
    if h then return h(a, b) and true or false end
  end
  return false
end

local function less(a, b)
  if C_TYPE(a) == "number" and C_TYPE(b) == "number" then return a < b end
  if C_TYPE(a) == "string" and C_TYPE(b) == "string" then return a < b end
  local h = mmethod(a, b, "__lt")
  if h then return h(a, b) and true or false end
  C_ERROR("attempt to compare " .. C_TYPE(a) .. " with " .. C_TYPE(b))
end

local function leq(a, b)
  if C_TYPE(a) == "number" and C_TYPE(b) == "number" then return a <= b end
  if C_TYPE(a) == "string" and C_TYPE(b) == "string" then return a <= b end
  local h = mmethod(a, b, "__le")
  if h then return h(a, b) and true or false end
  h = mmethod(a, b, "__lt")
  if h then return not (h(b, a) and true or false) end
  C_ERROR("attempt to compare " .. C_TYPE(a) .. " with " .. C_TYPE(b))
end

local function lenof(v)
  if C_TYPE(v) == "string" then return #v end
  if C_TYPE(v) == "table" then
    local mt = C_GETMT(v)
    if C_TYPE(mt) == "table" then
      local h = C_RAWGET(mt, "__len")
      if h ~= nil then return h(v) end
    end
    return rawlen(v)
  end
  C_ERROR("attempt to get length of a " .. C_TYPE(v) .. " value")
end

local function decode(b)
  local p = 1
  local function u8() local v = b[p]; p = p + 1; return v end
  local function uvarint()
    local shift = 1
    local result = 0
    local byte
    repeat
      byte = b[p]; p = p + 1
      result = result + (byte % 128) * shift
      shift = shift * 128
    until byte < 128
    return result
  end
  local function varint()
    local u = uvarint()
    if u % 2 == 1 then return -((u + 1) / 2) else return u / 2 end
  end
  local function raw(n)
    if n <= 0 then return "" end
    local t = {}
    for i = 1, n do t[i] = C_CHAR(b[p+i-1]) end
    p = p + n
    return C_CONCAT(t)
  end
  if raw(4) ~= "__VMMAGIC__" then C_ERROR("bad vm image") end
  local nproto = uvarint()
  local protos = {}
  for i = 1, nproto do
    local params = uvarint()
    local isvar = u8()
    local nslots = uvarint()
    local nt = uvarint()
    local nctrl = uvarint()
    local nlabel = uvarint()
    local labels = {}
    for k = 1, nlabel do
      local name = raw(uvarint())
      labels[name] = uvarint()
    end
    local nup = uvarint()
    local up = {}
    for k = 1, nup do
      local pl = u8()
      local idx = uvarint()
      up[k-1] = {pl == 1, idx}
    end
    local ncell = uvarint()
    local cells = {}
    local cellset = {}
    for k = 1, ncell do
      local s = uvarint()
      cells[k] = s
      cellset[s] = true
    end
    local nconst = uvarint()
    local consts = {}
    for k = 1, nconst do
      local t = u8()
      if t == 0 then consts[k-1] = nil
      elseif t == 1 then consts[k-1] = false
      elseif t == 2 then consts[k-1] = true
      elseif t == 3 then
        local txt = raw(uvarint())
        local v = C_TONUM(txt)
        if v == nil then
          if txt == "inf" then v = C_MATH.huge
          elseif txt == "-inf" then v = -C_MATH.huge
          elseif txt == "nan" then v = 0/0
          else v = 0 end
        end
        consts[k-1] = v
      elseif t == 4 then consts[k-1] = raw(uvarint())
      else C_ERROR("bad vm constant") end
    end
    local ncode = uvarint()
    local code = {}
    for k = 1, ncode do code[k] = varint() end
    protos[i-1] = {params = params, isVararg = isvar == 1, nslots = nslots, nt = nt, nctrl = nctrl, nup = nup, upvals = up, cells = cells, cellset = cellset, consts = consts, code = code, labels = labels}
  end
  return protos
end

local function loadimage()
  __PROLOGUE__
  local sv = __SECRETEXPR__ or 0
  local plain = decryptimg(b64decode(C_CONCAT(__IMG)), sv)
  local sum = 0
  for j = 1, #plain do sum = C_BAND(sum + plain[j], 65535) end
  __GUARD__
  return decode(plain)
end

local function PRECHECK()
__PRECHECKBODY__
end

local function POSTCHECK()
__POSTCHECKBODY__
end

local PROTOS
local VMCLOSURES = C_SETMT({}, {__mode = "k"})
local exec

local function callvalue(f, args, n)
  if C_TYPE(f) == "function" then
    local vm = VMCLOSURES[f]
    if vm then return exec(vm[1], vm[2], args, n) end
    return pack(f(C_UNPACK(args, 1, n)))
  end
  local mt = C_GETMT(f)
  if C_TYPE(mt) == "table" then
    local h = C_RAWGET(mt, "__call")
    if h ~= nil then
      local a2 = {n = n + 1}
      a2[1] = f
      for i = 1, n do a2[i+1] = args[i] end
      return pack(h(C_UNPACK(a2, 1, n + 1)))
    end
  end
  C_ERROR("attempt to call a " .. C_TYPE(f) .. " value")
end

local function makeclosure(P, ups)
  local f = function(...)
    local n = C_SELECT('#', ...)
    local args = {n = n}
    for i = 1, n do args[i] = (C_SELECT(i, ...)) end
    local r = exec(P, ups, args, n)
    return C_UNPACK(r, 1, r.n)
  end
  VMCLOSURES[f] = {P, ups}
  return f
end

exec = function(P, upvals, args, nargs)
  local proto = PROTOS[P]
  local slots = {}
  local cells = proto.cells
  local cellset = proto.cellset
  local np = proto.params
  for i = 1, np do slots[i] = args[i] end
  for i = 1, #cells do local s = cells[i]; slots[s] = {v = slots[s]} end
  local varargs
  if proto.isVararg then
    varargs = {}
    local n = nargs - np
    if n > 0 then for i = 1, n do varargs[i] = args[np + i] end end
  end
  local temps = {}
  local ctrls = {}
  local stack = {}
  local sp = 0
  local mret = 0
  local code = proto.code
  local consts = proto.consts
  local pc = 1
  while true do
    local op = code[pc]
    local A = code[pc+1]
    local B = code[pc+2]
    local C = code[pc+3]
    pc = pc + 4
    if op == 7 then
      sp = sp + 1; stack[sp] = slots[A]
    elseif op == 8 then
      slots[A] = stack[sp]; sp = sp - 1
    elseif op == 1 then
      sp = sp + 1; stack[sp] = consts[A]
    elseif op == 43 then
      local n = A
      if n < 0 then n = C + mret end
      local f = stack[sp-n]
      local args = {}
      for i = 1, n do args[i] = stack[sp-n+i] end
      sp = sp - n - 1
      local res = callvalue(f, args, n)
      local rn = res.n
      if B < 0 then
        mret = rn
        for i = 1, rn do sp = sp + 1; stack[sp] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          sp = sp + 1; stack[sp] = v
        end
      end
    elseif op == 15 or op == 17 then
      local k = stack[sp]
      local o = stack[sp-1]
      stack[sp-1] = getindex(o, k)
      sp = sp - 1
    elseif op == 22 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("+", a, b); sp = sp - 1
    elseif op == 39 then
      pc = A*4 + 1
    elseif op == 40 then
      if not stack[sp] then pc = A*4 + 1 end
      sp = sp - 1
    elseif op == 46 then
      local n = A
      if n < 0 then n = sp end
      local res = {n = n}
      for i = 1, n do res[i] = stack[sp-n+i] end
      return res
    elseif op == 2 then
      sp = sp + 1; stack[sp] = nil
    elseif op == 3 then
      sp = sp + 1; stack[sp] = true
    elseif op == 4 then
      sp = sp + 1; stack[sp] = false
    elseif op == 5 then
      sp = sp - A
    elseif op == 6 then
      sp = sp + 1; stack[sp] = stack[sp-1]
    elseif op == 9 then
      sp = sp + 1; stack[sp] = slots[A].v
    elseif op == 10 then
      slots[A].v = stack[sp]; sp = sp - 1
    elseif op == 11 then
      sp = sp + 1; stack[sp] = upvals[A].v
    elseif op == 12 then
      upvals[A].v = stack[sp]; sp = sp - 1
    elseif op == 13 then
      sp = sp + 1; stack[sp] = gget(consts[A])
    elseif op == 14 then
      gset(consts[A], stack[sp]); sp = sp - 1
    elseif op == 16 then
      local v = stack[sp]; sp = sp - 1
      setindex(temps[A], consts[B], v)
    elseif op == 18 then
      local v = stack[sp]; sp = sp - 1
      setindex(temps[A], temps[B], v)
    elseif op == 19 then
      sp = sp + 1; stack[sp] = {}
    elseif op == 20 then
      local t = stack[C]
      local n = B
      if n < 0 then n = sp - C end
      for i = 1, n do t[A+i-1] = stack[C+i] end
      sp = C
    elseif op == 21 then
      local v = stack[sp]; sp = sp - 1
      setindex(stack[sp], consts[A], v)
    elseif op == 23 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("-", a, b); sp = sp - 1
    elseif op == 24 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("*", a, b); sp = sp - 1
    elseif op == 25 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("/", a, b); sp = sp - 1
    elseif op == 26 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("//", a, b); sp = sp - 1
    elseif op == 27 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("%", a, b); sp = sp - 1
    elseif op == 28 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("^", a, b); sp = sp - 1
    elseif op == 29 then
      stack[sp] = unm(stack[sp])
    elseif op == 30 then
      stack[sp] = not stack[sp]
    elseif op == 31 then
      stack[sp] = lenof(stack[sp])
    elseif op == 32 then
      local n = A
      local r = stack[sp-n+1]
      for i = sp-n+2, sp do r = arith2("..", r, stack[i]) end
      stack[sp-n+1] = r
      sp = sp - n + 1
    elseif op == 33 then
      stack[sp-1] = eqv(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 34 then
      stack[sp-1] = not eqv(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 35 then
      stack[sp-1] = less(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 36 then
      stack[sp-1] = leq(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 37 then
      stack[sp-1] = less(stack[sp], stack[sp-1]); sp = sp - 1
    elseif op == 38 then
      stack[sp-1] = leq(stack[sp], stack[sp-1]); sp = sp - 1
    elseif op == 41 then
      if stack[sp] then pc = A*4 + 1 end
      sp = sp - 1
    elseif op == 42 then
      local p = PROTOS[A]
      local ups = {}
      for i = 0, p.nup - 1 do
        local d = p.upvals[i]
        if d[1] then ups[i] = slots[d[2]] else ups[i] = upvals[d[2]] end
      end
      sp = sp + 1; stack[sp] = makeclosure(A, ups)
    elseif op == 44 then
      local n = A
      if n < 0 then n = C + mret end
      local name = stack[sp-n]
      local obj = stack[sp-n-1]
      local args = {}
      for i = 1, n do args[i] = stack[sp-n+i] end
      sp = sp - n - 2
      local res
      local mt = C_GETMT(obj)
      if C_TYPE(mt) == "table" then
        local nc = C_RAWGET(mt, "__namecall")
        if nc ~= nil then
          local a2 = {n = n + 2}
          a2[1] = obj; a2[2] = name
          for i = 1, n do a2[i+2] = args[i] end
          res = pack(nc(C_UNPACK(a2, 1, n + 2)))
        end
      end
      if res == nil then
        local m = getindex(obj, name)
        if C_TYPE(m) == "function" then
          local a2 = {n = n + 1}
          a2[1] = obj
          for i = 1, n do a2[i+1] = args[i] end
          res = pack(m(C_UNPACK(a2, 1, n + 1)))
        else
          res = callvalue(m, args, n)
        end
      end
      local rn = res.n
      if B < 0 then
        mret = rn
        for i = 1, rn do sp = sp + 1; stack[sp] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          sp = sp + 1; stack[sp] = v
        end
      end
    elseif op == 45 then
      local n = A
      if n < 0 then n = #varargs end
      if A < 0 then mret = #varargs end
      for i = 1, n do sp = sp + 1; stack[sp] = varargs[i] end
    elseif op == 46 then
      local n = A
      if n < 0 then n = sp end
      local res = {n = n}
      for i = 1, n do res[i] = stack[sp-n+i] end
      return res
    elseif op == 47 then
      local var = stack[sp]; local s = stack[sp-1]; local f = stack[sp-2]
      sp = sp - 3
      ctrls[A] = {f, s, var}
    elseif op == 48 then
      local c = ctrls[A]
      local res = callvalue(c[1], {c[2], c[3]}, 2)
      local rn = res.n
      for i = 1, B do
        local slot = C + i - 1
        local v = (i <= rn) and res[i] or nil
        if cellset[slot] then slots[slot] = {v = v} else slots[slot] = v end
      end
      c[3] = (rn >= 1) and res[1] or nil
    elseif op == 49 then
      local step = stack[sp]; local limit = stack[sp-1]; local start = stack[sp-2]
      sp = sp - 3
      ctrls[A] = {limit = limit, step = step, index = start, slot = B}
      if cellset[B] then slots[B] = {v = start} else slots[B] = start end
    elseif op == 50 then
      local c = ctrls[A]
      local ok
      if c.step > 0 then ok = c.index <= c.limit else ok = c.index >= c.limit end
      if ok then
        if cellset[c.slot] then slots[c.slot] = {v = c.index} else slots[c.slot] = c.index end
        pc = B*4 + 1
      end
    elseif op == 51 then
      local c = ctrls[A]
      c.index = c.index + c.step
      pc = B*4 + 1
    elseif op == 52 then
      local cnt = A
      local base = B
      local n = sp - base
      if n > cnt then
        sp = base + cnt
      elseif n < cnt then
        for i = n+1, cnt do sp = sp + 1; stack[sp] = nil end
      end
    elseif op == 53 then
      for i = B, 1, -1 do
        local slot = A+i-1
        local v = stack[sp]; sp = sp - 1
        if cellset[slot] then slots[slot].v = v else slots[slot] = v end
      end
    elseif op == 54 then
      temps[A] = stack[sp]; sp = sp - 1
    elseif op == 55 then
      sp = sp + 1; stack[sp] = temps[A]
    elseif op == 56 then
      stack[sp-1] = C_BAND(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 57 then
      stack[sp-1] = C_BOR(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 58 then
      stack[sp-1] = C_BXOR(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 59 then
      stack[sp] = C_BNOT(stack[sp])
    elseif op == 60 then
      stack[sp-1] = C_LSHIFT(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 61 then
      stack[sp-1] = C_RSHIFT(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 62 then
      local key = stack[sp]; sp = sp - 1
      local v = stack[sp]; sp = sp - 1
      setindex(stack[sp], key, v)
    elseif op == 63 then
      local target = proto.labels[consts[A]]
      if target == nil then C_ERROR("vm: unknown label") end
      pc = target*4 + 1
    else
      C_ERROR("bad vm opcode " .. C_TOSTR(op))
    end
  end
end

return function()
  GGET = __GG__
  GSET = __GS__
  PROTOS = loadimage()
  PRECHECK()
  local r = exec(0, {}, {}, 0)
  POSTCHECK()
  return r
end
`;

module.exports = { RUNTIME_LUA };
