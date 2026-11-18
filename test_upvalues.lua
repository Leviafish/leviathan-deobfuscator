local _B8RXD3pF1t=(function()
local _BCZ0WhWxd = {
  "iGJlw0jdFyybOahzzJAED6fGhnZQOnF+ZMwAsVEWPl8dy5nhsvyK+o4utbTSjV5OmBBXXxcjT2uXYG7o2tZLi5az1JJiZZdOUFGGbcsF9/gxQwAEoZZZNQFsxgKpOPiKFcezRZFnkTdmZ5nADnjyZlw5Hjj9IryDQEiBZW/iPbkgxZb6bMdONfL+5Kb55BHBCyUuLRIA5BJBCvL1VDIigs7Fzts4ziPUOjwzemHaaeteDn8aW3dB6B6zuqLidwrRnupYZJUV8z6yB66SGoNi8zPki3TaQX8q5EljuuVzMuQJ/63Ta6oskaSnVg/zo7ixbaoPkTGnKWD6ti1qlmitaphzNDJ/Jd2lIHiPkFUzOWD6t8wTBpzJphizx8hHkW2DH6o6fdizC8dVahSrz/gJUjfzLW/TTi2sCDzlMmizl8fInd1sBpotkahzfNwlnt+ktpoAG/JAu7mqa6+XJDhkCgAnqjUv/u2XOaoIp/JA4TXlJioh4FoACmWzx0SxkW2PIDi6fdizOWD6ti1AbThtTphzRgHnJDhJa6hXsDAnqKrXJd2nS8hPvVizY6XnJjvvio/MqjozQQWz/Wn/YDzARBVzM8dlnjvvio2bwd1z6ofTa8QSmNhP3SWzY6XnJK2qlmzIp/JAuNoDa6+XJDhk8aqio//MsHiPkFUzOWD6t8wTBpzJhSRiQ//VdNhPJd2n26XnJK2hgpoPfSgn96vpJjvMt6fvsBrzoQWz/WYAje8tGi1v/u2XOaoIp/JA4TXlJiiaiJ6trVnakW3XXmzSNzJlz6+XJVD9vdiAZKXnD0QDaovkjNV/rTGnKWnckSiHXdzINouicHsjj6rnfmzk1ThzzzzzzzzzzJztTIvuK2iOwkHpI/JnZaoFoxnNc/UAATWW8jKZXbsUzYQj0cNZKZNFOakutk/buaIltgjerInso9w28THAniRW5bOKTMko0hFPdtNJI+yoa3PRi4DcAFj9h2JVbmKHX3USABE9+vZFGo80vQZLLReer2jLVAb7+w4Vfv+ftfLPS9LnnK2AbThaEDzzj6vzz8VqT6ok1k0tTs0zoQiz/zzjjy9lZYfid38Lxe9UWKPmyQw9lvduvdD9uZ8ChZmnAYb7ztPOYJwc0RY6n0LXnK2lbahaEDzzDGitaKnxRaoPqjoza7htTiYpnDzKjcF8NTZLi5g/bcU3mkp3lZb6bMuMFMpQPuln7ZFn"
}
local _B9vdCnxAe = {78,0,167,199,234}
local _BGqQwCMvf = "ziho6u08DWVdTKtjJ3vfsEMeP1rUkRq4/2GQp79NHgSmaBxFnYXwIClyA5+LbOcZ"

local _BhrH0ti31L = string
local _BsMcKbwd1M = table
local _BGR9cFmm1N = math
local _Bag7AfqJ1O = bit32
local _B2gF5Y501P = os
local _BiaUvuDM1Q = _BhrH0ti31L.char
local _Bz6zGRWH1R = _BhrH0ti31L.byte
local _BYzqotTT1S = _BhrH0ti31L.sub
local _BlGUHLWh1T = _BsMcKbwd1M.concat
local _BTa6gMNs1U = _BsMcKbwd1M.unpack
local _B26rIxre1V = _BTa6gMNs1U or unpack
local _BYPyh39Q1W = _Bag7AfqJ1O.bxor
local _BrQzZi691X = _Bag7AfqJ1O.band
local _B8j4mMud1Y = _Bag7AfqJ1O.bor
local _B4yPQoEq1Z = _Bag7AfqJ1O.bnot
local _BaexRwNw1a = _Bag7AfqJ1O.lshift
local _BcVIw7CS1b = _Bag7AfqJ1O.rshift
local _BI633uJq1c = _BGR9cFmm1N.floor
local C_MAX = _BGR9cFmm1N.max
local C_MIN = _BGR9cFmm1N.min
local _B1Xl0Rfu1d = type
local _BMiGifOZ1e = tonumber
local _By56Wqwa1f = tostring
local _BrXDjwn71g = select
local _BpZ5UHlv1h = pcall
local _Beo6bnoX1i = error
local _B3HMkAGg1j = rawget
local _BDhvZ7UL1k = rawset
local _BJoBsSxC1l = getmetatable
local _BK1WMHsH1m = setmetatable
local _BcTdRklF1n = print
local _BButoeiw1o = getgenv
local _BcH63Of11p = getfenv
local _BxCY2t9j1q = debug
local _B4naEgRF1r = _B2gF5Y501P.clock
local _BqOwMcYe1s = _B2gF5Y501P.time

local function _BjbUc7pKQ(...) return {n = _BrXDjwn71g('#', ...), ...} end

local function _BWzsNMuzg(s)
  local _B6b8pKh117 = {}
  for i = 0, 63 do _B6b8pKh117[_Bz6zGRWH1R(_BGqQwCMvf, i+1)] = i end
  local o = {}
  local n = 0
  local i = 1
  local t = s:gsub("=+$", "")
  local len = #t
  while i + 3 <= len do
    local a = _B6b8pKh117[_Bz6zGRWH1R(t,i)] local b = _B6b8pKh117[_Bz6zGRWH1R(t,i+1)] local c = _B6b8pKh117[_Bz6zGRWH1R(t,i+2)] local d = _B6b8pKh117[_Bz6zGRWH1R(t,i+3)]
    local v = a*262144 + b*4096 + c*64 + d
    o[n+1] = _BI633uJq1c(v/65536)%256 o[n+2] = _BI633uJq1c(v/256)%256 o[n+3] = v%256
    n = n + 3 i = i + 4
  end
  local rem = len - i + 1
  if rem == 3 then
    local a = _B6b8pKh117[_Bz6zGRWH1R(t,i)] local b = _B6b8pKh117[_Bz6zGRWH1R(t,i+1)] local c = _B6b8pKh117[_Bz6zGRWH1R(t,i+2)]
    local v = a*4096 + b*64 + c
    o[n+1] = _BI633uJq1c(v/1024)%256 o[n+2] = _BI633uJq1c(v/4)%256 n = n + 2
  elseif rem == 2 then
    local a = _B6b8pKh117[_Bz6zGRWH1R(t,i)] local b = _B6b8pKh117[_Bz6zGRWH1R(t,i+1)]
    local v = a*64 + b
    o[n+1] = _BI633uJq1c(v/16)%256 n = n + 1
  end
  return o
end

local function _BJOoUtxsh(_B4tF1sV518, anchor)
  local effectiveSecret = _B9vdCnxAe[1]
  local secret = effectiveSecret
  local variant = _B9vdCnxAe[2]
  local k1 = (secret % 3) + 1
  local k2 = (secret % 3) + 2
  local eff
  if variant == k1 then eff = 0
  elseif variant == k2 then eff = 1
  else eff = 2 end
  local add = _B9vdCnxAe[4]
  local mult = _B9vdCnxAe[3]
  local rot = _B9vdCnxAe[5]
  local out = {}
  local k = effectiveSecret
  for j = 1, #_B4tF1sV518 do
    local b = _B4tF1sV518[j]
    local p
    if eff == 0 then p = _BYPyh39Q1W(b, k) k = _BrQzZi691X(k*mult + b + add, 255)
    elseif eff == 1 then p = _BrQzZi691X(b - k, 255) k = _BrQzZi691X(k*mult + p + add, 255)
    else p = _BrQzZi691X(_BYPyh39Q1W(b, k) + rot, 255) k = _BrQzZi691X(k + b, 255) end
    out[j] = p
  end
  return out
end

local _BC1GuKzCT
local _Bs8WZFHRW
local _BT4Pb612a = true
do
  local function tryenv(f) local ok, e = _BpZ5UHlv1h(f) if ok and _B1Xl0Rfu1d(e) == "table" then return e end return nil end
  local candidates = {}
  if not _BT4Pb612a then
    if _B1Xl0Rfu1d(_BButoeiw1o) == "function" then candidates[#candidates+1] = tryenv(function() return _BButoeiw1o() end) end
    if _B1Xl0Rfu1d(_BcH63Of11p) == "function" then candidates[#candidates+1] = tryenv(function() return _BcH63Of11p(0) end) end
    if _B1Xl0Rfu1d(_G) == "table" then candidates[#candidates+1] = _G end
  end
  for i = 1, #candidates do
    local e = candidates[i]
    if e.string == _BhrH0ti31L and e.table == _BsMcKbwd1M and e.math == _BGR9cFmm1N then
      _BC1GuKzCT = e
      break
    end
  end
  if _B1Xl0Rfu1d(_BcH63Of11p) == "function" then
    for _, _BMdtiQN1m in ipairs({0, 1}) do
      local e = tryenv(function() return _BcH63Of11p(_BMdtiQN1m) end)
      if e and e.string == _BhrH0ti31L and e.table == _BsMcKbwd1M then
        _Bs8WZFHRW = e
        break
      end
    end
  end
  if not _Bs8WZFHRW and _B1Xl0Rfu1d(_G) == "table" then _Bs8WZFHRW = _G end
  if not _Bs8WZFHRW and _B1Xl0Rfu1d(_BButoeiw1o) == "function" then
    _Bs8WZFHRW = tryenv(function() return _BButoeiw1o() end)
  end
end

local _B1kFrin8U, _BnrgYwVvV

local function _BVW1YWpER(name)
  if _BC1GuKzCT then return _BC1GuKzCT[name] end
  if _Bs8WZFHRW then return _Bs8WZFHRW[name] end
  return nil
end

local function _BgxEdUexS(name, value)
  if _BC1GuKzCT then _BC1GuKzCT[name] = value return end
  if _Bs8WZFHRW then _Bs8WZFHRW[name] = value return end
end

local function _Byz3jR2DH(obj, key)
  local ok, res = _BpZ5UHlv1h(function() return obj[key] end)
  if ok then return res end
  _Beo6bnoX1i(res, 0)
end

local function _BYPeQoLYI(obj, key, value)
  local ok, res = _BpZ5UHlv1h(function() obj[key] = value end)
  if ok then return end
  _Beo6bnoX1i(res, 0)
end

local function _BFMZdPGnJ(_BKSwPbLbn, a, b)
  local ta, tb = _B1Xl0Rfu1d(a), _B1Xl0Rfu1d(b)
  if ta == "number" and tb == "number" then
    if _BKSwPbLbn == "+" then return a + b end
    if _BKSwPbLbn == "-" then return a - b end
    if _BKSwPbLbn == "*" then return a * b end
    if _BKSwPbLbn == "/" then return a / b end
    if _BKSwPbLbn == "//" then return _BI633uJq1c(a / b) end
    if _BKSwPbLbn == "%" then return a - _BI633uJq1c(a / b) * b end
    if _BKSwPbLbn == "^" then return a ^ b end
  end
  if _BKSwPbLbn == ".." and ta == "string" and tb == "string" then return a .. b end
  local ok, res = _BpZ5UHlv1h(function()
    if _BKSwPbLbn == "+" then return a + b end
    if _BKSwPbLbn == "-" then return a - b end
    if _BKSwPbLbn == "*" then return a * b end
    if _BKSwPbLbn == "/" then return a / b end
    if _BKSwPbLbn == "//" then return a // b end
    if _BKSwPbLbn == "%" then return a % b end
    if _BKSwPbLbn == "^" then return a ^ b end
    return a .. b
  end)
  if ok then return res end
  _Beo6bnoX1i(res, 0)
end

local function _Bg4FQuFFK(v)
  if _B1Xl0Rfu1d(v) == "number" then return -v end
  local ok, res = _BpZ5UHlv1h(function() return -v end)
  if ok then return res end
  _Beo6bnoX1i(res, 0)
end

local function _BgLpfYYCL(a, b)
  return a == b
end

local function _BEJk9VxZM(a, b)
  local ta, tb = _B1Xl0Rfu1d(a), _B1Xl0Rfu1d(b)
  if ta == "number" and tb == "number" then return a < b end
  if ta == "string" and tb == "string" then return a < b end
  local ok, res = _BpZ5UHlv1h(function() return a < b end)
  if ok then return res end
  _Beo6bnoX1i(res, 0)
end

local function _BFV41HEKN(a, b)
  local ta, tb = _B1Xl0Rfu1d(a), _B1Xl0Rfu1d(b)
  if ta == "number" and tb == "number" then return a <= b end
  if ta == "string" and tb == "string" then return a <= b end
  local ok, res = _BpZ5UHlv1h(function() return a <= b end)
  if ok then return res end
  _Beo6bnoX1i(res, 0)
end

local function _B9wFYnU9O(v)
  local ok, res = _BpZ5UHlv1h(function() return #v end)
  if ok then return res end
  _Beo6bnoX1i(res, 0)
end

local function _BPlV0emxD(b)
  local p = 1
  local function u8() local v = b[p]; p = p + 1; return v end
  local function _B3gRD48F19()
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
  local function _Bpkm7ID31A()
    local u = _B3gRD48F19()
    if u % 2 == 1 then return -((u + 1) / 2) else return u / 2 end
  end
  local function _B4tF1sV518(n)
    if n <= 0 then return "" end
    local t = {}
    for i = 1, n do t[i] = _BiaUvuDM1Q(b[p+i-1]) end
    p = p + n
    return _BlGUHLWh1T(t)
  end
  if _B4tF1sV518(4) ~= "2Z8L" then _Beo6bnoX1i("vm image rejected #353") end
  local _BTW7lKB71B = _B3gRD48F19()
  local _BNgIHwrJ14 = {}
  for i = 1, _BTW7lKB71B do
    local params = _B3gRD48F19()
    local _Bo35Ux0u1J = u8()
    local _BWW1HS701E = _B3gRD48F19()
    local nt = _B3gRD48F19()
    local _BpWmELrJ1F = _B3gRD48F19()
    local _BpP1QdCe1G = _B3gRD48F19()
    local _BHD8ujRQ10 = {}
    for k = 1, _BpP1QdCe1G do
      local name = _B4tF1sV518(_B3gRD48F19())
      _BHD8ujRQ10[name] = _B3gRD48F19()
    end
    local _BzRLL1Kg1H = _B3gRD48F19()
    local up = {}
    for k = 1, _BzRLL1Kg1H do
      local pl = u8()
      local idx = _B3gRD48F19()
      up[k-1] = {pl == 1, idx}
    end
    local _BHkRJCO51I = _B3gRD48F19()
    local _B7deq1rDy = {}
    local _BpsoLMB2z = {}
    for k = 1, _BHkRJCO51I do
      local s = _B3gRD48F19()
      _B7deq1rDy[k] = s
      _BpsoLMB2z[s] = true
    end
    local _BO9ny7UJ1D = _B3gRD48F19()
    local _BJ8a82Fjt = {}
    for k = 1, _BO9ny7UJ1D do
      local t = u8()
      if t == 0 then _BJ8a82Fjt[k-1] = nil
      elseif t == 1 then _BJ8a82Fjt[k-1] = false
      elseif t == 2 then _BJ8a82Fjt[k-1] = true
      elseif t == 3 then
        local txt = _B4tF1sV518(_B3gRD48F19())
        local v = _BMiGifOZ1e(txt)
        if v == nil then
          if txt == "inf" then v = _BGR9cFmm1N.huge
          elseif txt == "-inf" then v = -_BGR9cFmm1N.huge
          elseif txt == "nan" then v = 0/0
          else v = 0 end
        end
        _BJ8a82Fjt[k-1] = v
      elseif t == 4 then _BJ8a82Fjt[k-1] = _B4tF1sV518(_B3gRD48F19())
      else _Beo6bnoX1i("corrupt vm constant #173") end
    end
    local _BjLKC6oQ1C = _B3gRD48F19()
    local _BNttsoXss = {}
    for k = 1, _BjLKC6oQ1C do _BNttsoXss[k] = _Bpkm7ID31A() end
    _BNgIHwrJ14[i-1] = {params = params, isVararg = _Bo35Ux0u1J == 1, _BWW1HS701E = _BWW1HS701E, nt = nt, _BpWmELrJ1F = _BpWmELrJ1F, _BzRLL1Kg1H = _BzRLL1Kg1H, _BqsV7YoU11 = up, _B7deq1rDy = _B7deq1rDy, _BpsoLMB2z = _BpsoLMB2z, _BJ8a82Fjt = _BJ8a82Fjt, _BNttsoXss = _BNttsoXss, _BHD8ujRQ10 = _BHD8ujRQ10}
  end
  local _BCAZIfM5l = _B3gRD48F19()
  local _BYUyn8Jbk = {}
  for k = 1, _BCAZIfM5l do _BYUyn8Jbk[k] = _B4tF1sV518(_B3gRD48F19()) end
  return _BNgIHwrJ14, _BYUyn8Jbk
end

local function _B3kBeqCCi()
  local _BYqJ5R7e1 = 600695863; local _BzYDHm5K2 = 226195217*1;
  local _B3GVTok1j = _BYqJ5R7e1 or 0
  local plain = _BJOoUtxsh(_BWzsNMuzg(_BlGUHLWh1T(_BCZ0WhWxd)), _B3GVTok1j)
local sum = 0
for j = 1, #plain do
local b = plain[j]
sum = _BrQzZi691X(sum + b * 65599, 4294967295)
sum = _BYPyh39Q1W(sum, _BcVIw7CS1b(sum, 13))
sum = _BrQzZi691X(sum * 31 + 1, 4294967295)
end
  if _BYPyh39Q1W(_BYPyh39Q1W(sum,_B9vdCnxAe[1]),_BYqJ5R7e1)~=1471624675 then return nil end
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
if _B1Xl0Rfu1d(_BhrH0ti31L.char)~="function" or _B1Xl0Rfu1d(_BsMcKbwd1M.concat)~="function" or _B1Xl0Rfu1d(_Bag7AfqJ1O.bxor)~="function" then return nil end
local _mon7055=0
local function _tick() _mon7055=_mon7055+1 if _mon7055>50000000 then return nil end end
if _BxCY2t9j1q and _BxCY2t9j1q.sethook then pcall(function() return debug.sethook(_tick,"",100000) end) end
local _op7838=_BI633uJq1c(3.14159*1000)==3141 if not _op7838 then return nil end
local _op7926=_Bag7AfqJ1O.band(4294967295,4294967295)==4294967295 if not _op7926 then return nil end
local _op3999=(256*256-65536)==0 if not _op3999 then return nil end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(string.char) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(string.byte) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(string.sub) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(string.find) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(string.len) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(table.concat) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(table.insert) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(table.remove) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(bit32.bxor) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(bit32.band) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(bit32.bor) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(bit32.rshift) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(bit32.lshift) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(math.floor) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(math.max) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(math.min) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(loadstring) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(pcall) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(xpcall) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(error) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(getmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(setmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(rawget) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(rawset) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(rawequal) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(rawlen) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(next) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(pairs) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(ipairs) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(select) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(type) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(tostring) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(tonumber) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local i=_BxCY2t9j1q.getinfo(debug.getmetatable) if i and i.source and i.source~="=[C]" then return nil end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local _h=debug.getinfo if _B1Xl0Rfu1d(_h)=="function" then local i=_BxCY2t9j1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local _h=debug.gethook if _B1Xl0Rfu1d(_h)=="function" then local i=_BxCY2t9j1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local _h=debug.getupvalue if _B1Xl0Rfu1d(_h)=="function" then local i=_BxCY2t9j1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
if _BxCY2t9j1q and _B1Xl0Rfu1d(_BxCY2t9j1q.getinfo)=="function" then local _h=debug.setupvalue if _B1Xl0Rfu1d(_h)=="function" then local i=_BxCY2t9j1q.getinfo(_h) if i and i.source and i.source~="=[C]" then return nil end end end
  return _BPlV0emxD(plain)
end

local function _B6RMzLp9b()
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
if select ~= _BrXDjwn71g then return false end
if rawget ~= _B3HMkAGg1j then return false end
if rawset ~= _BDhvZ7UL1k then return false end
if type ~= _B1Xl0Rfu1d then return false end
if tonumber ~= _BMiGifOZ1e then return false end
if tostring ~= _By56Wqwa1f then return false end
if pcall ~= _BpZ5UHlv1h then return false end
if error ~= _Beo6bnoX1i then return false end
if getmetatable ~= _BJoBsSxC1l then return false end
if setmetatable ~= _BK1WMHsH1m then return false end
if _BC1GuKzCT then
if _BC1GuKzCT.string ~= _BhrH0ti31L then return false end
if _BC1GuKzCT.table ~= _BsMcKbwd1M then return false end
if _BC1GuKzCT.math ~= _BGR9cFmm1N then return false end
end
local _op8220=_Bag7AfqJ1O.bxor(65535,65535)==0 if not _op8220 then return false end
local _op1881=(2^16-65536)==0 if not _op1881 then return false end
  return true
end

local function _BdWivaOmc()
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
local _op8956=#"Leviathan"==9 if not _op8956 then return false end
local _op4374=(17*23-391)==0 if not _op4374 then return false end
  return true
end

local _Bj8GzcqKY
local _Biawq26dX
local _BEXRmPMbZ = _BK1WMHsH1m({}, {__mode = "k"})
local _B9mdXRPxE

local function _Bi9mucTnF(f, src, base, n)
  if _B1Xl0Rfu1d(f) == "function" then
    local vm = _BEXRmPMbZ[f]
    if vm then return _B9mdXRPxE(vm[1], vm[2], src, base, n) end
    return _BjbUc7pKQ(f(_B26rIxre1V(src, base+1, base+n)))
  end
  local ok, res = _BpZ5UHlv1h(function() return _BjbUc7pKQ(f(_B26rIxre1V(src, base+1, base+n))) end)
  if ok then return res end
  _Beo6bnoX1i(res, 0)
end

local function _BUBJxQOtG(P, _BR6Ruwlo12)
  local f = function(...)
    local _BH3QG2Nq13 = {n = _BrXDjwn71g('#', ...), ...}
    local r = _B9mdXRPxE(P, _BR6Ruwlo12, _BH3QG2Nq13, 0, _BH3QG2Nq13.n)
    return _B26rIxre1V(r, 1, r.n)
  end
  _BEXRmPMbZ[f] = {P, _BR6Ruwlo12}
  return f
end

_B9mdXRPxE = function(P, _BqsV7YoU11, src, base, _BbPkHI261K)
  local _BQUkJ6Xd15 = _Bj8GzcqKY[P]
  local _BilikozGp = {}
  local _B7deq1rDy = _BQUkJ6Xd15._B7deq1rDy
  local _BpsoLMB2z = _BQUkJ6Xd15._BpsoLMB2z
  local np = _BQUkJ6Xd15.params
  for i = 1, np do _BilikozGp[i] = src[base+i] end
  for i = 1, #_B7deq1rDy do local s = _B7deq1rDy[i]; _BilikozGp[s] = {v = _BilikozGp[s]} end
  local _BnY7klq2x
  if _BQUkJ6Xd15.isVararg then
    _BnY7klq2x = {}
    local n = _BbPkHI261K - np
    if n > 0 then for i = 1, n do _BnY7klq2x[i] = src[base+np+i] end end
  end
  local _B04w1cENu = _BQUkJ6Xd15.nt > 0 and {} or nil
  local _BMdWsHnZv = _BQUkJ6Xd15._BpWmELrJ1F > 0 and {} or nil
  local _B7P2cNQ9o = {}
  local _BjPqN7Jlq = 0
  local _B2fZfMvVw = 0
  local _BNttsoXss = _BQUkJ6Xd15._BNttsoXss
  local _BJ8a82Fjt = _BQUkJ6Xd15._BJ8a82Fjt
  local _BMNG4oHbr = 1
  local A, B, C
  while true do
    local _BKSwPbLbn = _BNttsoXss[_BMNG4oHbr]
    _BMNG4oHbr = _BMNG4oHbr + 4
    if _BKSwPbLbn == 48 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = _BilikozGp[A]
    elseif _BKSwPbLbn == 28 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = _BJ8a82Fjt[A]
    elseif _BKSwPbLbn == 15 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _BilikozGp[A] = _B7P2cNQ9o[_BjPqN7Jlq]; _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 18 then
      local b = _B7P2cNQ9o[_BjPqN7Jlq]; local a = _B7P2cNQ9o[_BjPqN7Jlq-1]
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BFMZdPGnJ("+", a, b); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 17 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      B = _BNttsoXss[_BMNG4oHbr-2]
      local c = _BMdWsHnZv[A]
      local ok
      if c.step > 0 then ok = c.index <= c.limit else ok = c.index >= c.limit end
      if ok then
        if _BpsoLMB2z[c.slot] then _BilikozGp[c.slot] = {v = c.index} else _BilikozGp[c.slot] = c.index end
        _BMNG4oHbr = B*4 + 1
      end
    elseif _BKSwPbLbn == 46 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      B = _BNttsoXss[_BMNG4oHbr-2]
      local c = _BMdWsHnZv[A]
      c.index = c.index + c.step
      _BMNG4oHbr = B*4 + 1
    elseif _BKSwPbLbn == 56 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _BMNG4oHbr = A*4 + 1
    elseif _BKSwPbLbn == 58 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      if not _B7P2cNQ9o[_BjPqN7Jlq] then _BMNG4oHbr = A*4 + 1 end
      _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 38 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      B = _BNttsoXss[_BMNG4oHbr-2]
      C = _BNttsoXss[_BMNG4oHbr-1]
      local n = A
      if n < 0 then n = C + _B2fZfMvVw end
      local f = _B7P2cNQ9o[_BjPqN7Jlq-n]
      _BjPqN7Jlq = _BjPqN7Jlq - n - 1
      local res = _Bi9mucTnF(f, _B7P2cNQ9o, _BjPqN7Jlq+1, n)
      local rn = res.n
      if B < 0 then
        _B2fZfMvVw = rn
        for i = 1, rn do _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = v
        end
      end
    elseif _BKSwPbLbn == 30 or _BKSwPbLbn == 57 then
      local k = _B7P2cNQ9o[_BjPqN7Jlq]
      local o = _B7P2cNQ9o[_BjPqN7Jlq-1]
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _Byz3jR2DH(o, k)
      _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 26 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      local n = A
      if n < 0 then n = _BjPqN7Jlq end
      local res = {n = n}
      for i = 1, n do res[i] = _B7P2cNQ9o[_BjPqN7Jlq-n+i] end
      return res
    elseif _BKSwPbLbn == 12 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = _BVW1YWpER(_BJ8a82Fjt[A])
    elseif _BKSwPbLbn == 41 then
      local b = _B7P2cNQ9o[_BjPqN7Jlq]; local a = _B7P2cNQ9o[_BjPqN7Jlq-1]
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BFMZdPGnJ("-", a, b); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 3 then
      local b = _B7P2cNQ9o[_BjPqN7Jlq]; local a = _B7P2cNQ9o[_BjPqN7Jlq-1]
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BFMZdPGnJ("*", a, b); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 43 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      B = _BNttsoXss[_BMNG4oHbr-2]
      local v = _B7P2cNQ9o[_BjPqN7Jlq]; _BjPqN7Jlq = _BjPqN7Jlq - 1
      _BYPeQoLYI(_B04w1cENu[A], _B04w1cENu[B], v)
    elseif _BKSwPbLbn == 9 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      B = _BNttsoXss[_BMNG4oHbr-2]
      local v = _B7P2cNQ9o[_BjPqN7Jlq]; _BjPqN7Jlq = _BjPqN7Jlq - 1
      _BYPeQoLYI(_B04w1cENu[A], _BJ8a82Fjt[B], v)
    elseif _BKSwPbLbn == 22 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      B = _BNttsoXss[_BMNG4oHbr-2]
      local cnt = A
      local base = B
      local n = _BjPqN7Jlq - base
      if n > cnt then
        _BjPqN7Jlq = base + cnt
      elseif n < cnt then
        for i = n+1, cnt do _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = nil end
      end
    elseif _BKSwPbLbn == 16 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      B = _BNttsoXss[_BMNG4oHbr-2]
      local step = _B7P2cNQ9o[_BjPqN7Jlq]; local limit = _B7P2cNQ9o[_BjPqN7Jlq-1]; local start = _B7P2cNQ9o[_BjPqN7Jlq-2]
      _BjPqN7Jlq = _BjPqN7Jlq - 3
      _BMdWsHnZv[A] = {limit = limit, step = step, index = start, slot = B}
      if _BpsoLMB2z[B] then _BilikozGp[B] = {v = start} else _BilikozGp[B] = start end
    elseif _BKSwPbLbn == 19 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      local var = _B7P2cNQ9o[_BjPqN7Jlq]; local s = _B7P2cNQ9o[_BjPqN7Jlq-1]; local f = _B7P2cNQ9o[_BjPqN7Jlq-2]
      _BjPqN7Jlq = _BjPqN7Jlq - 3
      _BMdWsHnZv[A] = {f, s, var}
    elseif _BKSwPbLbn == 35 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      B = _BNttsoXss[_BMNG4oHbr-2]
      C = _BNttsoXss[_BMNG4oHbr-1]
      local c = _BMdWsHnZv[A]
      local res = _Bi9mucTnF(c[1], c, 1, 2)
      local rn = res.n
      for i = 1, B do
        local slot = C + i - 1
        local v = (i <= rn) and res[i] or nil
        if _BpsoLMB2z[slot] then _BilikozGp[slot] = {v = v} else _BilikozGp[slot] = v end
      end
      c[3] = (rn >= 1) and res[1] or nil
    elseif _BKSwPbLbn == 5 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _B04w1cENu[A] = _B7P2cNQ9o[_BjPqN7Jlq]; _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 33 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = _B04w1cENu[A]
    elseif _BKSwPbLbn == 53 then
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BgLpfYYCL(_B7P2cNQ9o[_BjPqN7Jlq-1], _B7P2cNQ9o[_BjPqN7Jlq]); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 36 then
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BEJk9VxZM(_B7P2cNQ9o[_BjPqN7Jlq-1], _B7P2cNQ9o[_BjPqN7Jlq]); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 20 then
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BFV41HEKN(_B7P2cNQ9o[_BjPqN7Jlq-1], _B7P2cNQ9o[_BjPqN7Jlq]); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 7 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _BjPqN7Jlq = _BjPqN7Jlq - A
    elseif _BKSwPbLbn == 37 then
      _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = _B7P2cNQ9o[_BjPqN7Jlq-1]
    elseif _BKSwPbLbn == 34 then
      local b = _B7P2cNQ9o[_BjPqN7Jlq]; local a = _B7P2cNQ9o[_BjPqN7Jlq-1]
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BFMZdPGnJ("/", a, b); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 47 then
      local b = _B7P2cNQ9o[_BjPqN7Jlq]; local a = _B7P2cNQ9o[_BjPqN7Jlq-1]
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BFMZdPGnJ("//", a, b); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 4 then
      local b = _B7P2cNQ9o[_BjPqN7Jlq]; local a = _B7P2cNQ9o[_BjPqN7Jlq-1]
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BFMZdPGnJ("%", a, b); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 55 then
      local b = _B7P2cNQ9o[_BjPqN7Jlq]; local a = _B7P2cNQ9o[_BjPqN7Jlq-1]
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BFMZdPGnJ("^", a, b); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 8 then
      _B7P2cNQ9o[_BjPqN7Jlq] = _B9wFYnU9O(_B7P2cNQ9o[_BjPqN7Jlq])
    elseif _BKSwPbLbn == 52 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      local n = A
      local r = _B7P2cNQ9o[_BjPqN7Jlq-n+1]
      for i = _BjPqN7Jlq-n+2, _BjPqN7Jlq do r = _BFMZdPGnJ("..", r, _B7P2cNQ9o[i]) end
      _B7P2cNQ9o[_BjPqN7Jlq-n+1] = r
      _BjPqN7Jlq = _BjPqN7Jlq - n + 1
    elseif _BKSwPbLbn == 1 then
      _B7P2cNQ9o[_BjPqN7Jlq-1] = not _BgLpfYYCL(_B7P2cNQ9o[_BjPqN7Jlq-1], _B7P2cNQ9o[_BjPqN7Jlq]); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 11 then
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BEJk9VxZM(_B7P2cNQ9o[_BjPqN7Jlq], _B7P2cNQ9o[_BjPqN7Jlq-1]); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 61 then
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BFV41HEKN(_B7P2cNQ9o[_BjPqN7Jlq], _B7P2cNQ9o[_BjPqN7Jlq-1]); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 13 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      local n = A
      if n < 0 then n = #_BnY7klq2x end
      if A < 0 then _B2fZfMvVw = #_BnY7klq2x end
      for i = 1, n do _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = _BnY7klq2x[i] end
    elseif _BKSwPbLbn == 32 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      local p = _Bj8GzcqKY[A]
      local _BR6Ruwlo12 = {}
      for i = 0, p._BzRLL1Kg1H - 1 do
        local d = p._BqsV7YoU11[i]
        if d[1] then _BR6Ruwlo12[i] = _BilikozGp[d[2]] else _BR6Ruwlo12[i] = _BqsV7YoU11[d[2]] end
      end
      _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = _BUBJxQOtG(A, _BR6Ruwlo12)
    elseif _BKSwPbLbn == 45 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      B = _BNttsoXss[_BMNG4oHbr-2]
      C = _BNttsoXss[_BMNG4oHbr-1]
      local n = A
      if n < 0 then n = C + _B2fZfMvVw end
      local name = _B7P2cNQ9o[_BjPqN7Jlq-n]
      local obj = _B7P2cNQ9o[_BjPqN7Jlq-n-1]
      local base = _BjPqN7Jlq - n
      _BjPqN7Jlq = _BjPqN7Jlq - n - 2
      local res
      local mt = _BJoBsSxC1l(obj)
      if _B1Xl0Rfu1d(obj) ~= "table" and _B1Xl0Rfu1d(mt) == "table" then
        local nc = _B3HMkAGg1j(mt, "__namecall")
        if nc ~= nil then
          res = _BjbUc7pKQ(nc(_B26rIxre1V(_B7P2cNQ9o, base-1, base+n)))
        end
      end
      if res == nil then
        local m = _Byz3jR2DH(obj, name)
        if _B1Xl0Rfu1d(m) == "function" then
          _B7P2cNQ9o[base] = obj
          res = _BjbUc7pKQ(m(_B26rIxre1V(_B7P2cNQ9o, base, base+n)))
        else
          res = _Bi9mucTnF(m, _B7P2cNQ9o, base, n)
        end
      end
      local rn = res.n
      if B < 0 then
        _B2fZfMvVw = rn
        for i = 1, rn do _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = res[i] end
      else
        for i = 1, B do
          local v
          if i <= rn then v = res[i] end
          _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = v
        end
      end
    elseif _BKSwPbLbn == 50 then
      _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = {}
    elseif _BKSwPbLbn == 49 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      B = _BNttsoXss[_BMNG4oHbr-2]
      C = _BNttsoXss[_BMNG4oHbr-1]
      local t = _B7P2cNQ9o[C]
      local n = B
      if n < 0 then n = _BjPqN7Jlq - C end
      for i = 1, n do t[A+i-1] = _B7P2cNQ9o[C+i] end
      _BjPqN7Jlq = C
    elseif _BKSwPbLbn == 24 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      local v = _B7P2cNQ9o[_BjPqN7Jlq]; _BjPqN7Jlq = _BjPqN7Jlq - 1
      _BYPeQoLYI(_B7P2cNQ9o[_BjPqN7Jlq], _BJ8a82Fjt[A], v)
    elseif _BKSwPbLbn == 54 then
      _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = nil
    elseif _BKSwPbLbn == 25 then
      _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = true
    elseif _BKSwPbLbn == 60 then
      _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = false
    elseif _BKSwPbLbn == 29 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = _BilikozGp[A].v
    elseif _BKSwPbLbn == 62 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _BilikozGp[A].v = _B7P2cNQ9o[_BjPqN7Jlq]; _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 39 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _BjPqN7Jlq = _BjPqN7Jlq + 1; _B7P2cNQ9o[_BjPqN7Jlq] = _BqsV7YoU11[A].v
    elseif _BKSwPbLbn == 10 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _BqsV7YoU11[A].v = _B7P2cNQ9o[_BjPqN7Jlq]; _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 42 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      _BgxEdUexS(_BJ8a82Fjt[A], _B7P2cNQ9o[_BjPqN7Jlq]); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 6 then
      _B7P2cNQ9o[_BjPqN7Jlq] = _Bg4FQuFFK(_B7P2cNQ9o[_BjPqN7Jlq])
    elseif _BKSwPbLbn == 23 then
      _B7P2cNQ9o[_BjPqN7Jlq] = not _B7P2cNQ9o[_BjPqN7Jlq]
    elseif _BKSwPbLbn == 0 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      if _B7P2cNQ9o[_BjPqN7Jlq] then _BMNG4oHbr = A*4 + 1 end
      _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 21 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      local target = _BQUkJ6Xd15._BHD8ujRQ10[_BJ8a82Fjt[A]]
      if target == nil then _Beo6bnoX1i("vm jump target lost #461") end
      _BMNG4oHbr = target*4 + 1
    elseif _BKSwPbLbn == 44 then
      local key = _B7P2cNQ9o[_BjPqN7Jlq]; _BjPqN7Jlq = _BjPqN7Jlq - 1
      local v = _B7P2cNQ9o[_BjPqN7Jlq]; _BjPqN7Jlq = _BjPqN7Jlq - 1
      _BYPeQoLYI(_B7P2cNQ9o[_BjPqN7Jlq], key, v)
    elseif _BKSwPbLbn == 40 then
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BrQzZi691X(_B7P2cNQ9o[_BjPqN7Jlq-1], _B7P2cNQ9o[_BjPqN7Jlq]); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 31 then
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _B8j4mMud1Y(_B7P2cNQ9o[_BjPqN7Jlq-1], _B7P2cNQ9o[_BjPqN7Jlq]); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 59 then
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BYPyh39Q1W(_B7P2cNQ9o[_BjPqN7Jlq-1], _B7P2cNQ9o[_BjPqN7Jlq]); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 63 then
      _B7P2cNQ9o[_BjPqN7Jlq] = _B4yPQoEq1Z(_B7P2cNQ9o[_BjPqN7Jlq])
    elseif _BKSwPbLbn == 27 then
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BaexRwNw1a(_B7P2cNQ9o[_BjPqN7Jlq-1], _B7P2cNQ9o[_BjPqN7Jlq]); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 14 then
      _B7P2cNQ9o[_BjPqN7Jlq-1] = _BcVIw7CS1b(_B7P2cNQ9o[_BjPqN7Jlq-1], _B7P2cNQ9o[_BjPqN7Jlq]); _BjPqN7Jlq = _BjPqN7Jlq - 1
    elseif _BKSwPbLbn == 51 then
      A = _BNttsoXss[_BMNG4oHbr-3]
      B = _BNttsoXss[_BMNG4oHbr-2]
      for i = B, 1, -1 do
        local slot = A+i-1
        local v = _B7P2cNQ9o[_BjPqN7Jlq]; _BjPqN7Jlq = _BjPqN7Jlq - 1
        if _BpsoLMB2z[slot] then _BilikozGp[slot].v = v else _BilikozGp[slot] = v end
      end
    else
      _Beo6bnoX1i("vm opcode rejected #364 " .. _By56Wqwa1f(_BKSwPbLbn))
    end
  end
end

return function()
  local _BNgIHwrJ14, _BYUyn8Jbk = _B3kBeqCCi()
  if not _BNgIHwrJ14 then error("_BYqJ5R7e1") end
  _Bj8GzcqKY = _BNgIHwrJ14
  _Biawq26dX = _BYUyn8Jbk
  if not _B6RMzLp9b() then error("_BYqJ5R7e1") end
  local r = _B9mdXRPxE(0, {}, {}, 0, 0)
  if not _BdWivaOmc() then error("_BYqJ5R7e1") end
  return r
end
end)()
_B8RXD3pF1t()
