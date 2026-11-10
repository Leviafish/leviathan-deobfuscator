'use strict';
// Bytecode VM — the Luau runtime that interprets the compiled program.
//
// The runtime is plain Lua (no `loadstring` anywhere): a static reader sees a
// generic interpreter plus an encrypted image, and a runtime dumper has no
// source string to capture — the program only exists as bytecode inside the
// encrypted blob.
//
// The opcode mirror below is cross-checked against core/obfuscate/vm/opcodes.js
// by the emitter, so the two can never drift apart.

const RUNTIME_LUA = `
local _OPNAMES = {[0]="NOP",[1]="PUSH_CONST",[2]="PUSH_NIL",[3]="PUSH_TRUE",[4]="PUSH_FALSE",[5]="POP",[6]="DUP",[7]="LOAD_LOCAL",[8]="STORE_LOCAL",[9]="LOAD_CELL",[10]="STORE_CELL",[11]="LOAD_UPVAL",[12]="STORE_UPVAL",[13]="LOAD_GLOBAL",[14]="STORE_GLOBAL",[15]="GET_FIELD",[16]="SET_FIELD",[17]="GET_INDEX",[18]="SET_INDEX",[19]="NEW_TABLE",[20]="SET_LIST",[21]="SET_HASH",[22]="ADD",[23]="SUB",[24]="MUL",[25]="DIV",[26]="IDIV",[27]="MOD",[28]="POW",[29]="UNM",[30]="NOT",[31]="LEN",[32]="CONCAT",[33]="EQ",[34]="NE",[35]="LT",[36]="LE",[37]="GT",[38]="GE",[39]="JMP",[40]="JMP_FALSE",[41]="JMP_TRUE",[42]="CLOSURE",[43]="CALL",[44]="CALL_METHOD",[45]="VARARG",[46]="RETURN",[47]="TFORPREP",[48]="TFORCALL",[49]="FORPREP",[50]="FORTEST",[51]="FORINCR",[52]="ADJUST",[53]="STORE_LOCALS",[54]="STORE_TEMP",[55]="LOAD_TEMP",[56]="BITAND",[57]="BITOR",[58]="BITXOR",[59]="BITNOT",[60]="SHL",[61]="SHR",[62]="SET_TBLIDX"}

local unpack = table.unpack or unpack

local function pack(...) return {n = select('#', ...), ...} end

-- ---------------------------------------------------------------- environment
local ENV
do
  local ok, e = pcall(function()
    if type(getfenv) == "function" then return getfenv(0) end
    return nil
  end)
  if ok and type(e) == "table" and e.print == print then ENV = e end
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

-- --------------------------------------------------------------- metamethods
local ARITH_EVENT = {["+"]="__add",["-"]="__sub",["*"]="__mul",["/"]="__div",["//"]="__idiv",["%"]="__mod",["^"]="__pow",[".."]="__concat"}

local function mmethod(a, b, ev)
  local mt = getmetatable(a)
  if type(mt) == "table" then
    local h = rawget(mt, ev)
    if h ~= nil then return h end
  end
  mt = getmetatable(b)
  if type(mt) == "table" then
    local h = rawget(mt, ev)
    if h ~= nil then return h end
  end
  return nil
end

local function getindex(obj, key)
  if type(obj) == "table" then
    local v = rawget(obj, key)
    if v ~= nil then return v end
  end
  local mt = getmetatable(obj)
  if type(mt) == "table" then
    local h = rawget(mt, "__index")
    if h ~= nil then
      if type(h) == "function" then return h(obj, key) end
      return getindex(h, key)
    end
  end
  return nil
end

local function setindex(obj, key, value)
  if type(obj) == "table" then
    if rawget(obj, key) ~= nil then rawset(obj, key, value) return end
    local mt = getmetatable(obj)
    if type(mt) == "table" then
      local h = rawget(mt, "__newindex")
      if h ~= nil then
        if type(h) == "function" then h(obj, key, value) else setindex(h, key, value) end
        return
      end
    end
    rawset(obj, key, value)
    return
  end
  local mt = getmetatable(obj)
  if type(mt) == "table" then
    local h = rawget(mt, "__newindex")
    if h ~= nil then
      if type(h) == "function" then h(obj, key, value) else setindex(h, key, value) end
      return
    end
  end
  error("attempt to index a " .. type(obj) .. " value")
end

local function arith2(op, a, b)
  local ta, tb = type(a), type(b)
  if op == "+" then
    if ta == "number" and tb == "number" then return a + b end
  elseif op == "-" then
    if ta == "number" and tb == "number" then return a - b end
  elseif op == "*" then
    if ta == "number" and tb == "number" then return a * b end
  elseif op == "/" then
    if ta == "number" and tb == "number" then return a / b end
  elseif op == "//" then
    if ta == "number" and tb == "number" then return math.floor(a / b) end
  elseif op == "%" then
    if ta == "number" and tb == "number" then return a - math.floor(a / b) * b end
  elseif op == "^" then
    if ta == "number" and tb == "number" then return a ^ b end
  elseif op == ".." then
    if ta == "string" and tb == "string" then return a .. b end
    if ta == "number" and tb == "string" then return tostring(a) .. b end
    if ta == "string" and tb == "number" then return a .. tostring(b) end
    if ta == "number" and tb == "number" then return tostring(a) .. tostring(b) end
  end
  local h = mmethod(a, b, ARITH_EVENT[op])
  if h then return h(a, b) end
  error("attempt to perform arithmetic on a " .. ta .. " value")
end

local function unm(v)
  if type(v) == "number" then return -v end
  local mt = getmetatable(v)
  if type(mt) == "table" then
    local h = rawget(mt, "__unm")
    if h ~= nil then return h(v, v) end
  end
  error("attempt to perform arithmetic on a " .. type(v) .. " value")
end

local function eqv(a, b)
  if a == b then return true end
  if type(a) == "table" and type(b) == "table" then
    local h = mmethod(a, b, "__eq")
    if h then return h(a, b) and true or false end
  end
  return false
end

local function less(a, b)
  if type(a) == "number" and type(b) == "number" then return a < b end
  if type(a) == "string" and type(b) == "string" then return a < b end
  local h = mmethod(a, b, "__lt")
  if h then return h(a, b) and true or false end
  error("attempt to compare " .. type(a) .. " with " .. type(b))
end

local function leq(a, b)
  if type(a) == "number" and type(b) == "number" then return a <= b end
  if type(a) == "string" and type(b) == "string" then return a <= b end
  local h = mmethod(a, b, "__le")
  if h then return h(a, b) and true or false end
  h = mmethod(a, b, "__lt")
  if h then return not (h(b, a) and true or false) end
  error("attempt to compare " .. type(a) .. " with " .. type(b))
end

local function lenof(v)
  if type(v) == "string" then return #v end
  if type(v) == "table" then
    local mt = getmetatable(v)
    if type(mt) == "table" then
      local h = rawget(mt, "__len")
      if h ~= nil then return h(v) end
    end
    return rawlen(v)
  end
  error("attempt to get length of a " .. type(v) .. " value")
end

-- ------------------------------------------------------------------- decoder
local function decode(b)
  local p = 1
  local function u8() local v = b[p]; p = p + 1; return v end
  local function u32() local v = b[p] + b[p+1]*256 + b[p+2]*65536 + b[p+3]*16777216; p = p + 4; return v end
  local function i32() local v = u32(); if v >= 2147483648 then v = v - 4294967296 end; return v end
  local function raw(n)
    if n <= 0 then return "" end
    local t = {}
    for i = 1, n do t[i] = string.char(b[p+i-1]) end
    p = p + n
    return table.concat(t)
  end
  if raw(4) ~= "LVB1" then error("bad vm image") end
  local nproto = u32()
  local protos = {}
  for i = 1, nproto do
    local params = u32()
    local isvar = u8()
    local nslots = u32()
    local nt = u32()
    local nctrl = u32()
    local nup = u32()
    local up = {}
    for k = 1, nup do
      local pl = u8()
      local idx = u32()
      up[k-1] = {pl == 1, idx}
    end
    local ncell = u32()
    local cells = {}
    local cellset = {}
    for k = 1, ncell do
      local s = u32()
      cells[k] = s
      cellset[s] = true
    end
    local nconst = u32()
    local consts = {}
    for k = 1, nconst do
      local t = u8()
      if t == 0 then consts[k-1] = nil
      elseif t == 1 then consts[k-1] = false
      elseif t == 2 then consts[k-1] = true
      elseif t == 3 then
        local txt = raw(u32())
        local v = tonumber(txt)
        if v == nil then
          if txt == "inf" then v = math.huge
          elseif txt == "-inf" then v = -math.huge
          elseif txt == "nan" then v = 0/0
          else v = 0 end
        end
        consts[k-1] = v
      elseif t == 4 then consts[k-1] = raw(u32())
      else error("bad vm constant") end
    end
    local ncode = u32()
    local code = {}
    for k = 1, ncode do code[k] = i32() end
    protos[i-1] = {params = params, isVararg = isvar == 1, nslots = nslots, nt = nt, nctrl = nctrl, nup = nup, upvals = up, cells = cells, cellset = cellset, consts = consts, code = code}
  end
  return protos
end

-- ----------------------------------------------------------------- the engine
local PROTOS
local VMCLOSURES = setmetatable({}, {__mode = "k"})
local exec

local function callvalue(f, args, n)
  if type(f) == "function" then
    local vm = VMCLOSURES[f]
    if vm then return exec(vm[1], vm[2], args, n) end
    return pack(f(unpack(args, 1, n)))
  end
  local mt = getmetatable(f)
  if type(mt) == "table" then
    local h = rawget(mt, "__call")
    if h ~= nil then
      local a2 = {n = n + 1}
      a2[1] = f
      for i = 1, n do a2[i+1] = args[i] end
      return pack(h(unpack(a2, 1, n + 1)))
    end
  end
  error("attempt to call a " .. type(f) .. " value")
end

local function makeclosure(P, ups)
  local f = function(...)
    local n = select('#', ...)
    local args = {n = n}
    for i = 1, n do args[i] = (select(i, ...)) end
    local r = exec(P, ups, args, n)
    return unpack(r, 1, r.n)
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
    if op == 1 then
      sp = sp + 1; stack[sp] = consts[A]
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
    elseif op == 7 then
      sp = sp + 1; stack[sp] = slots[A]
    elseif op == 8 then
      slots[A] = stack[sp]; sp = sp - 1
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
    elseif op == 15 or op == 17 then
      local k = stack[sp]
      local o = stack[sp-1]
      stack[sp-1] = getindex(o, k)
      sp = sp - 1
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
    elseif op == 22 then
      local b = stack[sp]; local a = stack[sp-1]
      stack[sp-1] = arith2("+", a, b); sp = sp - 1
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
    elseif op == 39 then
      pc = A*4 + 1
    elseif op == 40 then
      if not stack[sp] then pc = A*4 + 1 end
      sp = sp - 1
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
    elseif op == 44 then
      local n = A
      if n < 0 then n = C + mret end
      local name = stack[sp-n]
      local obj = stack[sp-n-1]
      local args = {}
      for i = 1, n do args[i] = stack[sp-n+i] end
      sp = sp - n - 2
      local res
      local mt = getmetatable(obj)
      if type(mt) == "table" then
        local nc = rawget(mt, "__namecall")
        if nc ~= nil then
          local a2 = {n = n + 2}
          a2[1] = obj; a2[2] = name
          for i = 1, n do a2[i+2] = args[i] end
          res = pack(nc(unpack(a2, 1, n + 2)))
        end
      end
      if res == nil then
        local m = getindex(obj, name)
        if type(m) == "function" then
          local a2 = {n = n + 1}
          a2[1] = obj
          for i = 1, n do a2[i+1] = args[i] end
          res = pack(m(unpack(a2, 1, n + 1)))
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
      stack[sp-1] = bit32.band(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 57 then
      stack[sp-1] = bit32.bor(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 58 then
      stack[sp-1] = bit32.bxor(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 59 then
      stack[sp] = bit32.bnot(stack[sp])
    elseif op == 60 then
      stack[sp-1] = bit32.lshift(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 61 then
      stack[sp-1] = bit32.rshift(stack[sp-1], stack[sp]); sp = sp - 1
    elseif op == 62 then
      local key = stack[sp]; sp = sp - 1
      local v = stack[sp]; sp = sp - 1
      setindex(stack[sp], key, v)
    else
      error("bad vm opcode " .. tostring(op))
    end
  end
end

return function(bytes, ggetTable, gsetTable)
  GGET = ggetTable
  GSET = gsetTable
  PROTOS = decode(bytes)
  return exec(0, {}, {}, 0)
end
`;

module.exports = { RUNTIME_LUA };
