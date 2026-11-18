local _B98j4mMu1t=(function()
local _BOtyz3jRd = {
  "KkX3smg27Hoajg2LR74Q03lWW/xpG3NCt4CgNR8AGa/L9dg6l9BEXl6dQcsLt02zxfi5J7l4TYeIPs4I8YVl9PQsi7nxbJp01HP99oexYdzT3fxuCZgjHsf7FNr+LC4aPsrONRMdu944ikGqlxndqKVjVwqGboQa/J986PFQJaVc9HHlcd/hVQSYYPnxbJJfLWfqTkLfG3V3JaeXIH8QGciB569JwaCFNNeB1hPVQpjmDYoG09v3TiNhnHkK2fUjIL3mqgrUCJuhg+xDBmdSFnynED2hb+Bz5ohgiTPeyG7d8BwUvgWOXDiHI5TFCyGay23Id3Ugi33iav7hfzvHIX2V15GzCyGaN2MB+gPtKjwYwTjzVBjOC3vi3JNYRjoFLCBv/vwh+iwud6RoWEMdfxio/B3Hq+Ougb4UmJPt4DGsmgv/1mQYleisOXiOXqEz46RoFehuGwks2GwQsEkFW5UsOXiijzv/RG2dcxO5x62YZyKp23mUmTvi3JNzXyGayGmsrEA/BDivUmaohJ3QH5i2ao7bL4kHZoaAMxi2t4aONNahjTMoFjoW1dAV+iwaQwWJJgPvd6TpZ6RoPEMoFhhyUm75ioJJR+WuthNvpuRWNNahBi7IdgUsOXiOx6GQwbRhzgEFSO8p9ooHIX2V15GzCyGaN2MB+grNSO8p94PushNuMeG2IdRhvT3oFjNNtE3pCbKpwTjzKBPU+2QV+iwaQCpr1n2nU4wQsEkFW5UsOXiijzv/Ruhr1nGudqLuHj3hzb2eDiwooD2QBhHtEbiFLXGHog2aMohhgbOJ3NknlZRoG+AV1eUut47dFB7BsyKOCbRB+2kukozc3iwt4bGJNJJyjz2IxbRaoiBBr0sHx43nZ6RyFv7VkoNaJ2MB+gWdjFspB+vFOX5+UmhzUjJN7pe3hSG432lVd8OGnxdg1Hmrw6OiJT04QuN4QaguQq2GR0xJez2cLlvl/BPOCDiWIdUiUmao3+UvSemFPuAN56TNHBjiw3hOXbGtoTexYdzT3fiJDaGK3csXPQVt0H8NT9/lq8f+b9rw3fA6TdgTbN=="
}
local _B2DYPeQoe = {149,2,69,247,255}
local _BLYFMZdPf = "J3iTgDb6hjBEeX5xa7UR/StcpMOLI1nlNw2Gz+yqomv4uCdZQkAKF8sfHPWrV0Y9"

local _BrDpsoLM1L = string
local _BB2HD8uj1M = table
local _BRQqsV7Y1N = math
local _BoUR6Ruw1O = bit32
local _BloH3QG21P = os
local _BNqNgIHw1Q = _BrDpsoLM1L.char
local _BrJQUkJ61R = _BrDpsoLM1L.byte
local _BXdCbwu11S = _BrDpsoLM1L.sub
local _BJK6b8pK1T = _BB2HD8uj1M.concat
local _Bh14tF1s1U = _BB2HD8uj1M.unpack
local _BV53gRD41V = _Bh14tF1s1U or unpack
local _B8Fpkm7I1W = _BoUR6Ruw1O.bxor
local _BD3TW7lK1X = _BoUR6Ruw1O.band
local _BB7jLKC61Y = _BoUR6Ruw1O.bor
local _BoQO9ny71Z = _BoUR6Ruw1O.bnot
local _BUJWW1HS1a = _BoUR6Ruw1O.lshift
local _B70pWmEL1b = _BoUR6Ruw1O.rshift
local _BrJpP1Qd1c = _BRQqsV7Y1N.floor
local C_MAX = _BRQqsV7Y1N.max
local C_MIN = _BRQqsV7Y1N.min
local _BCezRLL11d = type
local _BKgHkRJC1e = tonumber
local _BO5o35Ux1f = tostring
local _B0ubPkHI1g = select
local _B26hrH0t1h = pcall
local _Bi3sMcKb1i = error
local _BwdGR9cF1j = rawget
local _Bmmag7Af1k = rawset
local _BqJ2gF5Y1l = getmetatable
local _B50iaUvu1m = setmetatable
local _BDMz6zGR1n = print
local _BWHYzqot1o = getgenv
local _BTTlGUHL1p = getfenv
local _BWhTa6gM1q = debug
local _BNs26rIx1r = _BloH3QG21P.clock
local _BreYPyh31s = _BloH3QG21P.time

local function _BDEYgFcKQ(...) return {n = _B0ubPkHI1g('#', ...), ...} end

local function _BGng4FQug(s)
  local _BJbCAZIf17 = {}
  for i = 0, 63 do _BJbCAZIf17[_BrJQUkJ61R(_BLYFMZdPf, i+1)] = i end
  local o = {}
  local n = 0
  local i = 1
  local t = s:gsub("=+$", "")
  local len = #t
  while i + 3 <= len do
    local a = _BJbCAZIf17[_BrJQUkJ61R(t,i)] local b = _BJbCAZIf17[_BrJQUkJ61R(t,i+1)] local c = _BJbCAZIf17[_BrJQUkJ61R(t,i+2)] local d = _BJbCAZIf17[_BrJQUkJ61R(t,i+3)]
    local v = a*262144 + b*4096 + c*64 + d
    o[n+1] = _BrJpP1Qd1c(v/65536)%256 o[n+2] = _BrJpP1Qd1c(v/256)%256 o[n+3] = v%256
    n = n + 3 i = i + 4
  end
  local rem = len - i + 1
  if rem == 3 then
    local a = _BJbCAZIf17[_BrJQUkJ61R(t,i)] local b = _BJbCAZIf17[_BrJQUkJ61R(t,i+1)] local c = _BJbCAZIf17[_BrJQUkJ61R(t,i+2)]
    local v = a*4096 + b*64 + c
    o[n+1] = _BrJpP1Qd1c(v/1024)%256 o[n+2] = _BrJpP1Qd1c(v/4)%256 n = n + 2
  elseif rem == 2 then
    local a = _BJbCAZIf17[_BrJQUkJ61R(t,i)] local b = _BJbCAZIf17[_BrJQUkJ61R(t,i+1)]
    local v = a*64 + b
    o[n+1] = _BrJpP1Qd1c(v/16)%256 n = n + 1
  end
  return o
end

local function _BFFgLpfYh(_BM5MdtiQ18, anchor)
  local effectiveSecret = _B2DYPeQoe[1]
  local secret = effectiveSecret
  local variant = _B2DYPeQoe[2]
  local k1 = (secret % 3) + 1
  local k2 = (secret % 3) + 2
  local eff
  if variant == k1 then eff = 0
  elseif variant == k2 then eff = 1
  else eff = 2 end
  local add = _B2DYPeQoe[4]
  local mult = _B2DYPeQoe[3]
  local rot = _B2DYPeQoe[5]
  local out = {}
  local k = effectiveSecret
  for j = 1, #_BM5MdtiQ18 do
    local b = _BM5MdtiQ18[j]
    local p
    if eff == 0 then p = _B8Fpkm7I1W(b, k) k = _BD3TW7lK1X(k*mult + b + add, 255)
    elseif eff == 1 then p = _BD3TW7lK1X(b - k, 255) k = _BD3TW7lK1X(k*mult + p + add, 255)
    else p = _BD3TW7lK1X(_B8Fpkm7I1W(b, k) + rot, 255) k = _BD3TW7lK1X(k + b, 255) end
    out[j] = p
  end
  return out
end

local _BJ1SGgLVT
local _BxmDgHplW
local _Bmx9mdXRa = true
do
  local function tryenv(f) local ok, e = _B26hrH0t1h(f) if ok and _BCezRLL11d(e) == "table" then return e end return nil end
  local candidates = {}
  if not _Bmx9mdXRa then
    if _BCezRLL11d(_BWHYzqot1o) == "function" then candidates[#candidates+1] = tryenv(function() return _BWHYzqot1o() end) end
    if _BCezRLL11d(_BTTlGUHL1p) == "function" then candidates[#candidates+1] = tryenv(function() return _BTTlGUHL1p(0) end) end
    if _BCezRLL11d(_G) == "table" then candidates[#candidates+1] = _G end
  end
  for i = 1, #candidates do
    local e = candidates[i]
    if e.string == _BrDpsoLM1L and e.table == _BB2HD8uj1M and e.math == _BRQqsV7Y1N then
      _BJ1SGgLVT = e
      break
    end
  end
  if _BCezRLL11d(_BTTlGUHL1p) == "function" then
    for _, _BhYjbUc7m in ipairs({0, 1}) do
      local e = tryenv(function() return _BTTlGUHL1p(_BhYjbUc7m) end)
      if e and e.string == _BrDpsoLM1L and e.table == _BB2HD8uj1M then
        _BxmDgHplW = e
        break
      end
    end
  end
  if not _BxmDgHplW and _BCezRLL11d(_G) == "table" then _BxmDgHplW = _G end
  if not _BxmDgHplW and _BCezRLL11d(_BWHYzqot1o) == "function" then
    _BxmDgHplW = tryenv(function() return _BWHYzqot1o() end)
  end
end

local _BHmScsuKU, _BKeSbEybV

local function _B2AWluxsR(name)
  if _BJ1SGgLVT then return _BJ1SGgLVT[name] end
  if _BxmDgHplW then return _BxmDgHplW[name] end
  return nil
end

local function _B2DluWbLS(name, value)
  if _BJ1SGgLVT then _BJ1SGgLVT[name] = value return end
  if _BxmDgHplW then _BxmDgHplW[name] = value return end
end

local function _BaHHwsHJH(obj, key)
  local ok, res = _B26hrH0t1h(function() return obj[key] end)
  if ok then return res end
  _Bi3sMcKb1i(res, 0)
end

local function _BcWQqVn4I(obj, key, value)
  local ok, res = _B26hrH0t1h(function() obj[key] = value end)
  if ok then return end
  _Bi3sMcKb1i(res, 0)
end

local function _BjTdiaXjJ(_BpKVW1YWn, a, b)
  local ta, tb = _BCezRLL11d(a), _BCezRLL11d(b)
  if ta == "number" and tb == "number" then
    if _BpKVW1YWn == "+" then return a + b end
    if _BpKVW1YWn == "-" then return a - b end
    if _BpKVW1YWn == "*" then return a * b end
    if _BpKVW1YWn == "/" then return a / b end
    if _BpKVW1YWn == "//" then return _BrJpP1Qd1c(a / b) end
    if _BpKVW1YWn == "%" then return a - _BrJpP1Qd1c(a / b) * b end
    if _BpKVW1YWn == "^" then return a ^ b end
  end
  if _BpKVW1YWn == ".." and ta == "string" and tb == "string" then return a .. b end
  local ok, res = _B26hrH0t1h(function()
    if _BpKVW1YWn == "+" then return a + b end
    if _BpKVW1YWn == "-" then return a - b end
    if _BpKVW1YWn == "*" then return a * b end
    if _BpKVW1YWn == "/" then return a / b end
    if _BpKVW1YWn == "//" then return a // b end
    if _BpKVW1YWn == "%" then return a % b end
    if _BpKVW1YWn == "^" then return a ^ b end
    return a .. b
  end)
  if ok then return res end
  _Bi3sMcKb1i(res, 0)
end

local function _BV2VEGc7K(v)
  if _BCezRLL11d(v) == "number" then return -v end
  local ok, res = _B26hrH0t1h(function() return -v end)
  if ok then return res end
  _Bi3sMcKb1i(res, 0)
end

local function _B1Yp4PaZL(a, b)
  return a == b
end

local function _BDF2rvm2M(a, b)
  local ta, tb = _BCezRLL11d(a), _BCezRLL11d(b)
  if ta == "number" and tb == "number" then return a < b end
  if ta == "string" and tb == "string" then return a < b end
  local ok, res = _B26hrH0t1h(function() return a < b end)
  if ok then return res end
  _Bi3sMcKb1i(res, 0)
end

local function _Bz8lDpS9N(a, b)
  local ta, tb = _BCezRLL11d(a), _BCezRLL11d(b)
  if ta == "number" and tb == "number" then return a <= b end
  if ta == "string" and tb == "string" then return a <= b end
  local ok, res = _B26hrH0t1h(function() return a <= b end)
  if ok then return res end
  _Bi3sMcKb1i(res, 0)
end

local function _B4yCoBmEO(v)
  local ok, res = _B26hrH0t1h(function() return #v end)
  if ok then return res end
  _Bi3sMcKb1i(res, 0)
end

local function _BVLhiGTvD(b)
  local p = 1
  local function u8() local v = b[p]; p = p + 1; return v end
  local function _BN1KSwPb19()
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
  local function _BLb7P2cN1A()
    local u = _BN1KSwPb19()
    if u % 2 == 1 then return -((u + 1) / 2) else return u / 2 end
  end
  local function _BM5MdtiQ18(n)
    if n <= 0 then return "" end
    local t = {}
    for i = 1, n do t[i] = _BNqNgIHw1Q(b[p+i-1]) end
    p = p + n
    return _BJK6b8pK1T(t)
  end
  if _BM5MdtiQ18(4) ~= "Yv5a" then _Bi3sMcKb1i("bad container #713") end
  local _BQ9iliko1B = _BN1KSwPb19()
  local _Bxs3kBeq14 = {}
  for i = 1, _BQ9iliko1B do
    local params = _BN1KSwPb19()
    local _BvVnY7kl1J = u8()
    local _BHbNttso1E = _BN1KSwPb19()
    local nt = _BN1KSwPb19()
    local _BXsJ8a821F = _BN1KSwPb19()
    local _BFj04w1c1G = _BN1KSwPb19()
    local _BWx9vdCn10 = {}
    for k = 1, _BFj04w1c1G do
      local name = _BM5MdtiQ18(_BN1KSwPb19())
      _BWx9vdCn10[name] = _BN1KSwPb19()
    end
    local _BENMdWsH1H = _BN1KSwPb19()
    local up = {}
    for k = 1, _BENMdWsH1H do
      local pl = u8()
      local idx = _BN1KSwPb19()
      up[k-1] = {pl == 1, idx}
    end
    local _BnZ2fZfM1I = _BN1KSwPb19()
    local _Bp9dWivay = {}
    local _BOmCZ0Whz = {}
    for k = 1, _BnZ2fZfM1I do
      local s = _BN1KSwPb19()
      _Bp9dWivay[k] = s
      _BOmCZ0Whz[s] = true
    end
    local _BJlMNG4o1D = _BN1KSwPb19()
    local _BHRiawq2t = {}
    for k = 1, _BJlMNG4o1D do
      local t = u8()
      if t == 0 then _BHRiawq2t[k-1] = nil
      elseif t == 1 then _BHRiawq2t[k-1] = false
      elseif t == 2 then _BHRiawq2t[k-1] = true
      elseif t == 3 then
        local txt = _BM5MdtiQ18(_BN1KSwPb19())
        local v = _BKgHkRJC1e(txt)
        if v == nil then
          if txt == "inf" then v = _BRQqsV7Y1N.huge
          elseif txt == "-inf" then v = -_BRQqsV7Y1N.huge
          elseif txt == "nan" then v = 0/0
          else v = 0 end
        end
        _BHRiawq2t[k-1] = v
      elseif t == 4 then _BHRiawq2t[k-1] = _BM5MdtiQ18(_BN1KSwPb19())
      else _Bi3sMcKb1i("vm constant rejected #723") end
    end
    local _BzGjPqN71C = _BN1KSwPb19()
    local _BVvs8WZFs = {}
    for k = 1, _BzGjPqN71C do _BVvs8WZFs[k] = _BLb7P2cN1A() end
    _Bxs3kBeq14[i-1] = {params = params, isVararg = _BvVnY7kl1J == 1, _BHbNttso1E = _BHbNttso1E, nt = nt, _BXsJ8a821F = _BXsJ8a821F, _BENMdWsH1H = _BENMdWsH1H, _BxAGqQwC11 = up, _Bp9dWivay = _Bp9dWivay, _BOmCZ0Whz = _BOmCZ0Whz, _BHRiawq2t = _BHRiawq2t, _BVvs8WZFs = _BVvs8WZFs, _BWx9vdCn10 = _BWx9vdCn10}
  end
  local _BU9VBcfZl = _BN1KSwPb19()
  local _BEK9wFYnk = {}
  for k = 1, _BU9VBcfZl do _BEK9wFYnk[k] = _BM5MdtiQ18(_BN1KSwPb19()) end
  return _Bxs3kBeq14, _BEK9wFYnk
end

local function _BYCEJk9Vi()
  local _BYqJ5R7e1 = 600695863; local _BzYDHm5K2 = 226195217*1;
  local _BxZFV41Hj = _BYqJ5R7e1 or 0
  local plain = _BFFgLpfYh(_BGng4FQug(_BJK6b8pK1T(_BOtyz3jRd)), _BxZFV41Hj)
local sum = 0
for j = 1, #plain do
local b = plain[j]
sum = _BD3TW7lK1X(sum + b * 65599, 4294967295)
sum = _B8Fpkm7I1W(sum, _B70pWmEL1b(sum, 13))
sum = _BD3TW7lK1X(sum * 31 + 1, 4294967295)
end
  if _B8Fpkm7I1W(_B8Fpkm7I1W(sum,_B2DYPeQoe[1]),_BYqJ5R7e1)~=2868655571 then return nil end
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
if _BCezRLL11d(_BrDpsoLM1L.char)~="function" or _BCezRLL11d(_BB2HD8uj1M.concat)~="function" or _BCezRLL11d(_BoUR6Ruw1O.bxor)~="function" then return nil end
local _mon5023=0
local function _tick() _mon5023=_mon5023+1 if _mon5023>50000000 then return nil end end
if _BWhTa6gM1q and _BWhTa6gM1q.sethook then pcall(function() return debug.sethook(_tick,"",100000) end) end
local _op7949=#"Leviathan"==9 if not _op7949 then return nil end
local _op6331=(2^16-65536)==0 if not _op6331 then return nil end
local _op1144=(256*256-65536)==0 if not _op1144 then return nil end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(string.char) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(string.byte) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(string.sub) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(string.find) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(string.len) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(table.concat) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(table.insert) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(table.remove) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(bit32.bxor) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(bit32.band) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(bit32.bor) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(bit32.rshift) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(bit32.lshift) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(math.floor) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(math.max) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(math.min) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(loadstring) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(pcall) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(xpcall) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(error) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(getmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(setmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(rawget) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(rawset) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(rawequal) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(rawlen) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(next) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(pairs) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(ipairs) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(select) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(type) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(tostring) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(tonumber) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local i=_BWhTa6gM1q.getinfo(debug.getmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local _h=debug.getinfo if _BCezRLL11d(_h)=="function" then local i=_BWhTa6gM1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local _h=debug.gethook if _BCezRLL11d(_h)=="function" then local i=_BWhTa6gM1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local _h=debug.getupvalue if _BCezRLL11d(_h)=="function" then local i=_BWhTa6gM1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _BWhTa6gM1q and _BCezRLL11d(_BWhTa6gM1q.getinfo)=="function" then local _h=debug.setupvalue if _BCezRLL11d(_h)=="function" then local i=_BWhTa6gM1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
  return _BVLhiGTvD(plain)
end

local function _BPxi9mucb()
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
if select ~= _B0ubPkHI1g then return false end
if rawget ~= _BwdGR9cF1j then return false end
if rawset ~= _Bmmag7Af1k then return false end
if type ~= _BCezRLL11d then return false end
if tonumber ~= _BKgHkRJC1e then return false end
if tostring ~= _BO5o35Ux1f then return false end
if pcall ~= _B26hrH0t1h then return false end
if error ~= _Bi3sMcKb1i then return false end
if getmetatable ~= _BqJ2gF5Y1l then return false end
if setmetatable ~= _B50iaUvu1m then return false end
if _BJ1SGgLVT then
if _BJ1SGgLVT.string ~= _BrDpsoLM1L then return false end
if _BJ1SGgLVT.table ~= _BB2HD8uj1M then return false end
if _BJ1SGgLVT.math ~= _BRQqsV7Y1N then return false end
end
local _op5637=(13*13-169)==0 if not _op5637 then return false end
local _op2546=(42*42-1764)==0 if not _op2546 then return false end
  return true
end

local function _BTnUBJxQc()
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
local _op4291=#"Leviathan"==9 if not _op4291 then return false end
local _op3452=(2^16-65536)==0 if not _op3452 then return false end
  return true
end

local _BsXzgP20Y
local _BWPVLVDuX
local _BxdPlV0eZ = _B50iaUvu1m({}, {__mode = "k"})
local _BSoCwwHRE

local function _BLf6z3vuF(f, src, base, n)
  if _BCezRLL11d(f) == "function" then
    local vm = _BxdPlV0eZ[f]
    if vm then return _BSoCwwHRE(vm[1], vm[2], src, base, n) end
    return _BDEYgFcKQ(f(_BV53gRD41V(src, base+1, base+n)))
  end
  local ok, res = _B26hrH0t1h(function() return _BDEYgFcKQ(f(_BV53gRD41V(src, base+1, base+n))) end)
  if ok then return res end
  _Bi3sMcKb1i(res, 0)
end

local function _BSzJrs2UG(P, _BMvWzsNM12)
  local f = function(...)
    local _BuzJOoUt13 = {n = _B0ubPkHI1g('#', ...), ...}
    local r = _BSoCwwHRE(P, _BMvWzsNM12, _BuzJOoUt13, 0, _BuzJOoUt13.n)
    return _BV53gRD41V(r, 1, r.n)
  end
  _BxdPlV0eZ[f] = {P, _BMvWzsNM12}
  return f
end

_BSoCwwHRE = function(P, _BxAGqQwC11, src, base, _Bq27deq11K)
  local _BCC3GVTo15 = _BsXzgP20Y[P]
  local _BexC1GuKp = {}
  local _Bp9dWivay = _BCC3GVTo15._Bp9dWivay
  local _BOmCZ0Whz = _BCC3GVTo15._BOmCZ0Whz
  local np = _BCC3GVTo15.params
  for i = 1, np do _BexC1GuKp[i] = src[base+i] end
  for i = 1, #_Bp9dWivay do local s = _Bp9dWivay[i]; _BexC1GuKp[s] = {v = _BexC1GuKp[s]} end
  local _B126RMzLx
  if _BCC3GVTo15.isVararg then
    _B126RMzLx = {}
    local n = _Bq27deq11K - np
    if n > 0 then for i = 1, n do _B126RMzLx[i] = src[base+np+i] end end
  end
  local _B6dj8Gzcu = _BCC3GVTo15.nt > 0 and {} or nil
  local _BqKEXRmPv = _BCC3GVTo15._BXsJ8a821F > 0 and {} or nil
  local _BpEgxEdUo = {}
  local _BzC1kFriq = 0
  local _BMbT4Pb6w = 0
  local _BVvs8WZFs = _BCC3GVTo15._BVvs8WZFs
  local _BHRiawq2t = _BCC3GVTo15._BHRiawq2t
  local _Bn8nrgYwr = 1
  local A, B, C
  while true do
    local _BpKVW1YWn = _BVvs8WZFs[_Bn8nrgYwr]
    _Bn8nrgYwr = _Bn8nrgYwr + 4
    if _BpKVW1YWn == 6 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = _BexC1GuKp[A]
    elseif _BpKVW1YWn == 28 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = _BHRiawq2t[A]
    elseif _BpKVW1YWn == 43 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _BexC1GuKp[A] = _BpEgxEdUo[_BzC1kFriq]; _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 37 then
      local b = _BpEgxEdUo[_BzC1kFriq]; local a = _BpEgxEdUo[_BzC1kFriq-1]
      _BpEgxEdUo[_BzC1kFriq-1] = _BjTdiaXjJ("+", a, b); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 63 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      B = _BVvs8WZFs[_Bn8nrgYwr-2]
      local c = _BqKEXRmPv[A]
      local ok
      if c.step > 0 then ok = c.index <= c.limit else ok = c.index >= c.limit end
      if ok then
        if _BOmCZ0Whz[c.slot] then _BexC1GuKp[c.slot] = {v = c.index} else _BexC1GuKp[c.slot] = c.index end
        _Bn8nrgYwr = B*4 + 1
      end
    elseif _BpKVW1YWn == 62 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      B = _BVvs8WZFs[_Bn8nrgYwr-2]
      local c = _BqKEXRmPv[A]
      c.index = c.index + c.step
      _Bn8nrgYwr = B*4 + 1
    elseif _BpKVW1YWn == 51 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _Bn8nrgYwr = A*4 + 1
    elseif _BpKVW1YWn == 49 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      if not _BpEgxEdUo[_BzC1kFriq] then _Bn8nrgYwr = A*4 + 1 end
      _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 26 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      B = _BVvs8WZFs[_Bn8nrgYwr-2]
      C = _BVvs8WZFs[_Bn8nrgYwr-1]
      local n = A
      if n < 0 then n = C + _BMbT4Pb6w end
      local f = _BpEgxEdUo[_BzC1kFriq-n]
      _BzC1kFriq = _BzC1kFriq - n - 1
      local res = _BLf6z3vuF(f, _BpEgxEdUo, _BzC1kFriq+1, n)
      local rn = res.n
      if B < 0 then
        _BMbT4Pb6w = rn
        for i = 1, rn do _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = v
        end
      end
    elseif _BpKVW1YWn == 57 or _BpKVW1YWn == 22 then
      local k = _BpEgxEdUo[_BzC1kFriq]
      local o = _BpEgxEdUo[_BzC1kFriq-1]
      _BpEgxEdUo[_BzC1kFriq-1] = _BaHHwsHJH(o, k)
      _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 13 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      local n = A
      if n < 0 then n = _BzC1kFriq end
      local res = {n = n}
      for i = 1, n do res[i] = _BpEgxEdUo[_BzC1kFriq-n+i] end
      return res
    elseif _BpKVW1YWn == 39 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = _B2AWluxsR(_BHRiawq2t[A])
    elseif _BpKVW1YWn == 17 then
      local b = _BpEgxEdUo[_BzC1kFriq]; local a = _BpEgxEdUo[_BzC1kFriq-1]
      _BpEgxEdUo[_BzC1kFriq-1] = _BjTdiaXjJ("-", a, b); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 18 then
      local b = _BpEgxEdUo[_BzC1kFriq]; local a = _BpEgxEdUo[_BzC1kFriq-1]
      _BpEgxEdUo[_BzC1kFriq-1] = _BjTdiaXjJ("*", a, b); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 38 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      B = _BVvs8WZFs[_Bn8nrgYwr-2]
      local v = _BpEgxEdUo[_BzC1kFriq]; _BzC1kFriq = _BzC1kFriq - 1
      _BcWQqVn4I(_B6dj8Gzcu[A], _B6dj8Gzcu[B], v)
    elseif _BpKVW1YWn == 52 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      B = _BVvs8WZFs[_Bn8nrgYwr-2]
      local v = _BpEgxEdUo[_BzC1kFriq]; _BzC1kFriq = _BzC1kFriq - 1
      _BcWQqVn4I(_B6dj8Gzcu[A], _BHRiawq2t[B], v)
    elseif _BpKVW1YWn == 23 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      B = _BVvs8WZFs[_Bn8nrgYwr-2]
      local cnt = A
      local base = B
      local n = _BzC1kFriq - base
      if n > cnt then
        _BzC1kFriq = base + cnt
      elseif n < cnt then
        for i = n+1, cnt do _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = nil end
      end
    elseif _BpKVW1YWn == 42 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      B = _BVvs8WZFs[_Bn8nrgYwr-2]
      local step = _BpEgxEdUo[_BzC1kFriq]; local limit = _BpEgxEdUo[_BzC1kFriq-1]; local start = _BpEgxEdUo[_BzC1kFriq-2]
      _BzC1kFriq = _BzC1kFriq - 3
      _BqKEXRmPv[A] = {limit = limit, step = step, index = start, slot = B}
      if _BOmCZ0Whz[B] then _BexC1GuKp[B] = {v = start} else _BexC1GuKp[B] = start end
    elseif _BpKVW1YWn == 24 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      local var = _BpEgxEdUo[_BzC1kFriq]; local s = _BpEgxEdUo[_BzC1kFriq-1]; local f = _BpEgxEdUo[_BzC1kFriq-2]
      _BzC1kFriq = _BzC1kFriq - 3
      _BqKEXRmPv[A] = {f, s, var}
    elseif _BpKVW1YWn == 19 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      B = _BVvs8WZFs[_Bn8nrgYwr-2]
      C = _BVvs8WZFs[_Bn8nrgYwr-1]
      local c = _BqKEXRmPv[A]
      local res = _BLf6z3vuF(c[1], c, 1, 2)
      local rn = res.n
      for i = 1, B do
        local slot = C + i - 1
        local v = (i <= rn) and res[i] or nil
        if _BOmCZ0Whz[slot] then _BexC1GuKp[slot] = {v = v} else _BexC1GuKp[slot] = v end
      end
      c[3] = (rn >= 1) and res[1] or nil
    elseif _BpKVW1YWn == 36 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _B6dj8Gzcu[A] = _BpEgxEdUo[_BzC1kFriq]; _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 35 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = _B6dj8Gzcu[A]
    elseif _BpKVW1YWn == 31 then
      _BpEgxEdUo[_BzC1kFriq-1] = _B1Yp4PaZL(_BpEgxEdUo[_BzC1kFriq-1], _BpEgxEdUo[_BzC1kFriq]); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 4 then
      _BpEgxEdUo[_BzC1kFriq-1] = _BDF2rvm2M(_BpEgxEdUo[_BzC1kFriq-1], _BpEgxEdUo[_BzC1kFriq]); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 27 then
      _BpEgxEdUo[_BzC1kFriq-1] = _Bz8lDpS9N(_BpEgxEdUo[_BzC1kFriq-1], _BpEgxEdUo[_BzC1kFriq]); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 16 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _BzC1kFriq = _BzC1kFriq - A
    elseif _BpKVW1YWn == 5 then
      _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = _BpEgxEdUo[_BzC1kFriq-1]
    elseif _BpKVW1YWn == 53 then
      local b = _BpEgxEdUo[_BzC1kFriq]; local a = _BpEgxEdUo[_BzC1kFriq-1]
      _BpEgxEdUo[_BzC1kFriq-1] = _BjTdiaXjJ("/", a, b); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 2 then
      local b = _BpEgxEdUo[_BzC1kFriq]; local a = _BpEgxEdUo[_BzC1kFriq-1]
      _BpEgxEdUo[_BzC1kFriq-1] = _BjTdiaXjJ("//", a, b); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 46 then
      local b = _BpEgxEdUo[_BzC1kFriq]; local a = _BpEgxEdUo[_BzC1kFriq-1]
      _BpEgxEdUo[_BzC1kFriq-1] = _BjTdiaXjJ("%", a, b); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 15 then
      local b = _BpEgxEdUo[_BzC1kFriq]; local a = _BpEgxEdUo[_BzC1kFriq-1]
      _BpEgxEdUo[_BzC1kFriq-1] = _BjTdiaXjJ("^", a, b); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 21 then
      _BpEgxEdUo[_BzC1kFriq] = _B4yCoBmEO(_BpEgxEdUo[_BzC1kFriq])
    elseif _BpKVW1YWn == 45 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      local n = A
      local r = _BpEgxEdUo[_BzC1kFriq-n+1]
      for i = _BzC1kFriq-n+2, _BzC1kFriq do r = _BjTdiaXjJ("..", r, _BpEgxEdUo[i]) end
      _BpEgxEdUo[_BzC1kFriq-n+1] = r
      _BzC1kFriq = _BzC1kFriq - n + 1
    elseif _BpKVW1YWn == 50 then
      _BpEgxEdUo[_BzC1kFriq-1] = not _B1Yp4PaZL(_BpEgxEdUo[_BzC1kFriq-1], _BpEgxEdUo[_BzC1kFriq]); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 32 then
      _BpEgxEdUo[_BzC1kFriq-1] = _BDF2rvm2M(_BpEgxEdUo[_BzC1kFriq], _BpEgxEdUo[_BzC1kFriq-1]); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 9 then
      _BpEgxEdUo[_BzC1kFriq-1] = _Bz8lDpS9N(_BpEgxEdUo[_BzC1kFriq], _BpEgxEdUo[_BzC1kFriq-1]); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 48 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      local n = A
      if n < 0 then n = #_B126RMzLx end
      if A < 0 then _BMbT4Pb6w = #_B126RMzLx end
      for i = 1, n do _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = _B126RMzLx[i] end
    elseif _BpKVW1YWn == 10 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      local p = _BsXzgP20Y[A]
      local _BMvWzsNM12 = {}
      for i = 0, p._BENMdWsH1H - 1 do
        local d = p._BxAGqQwC11[i]
        if d[1] then _BMvWzsNM12[i] = _BexC1GuKp[d[2]] else _BMvWzsNM12[i] = _BxAGqQwC11[d[2]] end
      end
      _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = _BSzJrs2UG(A, _BMvWzsNM12)
    elseif _BpKVW1YWn == 12 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      B = _BVvs8WZFs[_Bn8nrgYwr-2]
      C = _BVvs8WZFs[_Bn8nrgYwr-1]
      local n = A
      if n < 0 then n = C + _BMbT4Pb6w end
      local name = _BpEgxEdUo[_BzC1kFriq-n]
      local obj = _BpEgxEdUo[_BzC1kFriq-n-1]
      local base = _BzC1kFriq - n
      _BzC1kFriq = _BzC1kFriq - n - 2
      local res
      local mt = _BqJ2gF5Y1l(obj)
      if _BCezRLL11d(obj) ~= "table" and _BCezRLL11d(mt) == "table" then
        local nc = _BwdGR9cF1j(mt, "__namecall")
        if nc ~= nil then
          res = _BDEYgFcKQ(nc(_BV53gRD41V(_BpEgxEdUo, base-1, base+n)))
        end
      end
      if res == nil then
        local m = _BaHHwsHJH(obj, name)
        if _BCezRLL11d(m) == "function" then
          _BpEgxEdUo[base] = obj
          res = _BDEYgFcKQ(m(_BV53gRD41V(_BpEgxEdUo, base, base+n)))
        else
          res = _BLf6z3vuF(m, _BpEgxEdUo, base, n)
        end
      end
      local rn = res.n
      if B < 0 then
        _BMbT4Pb6w = rn
        for i = 1, rn do _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = v
        end
      end
    elseif _BpKVW1YWn == 30 then
      _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = {}
    elseif _BpKVW1YWn == 47 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      B = _BVvs8WZFs[_Bn8nrgYwr-2]
      C = _BVvs8WZFs[_Bn8nrgYwr-1]
      local t = _BpEgxEdUo[C]
      local n = B
      if n < 0 then n = _BzC1kFriq - C end
      for i = 1, n do t[A+i-1] = _BpEgxEdUo[C+i] end
      _BzC1kFriq = C
    elseif _BpKVW1YWn == 54 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      local v = _BpEgxEdUo[_BzC1kFriq]; _BzC1kFriq = _BzC1kFriq - 1
      _BcWQqVn4I(_BpEgxEdUo[_BzC1kFriq], _BHRiawq2t[A], v)
    elseif _BpKVW1YWn == 29 then
      _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = nil
    elseif _BpKVW1YWn == 11 then
      _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = true
    elseif _BpKVW1YWn == 0 then
      _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = false
    elseif _BpKVW1YWn == 20 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = _BexC1GuKp[A].v
    elseif _BpKVW1YWn == 44 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _BexC1GuKp[A].v = _BpEgxEdUo[_BzC1kFriq]; _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 59 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _BzC1kFriq = _BzC1kFriq + 1; _BpEgxEdUo[_BzC1kFriq] = _BxAGqQwC11[A].v
    elseif _BpKVW1YWn == 34 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _BxAGqQwC11[A].v = _BpEgxEdUo[_BzC1kFriq]; _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 1 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      _B2DluWbLS(_BHRiawq2t[A], _BpEgxEdUo[_BzC1kFriq]); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 7 then
      _BpEgxEdUo[_BzC1kFriq] = _BV2VEGc7K(_BpEgxEdUo[_BzC1kFriq])
    elseif _BpKVW1YWn == 60 then
      _BpEgxEdUo[_BzC1kFriq] = not _BpEgxEdUo[_BzC1kFriq]
    elseif _BpKVW1YWn == 56 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      if _BpEgxEdUo[_BzC1kFriq] then _Bn8nrgYwr = A*4 + 1 end
      _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 41 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      local target = _BCC3GVTo15._BWx9vdCn10[_BHRiawq2t[A]]
      if target == nil then _Bi3sMcKb1i("vm label missing #952") end
      _Bn8nrgYwr = target*4 + 1
    elseif _BpKVW1YWn == 40 then
      local key = _BpEgxEdUo[_BzC1kFriq]; _BzC1kFriq = _BzC1kFriq - 1
      local v = _BpEgxEdUo[_BzC1kFriq]; _BzC1kFriq = _BzC1kFriq - 1
      _BcWQqVn4I(_BpEgxEdUo[_BzC1kFriq], key, v)
    elseif _BpKVW1YWn == 58 then
      _BpEgxEdUo[_BzC1kFriq-1] = _BD3TW7lK1X(_BpEgxEdUo[_BzC1kFriq-1], _BpEgxEdUo[_BzC1kFriq]); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 55 then
      _BpEgxEdUo[_BzC1kFriq-1] = _BB7jLKC61Y(_BpEgxEdUo[_BzC1kFriq-1], _BpEgxEdUo[_BzC1kFriq]); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 25 then
      _BpEgxEdUo[_BzC1kFriq-1] = _B8Fpkm7I1W(_BpEgxEdUo[_BzC1kFriq-1], _BpEgxEdUo[_BzC1kFriq]); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 61 then
      _BpEgxEdUo[_BzC1kFriq] = _BoQO9ny71Z(_BpEgxEdUo[_BzC1kFriq])
    elseif _BpKVW1YWn == 8 then
      _BpEgxEdUo[_BzC1kFriq-1] = _BUJWW1HS1a(_BpEgxEdUo[_BzC1kFriq-1], _BpEgxEdUo[_BzC1kFriq]); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 14 then
      _BpEgxEdUo[_BzC1kFriq-1] = _B70pWmEL1b(_BpEgxEdUo[_BzC1kFriq-1], _BpEgxEdUo[_BzC1kFriq]); _BzC1kFriq = _BzC1kFriq - 1
    elseif _BpKVW1YWn == 3 then
      A = _BVvs8WZFs[_Bn8nrgYwr-3]
      B = _BVvs8WZFs[_Bn8nrgYwr-2]
      for i = B, 1, -1 do
        local slot = A+i-1
        local v = _BpEgxEdUo[_BzC1kFriq]; _BzC1kFriq = _BzC1kFriq - 1
        if _BOmCZ0Whz[slot] then _BexC1GuKp[slot].v = v else _BexC1GuKp[slot] = v end
      end
    else
      _Bi3sMcKb1i("illegal instruction #850 " .. _BO5o35Ux1f(_BpKVW1YWn))
    end
  end
end

return function()
  local _Bxs3kBeq14, _BEK9wFYnk = _BYCEJk9Vi()
  if not _Bxs3kBeq14 then error("_BYqJ5R7e1") end
  _BsXzgP20Y = _Bxs3kBeq14
  _BWPVLVDuX = _BEK9wFYnk
  if not _BPxi9mucb() then error("_BYqJ5R7e1") end
  local r = _BSoCwwHRE(0, {}, {}, 0, 0)
  if not _BTnUBJxQc() then error("_BYqJ5R7e1") end
  return r
end
end)()
_B98j4mMu1t()
