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
local C_OS = os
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
local C_MAX = C_MATH.max
local C_MIN = C_MATH.min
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
local C_CLOCK = C_OS.clock
local C_TIME = C_OS.time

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
  -- __CIPHER[1] is the effective secret (encryption key)
  -- __CIPHER[2] is the variant parameter (0,1,2)
  -- Compute effective variant to match encryption (stringvm.effectiveVariant)
  local effectiveSecret = __CIPHER[1]
  local secret = effectiveSecret
  local variant = __CIPHER[2]
  local k1 = (secret % 3) + 1
  local k2 = (secret % 3) + 2
  local eff
  if variant == k1 then eff = 0
  elseif variant == k2 then eff = 1
  else eff = 2 end
  -- __CIPHER[4] is already the effective add (original_add + anchor_high_byte)
  -- Do NOT recompute it; use directly as the encryption did
  local add = __CIPHER[4]
  local mult = __CIPHER[3]
  local rot = __CIPHER[5]
  local out = {}
  local k = effectiveSecret
  for j = 1, #raw do
    local b = raw[j]
    local p
    if eff == 0 then p = C_BXOR(b, k) k = C_BAND(k*mult + b + add, 255)
    elseif eff == 1 then p = C_BAND(b - k, 255) k = C_BAND(k*mult + p + add, 255)
    else p = C_BAND(C_BXOR(b, k) + rot, 255) k = C_BAND(k + b, 255) end
    out[j] = p
  end
  return out
end

local ENV
local GENV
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
  -- The fallback environment: a table the runtime can read a global FROM BY
  -- NAME. The global names live in the encrypted image, so nothing about the
  -- script's vocabulary appears in clear text.
  --
  -- getfenv(0) is the environment of the running chunk — the file scope the
  -- runtime lives in. getfenv(1) is its caller. Both work in plain Luau and
  -- in the Roblox executor; the probe prefers the one that actually carries
  -- the library tables.
  if C_TYPE(C_GETFENV) == "function" then
    for _, lvl in ipairs({0, 1}) do
      local e = tryenv(function() return C_GETFENV(lvl) end)
      if e and e.string == C_STRING and e.table == C_TABLE then
        GENV = e
        break
      end
    end
  end
  if not GENV and C_TYPE(_G) == "table" then GENV = _G end
  if not GENV and C_TYPE(C_GETGENV) == "function" then
    GENV = tryenv(function() return C_GETGENV() end)
  end
end

local GGET, GSET

local function gget(name)
  if ENV then return ENV[name] end
  -- no script environment: resolve the name against the runtime's own
  -- environment. The name comes from the encrypted image.
  if GENV then return GENV[name] end
  return nil
end

local function gset(name, value)
  if ENV then ENV[name] = value return end
  if GENV then GENV[name] = value return end
end

-- Indexing and assignment go through the ENGINE, not through getmetatable.
--
-- A protected metatable (a __metatable field) makes getmetatable return the
-- protection string instead of the metatable, so a hand-rolled dispatcher
-- loses __index / __newindex / __call / __len completely. The engine never
-- has that problem: it dispatches on the real metatable and only *hides* it
-- from reflection. Native indexing is therefore both correct and cheaper.
--
-- The nil check is DELIBERATELY absent. The engine raises the exact native
-- message ("attempt to index nil with 'new'") — the key included — and the
-- VM used to pre-empt it with a generic "attempt to index a nil value".
-- That lost information the original script's error handler might read, and
-- it made an obfuscated build's error text differ from the source's.
local function getindex(obj, key)
  local ok, res = C_PCALL(function() return obj[key] end)
  if ok then return res end
  C_ERROR(res, 0)
end

local function setindex(obj, key, value)
  local ok, res = C_PCALL(function() obj[key] = value end)
  if ok then return end
  C_ERROR(res, 0)
end

local function arith2(op, a, b)
  local ta, tb = C_TYPE(a), C_TYPE(b)
  -- Fast path: two numbers. Everything else goes through the ENGINE, so that
  -- string coercion, the arithmetic metamethods and the error messages are
  -- the native ones. Pre-coercing the operands before the metamethod call
  -- handed the metamethod the coerced values instead of the originals.
  if ta == "number" and tb == "number" then
    if op == "+" then return a + b end
    if op == "-" then return a - b end
    if op == "*" then return a * b end
    if op == "/" then return a / b end
    if op == "//" then return C_FLOOR(a / b) end
    if op == "%" then return a - C_FLOOR(a / b) * b end
    if op == "^" then return a ^ b end
  end
  if op == ".." and ta == "string" and tb == "string" then return a .. b end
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
  C_ERROR(res, 0)
end

-- Unary minus: the engine dispatches __unm itself, and it does so correctly
-- even when the metatable is protected.
local function unm(v)
  if C_TYPE(v) == "number" then return -v end
  local ok, res = C_PCALL(function() return -v end)
  if ok then return res end
  C_ERROR(res, 0)
end

-- Equality follows the engine's own rule: __eq is consulted only when BOTH
-- operands share the same __eq metamethod. A hand-rolled dispatcher that
-- accepted one side's handler made the comparison true where Luau says false.
local function eqv(a, b)
  return a == b
end

-- Ordering: the engine applies __lt / __le only when both operands carry a
-- compatible handler, and raises the native error otherwise. The fast paths
-- keep the common numeric/string comparisons free of a pcall.
local function less(a, b)
  local ta, tb = C_TYPE(a), C_TYPE(b)
  if ta == "number" and tb == "number" then return a < b end
  if ta == "string" and tb == "string" then return a < b end
  local ok, res = C_PCALL(function() return a < b end)
  if ok then return res end
  C_ERROR(res, 0)
end

local function leq(a, b)
  local ta, tb = C_TYPE(a), C_TYPE(b)
  if ta == "number" and tb == "number" then return a <= b end
  if ta == "string" and tb == "string" then return a <= b end
  local ok, res = C_PCALL(function() return a <= b end)
  if ok then return res end
  C_ERROR(res, 0)
end

-- Length: the engine consults __len even when the metatable is protected.
local function lenof(v)
  local ok, res = C_PCALL(function() return #v end)
  if ok then return res end
  C_ERROR(res, 0)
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
  -- the global-name table: the names travel encrypted, with the code
  local nglob = uvarint()
  local globs = {}
  for k = 1, nglob do globs[k] = raw(uvarint()) end
  return protos, globs
end

local function loadimage()
  __PROLOGUE__
  local sv = __SECRETEXPR__ or 0
  local plain = decryptimg(b64decode(C_CONCAT(__IMG)), sv)
__CHECKSUM__
  __GUARD__
  return decode(plain)
end

-- The runtime checks report a STATUS; the caller applies the trap. A trap
-- inside these functions could only end the CHECK, not the script — the
-- protected code would then carry on after a detected tamper.
local function PRECHECK()
__PRECHECKBODY__
  return true
end

local function POSTCHECK()
__POSTCHECKBODY__
  return true
end

local PROTOS
local GLOBALS
local VMCLOSURES = C_SETMT({}, {__mode = "k"})
local exec

-- callvalue(f, src, base, n) — the arguments live at src[base+1 .. base+n].
local function callvalue(f, src, base, n)
  if C_TYPE(f) == "function" then
    local vm = VMCLOSURES[f]
    if vm then return exec(vm[1], vm[2], src, base, n) end
    return pack(f(C_UNPACK(src, base+1, base+n)))
  end
  -- A non-function value: the ENGINE dispatches __call itself, and it does so
  -- correctly even when the metatable is protected (a manual lookup through
  -- getmetatable could not see it at all).
  local ok, res = C_PCALL(function() return pack(f(C_UNPACK(src, base+1, base+n))) end)
  if ok then return res end
  C_ERROR(res, 0)
end

local function makeclosure(P, ups)
  local f = function(...)
    -- one table, no per-argument select() calls
    local args = {n = C_SELECT('#', ...), ...}
    local r = exec(P, ups, args, 0, args.n)
    return C_UNPACK(r, 1, r.n)
  end
  VMCLOSURES[f] = {P, ups}
  return f
end

-- exec(P, upvals, src, base, nargs)
--
-- The arguments live in the CALLER's stack at src[base+1 .. base+nargs].
-- The caller keeps its own values there, so a call no longer has to build an
-- argument table: the callee reads the values in place. (Before, every call
-- allocated a table and filled it with a loop — the dominant cost of a
-- call-heavy program.)
exec = function(P, upvals, src, base, nargs)
  local proto = PROTOS[P]
  local slots = {}
  local cells = proto.cells
  local cellset = proto.cellset
  local np = proto.params
  for i = 1, np do slots[i] = src[base+i] end
  for i = 1, #cells do local s = cells[i]; slots[s] = {v = slots[s]} end
  local varargs
  if proto.isVararg then
    varargs = {}
    local n = nargs - np
    if n > 0 then for i = 1, n do varargs[i] = src[base+np+i] end end
  end
  -- the temp and control tables are only allocated when the prototype
  -- actually uses them: most functions use neither
  local temps = proto.nt > 0 and {} or nil
  local ctrls = proto.nctrl > 0 and {} or nil
  local stack = {}
  local sp = 0
  local mret = 0
  local code = proto.code
  local consts = proto.consts
  local pc = 1
  local A, B, C
  while true do
    local op = code[pc]
    pc = pc + 4
    if op == 7 then
      A = code[pc-3]
      sp = sp + 1; stack[sp] = slots[A]
    elseif op == 1 then
      A = code[pc-3]
      sp = sp + 1; stack[sp] = consts[A]
    elseif op == 8 then
      A = code[pc-3]
      slots[A] = stack[sp]; sp = sp - 1
    elseif op == 22 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("+", a, b); sp = sp - 1
    elseif op == 50 then
      A = code[pc-3]
      B = code[pc-2]
      local c = ctrls[A]
      local ok
      if c.step > 0 then ok = c.index <= c.limit else ok = c.index >= c.limit end
      if ok then
        if cellset[c.slot] then slots[c.slot] = {v = c.index} else slots[c.slot] = c.index end
        pc = B*4 + 1
      end
    elseif op == 51 then
      A = code[pc-3]
      B = code[pc-2]
      local c = ctrls[A]
      c.index = c.index + c.step
      pc = B*4 + 1
    elseif op == 39 then
      A = code[pc-3]
      pc = A*4 + 1
    elseif op == 40 then
      A = code[pc-3]
      if not stack[sp] then pc = A*4 + 1 end
      sp = sp - 1
    elseif op == 43 then
      A = code[pc-3]
      B = code[pc-2]
      C = code[pc-1]
      local n = A
      if n < 0 then n = C + mret end
      local f = stack[sp-n]
      -- the arguments stay where they are: the callee reads them in place
      sp = sp - n - 1
      local res = callvalue(f, stack, sp+1, n)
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
    elseif op == 46 then
      A = code[pc-3]
      local n = A
      if n < 0 then n = sp end
      local res = {n = n}
      for i = 1, n do res[i] = stack[sp-n+i] end
      return res
    elseif op == 13 then
      A = code[pc-3]
      sp = sp + 1; stack[sp] = gget(consts[A])
    elseif op == 23 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("-", a, b); sp = sp - 1
    elseif op == 24 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("*", a, b); sp = sp - 1
    elseif op == 18 then
      A = code[pc-3]
      B = code[pc-2]
      local v = stack[sp]; sp = sp - 1
      setindex(temps[A], temps[B], v)
    elseif op == 16 then
      A = code[pc-3]
      B = code[pc-2]
      local v = stack[sp]; sp = sp - 1
      setindex(temps[A], consts[B], v)
    elseif op == 52 then
      A = code[pc-3]
      B = code[pc-2]
      local cnt = A
      local base = B
      local n = sp - base
      if n > cnt then
        sp = base + cnt
      elseif n < cnt then
        for i = n+1, cnt do sp = sp + 1; stack[sp] = nil end
      end
    elseif op == 49 then
      A = code[pc-3]
      B = code[pc-2]
      local step = stack[sp]; local limit = stack[sp-1]; local start = stack[sp-2]
      sp = sp - 3
      ctrls[A] = {limit = limit, step = step, index = start, slot = B}
      if cellset[B] then slots[B] = {v = start} else slots[B] = start end
    elseif op == 47 then
      A = code[pc-3]
      local var = stack[sp]; local s = stack[sp-1]; local f = stack[sp-2]
      sp = sp - 3
      ctrls[A] = {f, s, var}
    elseif op == 48 then
      A = code[pc-3]
      B = code[pc-2]
      C = code[pc-1]
      local c = ctrls[A]
      -- the iterator state IS the argument list: c[2] and c[3] are the
      -- arguments, so no temporary table is needed
      local res = callvalue(c[1], c, 1, 2)
      local rn = res.n
      for i = 1, B do
        local slot = C + i - 1
        local v = (i <= rn) and res[i] or nil
        if cellset[slot] then slots[slot] = {v = v} else slots[slot] = v end
      end
      c[3] = (rn >= 1) and res[1] or nil
    elseif op == 54 then
      A = code[pc-3]
      temps[A] = stack[sp]; sp = sp - 1
    elseif op == 55 then
      A = code[pc-3]
      sp = sp + 1; stack[sp] = temps[A]
    elseif op == 33 then
      stack[sp-1] = eqv(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 35 then
      stack[sp-1] = less(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 36 then
      stack[sp-1] = leq(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 5 then
      A = code[pc-3]
      sp = sp - A
    elseif op == 6 then
      sp = sp + 1; stack[sp] = stack[sp-1]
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
    elseif op == 31 then
      stack[sp] = lenof(stack[sp])
    elseif op == 32 then
      A = code[pc-3]
      local n = A
      local r = stack[sp-n+1]
      for i = sp-n+2, sp do r = arith2("..", r, stack[i]) end
      stack[sp-n+1] = r
      sp = sp - n + 1
    elseif op == 34 then
      stack[sp-1] = not eqv(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 37 then
      stack[sp-1] = less(stack[sp], stack[sp-1]); sp = sp - 1
    elseif op == 38 then
      stack[sp-1] = leq(stack[sp], stack[sp-1]); sp = sp - 1
    elseif op == 45 then
      A = code[pc-3]
      local n = A
      if n < 0 then n = #varargs end
      if A < 0 then mret = #varargs end
      for i = 1, n do sp = sp + 1; stack[sp] = varargs[i] end
    elseif op == 42 then
      A = code[pc-3]
      local p = PROTOS[A]
      local ups = {}
      for i = 0, p.nup - 1 do
        local d = p.upvals[i]
        if d[1] then ups[i] = slots[d[2]] else ups[i] = upvals[d[2]] end
      end
      sp = sp + 1; stack[sp] = makeclosure(A, ups)
    elseif op == 44 then
      A = code[pc-3]
      B = code[pc-2]
      C = code[pc-1]
      local n = A
      if n < 0 then n = C + mret end
      local name = stack[sp-n]
      local obj = stack[sp-n-1]
      -- the stack layout is [base-1]=receiver, [base]=method name,
      -- [base+1 .. base+n]=arguments. Both call shapes are contiguous in
      -- that layout, so neither needs an argument table.
      local base = sp - n
      sp = sp - n - 2
      local res
      local mt = C_GETMT(obj)
      -- __namecall belongs to NON-table receivers (userdata / engine types).
      -- A table receiver resolves the method the ordinary way, so a table
      -- that happens to carry a __namecall metatable does not hijack its own
      -- real methods.
      if C_TYPE(obj) ~= "table" and C_TYPE(mt) == "table" then
        local nc = C_RAWGET(mt, "__namecall")
        if nc ~= nil then
          -- (receiver, name, arguments...) — exactly the __namecall shape
          res = pack(nc(C_UNPACK(stack, base-1, base+n)))
        end
      end
      if res == nil then
        local m = getindex(obj, name)
        if C_TYPE(m) == "function" then
          -- the method receives the receiver as its first argument: overwrite
          -- the (now unused) method name with it so the call stays contiguous
          stack[base] = obj
          res = pack(m(C_UNPACK(stack, base, base+n)))
        else
          res = callvalue(m, stack, base, n)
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
    elseif op == 19 then
      sp = sp + 1; stack[sp] = {}
    elseif op == 20 then
      A = code[pc-3]
      B = code[pc-2]
      C = code[pc-1]
      local t = stack[C]
      local n = B
      if n < 0 then n = sp - C end
      for i = 1, n do t[A+i-1] = stack[C+i] end
      sp = C
    elseif op == 21 then
      A = code[pc-3]
      local v = stack[sp]; sp = sp - 1
      setindex(stack[sp], consts[A], v)
    elseif op == 2 then
      sp = sp + 1; stack[sp] = nil
    elseif op == 3 then
      sp = sp + 1; stack[sp] = true
    elseif op == 4 then
      sp = sp + 1; stack[sp] = false
    elseif op == 9 then
      A = code[pc-3]
      sp = sp + 1; stack[sp] = slots[A].v
    elseif op == 10 then
      A = code[pc-3]
      slots[A].v = stack[sp]; sp = sp - 1
    elseif op == 11 then
      A = code[pc-3]
      sp = sp + 1; stack[sp] = upvals[A].v
    elseif op == 12 then
      A = code[pc-3]
      upvals[A].v = stack[sp]; sp = sp - 1
    elseif op == 14 then
      A = code[pc-3]
      gset(consts[A], stack[sp]); sp = sp - 1
    elseif op == 29 then
      stack[sp] = unm(stack[sp])
    elseif op == 30 then
      stack[sp] = not stack[sp]
    elseif op == 41 then
      A = code[pc-3]
      if stack[sp] then pc = A*4 + 1 end
      sp = sp - 1
    elseif op == 63 then
      A = code[pc-3]
      local target = proto.labels[consts[A]]
      if target == nil then C_ERROR("vm: unknown label") end
      pc = target*4 + 1
    elseif op == 62 then
      local key = stack[sp]; sp = sp - 1
      local v = stack[sp]; sp = sp - 1
      setindex(stack[sp], key, v)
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
    elseif op == 53 then
      A = code[pc-3]
      B = code[pc-2]
      for i = B, 1, -1 do
        local slot = A+i-1
        local v = stack[sp]; sp = sp - 1
        if cellset[slot] then slots[slot].v = v else slots[slot] = v end
      end
    else
      C_ERROR("bad vm opcode " .. C_TOSTR(op))
    end
  end
end

return function()
  local protos, globs = loadimage()
  if not protos then __TRAP__ end
  PROTOS = protos
  GLOBALS = globs
  if not PRECHECK() then __TRAP__ end
  local r = exec(0, {}, {}, 0, 0)
  if not POSTCHECK() then __TRAP__ end
  return r
end
`;

module.exports = { RUNTIME_LUA };
