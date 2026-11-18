local _BrXDjwn71t=(function()
local _B9VBcfZhd = {
  "f5cH8xODd+K8DmOEAyQq0uXTaGJ8Tn6fvgpOG5xlWgohgTjCraFHbQoQybu0vvgJBYzDV7HbbK8Tz0Ryd7xJi0dFanOYB9Ufv7n/nOXJj7xBi0IguZVQMZYH6qTHMQpcDlX6lOOkBgDSiRI6ywtwpS33Ug/THksmojhORZ4wLa3WGOqKzTblybcRu0BGdg/OjwCPnqoIb6pckO1Miyw5lSr1rdg3kbJ320QJO95O0ziFEMouhu7PoRgOhC2MN/s5gxUkySJaUNe3DYFzlT4Sk01IZvV6R7wLDuw/Ad7WibEXtAL6Jg181eNtczfqFse1oHQWYxb4a0P7i0bH7xJBQdWEAP6//Kf9op34Bm6I7xW8epIBnTpIyxI7i0pByk6AIHCxIr6I7bQxtpOWENybNNO9gyfBDYyWzTy6JRyNkxGOl9EE0TfEZp3EANfOdN6HiRfJdbII7y3I79f6jYb6D01+lb3JdHI07xbbk6IXDNQi/TbxJE7ux0fxtyfNl9QN8yy6yxIjYkP0fPIIap34Ik66IbO6lxpEzTy6tm6I7xW+tpOXnTpInYI7ikEDPbpzCYEA70EaZxb43Y6AGNpOgepI7k1Wx0ytBPEAdTQ7ibIOnTp7ZxIWYxJUQxlWx0bxQkEAteGi/Tp77xbBb6Wx7epI7xOjepIHUyy6G6JDdYSi/TbxzUqYtpQisY6AIHCxIr6I7bQxtpOWd5umgpQ6ANyBykb60TpI7xO+dHQuDYI7M0CDdTJuY0Q+0R3BMeQ7ibGWSO4+3YI9gyfNl9QN8yy6yxIjYk6AmzF+3x6Wx0pHDmO9gHsuIepI7xOBNkyLtyTFdRTeyYv9gpO7ExbbbOBbb6OJBNyykIucB6BKqxRyY8meyzKUdNeniIs7iOXl/IK/IICz5rHjWh3DLL/sJxBvs9JNkbI8DmOuGb6OepQLMbf2cHQuY0pOs6IjYyH6IbbtbT8Tz0Ryd739PIZrFWFPrg/OjwB+bOrFCNXJj7xBib4xy87="
}
local _BYjbUc7pe = {97,0,167,247,64}
local _BKVW1YWpf = "bkNyBdteJlD3xY0TOS+fXh8wWvjCuVzq6PHp4rUFE5219mRKIGaQAcgo7ZLsiM/n"

local _BK6b8pKh1L = string
local _B14tF1sV1M = table
local _B53gRD481N = math
local _BFpkm7ID1O = bit32
local _B3TW7lKB1P = os
local _B7jLKC6o1Q = _BK6b8pKh1L.char
local _BQO9ny7U1R = _BK6b8pKh1L.byte
local _BJWW1HS71S = _BK6b8pKh1L.sub
local _B0pWmELr1T = _B14tF1sV1M.concat
local _BJpP1QdC1U = _B14tF1sV1M.unpack
local _BezRLL1K1V = _BJpP1QdC1U or unpack
local _BgHkRJCO1W = _BFpkm7ID1O.bxor
local _B5o35Ux01X = _BFpkm7ID1O.band
local _BubPkHI21Y = _BFpkm7ID1O.bor
local _B6hrH0ti1Z = _BFpkm7ID1O.bnot
local _B3sMcKbw1a = _BFpkm7ID1O.lshift
local _BdGR9cFm1b = _BFpkm7ID1O.rshift
local _Bmag7Afq1c = _B53gRD481N.floor
local C_MAX = _B53gRD481N.max
local C_MIN = _B53gRD481N.min
local _BJ2gF5Y51d = type
local _B0iaUvuD1e = tonumber
local _BMz6zGRW1f = tostring
local _BHYzqotT1g = select
local _BTlGUHLW1h = pcall
local _BhTa6gMN1i = error
local _Bs26rIxr1j = rawget
local _BeYPyh391k = rawset
local _BQrQzZi61l = getmetatable
local _B98j4mMu1m = setmetatable
local _Bd4yPQoE1n = print
local _BqaexRwN1o = getgenv
local _BwcVIw7C1p = getfenv
local _BSI633uJ1q = debug
local _Bq1Xl0Rf1r = _B3TW7lKB1P.clock
local _BuMiGifO1s = _B3TW7lKB1P.time

local function _BXzgP20xQ(...) return {n = _BHYzqotT1g('#', ...), ...} end

local function _BEgxEdUeg(s)
  local _BsJ8a82F17 = {}
  for i = 0, 63 do _BsJ8a82F17[_BQO9ny7U1R(_BKVW1YWpf, i+1)] = i end
  local o = {}
  local n = 0
  local i = 1
  local t = s:gsub("=+$", "")
  local len = #t
  while i + 3 <= len do
    local a = _BsJ8a82F17[_BQO9ny7U1R(t,i)] local b = _BsJ8a82F17[_BQO9ny7U1R(t,i+1)] local c = _BsJ8a82F17[_BQO9ny7U1R(t,i+2)] local d = _BsJ8a82F17[_BQO9ny7U1R(t,i+3)]
    local v = a*262144 + b*4096 + c*64 + d
    o[n+1] = _Bmag7Afq1c(v/65536)%256 o[n+2] = _Bmag7Afq1c(v/256)%256 o[n+3] = v%256
    n = n + 3 i = i + 4
  end
  local rem = len - i + 1
  if rem == 3 then
    local a = _BsJ8a82F17[_BQO9ny7U1R(t,i)] local b = _BsJ8a82F17[_BQO9ny7U1R(t,i+1)] local c = _BsJ8a82F17[_BQO9ny7U1R(t,i+2)]
    local v = a*4096 + b*64 + c
    o[n+1] = _Bmag7Afq1c(v/1024)%256 o[n+2] = _Bmag7Afq1c(v/4)%256 n = n + 2
  elseif rem == 2 then
    local a = _BsJ8a82F17[_BQO9ny7U1R(t,i)] local b = _BsJ8a82F17[_BQO9ny7U1R(t,i+1)]
    local v = a*64 + b
    o[n+1] = _Bmag7Afq1c(v/16)%256 n = n + 1
  end
  return o
end

local function _BxC1GuKzh(_Bj04w1cE18, anchor)
  local effectiveSecret = _BYjbUc7pe[1]
  local secret = effectiveSecret
  local variant = _BYjbUc7pe[2]
  local k1 = (secret % 3) + 1
  local k2 = (secret % 3) + 2
  local eff
  if variant == k1 then eff = 0
  elseif variant == k2 then eff = 1
  else eff = 2 end
  local add = _BYjbUc7pe[4]
  local mult = _BYjbUc7pe[3]
  local rot = _BYjbUc7pe[5]
  local out = {}
  local k = effectiveSecret
  for j = 1, #_Bj04w1cE18 do
    local b = _Bj04w1cE18[j]
    local p
    if eff == 0 then p = _BgHkRJCO1W(b, k) k = _B5o35Ux01X(k*mult + b + add, 255)
    elseif eff == 1 then p = _B5o35Ux01X(b - k, 255) k = _B5o35Ux01X(k*mult + p + add, 255)
    else p = _B5o35Ux01X(_BgHkRJCO1W(b, k) + rot, 255) k = _B5o35Ux01X(k + b, 255) end
    out[j] = p
  end
  return out
end

local _Bxi9mucTT
local _BDYPeQoLW
local _BCEJk9Vxa = true
do
  local function tryenv(f) local ok, e = _BTlGUHLW1h(f) if ok and _BJ2gF5Y51d(e) == "table" then return e end return nil end
  local candidates = {}
  if not _BCEJk9Vxa then
    if _BJ2gF5Y51d(_BqaexRwN1o) == "function" then candidates[#candidates+1] = tryenv(function() return _BqaexRwN1o() end) end
    if _BJ2gF5Y51d(_BwcVIw7C1p) == "function" then candidates[#candidates+1] = tryenv(function() return _BwcVIw7C1p(0) end) end
    if _BJ2gF5Y51d(_G) == "table" then candidates[#candidates+1] = _G end
  end
  for i = 1, #candidates do
    local e = candidates[i]
    if e.string == _BK6b8pKh1L and e.table == _B14tF1sV1M and e.math == _B53gRD481N then
      _Bxi9mucTT = e
      break
    end
  end
  if _BJ2gF5Y51d(_BwcVIw7C1p) == "function" then
    for _, _Bdj8Gzcqm in ipairs({0, 1}) do
      local e = tryenv(function() return _BwcVIw7C1p(_Bdj8Gzcqm) end)
      if e and e.string == _BK6b8pKh1L and e.table == _B14tF1sV1M then
        _BDYPeQoLW = e
        break
      end
    end
  end
  if not _BDYPeQoLW and _BJ2gF5Y51d(_G) == "table" then _BDYPeQoLW = _G end
  if not _BDYPeQoLW and _BJ2gF5Y51d(_BqaexRwN1o) == "function" then
    _BDYPeQoLW = tryenv(function() return _BqaexRwN1o() end)
  end
end

local _BnUBJxQOU, _Btyz3jR2V

local function _BdPlV0emR(name)
  if _Bxi9mucTT then return _Bxi9mucTT[name] end
  if _BDYPeQoLW then return _BDYPeQoLW[name] end
  return nil
end

local function _Bx9mdXRPS(name, value)
  if _Bxi9mucTT then _Bxi9mucTT[name] = value return end
  if _BDYPeQoLW then _BDYPeQoLW[name] = value return end
end

local function _Ba3Qck5DH(obj, key)
  local ok, res = _BTlGUHLW1h(function() return obj[key] end)
  if ok then return res end
  _BhTa6gMN1i(res, 0)
end

local function _BEYgFcK2I(obj, key, value)
  local ok, res = _BTlGUHLW1h(function() obj[key] = value end)
  if ok then return end
  _BhTa6gMN1i(res, 0)
end

local function _BAWluxs2J(_BKEXRmPMn, a, b)
  local ta, tb = _BJ2gF5Y51d(a), _BJ2gF5Y51d(b)
  if ta == "number" and tb == "number" then
    if _BKEXRmPMn == "+" then return a + b end
    if _BKEXRmPMn == "-" then return a - b end
    if _BKEXRmPMn == "*" then return a * b end
    if _BKEXRmPMn == "/" then return a / b end
    if _BKEXRmPMn == "//" then return _Bmag7Afq1c(a / b) end
    if _BKEXRmPMn == "%" then return a - _Bmag7Afq1c(a / b) * b end
    if _BKEXRmPMn == "^" then return a ^ b end
  end
  if _BKEXRmPMn == ".." and ta == "string" and tb == "string" then return a .. b end
  local ok, res = _BTlGUHLW1h(function()
    if _BKEXRmPMn == "+" then return a + b end
    if _BKEXRmPMn == "-" then return a - b end
    if _BKEXRmPMn == "*" then return a * b end
    if _BKEXRmPMn == "/" then return a / b end
    if _BKEXRmPMn == "//" then return a // b end
    if _BKEXRmPMn == "%" then return a % b end
    if _BKEXRmPMn == "^" then return a ^ b end
    return a .. b
  end)
  if ok then return res end
  _BhTa6gMN1i(res, 0)
end

local function _BDluWbLJK(v)
  if _BJ2gF5Y51d(v) == "number" then return -v end
  local ok, res = _BTlGUHLW1h(function() return -v end)
  if ok then return res end
  _BhTa6gMN1i(res, 0)
end

local function _B1SGgLVHL(a, b)
  return a == b
end

local function _BmScsuKKM(a, b)
  local ta, tb = _BJ2gF5Y51d(a), _BJ2gF5Y51d(b)
  if ta == "number" and tb == "number" then return a < b end
  if ta == "string" and tb == "string" then return a < b end
  local ok, res = _BTlGUHLW1h(function() return a < b end)
  if ok then return res end
  _BhTa6gMN1i(res, 0)
end

local function _BeSbEybxN(a, b)
  local ta, tb = _BJ2gF5Y51d(a), _BJ2gF5Y51d(b)
  if ta == "number" and tb == "number" then return a <= b end
  if ta == "string" and tb == "string" then return a <= b end
  local ok, res = _BTlGUHLW1h(function() return a <= b end)
  if ok then return res end
  _BhTa6gMN1i(res, 0)
end

local function _BmDgHplWO(v)
  local ok, res = _BTlGUHLW1h(function() return #v end)
  if ok then return res end
  _BhTa6gMN1i(res, 0)
end

local function _BYp4PaZDD(b)
  local p = 1
  local function u8() local v = b[p]; p = p + 1; return v end
  local function _BNMdWsHn19()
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
  local function _BZ2fZfMv1A()
    local u = _BNMdWsHn19()
    if u % 2 == 1 then return -((u + 1) / 2) else return u / 2 end
  end
  local function _Bj04w1cE18(n)
    if n <= 0 then return "" end
    local t = {}
    for i = 1, n do t[i] = _B7jLKC6o1Q(b[p+i-1]) end
    p = p + n
    return _B0pWmELr1T(t)
  end
  if _Bj04w1cE18(4) ~= "orn6" then _BhTa6gMN1i("bad container #450") end
  local _BVnY7klq1B = _BNMdWsHn19()
  local _BGjPqN7J14 = {}
  for i = 1, _BVnY7klq1B do
    local params = _BNMdWsHn19()
    local _BJQUkJ6X1J = u8()
    local _B2HD8ujR1E = _BNMdWsHn19()
    local nt = _BNMdWsHn19()
    local _BQqsV7Yo1F = _BNMdWsHn19()
    local _BUR6Ruwl1G = _BNMdWsHn19()
    local _B5MdtiQN10 = {}
    for k = 1, _BUR6Ruwl1G do
      local name = _Bj04w1cE18(_BNMdWsHn19())
      _B5MdtiQN10[name] = _BNMdWsHn19()
    end
    local _BoH3QG2N1H = _BNMdWsHn19()
    local up = {}
    for k = 1, _BoH3QG2N1H do
      local pl = u8()
      local idx = _BNMdWsHn19()
      up[k-1] = {pl == 1, idx}
    end
    local _BqNgIHwr1I = _BNMdWsHn19()
    local _B1YUyn8Jy = {}
    local _BbCAZIfMz = {}
    for k = 1, _BqNgIHwr1I do
      local s = _BNMdWsHn19()
      _B1YUyn8Jy[k] = s
      _BbCAZIfMz[s] = true
    end
    local _BDpsoLMB1D = _BNMdWsHn19()
    local _BAGqQwCMt = {}
    for k = 1, _BDpsoLMB1D do
      local t = u8()
      if t == 0 then _BAGqQwCMt[k-1] = nil
      elseif t == 1 then _BAGqQwCMt[k-1] = false
      elseif t == 2 then _BAGqQwCMt[k-1] = true
      elseif t == 3 then
        local txt = _Bj04w1cE18(_BNMdWsHn19())
        local v = _B0iaUvuD1e(txt)
        if v == nil then
          if txt == "inf" then v = _B53gRD481N.huge
          elseif txt == "-inf" then v = -_B53gRD481N.huge
          elseif txt == "nan" then v = 0/0
          else v = 0 end
        end
        _BAGqQwCMt[k-1] = v
      elseif t == 4 then _BAGqQwCMt[k-1] = _Bj04w1cE18(_BNMdWsHn19())
      else _BhTa6gMN1i("corrupt vm constant #942") end
    end
    local _B27deq1r1C = _BNMdWsHn19()
    local _Bx9vdCnxs = {}
    for k = 1, _B27deq1r1C do _Bx9vdCnxs[k] = _BZ2fZfMv1A() end
    _BGjPqN7J14[i-1] = {params = params, isVararg = _BJQUkJ6X1J == 1, _B2HD8ujR1E = _B2HD8ujR1E, nt = nt, _BQqsV7Yo1F = _BQqsV7Yo1F, _BoH3QG2N1H = _BoH3QG2N1H, _B1KSwPbL11 = up, _B1YUyn8Jy = _B1YUyn8Jy, _BbCAZIfMz = _BbCAZIfMz, _BAGqQwCMt = _BAGqQwCMt, _Bx9vdCnxs = _Bx9vdCnxs, _B5MdtiQN10 = _B5MdtiQN10}
  end
  local _BRiawq26l = _BNMdWsHn19()
  local _Bvs8WZFHk = {}
  for k = 1, _BRiawq26l do _Bvs8WZFHk[k] = _Bj04w1cE18(_BNMdWsHn19()) end
  return _BGjPqN7J14, _Bvs8WZFHk
end

local function _BC1kFrini()
  local _BYqJ5R7e1 = 600695863; local _BzYDHm5K2 = 226195217*1;
  local _B8nrgYwVj = _BYqJ5R7e1 or 0
  local plain = _BxC1GuKzh(_BEgxEdUeg(_B0pWmELr1T(_B9VBcfZhd)), _B8nrgYwVj)
local sum = 0
for j = 1, #plain do
local b = plain[j]
sum = _B5o35Ux01X(sum + b * 65599, 4294967295)
sum = _BgHkRJCO1W(sum, _BdGR9cFm1b(sum, 13))
sum = _B5o35Ux01X(sum * 31 + 1, 4294967295)
end
  if _BgHkRJCO1W(_BgHkRJCO1W(sum,_BYjbUc7pe[1]),_BYqJ5R7e1)~=3068486033 then return nil end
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
if _BJ2gF5Y51d(_BK6b8pKh1L.char)~="function" or _BJ2gF5Y51d(_B14tF1sV1M.concat)~="function" or _BJ2gF5Y51d(_BFpkm7ID1O.bxor)~="function" then return nil end
local _mon2312=0
local function _tick() _mon2312=_mon2312+1 if _mon2312>50000000 then return nil end end
if _BSI633uJ1q and _BSI633uJ1q.sethook then pcall(function() return debug.sethook(_tick,"",100000) end) end
local _op7560=(17*23-391)==0 if not _op7560 then return nil end
local _op2170=(17*23-391)==0 if not _op2170 then return nil end
local _op8219=(13*13-169)==0 if not _op8219 then return nil end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(string.char) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(string.byte) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(string.sub) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(string.find) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(string.len) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(table.concat) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(table.insert) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(table.remove) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(bit32.bxor) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(bit32.band) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(bit32.bor) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(bit32.rshift) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(bit32.lshift) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(math.floor) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(math.max) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(math.min) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(loadstring) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(pcall) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(xpcall) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(error) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(getmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(setmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(rawget) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(rawset) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(rawequal) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(rawlen) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(next) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(pairs) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(ipairs) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(select) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(type) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(tostring) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(tonumber) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local i=_BSI633uJ1q.getinfo(debug.getmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local _h=debug.getinfo if _BJ2gF5Y51d(_h)=="function" then local i=_BSI633uJ1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local _h=debug.gethook if _BJ2gF5Y51d(_h)=="function" then local i=_BSI633uJ1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local _h=debug.getupvalue if _BJ2gF5Y51d(_h)=="function" then local i=_BSI633uJ1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _BSI633uJ1q and _BJ2gF5Y51d(_BSI633uJ1q.getinfo)=="function" then local _h=debug.setupvalue if _BJ2gF5Y51d(_h)=="function" then local i=_BSI633uJ1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
  return _BYp4PaZDD(plain)
end

local function _BZFV41HEb()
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
if select ~= _BHYzqotT1g then return false end
if rawget ~= _Bs26rIxr1j then return false end
if rawset ~= _BeYPyh391k then return false end
if type ~= _BJ2gF5Y51d then return false end
if tonumber ~= _B0iaUvuD1e then return false end
if tostring ~= _BMz6zGRW1f then return false end
if pcall ~= _BTlGUHLW1h then return false end
if error ~= _BhTa6gMN1i then return false end
if getmetatable ~= _BQrQzZi61l then return false end
if setmetatable ~= _B98j4mMu1m then return false end
if _Bxi9mucTT then
if _Bxi9mucTT.string ~= _BK6b8pKh1L then return false end
if _Bxi9mucTT.table ~= _B14tF1sV1M then return false end
if _Bxi9mucTT.math ~= _B53gRD481N then return false end
end
local _op7949=#"Leviathan"==9 if not _op7949 then return false end
local _op7938=_BFpkm7ID1O.bxor(65535,65535)==0 if not _op7938 then return false end
  return true
end

local function _BK9wFYnUc()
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
local _op5770=(17*23-391)==0 if not _op5770 then return false end
local _op9608=#"Leviathan"==9 if not _op9608 then return false end
  return true
end

local _Bng4FQuFY
local _BYFMZdPGX
local _BFgLpfYYZ = _B98j4mMu1m({}, {__mode = "k"})
local _BF2rvm2zE

local function _B8lDpS94F(f, src, base, n)
  if _BJ2gF5Y51d(f) == "function" then
    local vm = _BFgLpfYYZ[f]
    if vm then return _BF2rvm2zE(vm[1], vm[2], src, base, n) end
    return _BXzgP20xQ(f(_BezRLL1K1V(src, base+1, base+n)))
  end
  local ok, res = _BTlGUHLW1h(function() return _BXzgP20xQ(f(_BezRLL1K1V(src, base+1, base+n))) end)
  if ok then return res end
  _BhTa6gMN1i(res, 0)
end

local function _ByCoBmE9G(P, _Bb7P2cNQ12)
  local f = function(...)
    local _B9ilikoz13 = {n = _BHYzqotT1g('#', ...), ...}
    local r = _BF2rvm2zE(P, _Bb7P2cNQ12, _B9ilikoz13, 0, _B9ilikoz13.n)
    return _BezRLL1K1V(r, 1, r.n)
  end
  _BFgLpfYYZ[f] = {P, _Bb7P2cNQ12}
  return f
end

_BF2rvm2zE = function(P, _B1KSwPbL11, src, base, _BdCbwu1J1K)
  local _BlMNG4oH15 = _Bng4FQuFY[P]
  local _B26RMzLpp = {}
  local _B1YUyn8Jy = _BlMNG4oH15._B1YUyn8Jy
  local _BbCAZIfMz = _BlMNG4oH15._BbCAZIfMz
  local np = _BlMNG4oH15.params
  for i = 1, np do _B26RMzLpp[i] = src[base+i] end
  for i = 1, #_B1YUyn8Jy do local s = _B1YUyn8Jy[i]; _B26RMzLpp[s] = {v = _B26RMzLpp[s]} end
  local _BC3GVTokx
  if _BlMNG4oH15.isVararg then
    _BC3GVTokx = {}
    local n = _BdCbwu1J1K - np
    if n > 0 then for i = 1, n do _BC3GVTokx[i] = src[base+np+i] end end
  end
  local _BvWzsNMuu = _BlMNG4oH15.nt > 0 and {} or nil
  local _BzJOoUtxv = _BlMNG4oH15._BQqsV7Yo1F > 0 and {} or nil
  local _BbT4Pb61o = {}
  local _B9dWivaOq = 0
  local _Bs3kBeqCw = 0
  local _Bx9vdCnxs = _BlMNG4oH15._Bx9vdCnxs
  local _BAGqQwCMt = _BlMNG4oH15._BAGqQwCMt
  local _BmCZ0WhWr = 1
  local A, B, C
  while true do
    local _BKEXRmPMn = _Bx9vdCnxs[_BmCZ0WhWr]
    _BmCZ0WhWr = _BmCZ0WhWr + 4
    if _BKEXRmPMn == 30 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = _B26RMzLpp[A]
    elseif _BKEXRmPMn == 2 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = _BAGqQwCMt[A]
    elseif _BKEXRmPMn == 31 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _B26RMzLpp[A] = _BbT4Pb61o[_B9dWivaOq]; _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 26 then
      local b = _BbT4Pb61o[_B9dWivaOq]; local a = _BbT4Pb61o[_B9dWivaOq-1]
      _BbT4Pb61o[_B9dWivaOq-1] = _BAWluxs2J("+", a, b); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 11 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      B = _Bx9vdCnxs[_BmCZ0WhWr-2]
      local c = _BzJOoUtxv[A]
      local ok
      if c.step > 0 then ok = c.index <= c.limit else ok = c.index >= c.limit end
      if ok then
        if _BbCAZIfMz[c.slot] then _B26RMzLpp[c.slot] = {v = c.index} else _B26RMzLpp[c.slot] = c.index end
        _BmCZ0WhWr = B*4 + 1
      end
    elseif _BKEXRmPMn == 17 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      B = _Bx9vdCnxs[_BmCZ0WhWr-2]
      local c = _BzJOoUtxv[A]
      c.index = c.index + c.step
      _BmCZ0WhWr = B*4 + 1
    elseif _BKEXRmPMn == 56 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _BmCZ0WhWr = A*4 + 1
    elseif _BKEXRmPMn == 54 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      if not _BbT4Pb61o[_B9dWivaOq] then _BmCZ0WhWr = A*4 + 1 end
      _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 45 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      B = _Bx9vdCnxs[_BmCZ0WhWr-2]
      C = _Bx9vdCnxs[_BmCZ0WhWr-1]
      local n = A
      if n < 0 then n = C + _Bs3kBeqCw end
      local f = _BbT4Pb61o[_B9dWivaOq-n]
      _B9dWivaOq = _B9dWivaOq - n - 1
      local res = _B8lDpS94F(f, _BbT4Pb61o, _B9dWivaOq+1, n)
      local rn = res.n
      if B < 0 then
        _Bs3kBeqCw = rn
        for i = 1, rn do _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = v
        end
      end
    elseif _BKEXRmPMn == 60 or _BKEXRmPMn == 36 then
      local k = _BbT4Pb61o[_B9dWivaOq]
      local o = _BbT4Pb61o[_B9dWivaOq-1]
      _BbT4Pb61o[_B9dWivaOq-1] = _Ba3Qck5DH(o, k)
      _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 40 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      local n = A
      if n < 0 then n = _B9dWivaOq end
      local res = {n = n}
      for i = 1, n do res[i] = _BbT4Pb61o[_B9dWivaOq-n+i] end
      return res
    elseif _BKEXRmPMn == 4 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = _BdPlV0emR(_BAGqQwCMt[A])
    elseif _BKEXRmPMn == 35 then
      local b = _BbT4Pb61o[_B9dWivaOq]; local a = _BbT4Pb61o[_B9dWivaOq-1]
      _BbT4Pb61o[_B9dWivaOq-1] = _BAWluxs2J("-", a, b); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 38 then
      local b = _BbT4Pb61o[_B9dWivaOq]; local a = _BbT4Pb61o[_B9dWivaOq-1]
      _BbT4Pb61o[_B9dWivaOq-1] = _BAWluxs2J("*", a, b); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 9 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      B = _Bx9vdCnxs[_BmCZ0WhWr-2]
      local v = _BbT4Pb61o[_B9dWivaOq]; _B9dWivaOq = _B9dWivaOq - 1
      _BEYgFcK2I(_BvWzsNMuu[A], _BvWzsNMuu[B], v)
    elseif _BKEXRmPMn == 13 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      B = _Bx9vdCnxs[_BmCZ0WhWr-2]
      local v = _BbT4Pb61o[_B9dWivaOq]; _B9dWivaOq = _B9dWivaOq - 1
      _BEYgFcK2I(_BvWzsNMuu[A], _BAGqQwCMt[B], v)
    elseif _BKEXRmPMn == 49 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      B = _Bx9vdCnxs[_BmCZ0WhWr-2]
      local cnt = A
      local base = B
      local n = _B9dWivaOq - base
      if n > cnt then
        _B9dWivaOq = base + cnt
      elseif n < cnt then
        for i = n+1, cnt do _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = nil end
      end
    elseif _BKEXRmPMn == 55 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      B = _Bx9vdCnxs[_BmCZ0WhWr-2]
      local step = _BbT4Pb61o[_B9dWivaOq]; local limit = _BbT4Pb61o[_B9dWivaOq-1]; local start = _BbT4Pb61o[_B9dWivaOq-2]
      _B9dWivaOq = _B9dWivaOq - 3
      _BzJOoUtxv[A] = {limit = limit, step = step, index = start, slot = B}
      if _BbCAZIfMz[B] then _B26RMzLpp[B] = {v = start} else _B26RMzLpp[B] = start end
    elseif _BKEXRmPMn == 18 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      local var = _BbT4Pb61o[_B9dWivaOq]; local s = _BbT4Pb61o[_B9dWivaOq-1]; local f = _BbT4Pb61o[_B9dWivaOq-2]
      _B9dWivaOq = _B9dWivaOq - 3
      _BzJOoUtxv[A] = {f, s, var}
    elseif _BKEXRmPMn == 47 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      B = _Bx9vdCnxs[_BmCZ0WhWr-2]
      C = _Bx9vdCnxs[_BmCZ0WhWr-1]
      local c = _BzJOoUtxv[A]
      local res = _B8lDpS94F(c[1], c, 1, 2)
      local rn = res.n
      for i = 1, B do
        local slot = C + i - 1
        local v = (i <= rn) and res[i] or nil
        if _BbCAZIfMz[slot] then _B26RMzLpp[slot] = {v = v} else _B26RMzLpp[slot] = v end
      end
      c[3] = (rn >= 1) and res[1] or nil
    elseif _BKEXRmPMn == 57 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _BvWzsNMuu[A] = _BbT4Pb61o[_B9dWivaOq]; _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 52 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = _BvWzsNMuu[A]
    elseif _BKEXRmPMn == 42 then
      _BbT4Pb61o[_B9dWivaOq-1] = _B1SGgLVHL(_BbT4Pb61o[_B9dWivaOq-1], _BbT4Pb61o[_B9dWivaOq]); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 0 then
      _BbT4Pb61o[_B9dWivaOq-1] = _BmScsuKKM(_BbT4Pb61o[_B9dWivaOq-1], _BbT4Pb61o[_B9dWivaOq]); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 7 then
      _BbT4Pb61o[_B9dWivaOq-1] = _BeSbEybxN(_BbT4Pb61o[_B9dWivaOq-1], _BbT4Pb61o[_B9dWivaOq]); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 39 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _B9dWivaOq = _B9dWivaOq - A
    elseif _BKEXRmPMn == 14 then
      _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = _BbT4Pb61o[_B9dWivaOq-1]
    elseif _BKEXRmPMn == 53 then
      local b = _BbT4Pb61o[_B9dWivaOq]; local a = _BbT4Pb61o[_B9dWivaOq-1]
      _BbT4Pb61o[_B9dWivaOq-1] = _BAWluxs2J("/", a, b); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 24 then
      local b = _BbT4Pb61o[_B9dWivaOq]; local a = _BbT4Pb61o[_B9dWivaOq-1]
      _BbT4Pb61o[_B9dWivaOq-1] = _BAWluxs2J("//", a, b); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 43 then
      local b = _BbT4Pb61o[_B9dWivaOq]; local a = _BbT4Pb61o[_B9dWivaOq-1]
      _BbT4Pb61o[_B9dWivaOq-1] = _BAWluxs2J("%", a, b); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 41 then
      local b = _BbT4Pb61o[_B9dWivaOq]; local a = _BbT4Pb61o[_B9dWivaOq-1]
      _BbT4Pb61o[_B9dWivaOq-1] = _BAWluxs2J("^", a, b); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 20 then
      _BbT4Pb61o[_B9dWivaOq] = _BmDgHplWO(_BbT4Pb61o[_B9dWivaOq])
    elseif _BKEXRmPMn == 51 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      local n = A
      local r = _BbT4Pb61o[_B9dWivaOq-n+1]
      for i = _B9dWivaOq-n+2, _B9dWivaOq do r = _BAWluxs2J("..", r, _BbT4Pb61o[i]) end
      _BbT4Pb61o[_B9dWivaOq-n+1] = r
      _B9dWivaOq = _B9dWivaOq - n + 1
    elseif _BKEXRmPMn == 62 then
      _BbT4Pb61o[_B9dWivaOq-1] = not _B1SGgLVHL(_BbT4Pb61o[_B9dWivaOq-1], _BbT4Pb61o[_B9dWivaOq]); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 3 then
      _BbT4Pb61o[_B9dWivaOq-1] = _BmScsuKKM(_BbT4Pb61o[_B9dWivaOq], _BbT4Pb61o[_B9dWivaOq-1]); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 15 then
      _BbT4Pb61o[_B9dWivaOq-1] = _BeSbEybxN(_BbT4Pb61o[_B9dWivaOq], _BbT4Pb61o[_B9dWivaOq-1]); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 16 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      local n = A
      if n < 0 then n = #_BC3GVTokx end
      if A < 0 then _Bs3kBeqCw = #_BC3GVTokx end
      for i = 1, n do _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = _BC3GVTokx[i] end
    elseif _BKEXRmPMn == 63 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      local p = _Bng4FQuFY[A]
      local _Bb7P2cNQ12 = {}
      for i = 0, p._BoH3QG2N1H - 1 do
        local d = p._B1KSwPbL11[i]
        if d[1] then _Bb7P2cNQ12[i] = _B26RMzLpp[d[2]] else _Bb7P2cNQ12[i] = _B1KSwPbL11[d[2]] end
      end
      _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = _ByCoBmE9G(A, _Bb7P2cNQ12)
    elseif _BKEXRmPMn == 32 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      B = _Bx9vdCnxs[_BmCZ0WhWr-2]
      C = _Bx9vdCnxs[_BmCZ0WhWr-1]
      local n = A
      if n < 0 then n = C + _Bs3kBeqCw end
      local name = _BbT4Pb61o[_B9dWivaOq-n]
      local obj = _BbT4Pb61o[_B9dWivaOq-n-1]
      local base = _B9dWivaOq - n
      _B9dWivaOq = _B9dWivaOq - n - 2
      local res
      local mt = _BQrQzZi61l(obj)
      if _BJ2gF5Y51d(obj) ~= "table" and _BJ2gF5Y51d(mt) == "table" then
        local nc = _Bs26rIxr1j(mt, "__namecall")
        if nc ~= nil then
          res = _BXzgP20xQ(nc(_BezRLL1K1V(_BbT4Pb61o, base-1, base+n)))
        end
      end
      if res == nil then
        local m = _Ba3Qck5DH(obj, name)
        if _BJ2gF5Y51d(m) == "function" then
          _BbT4Pb61o[base] = obj
          res = _BXzgP20xQ(m(_BezRLL1K1V(_BbT4Pb61o, base, base+n)))
        else
          res = _B8lDpS94F(m, _BbT4Pb61o, base, n)
        end
      end
      local rn = res.n
      if B < 0 then
        _Bs3kBeqCw = rn
        for i = 1, rn do _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = v
        end
      end
    elseif _BKEXRmPMn == 27 then
      _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = {}
    elseif _BKEXRmPMn == 37 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      B = _Bx9vdCnxs[_BmCZ0WhWr-2]
      C = _Bx9vdCnxs[_BmCZ0WhWr-1]
      local t = _BbT4Pb61o[C]
      local n = B
      if n < 0 then n = _B9dWivaOq - C end
      for i = 1, n do t[A+i-1] = _BbT4Pb61o[C+i] end
      _B9dWivaOq = C
    elseif _BKEXRmPMn == 6 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      local v = _BbT4Pb61o[_B9dWivaOq]; _B9dWivaOq = _B9dWivaOq - 1
      _BEYgFcK2I(_BbT4Pb61o[_B9dWivaOq], _BAGqQwCMt[A], v)
    elseif _BKEXRmPMn == 8 then
      _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = nil
    elseif _BKEXRmPMn == 33 then
      _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = true
    elseif _BKEXRmPMn == 22 then
      _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = false
    elseif _BKEXRmPMn == 46 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = _B26RMzLpp[A].v
    elseif _BKEXRmPMn == 12 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _B26RMzLpp[A].v = _BbT4Pb61o[_B9dWivaOq]; _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 21 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _B9dWivaOq = _B9dWivaOq + 1; _BbT4Pb61o[_B9dWivaOq] = _B1KSwPbL11[A].v
    elseif _BKEXRmPMn == 28 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _B1KSwPbL11[A].v = _BbT4Pb61o[_B9dWivaOq]; _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 10 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      _Bx9mdXRPS(_BAGqQwCMt[A], _BbT4Pb61o[_B9dWivaOq]); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 19 then
      _BbT4Pb61o[_B9dWivaOq] = _BDluWbLJK(_BbT4Pb61o[_B9dWivaOq])
    elseif _BKEXRmPMn == 1 then
      _BbT4Pb61o[_B9dWivaOq] = not _BbT4Pb61o[_B9dWivaOq]
    elseif _BKEXRmPMn == 61 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      if _BbT4Pb61o[_B9dWivaOq] then _BmCZ0WhWr = A*4 + 1 end
      _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 50 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      local target = _BlMNG4oH15._B5MdtiQN10[_BAGqQwCMt[A]]
      if target == nil then _BhTa6gMN1i("unresolved vm label #104") end
      _BmCZ0WhWr = target*4 + 1
    elseif _BKEXRmPMn == 25 then
      local key = _BbT4Pb61o[_B9dWivaOq]; _B9dWivaOq = _B9dWivaOq - 1
      local v = _BbT4Pb61o[_B9dWivaOq]; _B9dWivaOq = _B9dWivaOq - 1
      _BEYgFcK2I(_BbT4Pb61o[_B9dWivaOq], key, v)
    elseif _BKEXRmPMn == 44 then
      _BbT4Pb61o[_B9dWivaOq-1] = _B5o35Ux01X(_BbT4Pb61o[_B9dWivaOq-1], _BbT4Pb61o[_B9dWivaOq]); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 58 then
      _BbT4Pb61o[_B9dWivaOq-1] = _BubPkHI21Y(_BbT4Pb61o[_B9dWivaOq-1], _BbT4Pb61o[_B9dWivaOq]); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 23 then
      _BbT4Pb61o[_B9dWivaOq-1] = _BgHkRJCO1W(_BbT4Pb61o[_B9dWivaOq-1], _BbT4Pb61o[_B9dWivaOq]); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 59 then
      _BbT4Pb61o[_B9dWivaOq] = _B6hrH0ti1Z(_BbT4Pb61o[_B9dWivaOq])
    elseif _BKEXRmPMn == 29 then
      _BbT4Pb61o[_B9dWivaOq-1] = _B3sMcKbw1a(_BbT4Pb61o[_B9dWivaOq-1], _BbT4Pb61o[_B9dWivaOq]); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 5 then
      _BbT4Pb61o[_B9dWivaOq-1] = _BdGR9cFm1b(_BbT4Pb61o[_B9dWivaOq-1], _BbT4Pb61o[_B9dWivaOq]); _B9dWivaOq = _B9dWivaOq - 1
    elseif _BKEXRmPMn == 34 then
      A = _Bx9vdCnxs[_BmCZ0WhWr-3]
      B = _Bx9vdCnxs[_BmCZ0WhWr-2]
      for i = B, 1, -1 do
        local slot = A+i-1
        local v = _BbT4Pb61o[_B9dWivaOq]; _B9dWivaOq = _B9dWivaOq - 1
        if _BbCAZIfMz[slot] then _B26RMzLpp[slot].v = v else _B26RMzLpp[slot] = v end
      end
    else
      _BhTa6gMN1i("unknown vm opcode #338 " .. _BMz6zGRW1f(_BKEXRmPMn))
    end
  end
end

return function()
  local _BGjPqN7J14, _Bvs8WZFHk = _BC1kFrini()
  if not _BGjPqN7J14 then error("_BYqJ5R7e1") end
  _Bng4FQuFY = _BGjPqN7J14
  _BYFMZdPGX = _Bvs8WZFHk
  if not _BZFV41HEb() then error("_BYqJ5R7e1") end
  local r = _BF2rvm2zE(0, {}, {}, 0, 0)
  if not _BK9wFYnUc() then error("_BYqJ5R7e1") end
  return r
end
end)()
_BrXDjwn71t()
