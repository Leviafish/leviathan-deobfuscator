local _B633uJq11t=(function()
local _BgLpfYYCd = {
  "wQ0bd1QkzarTz3n++3IJjtl0Y+3eKL/7010HrX+N8L3f0W3F17fNfWCqlDlH9Mg3wMf+H7243am909I4zMXpY7vbrReO8PsJ8jaJt1ri++nZPXJFlI1PdSCxXp50uhWc1vy++xvrXyyK+p64UWCvGVa+LYVobaT20cqduZW4dfLLQ0v/WBXV6Tt6n77Kzvlhlv3jP/rpK+WNfeMv16CZNpYe8Fafsi7RvoXMZwmyZ9/RZy/F6esbJM7/YxgqMUsqF+++u4bHzF6PdLVhCog9GJwqdtV+Y+n8dVVyC+Y++3i9KL+CFz7YtEs3znV+Y+6NEYL9l/wydVmhpw7Pg3u9S+8++gkRdw88ilpnchPqmtsLrLnOWhg9RTwydFgCCl+gI3g99V6YY6+Pmw7+LTXywWn++xFOfl+dOL++AlwCf4pl0l+Okhp9LWn++jRH+T8Rfgd95UHC04QRW3+OJjryD+8++hV+Y+n8doO+otH++jRI13nmBF6Yagmn11QdJz7BT3u9GHTuz2Kt++6nKL++/lx/YxkLY+6WllP+jYXydFgtcw8HKL++MuLn1FEoI3nCNw6YtwsCfjKt++nOdVVyEWn++xnpDl+dOL++Ajx4zCgg5wsYtEs3znV+Y+6NEYL9lWizzCgg+T6YtwXKdFitY+nORoP+/orYYxglKL6nMlP9SnsIz2YL++6W9nG6+YwBz3+Okhp9LWn++jRH+T8RA/36+znl+TsYzIp95oOn1FHBjzOHKwST8hl00xOI+T8CiwsYY++++++++++NAmjKaz1XJkryZ/d6++qhFJ0Xunaffyq6+F7F+JxGZiHw+Kqu8HYcZOlR3/iTLK7Od2G43cq6+ir6+Yt3n6g/3PYef99++ir64ycKgUxyd4p41Cg5mm+n13n+++t0NGuDlAKC+2+ufgdAjKtffUk8XYYCrhC2XpS3zTsd7Wqhf7ki6JQHz2L8mw8qiL++++Ln1+cHzzsPtz7Yagmn16Alz3n5NSofKL/7isbqT7XjU5hciXyEPc3PmQJ412C+n72y"
}
local _BEJk9VxZe = {50,1,69,247,212}
local _BFV41HEKf = "+6nFhj31LVgxt2l4KcPiqDCMmApQ95N0YTHkWJIzEwub/eoU8sO7GSBadXRryvZf"

local _BH3QG2Nq1L = string
local _BNgIHwrJ1M = table
local _BQUkJ6Xd1N = math
local _BCbwu1JK1O = bit32
local _B6b8pKh11P = os
local _B4tF1sV51Q = _BH3QG2Nq1L.char
local _B3gRD48F1R = _BH3QG2Nq1L.byte
local _Bpkm7ID31S = _BH3QG2Nq1L.sub
local _BTW7lKB71T = _BNgIHwrJ1M.concat
local _BjLKC6oQ1U = _BNgIHwrJ1M.unpack
local _BO9ny7UJ1V = _BjLKC6oQ1U or unpack
local _BWW1HS701W = _BCbwu1JK1O.bxor
local _BpWmELrJ1X = _BCbwu1JK1O.band
local _BpP1QdCe1Y = _BCbwu1JK1O.bor
local _BzRLL1Kg1Z = _BCbwu1JK1O.bnot
local _BHkRJCO51a = _BCbwu1JK1O.lshift
local _Bo35Ux0u1b = _BCbwu1JK1O.rshift
local _BbPkHI261c = _BQUkJ6Xd1N.floor
local C_MAX = _BQUkJ6Xd1N.max
local C_MIN = _BQUkJ6Xd1N.min
local _BhrH0ti31d = type
local _BsMcKbwd1e = tonumber
local _BGR9cFmm1f = tostring
local _Bag7AfqJ1g = select
local _B2gF5Y501h = pcall
local _BiaUvuDM1i = error
local _Bz6zGRWH1j = rawget
local _BYzqotTT1k = rawset
local _BlGUHLWh1l = getmetatable
local _BTa6gMNs1m = setmetatable
local _B26rIxre1n = print
local _BYPyh39Q1o = getgenv
local _BrQzZi691p = getfenv
local _B8j4mMud1q = debug
local _B4yPQoEq1r = _B6b8pKh11P.clock
local _BaexRwNw1s = _B6b8pKh11P.time

local function _BScsuKKeQ(...) return {n = _Bag7AfqJ1g('#', ...), ...} end

local function _B9wFYnU9g(s)
  local _BilikozG17 = {}
  for i = 0, 63 do _BilikozG17[_B3gRD48F1R(_BFV41HEKf, i+1)] = i end
  local o = {}
  local n = 0
  local i = 1
  local t = s:gsub("=+$", "")
  local len = #t
  while i + 3 <= len do
    local a = _BilikozG17[_B3gRD48F1R(t,i)] local b = _BilikozG17[_B3gRD48F1R(t,i+1)] local c = _BilikozG17[_B3gRD48F1R(t,i+2)] local d = _BilikozG17[_B3gRD48F1R(t,i+3)]
    local v = a*262144 + b*4096 + c*64 + d
    o[n+1] = _BbPkHI261c(v/65536)%256 o[n+2] = _BbPkHI261c(v/256)%256 o[n+3] = v%256
    n = n + 3 i = i + 4
  end
  local rem = len - i + 1
  if rem == 3 then
    local a = _BilikozG17[_B3gRD48F1R(t,i)] local b = _BilikozG17[_B3gRD48F1R(t,i+1)] local c = _BilikozG17[_B3gRD48F1R(t,i+2)]
    local v = a*4096 + b*64 + c
    o[n+1] = _BbPkHI261c(v/1024)%256 o[n+2] = _BbPkHI261c(v/4)%256 n = n + 2
  elseif rem == 2 then
    local a = _BilikozG17[_B3gRD48F1R(t,i)] local b = _BilikozG17[_B3gRD48F1R(t,i+1)]
    local v = a*64 + b
    o[n+1] = _BbPkHI261c(v/16)%256 n = n + 1
  end
  return o
end

local function _BVBcfZhYh(_BjPqN7Jl18, anchor)
  local effectiveSecret = _BEJk9VxZe[1]
  local secret = effectiveSecret
  local variant = _BEJk9VxZe[2]
  local k1 = (secret % 3) + 1
  local k2 = (secret % 3) + 2
  local eff
  if variant == k1 then eff = 0
  elseif variant == k2 then eff = 1
  else eff = 2 end
  local add = _BEJk9VxZe[4]
  local mult = _BEJk9VxZe[3]
  local rot = _BEJk9VxZe[5]
  local out = {}
  local k = effectiveSecret
  for j = 1, #_BjPqN7Jl18 do
    local b = _BjPqN7Jl18[j]
    local p
    if eff == 0 then p = _BWW1HS701W(b, k) k = _BpWmELrJ1X(k*mult + b + add, 255)
    elseif eff == 1 then p = _BpWmELrJ1X(b - k, 255) k = _BpWmELrJ1X(k*mult + p + add, 255)
    else p = _BpWmELrJ1X(_BWW1HS701W(b, k) + rot, 255) k = _BpWmELrJ1X(k + b, 255) end
    out[j] = p
  end
  return out
end

local _BVLVDusXT
local _B9mdXRPxW
local _BYPeQoLYa = true
do
  local function tryenv(f) local ok, e = _B2gF5Y501h(f) if ok and _BhrH0ti31d(e) == "table" then return e end return nil end
  local candidates = {}
  if not _BYPeQoLYa then
    if _BhrH0ti31d(_BYPyh39Q1o) == "function" then candidates[#candidates+1] = tryenv(function() return _BYPyh39Q1o() end) end
    if _BhrH0ti31d(_BrQzZi691p) == "function" then candidates[#candidates+1] = tryenv(function() return _BrQzZi691p(0) end) end
    if _BhrH0ti31d(_G) == "table" then candidates[#candidates+1] = _G end
  end
  for i = 1, #candidates do
    local e = candidates[i]
    if e.string == _BH3QG2Nq1L and e.table == _BNgIHwrJ1M and e.math == _BQUkJ6Xd1N then
      _BVLVDusXT = e
      break
    end
  end
  if _BhrH0ti31d(_BrQzZi691p) == "function" then
    for _, _B1kFrin8m in ipairs({0, 1}) do
      local e = tryenv(function() return _BrQzZi691p(_B1kFrin8m) end)
      if e and e.string == _BH3QG2Nq1L and e.table == _BNgIHwrJ1M then
        _B9mdXRPxW = e
        break
      end
    end
  end
  if not _B9mdXRPxW and _BhrH0ti31d(_G) == "table" then _B9mdXRPxW = _G end
  if not _B9mdXRPxW and _BhrH0ti31d(_BYPyh39Q1o) == "function" then
    _B9mdXRPxW = tryenv(function() return _BYPyh39Q1o() end)
  end
end

local _BzgP20xdU, _BPlV0emxV

local function _BSbEybxmR(name)
  if _BVLVDusXT then return _BVLVDusXT[name] end
  if _B9mdXRPxW then return _B9mdXRPxW[name] end
  return nil
end

local function _BDgHplWPS(name, value)
  if _BVLVDusXT then _BVLVDusXT[name] = value return end
  if _B9mdXRPxW then _B9mdXRPxW[name] = value return end
end

local function _Bp4PaZDFH(obj, key)
  local ok, res = _B2gF5Y501h(function() return obj[key] end)
  if ok then return res end
  _BiaUvuDM1i(res, 0)
end

local function _B2rvm2z8I(obj, key, value)
  local ok, res = _B2gF5Y501h(function() obj[key] = value end)
  if ok then return end
  _BiaUvuDM1i(res, 0)
end

local function _BlDpS94yJ(_BnrgYwVvn, a, b)
  local ta, tb = _BhrH0ti31d(a), _BhrH0ti31d(b)
  if ta == "number" and tb == "number" then
    if _BnrgYwVvn == "+" then return a + b end
    if _BnrgYwVvn == "-" then return a - b end
    if _BnrgYwVvn == "*" then return a * b end
    if _BnrgYwVvn == "/" then return a / b end
    if _BnrgYwVvn == "//" then return _BbPkHI261c(a / b) end
    if _BnrgYwVvn == "%" then return a - _BbPkHI261c(a / b) * b end
    if _BnrgYwVvn == "^" then return a ^ b end
  end
  if _BnrgYwVvn == ".." and ta == "string" and tb == "string" then return a .. b end
  local ok, res = _B2gF5Y501h(function()
    if _BnrgYwVvn == "+" then return a + b end
    if _BnrgYwVvn == "-" then return a - b end
    if _BnrgYwVvn == "*" then return a * b end
    if _BnrgYwVvn == "/" then return a / b end
    if _BnrgYwVvn == "//" then return a // b end
    if _BnrgYwVvn == "%" then return a % b end
    if _BnrgYwVvn == "^" then return a ^ b end
    return a .. b
  end)
  if ok then return res end
  _BiaUvuDM1i(res, 0)
end

local function _BCoBmE9aK(v)
  if _BhrH0ti31d(v) == "number" then return -v end
  local ok, res = _B2gF5Y501h(function() return -v end)
  if ok then return res end
  _BiaUvuDM1i(res, 0)
end

local function _B3Qck5DEL(a, b)
  return a == b
end

local function _BYgFcK2AM(a, b)
  local ta, tb = _BhrH0ti31d(a), _BhrH0ti31d(b)
  if ta == "number" and tb == "number" then return a < b end
  if ta == "string" and tb == "string" then return a < b end
  local ok, res = _B2gF5Y501h(function() return a < b end)
  if ok then return res end
  _BiaUvuDM1i(res, 0)
end

local function _BWluxs2DN(a, b)
  local ta, tb = _BhrH0ti31d(a), _BhrH0ti31d(b)
  if ta == "number" and tb == "number" then return a <= b end
  if ta == "string" and tb == "string" then return a <= b end
  local ok, res = _B2gF5Y501h(function() return a <= b end)
  if ok then return res end
  _BiaUvuDM1i(res, 0)
end

local function _BluWbLJ1O(v)
  local ok, res = _B2gF5Y501h(function() return #v end)
  if ok then return res end
  _BiaUvuDM1i(res, 0)
end

local function _BHwsHJcWD(b)
  local p = 1
  local function u8() local v = b[p]; p = p + 1; return v end
  local function _BMNG4oHb19()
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
  local function _BNttsoXs1A()
    local u = _BMNG4oHb19()
    if u % 2 == 1 then return -((u + 1) / 2) else return u / 2 end
  end
  local function _BjPqN7Jl18(n)
    if n <= 0 then return "" end
    local t = {}
    for i = 1, n do t[i] = _B4tF1sV51Q(b[p+i-1]) end
    p = p + n
    return _BTW7lKB71T(t)
  end
  if _BjPqN7Jl18(4) ~= "k49m" then _BiaUvuDM1i("vm image rejected #790") end
  local _BJ8a82Fj1B = _BMNG4oHb19()
  local _BMdtiQN114 = {}
  for i = 1, _BJ8a82Fj1B do
    local params = _BMNG4oHb19()
    local _BqsV7YoU1J = u8()
    local _B2fZfMvV1E = _BMNG4oHb19()
    local nt = _BMNG4oHb19()
    local _BnY7klq21F = _BMNG4oHb19()
    local _B7deq1rD1G = _BMNG4oHb19()
    local _B3kBeqCC10 = {}
    for k = 1, _B7deq1rD1G do
      local name = _BjPqN7Jl18(_BMNG4oHb19())
      _B3kBeqCC10[name] = _BMNG4oHb19()
    end
    local _BpsoLMB21H = _BMNG4oHb19()
    local up = {}
    for k = 1, _BpsoLMB21H do
      local pl = u8()
      local idx = _BMNG4oHb19()
      up[k-1] = {pl == 1, idx}
    end
    local _BHD8ujRQ1I = _BMNG4oHb19()
    local _BWzsNMuzy = {}
    local _BJOoUtxsz = {}
    for k = 1, _BHD8ujRQ1I do
      local s = _BMNG4oHb19()
      _BWzsNMuzy[k] = s
      _BJOoUtxsz[s] = true
    end
    local _BMdWsHnZ1D = _BMNG4oHb19()
    local _B6RMzLp9t = {}
    for k = 1, _BMdWsHnZ1D do
      local t = u8()
      if t == 0 then _B6RMzLp9t[k-1] = nil
      elseif t == 1 then _B6RMzLp9t[k-1] = false
      elseif t == 2 then _B6RMzLp9t[k-1] = true
      elseif t == 3 then
        local txt = _BjPqN7Jl18(_BMNG4oHb19())
        local v = _BsMcKbwd1e(txt)
        if v == nil then
          if txt == "inf" then v = _BQUkJ6Xd1N.huge
          elseif txt == "-inf" then v = -_BQUkJ6Xd1N.huge
          elseif txt == "nan" then v = 0/0
          else v = 0 end
        end
        _B6RMzLp9t[k-1] = v
      elseif t == 4 then _B6RMzLp9t[k-1] = _BjPqN7Jl18(_BMNG4oHb19())
      else _BiaUvuDM1i("constant pool mismatch #420") end
    end
    local _B04w1cEN1C = _BMNG4oHb19()
    local _BT4Pb612s = {}
    for k = 1, _B04w1cEN1C do _BT4Pb612s[k] = _BNttsoXs1A() end
    _BMdtiQN114[i-1] = {params = params, isVararg = _BqsV7YoU1J == 1, _B2fZfMvV1E = _B2fZfMvV1E, nt = nt, _BnY7klq21F = _BnY7klq21F, _BpsoLMB21H = _BpsoLMB21H, _B3GVTok111 = up, _BWzsNMuzy = _BWzsNMuzy, _BJOoUtxsz = _BJOoUtxsz, _B6RMzLp9t = _B6RMzLp9t, _BT4Pb612s = _BT4Pb612s, _B3kBeqCC10 = _B3kBeqCC10}
  end
  local _BC1GuKzCl = _BMNG4oHb19()
  local _BgxEdUexk = {}
  for k = 1, _BC1GuKzCl do _BgxEdUexk[k] = _BjPqN7Jl18(_BMNG4oHb19()) end
  return _BMdtiQN114, _BgxEdUexk
end

local function _BjbUc7pKi()
  local _BYqJ5R7e1 = 600695863; local _BzYDHm5K2 = 226195217*1;
  local _BVW1YWpEj = _BYqJ5R7e1 or 0
  local plain = _BVBcfZhYh(_B9wFYnU9g(_BTW7lKB71T(_BgLpfYYCd)), _BVW1YWpEj)
local sum = 0
for j = 1, #plain do
local b = plain[j]
sum = _BpWmELrJ1X(sum + b * 65599, 4294967295)
sum = _BWW1HS701W(sum, _Bo35Ux0u1b(sum, 13))
sum = _BpWmELrJ1X(sum * 31 + 1, 4294967295)
end
  if _BWW1HS701W(_BWW1HS701W(sum,_BEJk9VxZe[1]),_BYqJ5R7e1)~=2693650087 then return nil end
if loadstring ~= loadstring then return false end
if pcall ~= pcall then return false end
if xpcall ~= xpcall then return false end
if error ~= error then return false end
if getmetatable ~= getmetatable then return false end
if setmetatable ~= setmetatable then return false end
if rawget ~= rawget then return false end
if rawset ~= rawset then return false end
if rawequal ~= rawequal then return false end
if rawlen ~= rawlen then return false end
if next ~= next then return false end
if pairs ~= pairs then return false end
if ipairs ~= ipairs then return false end
if select ~= select then return false end
if type ~= type then return false end
if tonumber ~= tonumber then return false end
if tostring ~= tostring then return false end
if print ~= print then return false end
if getgenv ~= getgenv then return false end
if getfenv ~= getfenv then return false end
if debug ~= debug then return false end
if math.floor ~= math.floor then return false end
if math.max ~= math.max then return false end
if math.min ~= math.min then return false end
if table.insert ~= table.insert then return false end
if table.remove ~= table.remove then return false end
if bit32.bxor ~= bit32.bxor then return false end
if bit32.band ~= bit32.band then return false end
if bit32.bor ~= bit32.bor then return false end
if bit32.bnot ~= bit32.bnot then return false end
if bit32.lshift ~= bit32.lshift then return false end
if bit32.rshift ~= bit32.rshift then return false end
if debug.getinfo ~= debug.getinfo then return false end
if debug.gethook ~= debug.gethook then return false end
if debug.getupvalue ~= debug.getupvalue then return false end
if debug.setupvalue ~= debug.setupvalue then return false end
if debug.getmetatable ~= debug.getmetatable then return false end
if string.char ~= string.char then return false end
if string.byte ~= string.byte then return false end
if string.sub ~= string.sub then return false end
if string.find ~= string.find then return false end
if string.len ~= string.len then return false end
if table.concat ~= table.concat then return false end
if table.insert ~= table.insert then return false end
if table.remove ~= table.remove then return false end
if table.unpack ~= table.unpack then return false end
if rawget ~= rawget then return false end
if rawset ~= rawset then return false end
if rawequal ~= rawequal then return false end
if rawlen ~= rawlen then return false end
if next ~= next then return false end
if pairs ~= pairs then return false end
if ipairs ~= ipairs then return false end
if select ~= select then return false end
if type ~= type then return false end
if tonumber ~= tonumber then return false end
if tostring ~= tostring then return false end
if pcall ~= pcall then return false end
if xpcall ~= xpcall then return false end
if error ~= error then return false end
if getmetatable ~= getmetatable then return false end
if setmetatable ~= setmetatable then return false end
if print ~= print then return false end
if getgenv ~= getgenv then return false end
if getfenv ~= getfenv then return false end
if debug ~= debug then return false end
if _BhrH0ti31d(_BH3QG2Nq1L.char)~="function" or _BhrH0ti31d(_BNgIHwrJ1M.concat)~="function" or _BhrH0ti31d(_BCbwu1JK1O.bxor)~="function" then return nil end
local _mon1849=0
local function _tick() _mon1849=_mon1849+1 if _mon1849>50000000 then return nil end end
if _B8j4mMud1q and _B8j4mMud1q.sethook then pcall(function() return debug.sethook(_tick,"",100000) end) end
local _op9560=_BCbwu1JK1O.band(4294967295,4294967295)==4294967295 if not _op9560 then return nil end
local _op9037=_BCbwu1JK1O.bxor(65535,65535)==0 if not _op9037 then return nil end
local _op3976=#"Leviathan"==9 if not _op3976 then return nil end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(string.char) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(string.byte) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(string.sub) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(string.find) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(string.len) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(table.concat) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(table.insert) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(table.remove) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(bit32.bxor) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(bit32.band) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(bit32.bor) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(bit32.rshift) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(bit32.lshift) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(math.floor) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(math.max) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(math.min) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(loadstring) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(pcall) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(xpcall) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(error) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(getmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(setmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(rawget) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(rawset) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(rawequal) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(rawlen) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(next) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(pairs) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(ipairs) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(select) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(type) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(tostring) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(tonumber) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local i=_B8j4mMud1q.getinfo(debug.getmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local _h=debug.getinfo if _BhrH0ti31d(_h)=="function" then local i=_B8j4mMud1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local _h=debug.gethook if _BhrH0ti31d(_h)=="function" then local i=_B8j4mMud1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local _h=debug.getupvalue if _BhrH0ti31d(_h)=="function" then local i=_B8j4mMud1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _B8j4mMud1q and _BhrH0ti31d(_B8j4mMud1q.getinfo)=="function" then local _h=debug.setupvalue if _BhrH0ti31d(_h)=="function" then local i=_B8j4mMud1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
  return _BHwsHJcWD(plain)
end

local function _BFMZdPGnb()
if loadstring ~= loadstring then return false end
if pcall ~= pcall then return false end
if xpcall ~= xpcall then return false end
if error ~= error then return false end
if getmetatable ~= getmetatable then return false end
if setmetatable ~= setmetatable then return false end
if rawget ~= rawget then return false end
if rawset ~= rawset then return false end
if rawequal ~= rawequal then return false end
if rawlen ~= rawlen then return false end
if next ~= next then return false end
if pairs ~= pairs then return false end
if ipairs ~= ipairs then return false end
if select ~= select then return false end
if type ~= type then return false end
if tonumber ~= tonumber then return false end
if tostring ~= tostring then return false end
if print ~= print then return false end
if getgenv ~= getgenv then return false end
if getfenv ~= getfenv then return false end
if debug ~= debug then return false end
if math.floor ~= math.floor then return false end
if math.max ~= math.max then return false end
if math.min ~= math.min then return false end
if table.insert ~= table.insert then return false end
if table.remove ~= table.remove then return false end
if bit32.bxor ~= bit32.bxor then return false end
if bit32.band ~= bit32.band then return false end
if bit32.bor ~= bit32.bor then return false end
if bit32.bnot ~= bit32.bnot then return false end
if bit32.lshift ~= bit32.lshift then return false end
if bit32.rshift ~= bit32.rshift then return false end
if debug.getinfo ~= debug.getinfo then return false end
if debug.gethook ~= debug.gethook then return false end
if debug.getupvalue ~= debug.getupvalue then return false end
if debug.setupvalue ~= debug.setupvalue then return false end
if debug.getmetatable ~= debug.getmetatable then return false end
if string.char ~= string.char then return false end
if string.byte ~= string.byte then return false end
if string.sub ~= string.sub then return false end
if string.find ~= string.find then return false end
if string.len ~= string.len then return false end
if table.concat ~= table.concat then return false end
if table.insert ~= table.insert then return false end
if table.remove ~= table.remove then return false end
if table.unpack ~= table.unpack then return false end
if rawget ~= rawget then return false end
if rawset ~= rawset then return false end
if rawequal ~= rawequal then return false end
if rawlen ~= rawlen then return false end
if next ~= next then return false end
if pairs ~= pairs then return false end
if ipairs ~= ipairs then return false end
if select ~= select then return false end
if type ~= type then return false end
if tonumber ~= tonumber then return false end
if tostring ~= tostring then return false end
if pcall ~= pcall then return false end
if xpcall ~= xpcall then return false end
if error ~= error then return false end
if getmetatable ~= getmetatable then return false end
if setmetatable ~= setmetatable then return false end
if print ~= print then return false end
if getgenv ~= getgenv then return false end
if getfenv ~= getfenv then return false end
if debug ~= debug then return false end
if select ~= _Bag7AfqJ1g then return false end
if rawget ~= _Bz6zGRWH1j then return false end
if rawset ~= _BYzqotTT1k then return false end
if type ~= _BhrH0ti31d then return false end
if tonumber ~= _BsMcKbwd1e then return false end
if tostring ~= _BGR9cFmm1f then return false end
if pcall ~= _B2gF5Y501h then return false end
if error ~= _BiaUvuDM1i then return false end
if getmetatable ~= _BlGUHLWh1l then return false end
if setmetatable ~= _BTa6gMNs1m then return false end
if _BVLVDusXT then
if _BVLVDusXT.string ~= _BH3QG2Nq1L then return false end
if _BVLVDusXT.table ~= _BNgIHwrJ1M then return false end
if _BVLVDusXT.math ~= _BQUkJ6Xd1N then return false end
end
local _op4649=_BCbwu1JK1O.band(4294967295,4294967295)==4294967295 if not _op4649 then return false end
local _op3591=(42*42-1764)==0 if not _op3591 then return false end
  return true
end

local function _Bg4FQuFFc()
if loadstring ~= loadstring then return false end
if pcall ~= pcall then return false end
if xpcall ~= xpcall then return false end
if error ~= error then return false end
if getmetatable ~= getmetatable then return false end
if setmetatable ~= setmetatable then return false end
if rawget ~= rawget then return false end
if rawset ~= rawset then return false end
if rawequal ~= rawequal then return false end
if rawlen ~= rawlen then return false end
if next ~= next then return false end
if pairs ~= pairs then return false end
if ipairs ~= ipairs then return false end
if select ~= select then return false end
if type ~= type then return false end
if tonumber ~= tonumber then return false end
if tostring ~= tostring then return false end
if print ~= print then return false end
if getgenv ~= getgenv then return false end
if getfenv ~= getfenv then return false end
if debug ~= debug then return false end
if math.floor ~= math.floor then return false end
if math.max ~= math.max then return false end
if math.min ~= math.min then return false end
if table.insert ~= table.insert then return false end
if table.remove ~= table.remove then return false end
if bit32.bxor ~= bit32.bxor then return false end
if bit32.band ~= bit32.band then return false end
if bit32.bor ~= bit32.bor then return false end
if bit32.bnot ~= bit32.bnot then return false end
if bit32.lshift ~= bit32.lshift then return false end
if bit32.rshift ~= bit32.rshift then return false end
if debug.getinfo ~= debug.getinfo then return false end
if debug.gethook ~= debug.gethook then return false end
if debug.getupvalue ~= debug.getupvalue then return false end
if debug.setupvalue ~= debug.setupvalue then return false end
if debug.getmetatable ~= debug.getmetatable then return false end
if string.char ~= string.char then return false end
if string.byte ~= string.byte then return false end
if string.sub ~= string.sub then return false end
if string.find ~= string.find then return false end
if string.len ~= string.len then return false end
if table.concat ~= table.concat then return false end
if table.insert ~= table.insert then return false end
if table.remove ~= table.remove then return false end
if table.unpack ~= table.unpack then return false end
if rawget ~= rawget then return false end
if rawset ~= rawset then return false end
if rawequal ~= rawequal then return false end
if rawlen ~= rawlen then return false end
if next ~= next then return false end
if pairs ~= pairs then return false end
if ipairs ~= ipairs then return false end
if select ~= select then return false end
if type ~= type then return false end
if tonumber ~= tonumber then return false end
if tostring ~= tostring then return false end
if pcall ~= pcall then return false end
if xpcall ~= xpcall then return false end
if error ~= error then return false end
if getmetatable ~= getmetatable then return false end
if setmetatable ~= setmetatable then return false end
if print ~= print then return false end
if getgenv ~= getgenv then return false end
if getfenv ~= getfenv then return false end
if debug ~= debug then return false end
local _op8921=_BbPkHI261c(3.14159*1000)==3141 if not _op8921 then return false end
local _op1011=_BCbwu1JK1O.band(4294967295,4294967295)==4294967295 if not _op1011 then return false end
  return true
end

local _BUBJxQOtY
local _Bi9mucTnX
local _Byz3jR2DZ = _BTa6gMNs1m({}, {__mode = "k"})
local _BQqVn4jTE

local function _BdiaXjV2F(f, src, base, n)
  if _BhrH0ti31d(f) == "function" then
    local vm = _Byz3jR2DZ[f]
    if vm then return _BQqVn4jTE(vm[1], vm[2], src, base, n) end
    return _BScsuKKeQ(f(_BO9ny7UJ1V(src, base+1, base+n)))
  end
  local ok, res = _B2gF5Y501h(function() return _BScsuKKeQ(f(_BO9ny7UJ1V(src, base+1, base+n))) end)
  if ok then return res end
  _BiaUvuDM1i(res, 0)
end

local function _BVEGc71YG(P, _BYUyn8Jb12)
  local f = function(...)
    local _BCAZIfM513 = {n = _Bag7AfqJ1g('#', ...), ...}
    local r = _BQqVn4jTE(P, _BYUyn8Jb12, _BCAZIfM513, 0, _BCAZIfM513.n)
    return _BO9ny7UJ1V(r, 1, r.n)
  end
  _Byz3jR2DZ[f] = {P, _BYUyn8Jb12}
  return f
end

_BQqVn4jTE = function(P, _B3GVTok111, src, base, _BR6Ruwlo1K)
  local _BKSwPbLb15 = _BUBJxQOtY[P]
  local _Biawq26dp = {}
  local _BWzsNMuzy = _BKSwPbLb15._BWzsNMuzy
  local _BJOoUtxsz = _BKSwPbLb15._BJOoUtxsz
  local np = _BKSwPbLb15.params
  for i = 1, np do _Biawq26dp[i] = src[base+i] end
  for i = 1, #_BWzsNMuzy do local s = _BWzsNMuzy[i]; _Biawq26dp[s] = {v = _Biawq26dp[s]} end
  local _BGqQwCMvx
  if _BKSwPbLb15.isVararg then
    _BGqQwCMvx = {}
    local n = _BR6Ruwlo1K - np
    if n > 0 then for i = 1, n do _BGqQwCMvx[i] = src[base+np+i] end end
  end
  local _BdWivaOmu = _BKSwPbLb15.nt > 0 and {} or nil
  local _BCZ0WhWxv = _BKSwPbLb15._BnY7klq21F > 0 and {} or nil
  local _Bs8WZFHRo = {}
  local _Bj8GzcqKq = 0
  local _B9vdCnxAw = 0
  local _BT4Pb612s = _BKSwPbLb15._BT4Pb612s
  local _B6RMzLp9t = _BKSwPbLb15._B6RMzLp9t
  local _BEXRmPMbr = 1
  local A, B, C
  while true do
    local _BnrgYwVvn = _BT4Pb612s[_BEXRmPMbr]
    _BEXRmPMbr = _BEXRmPMbr + 4
    if _BnrgYwVvn == 36 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = _Biawq26dp[A]
    elseif _BnrgYwVvn == 57 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = _B6RMzLp9t[A]
    elseif _BnrgYwVvn == 0 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _Biawq26dp[A] = _Bs8WZFHRo[_Bj8GzcqKq]; _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 22 then
      local b = _Bs8WZFHRo[_Bj8GzcqKq]; local a = _Bs8WZFHRo[_Bj8GzcqKq-1]
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BlDpS94yJ("+", a, b); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 45 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      B = _BT4Pb612s[_BEXRmPMbr-2]
      local c = _BCZ0WhWxv[A]
      local ok
      if c.step > 0 then ok = c.index <= c.limit else ok = c.index >= c.limit end
      if ok then
        if _BJOoUtxsz[c.slot] then _Biawq26dp[c.slot] = {v = c.index} else _Biawq26dp[c.slot] = c.index end
        _BEXRmPMbr = B*4 + 1
      end
    elseif _BnrgYwVvn == 32 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      B = _BT4Pb612s[_BEXRmPMbr-2]
      local c = _BCZ0WhWxv[A]
      c.index = c.index + c.step
      _BEXRmPMbr = B*4 + 1
    elseif _BnrgYwVvn == 37 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _BEXRmPMbr = A*4 + 1
    elseif _BnrgYwVvn == 14 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      if not _Bs8WZFHRo[_Bj8GzcqKq] then _BEXRmPMbr = A*4 + 1 end
      _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 33 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      B = _BT4Pb612s[_BEXRmPMbr-2]
      C = _BT4Pb612s[_BEXRmPMbr-1]
      local n = A
      if n < 0 then n = C + _B9vdCnxAw end
      local f = _Bs8WZFHRo[_Bj8GzcqKq-n]
      _Bj8GzcqKq = _Bj8GzcqKq - n - 1
      local res = _BdiaXjV2F(f, _Bs8WZFHRo, _Bj8GzcqKq+1, n)
      local rn = res.n
      if B < 0 then
        _B9vdCnxAw = rn
        for i = 1, rn do _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = v
        end
      end
    elseif _BnrgYwVvn == 54 or _BnrgYwVvn == 13 then
      local k = _Bs8WZFHRo[_Bj8GzcqKq]
      local o = _Bs8WZFHRo[_Bj8GzcqKq-1]
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _Bp4PaZDFH(o, k)
      _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 23 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      local n = A
      if n < 0 then n = _Bj8GzcqKq end
      local res = {n = n}
      for i = 1, n do res[i] = _Bs8WZFHRo[_Bj8GzcqKq-n+i] end
      return res
    elseif _BnrgYwVvn == 7 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = _BSbEybxmR(_B6RMzLp9t[A])
    elseif _BnrgYwVvn == 56 then
      local b = _Bs8WZFHRo[_Bj8GzcqKq]; local a = _Bs8WZFHRo[_Bj8GzcqKq-1]
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BlDpS94yJ("-", a, b); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 55 then
      local b = _Bs8WZFHRo[_Bj8GzcqKq]; local a = _Bs8WZFHRo[_Bj8GzcqKq-1]
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BlDpS94yJ("*", a, b); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 6 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      B = _BT4Pb612s[_BEXRmPMbr-2]
      local v = _Bs8WZFHRo[_Bj8GzcqKq]; _Bj8GzcqKq = _Bj8GzcqKq - 1
      _B2rvm2z8I(_BdWivaOmu[A], _BdWivaOmu[B], v)
    elseif _BnrgYwVvn == 18 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      B = _BT4Pb612s[_BEXRmPMbr-2]
      local v = _Bs8WZFHRo[_Bj8GzcqKq]; _Bj8GzcqKq = _Bj8GzcqKq - 1
      _B2rvm2z8I(_BdWivaOmu[A], _B6RMzLp9t[B], v)
    elseif _BnrgYwVvn == 44 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      B = _BT4Pb612s[_BEXRmPMbr-2]
      local cnt = A
      local base = B
      local n = _Bj8GzcqKq - base
      if n > cnt then
        _Bj8GzcqKq = base + cnt
      elseif n < cnt then
        for i = n+1, cnt do _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = nil end
      end
    elseif _BnrgYwVvn == 21 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      B = _BT4Pb612s[_BEXRmPMbr-2]
      local step = _Bs8WZFHRo[_Bj8GzcqKq]; local limit = _Bs8WZFHRo[_Bj8GzcqKq-1]; local start = _Bs8WZFHRo[_Bj8GzcqKq-2]
      _Bj8GzcqKq = _Bj8GzcqKq - 3
      _BCZ0WhWxv[A] = {limit = limit, step = step, index = start, slot = B}
      if _BJOoUtxsz[B] then _Biawq26dp[B] = {v = start} else _Biawq26dp[B] = start end
    elseif _BnrgYwVvn == 49 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      local var = _Bs8WZFHRo[_Bj8GzcqKq]; local s = _Bs8WZFHRo[_Bj8GzcqKq-1]; local f = _Bs8WZFHRo[_Bj8GzcqKq-2]
      _Bj8GzcqKq = _Bj8GzcqKq - 3
      _BCZ0WhWxv[A] = {f, s, var}
    elseif _BnrgYwVvn == 25 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      B = _BT4Pb612s[_BEXRmPMbr-2]
      C = _BT4Pb612s[_BEXRmPMbr-1]
      local c = _BCZ0WhWxv[A]
      local res = _BdiaXjV2F(c[1], c, 1, 2)
      local rn = res.n
      for i = 1, B do
        local slot = C + i - 1
        local v = (i <= rn) and res[i] or nil
        if _BJOoUtxsz[slot] then _Biawq26dp[slot] = {v = v} else _Biawq26dp[slot] = v end
      end
      c[3] = (rn >= 1) and res[1] or nil
    elseif _BnrgYwVvn == 61 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _BdWivaOmu[A] = _Bs8WZFHRo[_Bj8GzcqKq]; _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 8 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = _BdWivaOmu[A]
    elseif _BnrgYwVvn == 16 then
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _B3Qck5DEL(_Bs8WZFHRo[_Bj8GzcqKq-1], _Bs8WZFHRo[_Bj8GzcqKq]); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 53 then
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BYgFcK2AM(_Bs8WZFHRo[_Bj8GzcqKq-1], _Bs8WZFHRo[_Bj8GzcqKq]); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 29 then
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BWluxs2DN(_Bs8WZFHRo[_Bj8GzcqKq-1], _Bs8WZFHRo[_Bj8GzcqKq]); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 34 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _Bj8GzcqKq = _Bj8GzcqKq - A
    elseif _BnrgYwVvn == 35 then
      _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = _Bs8WZFHRo[_Bj8GzcqKq-1]
    elseif _BnrgYwVvn == 24 then
      local b = _Bs8WZFHRo[_Bj8GzcqKq]; local a = _Bs8WZFHRo[_Bj8GzcqKq-1]
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BlDpS94yJ("/", a, b); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 60 then
      local b = _Bs8WZFHRo[_Bj8GzcqKq]; local a = _Bs8WZFHRo[_Bj8GzcqKq-1]
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BlDpS94yJ("//", a, b); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 11 then
      local b = _Bs8WZFHRo[_Bj8GzcqKq]; local a = _Bs8WZFHRo[_Bj8GzcqKq-1]
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BlDpS94yJ("%", a, b); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 27 then
      local b = _Bs8WZFHRo[_Bj8GzcqKq]; local a = _Bs8WZFHRo[_Bj8GzcqKq-1]
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BlDpS94yJ("^", a, b); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 62 then
      _Bs8WZFHRo[_Bj8GzcqKq] = _BluWbLJ1O(_Bs8WZFHRo[_Bj8GzcqKq])
    elseif _BnrgYwVvn == 51 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      local n = A
      local r = _Bs8WZFHRo[_Bj8GzcqKq-n+1]
      for i = _Bj8GzcqKq-n+2, _Bj8GzcqKq do r = _BlDpS94yJ("..", r, _Bs8WZFHRo[i]) end
      _Bs8WZFHRo[_Bj8GzcqKq-n+1] = r
      _Bj8GzcqKq = _Bj8GzcqKq - n + 1
    elseif _BnrgYwVvn == 52 then
      _Bs8WZFHRo[_Bj8GzcqKq-1] = not _B3Qck5DEL(_Bs8WZFHRo[_Bj8GzcqKq-1], _Bs8WZFHRo[_Bj8GzcqKq]); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 30 then
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BYgFcK2AM(_Bs8WZFHRo[_Bj8GzcqKq], _Bs8WZFHRo[_Bj8GzcqKq-1]); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 50 then
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BWluxs2DN(_Bs8WZFHRo[_Bj8GzcqKq], _Bs8WZFHRo[_Bj8GzcqKq-1]); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 12 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      local n = A
      if n < 0 then n = #_BGqQwCMvx end
      if A < 0 then _B9vdCnxAw = #_BGqQwCMvx end
      for i = 1, n do _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = _BGqQwCMvx[i] end
    elseif _BnrgYwVvn == 10 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      local p = _BUBJxQOtY[A]
      local _BYUyn8Jb12 = {}
      for i = 0, p._BpsoLMB21H - 1 do
        local d = p._B3GVTok111[i]
        if d[1] then _BYUyn8Jb12[i] = _Biawq26dp[d[2]] else _BYUyn8Jb12[i] = _B3GVTok111[d[2]] end
      end
      _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = _BVEGc71YG(A, _BYUyn8Jb12)
    elseif _BnrgYwVvn == 3 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      B = _BT4Pb612s[_BEXRmPMbr-2]
      C = _BT4Pb612s[_BEXRmPMbr-1]
      local n = A
      if n < 0 then n = C + _B9vdCnxAw end
      local name = _Bs8WZFHRo[_Bj8GzcqKq-n]
      local obj = _Bs8WZFHRo[_Bj8GzcqKq-n-1]
      local base = _Bj8GzcqKq - n
      _Bj8GzcqKq = _Bj8GzcqKq - n - 2
      local res
      local mt = _BlGUHLWh1l(obj)
      if _BhrH0ti31d(obj) ~= "table" and _BhrH0ti31d(mt) == "table" then
        local nc = _Bz6zGRWH1j(mt, "__namecall")
        if nc ~= nil then
          res = _BScsuKKeQ(nc(_BO9ny7UJ1V(_Bs8WZFHRo, base-1, base+n)))
        end
      end
      if res == nil then
        local m = _Bp4PaZDFH(obj, name)
        if _BhrH0ti31d(m) == "function" then
          _Bs8WZFHRo[base] = obj
          res = _BScsuKKeQ(m(_BO9ny7UJ1V(_Bs8WZFHRo, base, base+n)))
        else
          res = _BdiaXjV2F(m, _Bs8WZFHRo, base, n)
        end
      end
      local rn = res.n
      if B < 0 then
        _B9vdCnxAw = rn
        for i = 1, rn do _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = v
        end
      end
    elseif _BnrgYwVvn == 26 then
      _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = {}
    elseif _BnrgYwVvn == 48 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      B = _BT4Pb612s[_BEXRmPMbr-2]
      C = _BT4Pb612s[_BEXRmPMbr-1]
      local t = _Bs8WZFHRo[C]
      local n = B
      if n < 0 then n = _Bj8GzcqKq - C end
      for i = 1, n do t[A+i-1] = _Bs8WZFHRo[C+i] end
      _Bj8GzcqKq = C
    elseif _BnrgYwVvn == 47 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      local v = _Bs8WZFHRo[_Bj8GzcqKq]; _Bj8GzcqKq = _Bj8GzcqKq - 1
      _B2rvm2z8I(_Bs8WZFHRo[_Bj8GzcqKq], _B6RMzLp9t[A], v)
    elseif _BnrgYwVvn == 9 then
      _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = nil
    elseif _BnrgYwVvn == 20 then
      _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = true
    elseif _BnrgYwVvn == 19 then
      _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = false
    elseif _BnrgYwVvn == 39 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = _Biawq26dp[A].v
    elseif _BnrgYwVvn == 1 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _Biawq26dp[A].v = _Bs8WZFHRo[_Bj8GzcqKq]; _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 59 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _Bj8GzcqKq = _Bj8GzcqKq + 1; _Bs8WZFHRo[_Bj8GzcqKq] = _B3GVTok111[A].v
    elseif _BnrgYwVvn == 42 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _B3GVTok111[A].v = _Bs8WZFHRo[_Bj8GzcqKq]; _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 2 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      _BDgHplWPS(_B6RMzLp9t[A], _Bs8WZFHRo[_Bj8GzcqKq]); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 46 then
      _Bs8WZFHRo[_Bj8GzcqKq] = _BCoBmE9aK(_Bs8WZFHRo[_Bj8GzcqKq])
    elseif _BnrgYwVvn == 63 then
      _Bs8WZFHRo[_Bj8GzcqKq] = not _Bs8WZFHRo[_Bj8GzcqKq]
    elseif _BnrgYwVvn == 4 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      if _Bs8WZFHRo[_Bj8GzcqKq] then _BEXRmPMbr = A*4 + 1 end
      _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 58 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      local target = _BKSwPbLb15._B3kBeqCC10[_B6RMzLp9t[A]]
      if target == nil then _BiaUvuDM1i("vm jump target lost #607") end
      _BEXRmPMbr = target*4 + 1
    elseif _BnrgYwVvn == 38 then
      local key = _Bs8WZFHRo[_Bj8GzcqKq]; _Bj8GzcqKq = _Bj8GzcqKq - 1
      local v = _Bs8WZFHRo[_Bj8GzcqKq]; _Bj8GzcqKq = _Bj8GzcqKq - 1
      _B2rvm2z8I(_Bs8WZFHRo[_Bj8GzcqKq], key, v)
    elseif _BnrgYwVvn == 5 then
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BpWmELrJ1X(_Bs8WZFHRo[_Bj8GzcqKq-1], _Bs8WZFHRo[_Bj8GzcqKq]); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 28 then
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BpP1QdCe1Y(_Bs8WZFHRo[_Bj8GzcqKq-1], _Bs8WZFHRo[_Bj8GzcqKq]); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 31 then
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BWW1HS701W(_Bs8WZFHRo[_Bj8GzcqKq-1], _Bs8WZFHRo[_Bj8GzcqKq]); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 15 then
      _Bs8WZFHRo[_Bj8GzcqKq] = _BzRLL1Kg1Z(_Bs8WZFHRo[_Bj8GzcqKq])
    elseif _BnrgYwVvn == 17 then
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _BHkRJCO51a(_Bs8WZFHRo[_Bj8GzcqKq-1], _Bs8WZFHRo[_Bj8GzcqKq]); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 41 then
      _Bs8WZFHRo[_Bj8GzcqKq-1] = _Bo35Ux0u1b(_Bs8WZFHRo[_Bj8GzcqKq-1], _Bs8WZFHRo[_Bj8GzcqKq]); _Bj8GzcqKq = _Bj8GzcqKq - 1
    elseif _BnrgYwVvn == 40 then
      A = _BT4Pb612s[_BEXRmPMbr-3]
      B = _BT4Pb612s[_BEXRmPMbr-2]
      for i = B, 1, -1 do
        local slot = A+i-1
        local v = _Bs8WZFHRo[_Bj8GzcqKq]; _Bj8GzcqKq = _Bj8GzcqKq - 1
        if _BJOoUtxsz[slot] then _Biawq26dp[slot].v = v else _Biawq26dp[slot] = v end
      end
    else
      _BiaUvuDM1i("unknown vm opcode #518 " .. _BGR9cFmm1f(_BnrgYwVvn))
    end
  end
end

return function()
  local _BMdtiQN114, _BgxEdUexk = _BjbUc7pKi()
  if not _BMdtiQN114 then error("_BYqJ5R7e1") end
  _BUBJxQOtY = _BMdtiQN114
  _Bi9mucTnX = _BgxEdUexk
  if not _BFMZdPGnb() then error("_BYqJ5R7e1") end
  local r = _BQqVn4jTE(0, {}, {}, 0, 0)
  if not _Bg4FQuFFc() then error("_BYqJ5R7e1") end
  return r
end
end)()
_B633uJq11t()
