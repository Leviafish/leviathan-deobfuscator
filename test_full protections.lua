local _Bl0RfuMi1t=(function()
local _BJk9VxZFd = {
  "RE2ffuT0+RMCxOET8yoczB+NbEK3+2YuCBHU+RyGQacFDB+wS5zTMqZPu0vg/P2qUEYXd2NDQLN+VEH5eW//OeMorqhUoLUWHZiWHkLXyf63go8Cf1vmr2kP5GweAM9pw5GBTt41Ca1YQz6tCujLy+ugszKGVuqs9dV+7DtI+YIY8dGiLd3b1XkF+BnXmR6EFxJ3V/YckdS4QaQZFhOxw/scaJeBRXpwn+BSEmDj4mH5Ov+t2vXGWN3k74ZqvblWnHzXKAwCnbDZ+s/zerHDXqJRK7Bk/INzMQz+CFAO7k/UAVLzkzl0NwD0jim8jwi7/VRh8worX7v9yGlgdj5tLyDxAFYfIlmTTeVerHBEsBirhoNcvhmnde78zVChAzVUh6vdv47CjkUT47ChXVGdYWUnLnvLFlmgdvegZeDCPkHUDxdpL4CqflezBljfVPYfAvYen7mTeD8yhjaiV4BfuW5g/HDxe4TAJ4Ox4cEEM4TgNzRiVvx8jimTHW+y0gedlQor1Mb7qrN8A7ChXeLtLyDx8kUTbHmTTHN94zBTdFVU8nHdoQoxtCmdErLij7o94HiCGQxykgDY8zl94yUfA4ee2em88GedlHjf+7bhRnxYnBxCG6xfGQD76edp8r7dlyljbwxjiwvf2hdi74BC1z7rF6GxeHRPu50nVzih9GNcvhmnde78zVChAw8PS50nvYdp8rjs7BOCHQxjow+yxkV7/BYcTQHsgiLpWFN4RyJ94zeeQyXOJPdi0xmEF4TgNzRiVvx8jimTuyXOJPdzEhV0DD7xuBdYEBx8jimyHQxxpK6psPNTTQHNkUo7+27jZ6J4zzSjTekE3R6mhATMNMDverMf0mOxdDPYo0BogWgKVhrGAa3CNkCrhoGCHeNsVyHCEyOh7watIVvdoBGEYQCrBYm8Yw/NK+3pLqcNTWHaVDtI+Kz++tURgaT1qRFp79Ll00H="
}
local _BV41HEK9e = {226,2,69,53,133}
local _BwFYnU9Vf = "3quf+01T2tZpNEmUMckroCOiPnWgG7DxKAS9adR8/XIsbLJ5F4whljvY6zQyHVBe"

local _BgIHwrJQ1L = string
local _BUkJ6XdC1M = table
local _Bbwu1JK61N = math
local _Bb8pKh141O = bit32
local _BtF1sV531P = os
local _BgRD48Fp1Q = _BgIHwrJQ1L.char
local _Bkm7ID3T1R = _BgIHwrJQ1L.byte
local _BW7lKB7j1S = _BgIHwrJQ1L.sub
local _BLKC6oQO1T = _BUkJ6XdC1M.concat
local _B9ny7UJW1U = _BUkJ6XdC1M.unpack
local _BW1HS70p1V = _B9ny7UJW1U or unpack
local _BWmELrJp1W = _Bb8pKh141O.bxor
local _BP1QdCez1X = _Bb8pKh141O.band
local _BRLL1KgH1Y = _Bb8pKh141O.bor
local _BkRJCO5o1Z = _Bb8pKh141O.bnot
local _B35Ux0ub1a = _Bb8pKh141O.lshift
local _BPkHI26h1b = _Bb8pKh141O.rshift
local _BrH0ti3s1c = _Bbwu1JK61N.floor
local C_MAX = _Bbwu1JK61N.max
local C_MIN = _Bbwu1JK61N.min
local _BMcKbwdG1d = type
local _BR9cFmma1e = tonumber
local _Bg7AfqJ21f = tostring
local _BgF5Y50i1g = select
local _BaUvuDMz1h = pcall
local _B6zGRWHY1i = error
local _BzqotTTl1j = rawget
local _BGUHLWhT1k = rawset
local _Ba6gMNs21l = getmetatable
local _B6rIxreY1m = setmetatable
local _BPyh39Qr1n = print
local _BQzZi6981o = getgenv
local _Bj4mMud41p = getfenv
local _ByPQoEqa1q = debug
local _BexRwNwc1r = _BtF1sV531P.clock
local _BVIw7CSI1s = _BtF1sV531P.time

local function _BbEybxmDQ(...) return {n = _BgF5Y50i1g('#', ...), ...} end

local function _BBcfZhYjg(s)
  local _BPqN7JlM17 = {}
  for i = 0, 63 do _BPqN7JlM17[_Bkm7ID3T1R(_BwFYnU9Vf, i+1)] = i end
  local o = {}
  local n = 0
  local i = 1
  local t = s:gsub("=+$", "")
  local len = #t
  while i + 3 <= len do
    local a = _BPqN7JlM17[_Bkm7ID3T1R(t,i)] local b = _BPqN7JlM17[_Bkm7ID3T1R(t,i+1)] local c = _BPqN7JlM17[_Bkm7ID3T1R(t,i+2)] local d = _BPqN7JlM17[_Bkm7ID3T1R(t,i+3)]
    local v = a*262144 + b*4096 + c*64 + d
    o[n+1] = _BrH0ti3s1c(v/65536)%256 o[n+2] = _BrH0ti3s1c(v/256)%256 o[n+3] = v%256
    n = n + 3 i = i + 4
  end
  local rem = len - i + 1
  if rem == 3 then
    local a = _BPqN7JlM17[_Bkm7ID3T1R(t,i)] local b = _BPqN7JlM17[_Bkm7ID3T1R(t,i+1)] local c = _BPqN7JlM17[_Bkm7ID3T1R(t,i+2)]
    local v = a*4096 + b*64 + c
    o[n+1] = _BrH0ti3s1c(v/1024)%256 o[n+2] = _BrH0ti3s1c(v/4)%256 n = n + 2
  elseif rem == 2 then
    local a = _BPqN7JlM17[_Bkm7ID3T1R(t,i)] local b = _BPqN7JlM17[_Bkm7ID3T1R(t,i+1)]
    local v = a*64 + b
    o[n+1] = _BrH0ti3s1c(v/16)%256 n = n + 1
  end
  return o
end

local function _BbUc7pKVh(_BNG4oHbN18, anchor)
  local effectiveSecret = _BV41HEK9e[1]
  local secret = effectiveSecret
  local variant = _BV41HEK9e[2]
  local k1 = (secret % 3) + 1
  local k2 = (secret % 3) + 2
  local eff
  if variant == k1 then eff = 0
  elseif variant == k2 then eff = 1
  else eff = 2 end
  local add = _BV41HEK9e[4]
  local mult = _BV41HEK9e[3]
  local rot = _BV41HEK9e[5]
  local out = {}
  local k = effectiveSecret
  for j = 1, #_BNG4oHbN18 do
    local b = _BNG4oHbN18[j]
    local p
    if eff == 0 then p = _BWmELrJp1W(b, k) k = _BP1QdCez1X(k*mult + b + add, 255)
    elseif eff == 1 then p = _BP1QdCez1X(b - k, 255) k = _BP1QdCez1X(k*mult + p + add, 255)
    else p = _BP1QdCez1X(_BWmELrJp1W(b, k) + rot, 255) k = _BP1QdCez1X(k + b, 255) end
    out[j] = p
  end
  return out
end

local _BgP20xdPT
local _B9mucTnUW
local _BMZdPGnga = true
do
  local function tryenv(f) local ok, e = _BaUvuDMz1h(f) if ok and _BMcKbwdG1d(e) == "table" then return e end return nil end
  local candidates = {}
  if not _BMZdPGnga then
    if _BMcKbwdG1d(_BQzZi6981o) == "function" then candidates[#candidates+1] = tryenv(function() return _BQzZi6981o() end) end
    if _BMcKbwdG1d(_Bj4mMud41p) == "function" then candidates[#candidates+1] = tryenv(function() return _Bj4mMud41p(0) end) end
    if _BMcKbwdG1d(_G) == "table" then candidates[#candidates+1] = _G end
  end
  for i = 1, #candidates do
    local e = candidates[i]
    if e.string == _BgIHwrJQ1L and e.table == _BUkJ6XdC1M and e.math == _Bbwu1JK61N then
      _BgP20xdPT = e
      break
    end
  end
  if _BMcKbwdG1d(_Bj4mMud41p) == "function" then
    for _, _BrgYwVvsm in ipairs({0, 1}) do
      local e = tryenv(function() return _Bj4mMud41p(_BrgYwVvsm) end)
      if e and e.string == _BgIHwrJQ1L and e.table == _BUkJ6XdC1M then
        _B9mucTnUW = e
        break
      end
    end
  end
  if not _B9mucTnUW and _BMcKbwdG1d(_G) == "table" then _B9mucTnUW = _G end
  if not _B9mucTnUW and _BMcKbwdG1d(_BQzZi6981o) == "function" then
    _B9mucTnUW = tryenv(function() return _BQzZi6981o() end)
  end
end

local _BlV0emx9U, _BmdXRPxiV

local function _BgHplWPVR(name)
  if _BgP20xdPT then return _BgP20xdPT[name] end
  if _B9mucTnUW then return _B9mucTnUW[name] end
  return nil
end

local function _BLVDusXzS(name, value)
  if _BgP20xdPT then _BgP20xdPT[name] = value return end
  if _B9mucTnUW then _B9mucTnUW[name] = value return end
end

local function _Brvm2z8lH(obj, key)
  local ok, res = _BaUvuDMz1h(function() return obj[key] end)
  if ok then return res end
  _B6zGRWHY1i(res, 0)
end

local function _BDpS94yCI(obj, key, value)
  local ok, res = _BaUvuDMz1h(function() obj[key] = value end)
  if ok then return end
  _B6zGRWHY1i(res, 0)
end

local function _BoBmE9a3J(_B8WZFHRin, a, b)
  local ta, tb = _BMcKbwdG1d(a), _BMcKbwdG1d(b)
  if ta == "number" and tb == "number" then
    if _B8WZFHRin == "+" then return a + b end
    if _B8WZFHRin == "-" then return a - b end
    if _B8WZFHRin == "*" then return a * b end
    if _B8WZFHRin == "/" then return a / b end
    if _B8WZFHRin == "//" then return _BrH0ti3s1c(a / b) end
    if _B8WZFHRin == "%" then return a - _BrH0ti3s1c(a / b) * b end
    if _B8WZFHRin == "^" then return a ^ b end
  end
  if _B8WZFHRin == ".." and ta == "string" and tb == "string" then return a .. b end
  local ok, res = _BaUvuDMz1h(function()
    if _B8WZFHRin == "+" then return a + b end
    if _B8WZFHRin == "-" then return a - b end
    if _B8WZFHRin == "*" then return a * b end
    if _B8WZFHRin == "/" then return a / b end
    if _B8WZFHRin == "//" then return a // b end
    if _B8WZFHRin == "%" then return a % b end
    if _B8WZFHRin == "^" then return a ^ b end
    return a .. b
  end)
  if ok then return res end
  _B6zGRWHY1i(res, 0)
end

local function _BQck5DEYK(v)
  if _BMcKbwdG1d(v) == "number" then return -v end
  local ok, res = _BaUvuDMz1h(function() return -v end)
  if ok then return res end
  _B6zGRWHY1i(res, 0)
end

local function _BgFcK2AWL(a, b)
  return a == b
end

local function _Bluxs2DlM(a, b)
  local ta, tb = _BMcKbwdG1d(a), _BMcKbwdG1d(b)
  if ta == "number" and tb == "number" then return a < b end
  if ta == "string" and tb == "string" then return a < b end
  local ok, res = _BaUvuDMz1h(function() return a < b end)
  if ok then return res end
  _B6zGRWHY1i(res, 0)
end

local function _BuWbLJ1SN(a, b)
  local ta, tb = _BMcKbwdG1d(a), _BMcKbwdG1d(b)
  if ta == "number" and tb == "number" then return a <= b end
  if ta == "string" and tb == "string" then return a <= b end
  local ok, res = _BaUvuDMz1h(function() return a <= b end)
  if ok then return res end
  _B6zGRWHY1i(res, 0)
end

local function _BGgLVHmSO(v)
  local ok, res = _BaUvuDMz1h(function() return #v end)
  if ok then return res end
  _B6zGRWHY1i(res, 0)
end

local function _BqVn4jTdD(b)
  local p = 1
  local function u8() local v = b[p]; p = p + 1; return v end
  local function _BttsoXsJ19()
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
  local function _B8a82Fj01A()
    local u = _BttsoXsJ19()
    if u % 2 == 1 then return -((u + 1) / 2) else return u / 2 end
  end
  local function _BNG4oHbN18(n)
    if n <= 0 then return "" end
    local t = {}
    for i = 1, n do t[i] = _BgRD48Fp1Q(b[p+i-1]) end
    p = p + n
    return _BLKC6oQO1T(t)
  end
  if _BNG4oHbN18(4) ~= "zeYv" then _B6zGRWHY1i("bad container #903") end
  local _B4w1cENM1B = _BttsoXsJ19()
  local _BSwPbLb714 = {}
  for i = 1, _B4w1cENM1B do
    local params = _BttsoXsJ19()
    local _B6RuwloH1J = u8()
    local _BY7klq271E = _BttsoXsJ19()
    local nt = _BttsoXsJ19()
    local _Bdeq1rDp1F = _BttsoXsJ19()
    local _BsoLMB2H1G = _BttsoXsJ19()
    local _BGVTok1Y10 = {}
    for k = 1, _BsoLMB2H1G do
      local name = _BNG4oHbN18(_BttsoXsJ19())
      _BGVTok1Y10[name] = _BttsoXsJ19()
    end
    local _BD8ujRQq1H = _BttsoXsJ19()
    local up = {}
    for k = 1, _BD8ujRQq1H do
      local pl = u8()
      local idx = _BttsoXsJ19()
      up[k-1] = {pl == 1, idx}
    end
    local _BsV7YoUR1I = _BttsoXsJ19()
    local _BOoUtxs3y = {}
    local _BkBeqCC3z = {}
    for k = 1, _BsV7YoUR1I do
      local s = _BttsoXsJ19()
      _BOoUtxs3y[k] = s
      _BkBeqCC3z[s] = true
    end
    local _BfZfMvVn1D = _BttsoXsJ19()
    local _BWivaOmCt = {}
    for k = 1, _BfZfMvVn1D do
      local t = u8()
      if t == 0 then _BWivaOmCt[k-1] = nil
      elseif t == 1 then _BWivaOmCt[k-1] = false
      elseif t == 2 then _BWivaOmCt[k-1] = true
      elseif t == 3 then
        local txt = _BNG4oHbN18(_BttsoXsJ19())
        local v = _BR9cFmma1e(txt)
        if v == nil then
          if txt == "inf" then v = _Bbwu1JK61N.huge
          elseif txt == "-inf" then v = -_Bbwu1JK61N.huge
          elseif txt == "nan" then v = 0/0
          else v = 0 end
        end
        _BWivaOmCt[k-1] = v
      elseif t == 4 then _BWivaOmCt[k-1] = _BNG4oHbN18(_BttsoXsJ19())
      else _B6zGRWHY1i("corrupt vm constant #395") end
    end
    local _BdWsHnZ21C = _BttsoXsJ19()
    local _BRMzLp9ds = {}
    for k = 1, _BdWsHnZ21C do _BRMzLp9ds[k] = _B8a82Fj01A() end
    _BSwPbLb714[i-1] = {params = params, isVararg = _B6RuwloH1J == 1, _BY7klq271E = _BY7klq271E, nt = nt, _Bdeq1rDp1F = _Bdeq1rDp1F, _BD8ujRQq1H = _BD8ujRQq1H, _BUyn8JbC11 = up, _BOoUtxs3y = _BOoUtxs3y, _BkBeqCC3z = _BkBeqCC3z, _BWivaOmCt = _BWivaOmCt, _BRMzLp9ds = _BRMzLp9ds, _BGVTok1Y10 = _BGVTok1Y10}
  end
  local _BkFrin8nl = _BttsoXsJ19()
  local _B1GuKzC1k = {}
  for k = 1, _BkFrin8nl do _B1GuKzC1k[k] = _BNG4oHbN18(_BttsoXsJ19()) end
  return _BSwPbLb714, _B1GuKzC1k
end

local function _BW1YWpEgi()
  local _BYqJ5R7e1 = 600695863; local _BzYDHm5K2 = 226195217*1;
  local _BxEdUexCj = _BYqJ5R7e1 or 0
  local plain = _BbUc7pKVh(_BBcfZhYjg(_BLKC6oQO1T(_BJk9VxZFd)), _BxEdUexCj)
local sum = 0
for j = 1, #plain do
local b = plain[j]
sum = _BP1QdCez1X(sum + b * 65599, 4294967295)
sum = _BWmELrJp1W(sum, _BPkHI26h1b(sum, 13))
sum = _BP1QdCez1X(sum * 31 + 1, 4294967295)
end
  if _BWmELrJp1W(_BWmELrJp1W(sum,_BV41HEK9e[1]),_BYqJ5R7e1)~=1064448534 then return nil end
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
if _BMcKbwdG1d(_BgIHwrJQ1L.char)~="function" or _BMcKbwdG1d(_BUkJ6XdC1M.concat)~="function" or _BMcKbwdG1d(_Bb8pKh141O.bxor)~="function" then return nil end
local _mon6152=0
local function _tick() _mon6152=_mon6152+1 if _mon6152>50000000 then return nil end end
if _ByPQoEqa1q and _ByPQoEqa1q.sethook then pcall(function() return debug.sethook(_tick,"",100000) end) end
local _op3591=(256*256-65536)==0 if not _op3591 then return nil end
local _op8921=#"Leviathan"==9 if not _op8921 then return nil end
local _op1011=(2^16-65536)==0 if not _op1011 then return nil end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(string.char) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(string.byte) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(string.sub) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(string.find) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(string.len) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(table.concat) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(table.insert) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(table.remove) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(bit32.bxor) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(bit32.band) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(bit32.bor) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(bit32.rshift) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(bit32.lshift) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(math.floor) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(math.max) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(math.min) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(loadstring) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(pcall) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(xpcall) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(error) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(getmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(setmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(rawget) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(rawset) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(rawequal) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(rawlen) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(next) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(pairs) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(ipairs) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(select) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(type) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(tostring) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(tonumber) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local i=_ByPQoEqa1q.getinfo(debug.getmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local _h=debug.getinfo if _BMcKbwdG1d(_h)=="function" then local i=_ByPQoEqa1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local _h=debug.gethook if _BMcKbwdG1d(_h)=="function" then local i=_ByPQoEqa1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local _h=debug.getupvalue if _BMcKbwdG1d(_h)=="function" then local i=_ByPQoEqa1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _ByPQoEqa1q and _BMcKbwdG1d(_ByPQoEqa1q.getinfo)=="function" then local _h=debug.setupvalue if _BMcKbwdG1d(_h)=="function" then local i=_ByPQoEqa1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
  return _BqVn4jTdD(plain)
end

local function _B4FQuFFgb()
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
if select ~= _BgF5Y50i1g then return false end
if rawget ~= _BzqotTTl1j then return false end
if rawset ~= _BGUHLWhT1k then return false end
if type ~= _BMcKbwdG1d then return false end
if tonumber ~= _BR9cFmma1e then return false end
if tostring ~= _Bg7AfqJ21f then return false end
if pcall ~= _BaUvuDMz1h then return false end
if error ~= _B6zGRWHY1i then return false end
if getmetatable ~= _Ba6gMNs21l then return false end
if setmetatable ~= _B6rIxreY1m then return false end
if _BgP20xdPT then
if _BgP20xdPT.string ~= _BgIHwrJQ1L then return false end
if _BgP20xdPT.table ~= _BUkJ6XdC1M then return false end
if _BgP20xdPT.math ~= _Bbwu1JK61N then return false end
end
local _op5833=(256*256-65536)==0 if not _op5833 then return false end
local _op3716=_Bb8pKh141O.band(4294967295,4294967295)==4294967295 if not _op3716 then return false end
  return true
end

local function _BLpfYYCEc()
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
local _op6218=(17*23-391)==0 if not _op6218 then return false end
local _op8056=(2^16-65536)==0 if not _op8056 then return false end
  return true
end

local _Bz3jR2DYY
local _BBJxQOtyX
local _BPeQoLYFZ = _B6rIxreY1m({}, {__mode = "k"})
local _BiaXjV2VE

local function _BEGc71YpF(f, src, base, n)
  if _BMcKbwdG1d(f) == "function" then
    local vm = _BPeQoLYFZ[f]
    if vm then return _BiaXjV2VE(vm[1], vm[2], src, base, n) end
    return _BbEybxmDQ(f(_BW1HS70p1V(src, base+1, base+n)))
  end
  local ok, res = _BaUvuDMz1h(function() return _BbEybxmDQ(f(_BW1HS70p1V(src, base+1, base+n))) end)
  if ok then return res end
  _B6zGRWHY1i(res, 0)
end

local function _B4PaZDF2G(P, _BAZIfM5M12)
  local f = function(...)
    local _BdtiQN1K13 = {n = _BgF5Y50i1g('#', ...), ...}
    local r = _BiaXjV2VE(P, _BAZIfM5M12, _BdtiQN1K13, 0, _BdtiQN1K13.n)
    return _BW1HS70p1V(r, 1, r.n)
  end
  _BPeQoLYFZ[f] = {P, _BAZIfM5M12}
  return f
end

_BiaXjV2VE = function(P, _BUyn8JbC11, src, base, _B3QG2NqN1K)
  local _BP2cNQ9i15 = _Bz3jR2DYY[P]
  local _B8GzcqKEp = {}
  local _BOoUtxs3y = _BP2cNQ9i15._BOoUtxs3y
  local _BkBeqCC3z = _BP2cNQ9i15._BkBeqCC3z
  local np = _BP2cNQ9i15.params
  for i = 1, np do _B8GzcqKEp[i] = src[base+i] end
  for i = 1, #_BOoUtxs3y do local s = _BOoUtxs3y[i]; _B8GzcqKEp[s] = {v = _B8GzcqKEp[s]} end
  local _BzsNMuzJx
  if _BP2cNQ9i15.isVararg then
    _BzsNMuzJx = {}
    local n = _B3QG2NqN1K - np
    if n > 0 then for i = 1, n do _BzsNMuzJx[i] = src[base+np+i] end end
  end
  local _BZ0WhWx9u = _BP2cNQ9i15.nt > 0 and {} or nil
  local _BvdCnxAGv = _BP2cNQ9i15._Bdeq1rDp1F > 0 and {} or nil
  local _Bawq26djo = {}
  local _BXRmPMbTq = 0
  local _BqQwCMvWw = 0
  local _BRMzLp9ds = _BP2cNQ9i15._BRMzLp9ds
  local _BWivaOmCt = _BP2cNQ9i15._BWivaOmCt
  local _B4Pb6126r = 1
  local A, B, C
  while true do
    local _B8WZFHRin = _BRMzLp9ds[_B4Pb6126r]
    _B4Pb6126r = _B4Pb6126r + 4
    if _B8WZFHRin == 32 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = _B8GzcqKEp[A]
    elseif _B8WZFHRin == 21 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = _BWivaOmCt[A]
    elseif _B8WZFHRin == 61 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _B8GzcqKEp[A] = _Bawq26djo[_BXRmPMbTq]; _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 42 then
      local b = _Bawq26djo[_BXRmPMbTq]; local a = _Bawq26djo[_BXRmPMbTq-1]
      _Bawq26djo[_BXRmPMbTq-1] = _BoBmE9a3J("+", a, b); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 12 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      B = _BRMzLp9ds[_B4Pb6126r-2]
      local c = _BvdCnxAGv[A]
      local ok
      if c.step > 0 then ok = c.index <= c.limit else ok = c.index >= c.limit end
      if ok then
        if _BkBeqCC3z[c.slot] then _B8GzcqKEp[c.slot] = {v = c.index} else _B8GzcqKEp[c.slot] = c.index end
        _B4Pb6126r = B*4 + 1
      end
    elseif _B8WZFHRin == 39 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      B = _BRMzLp9ds[_B4Pb6126r-2]
      local c = _BvdCnxAGv[A]
      c.index = c.index + c.step
      _B4Pb6126r = B*4 + 1
    elseif _B8WZFHRin == 16 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _B4Pb6126r = A*4 + 1
    elseif _B8WZFHRin == 40 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      if not _Bawq26djo[_BXRmPMbTq] then _B4Pb6126r = A*4 + 1 end
      _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 18 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      B = _BRMzLp9ds[_B4Pb6126r-2]
      C = _BRMzLp9ds[_B4Pb6126r-1]
      local n = A
      if n < 0 then n = C + _BqQwCMvWw end
      local f = _Bawq26djo[_BXRmPMbTq-n]
      _BXRmPMbTq = _BXRmPMbTq - n - 1
      local res = _BEGc71YpF(f, _Bawq26djo, _BXRmPMbTq+1, n)
      local rn = res.n
      if B < 0 then
        _BqQwCMvWw = rn
        for i = 1, rn do _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = v
        end
      end
    elseif _B8WZFHRin == 45 or _B8WZFHRin == 36 then
      local k = _Bawq26djo[_BXRmPMbTq]
      local o = _Bawq26djo[_BXRmPMbTq-1]
      _Bawq26djo[_BXRmPMbTq-1] = _Brvm2z8lH(o, k)
      _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 14 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      local n = A
      if n < 0 then n = _BXRmPMbTq end
      local res = {n = n}
      for i = 1, n do res[i] = _Bawq26djo[_BXRmPMbTq-n+i] end
      return res
    elseif _B8WZFHRin == 33 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = _BgHplWPVR(_BWivaOmCt[A])
    elseif _B8WZFHRin == 6 then
      local b = _Bawq26djo[_BXRmPMbTq]; local a = _Bawq26djo[_BXRmPMbTq-1]
      _Bawq26djo[_BXRmPMbTq-1] = _BoBmE9a3J("-", a, b); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 26 then
      local b = _Bawq26djo[_BXRmPMbTq]; local a = _Bawq26djo[_BXRmPMbTq-1]
      _Bawq26djo[_BXRmPMbTq-1] = _BoBmE9a3J("*", a, b); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 1 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      B = _BRMzLp9ds[_B4Pb6126r-2]
      local v = _Bawq26djo[_BXRmPMbTq]; _BXRmPMbTq = _BXRmPMbTq - 1
      _BDpS94yCI(_BZ0WhWx9u[A], _BZ0WhWx9u[B], v)
    elseif _B8WZFHRin == 0 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      B = _BRMzLp9ds[_B4Pb6126r-2]
      local v = _Bawq26djo[_BXRmPMbTq]; _BXRmPMbTq = _BXRmPMbTq - 1
      _BDpS94yCI(_BZ0WhWx9u[A], _BWivaOmCt[B], v)
    elseif _B8WZFHRin == 4 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      B = _BRMzLp9ds[_B4Pb6126r-2]
      local cnt = A
      local base = B
      local n = _BXRmPMbTq - base
      if n > cnt then
        _BXRmPMbTq = base + cnt
      elseif n < cnt then
        for i = n+1, cnt do _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = nil end
      end
    elseif _B8WZFHRin == 58 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      B = _BRMzLp9ds[_B4Pb6126r-2]
      local step = _Bawq26djo[_BXRmPMbTq]; local limit = _Bawq26djo[_BXRmPMbTq-1]; local start = _Bawq26djo[_BXRmPMbTq-2]
      _BXRmPMbTq = _BXRmPMbTq - 3
      _BvdCnxAGv[A] = {limit = limit, step = step, index = start, slot = B}
      if _BkBeqCC3z[B] then _B8GzcqKEp[B] = {v = start} else _B8GzcqKEp[B] = start end
    elseif _B8WZFHRin == 44 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      local var = _Bawq26djo[_BXRmPMbTq]; local s = _Bawq26djo[_BXRmPMbTq-1]; local f = _Bawq26djo[_BXRmPMbTq-2]
      _BXRmPMbTq = _BXRmPMbTq - 3
      _BvdCnxAGv[A] = {f, s, var}
    elseif _B8WZFHRin == 17 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      B = _BRMzLp9ds[_B4Pb6126r-2]
      C = _BRMzLp9ds[_B4Pb6126r-1]
      local c = _BvdCnxAGv[A]
      local res = _BEGc71YpF(c[1], c, 1, 2)
      local rn = res.n
      for i = 1, B do
        local slot = C + i - 1
        local v = (i <= rn) and res[i] or nil
        if _BkBeqCC3z[slot] then _B8GzcqKEp[slot] = {v = v} else _B8GzcqKEp[slot] = v end
      end
      c[3] = (rn >= 1) and res[1] or nil
    elseif _B8WZFHRin == 27 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _BZ0WhWx9u[A] = _Bawq26djo[_BXRmPMbTq]; _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 57 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = _BZ0WhWx9u[A]
    elseif _B8WZFHRin == 31 then
      _Bawq26djo[_BXRmPMbTq-1] = _BgFcK2AWL(_Bawq26djo[_BXRmPMbTq-1], _Bawq26djo[_BXRmPMbTq]); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 38 then
      _Bawq26djo[_BXRmPMbTq-1] = _Bluxs2DlM(_Bawq26djo[_BXRmPMbTq-1], _Bawq26djo[_BXRmPMbTq]); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 34 then
      _Bawq26djo[_BXRmPMbTq-1] = _BuWbLJ1SN(_Bawq26djo[_BXRmPMbTq-1], _Bawq26djo[_BXRmPMbTq]); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 41 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _BXRmPMbTq = _BXRmPMbTq - A
    elseif _B8WZFHRin == 54 then
      _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = _Bawq26djo[_BXRmPMbTq-1]
    elseif _B8WZFHRin == 43 then
      local b = _Bawq26djo[_BXRmPMbTq]; local a = _Bawq26djo[_BXRmPMbTq-1]
      _Bawq26djo[_BXRmPMbTq-1] = _BoBmE9a3J("/", a, b); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 63 then
      local b = _Bawq26djo[_BXRmPMbTq]; local a = _Bawq26djo[_BXRmPMbTq-1]
      _Bawq26djo[_BXRmPMbTq-1] = _BoBmE9a3J("//", a, b); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 23 then
      local b = _Bawq26djo[_BXRmPMbTq]; local a = _Bawq26djo[_BXRmPMbTq-1]
      _Bawq26djo[_BXRmPMbTq-1] = _BoBmE9a3J("%", a, b); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 11 then
      local b = _Bawq26djo[_BXRmPMbTq]; local a = _Bawq26djo[_BXRmPMbTq-1]
      _Bawq26djo[_BXRmPMbTq-1] = _BoBmE9a3J("^", a, b); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 7 then
      _Bawq26djo[_BXRmPMbTq] = _BGgLVHmSO(_Bawq26djo[_BXRmPMbTq])
    elseif _B8WZFHRin == 10 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      local n = A
      local r = _Bawq26djo[_BXRmPMbTq-n+1]
      for i = _BXRmPMbTq-n+2, _BXRmPMbTq do r = _BoBmE9a3J("..", r, _Bawq26djo[i]) end
      _Bawq26djo[_BXRmPMbTq-n+1] = r
      _BXRmPMbTq = _BXRmPMbTq - n + 1
    elseif _B8WZFHRin == 22 then
      _Bawq26djo[_BXRmPMbTq-1] = not _BgFcK2AWL(_Bawq26djo[_BXRmPMbTq-1], _Bawq26djo[_BXRmPMbTq]); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 56 then
      _Bawq26djo[_BXRmPMbTq-1] = _Bluxs2DlM(_Bawq26djo[_BXRmPMbTq], _Bawq26djo[_BXRmPMbTq-1]); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 53 then
      _Bawq26djo[_BXRmPMbTq-1] = _BuWbLJ1SN(_Bawq26djo[_BXRmPMbTq], _Bawq26djo[_BXRmPMbTq-1]); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 59 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      local n = A
      if n < 0 then n = #_BzsNMuzJx end
      if A < 0 then _BqQwCMvWw = #_BzsNMuzJx end
      for i = 1, n do _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = _BzsNMuzJx[i] end
    elseif _B8WZFHRin == 3 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      local p = _Bz3jR2DYY[A]
      local _BAZIfM5M12 = {}
      for i = 0, p._BD8ujRQq1H - 1 do
        local d = p._BUyn8JbC11[i]
        if d[1] then _BAZIfM5M12[i] = _B8GzcqKEp[d[2]] else _BAZIfM5M12[i] = _BUyn8JbC11[d[2]] end
      end
      _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = _B4PaZDF2G(A, _BAZIfM5M12)
    elseif _B8WZFHRin == 35 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      B = _BRMzLp9ds[_B4Pb6126r-2]
      C = _BRMzLp9ds[_B4Pb6126r-1]
      local n = A
      if n < 0 then n = C + _BqQwCMvWw end
      local name = _Bawq26djo[_BXRmPMbTq-n]
      local obj = _Bawq26djo[_BXRmPMbTq-n-1]
      local base = _BXRmPMbTq - n
      _BXRmPMbTq = _BXRmPMbTq - n - 2
      local res
      local mt = _Ba6gMNs21l(obj)
      if _BMcKbwdG1d(obj) ~= "table" and _BMcKbwdG1d(mt) == "table" then
        local nc = _BzqotTTl1j(mt, "__namecall")
        if nc ~= nil then
          res = _BbEybxmDQ(nc(_BW1HS70p1V(_Bawq26djo, base-1, base+n)))
        end
      end
      if res == nil then
        local m = _Brvm2z8lH(obj, name)
        if _BMcKbwdG1d(m) == "function" then
          _Bawq26djo[base] = obj
          res = _BbEybxmDQ(m(_BW1HS70p1V(_Bawq26djo, base, base+n)))
        else
          res = _BEGc71YpF(m, _Bawq26djo, base, n)
        end
      end
      local rn = res.n
      if B < 0 then
        _BqQwCMvWw = rn
        for i = 1, rn do _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = v
        end
      end
    elseif _B8WZFHRin == 8 then
      _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = {}
    elseif _B8WZFHRin == 48 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      B = _BRMzLp9ds[_B4Pb6126r-2]
      C = _BRMzLp9ds[_B4Pb6126r-1]
      local t = _Bawq26djo[C]
      local n = B
      if n < 0 then n = _BXRmPMbTq - C end
      for i = 1, n do t[A+i-1] = _Bawq26djo[C+i] end
      _BXRmPMbTq = C
    elseif _B8WZFHRin == 60 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      local v = _Bawq26djo[_BXRmPMbTq]; _BXRmPMbTq = _BXRmPMbTq - 1
      _BDpS94yCI(_Bawq26djo[_BXRmPMbTq], _BWivaOmCt[A], v)
    elseif _B8WZFHRin == 49 then
      _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = nil
    elseif _B8WZFHRin == 2 then
      _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = true
    elseif _B8WZFHRin == 62 then
      _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = false
    elseif _B8WZFHRin == 25 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = _B8GzcqKEp[A].v
    elseif _B8WZFHRin == 13 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _B8GzcqKEp[A].v = _Bawq26djo[_BXRmPMbTq]; _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 51 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _BXRmPMbTq = _BXRmPMbTq + 1; _Bawq26djo[_BXRmPMbTq] = _BUyn8JbC11[A].v
    elseif _B8WZFHRin == 19 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _BUyn8JbC11[A].v = _Bawq26djo[_BXRmPMbTq]; _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 5 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      _BLVDusXzS(_BWivaOmCt[A], _Bawq26djo[_BXRmPMbTq]); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 28 then
      _Bawq26djo[_BXRmPMbTq] = _BQck5DEYK(_Bawq26djo[_BXRmPMbTq])
    elseif _B8WZFHRin == 30 then
      _Bawq26djo[_BXRmPMbTq] = not _Bawq26djo[_BXRmPMbTq]
    elseif _B8WZFHRin == 20 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      if _Bawq26djo[_BXRmPMbTq] then _B4Pb6126r = A*4 + 1 end
      _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 9 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      local target = _BP2cNQ9i15._BGVTok1Y10[_BWivaOmCt[A]]
      if target == nil then _B6zGRWHY1i("vm jump target lost #822") end
      _B4Pb6126r = target*4 + 1
    elseif _B8WZFHRin == 47 then
      local key = _Bawq26djo[_BXRmPMbTq]; _BXRmPMbTq = _BXRmPMbTq - 1
      local v = _Bawq26djo[_BXRmPMbTq]; _BXRmPMbTq = _BXRmPMbTq - 1
      _BDpS94yCI(_Bawq26djo[_BXRmPMbTq], key, v)
    elseif _B8WZFHRin == 29 then
      _Bawq26djo[_BXRmPMbTq-1] = _BP1QdCez1X(_Bawq26djo[_BXRmPMbTq-1], _Bawq26djo[_BXRmPMbTq]); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 24 then
      _Bawq26djo[_BXRmPMbTq-1] = _BRLL1KgH1Y(_Bawq26djo[_BXRmPMbTq-1], _Bawq26djo[_BXRmPMbTq]); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 52 then
      _Bawq26djo[_BXRmPMbTq-1] = _BWmELrJp1W(_Bawq26djo[_BXRmPMbTq-1], _Bawq26djo[_BXRmPMbTq]); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 37 then
      _Bawq26djo[_BXRmPMbTq] = _BkRJCO5o1Z(_Bawq26djo[_BXRmPMbTq])
    elseif _B8WZFHRin == 50 then
      _Bawq26djo[_BXRmPMbTq-1] = _B35Ux0ub1a(_Bawq26djo[_BXRmPMbTq-1], _Bawq26djo[_BXRmPMbTq]); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 46 then
      _Bawq26djo[_BXRmPMbTq-1] = _BPkHI26h1b(_Bawq26djo[_BXRmPMbTq-1], _Bawq26djo[_BXRmPMbTq]); _BXRmPMbTq = _BXRmPMbTq - 1
    elseif _B8WZFHRin == 15 then
      A = _BRMzLp9ds[_B4Pb6126r-3]
      B = _BRMzLp9ds[_B4Pb6126r-2]
      for i = B, 1, -1 do
        local slot = A+i-1
        local v = _Bawq26djo[_BXRmPMbTq]; _BXRmPMbTq = _BXRmPMbTq - 1
        if _BkBeqCC3z[slot] then _B8GzcqKEp[slot].v = v else _B8GzcqKEp[slot] = v end
      end
    else
      _B6zGRWHY1i("illegal instruction #341 " .. _Bg7AfqJ21f(_B8WZFHRin))
    end
  end
end

return function()
  local _BSwPbLb714, _B1GuKzC1k = _BW1YWpEgi()
  if not _BSwPbLb714 then error("_BYqJ5R7e1") end
  _Bz3jR2DYY = _BSwPbLb714
  _BBJxQOtyX = _B1GuKzC1k
  if not _B4FQuFFgb() then error("_BYqJ5R7e1") end
  local r = _BiaXjV2VE(0, {}, {}, 0, 0)
  if not _BLpfYYCEc() then error("_BYqJ5R7e1") end
  return r
end
end)()
_Bl0RfuMi1t()
