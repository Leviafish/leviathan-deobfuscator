local _OniNET8aY="8G/lRG/lw7Plgx8RzNqRRG/llRNRlN8RzRGRzRGRRG/lzG0loN6RzG0l64Y/syem/Llu3y7rmHytCuWxi/GMdKxmmJt+iXlct/aVh4dXosoNOJXvKFi3uWPdStp3P+OQWNp0sKNltAij4YL5VEDxH/VAoHuaFzFVydMtk5zzoL5w2h4yoicvzzvHRGmJoHbt7lD25lCvidyn7miB4GRdJMMkWjCGSRfaBR=="
local _OLsDng3qZ={} do local s="RYb2fcF/q9JVp1huGd75+3g08IeyQrvMNHxTnPZC6BsaDmELtXKAjUwk4WSiOolz" for i=0,63 do _OLsDng3qZ[string.byte(s,i+1)]=i end;end;local function _Om4vL2WCa(s) local o={} local n=0 local i=1 local L=_OLsDng3qZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _OOoShy6HS=_Om4vL2WCa(_OniNET8aY)
local _OXwLGdsvT={14,158,0,1621,1297,2}
local _OdRMTMFUU={}
local _OblYfzgXV={}
do local k=_OXwLGdsvT[2] local V=_OXwLGdsvT[3] local M=_OXwLGdsvT[4] local A=_OXwLGdsvT[5] local R=_OXwLGdsvT[6] local K1=(((_OXwLGdsvT[2]%3)+1)) local K2=(((_OXwLGdsvT[2]%3)+2)) for j=1,#_OOoShy6HS do local b=_OOoShy6HS[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_OblYfzgXV[j]=p
end;end;do local sum = 0
for j = 1, #_OblYfzgXV do
local b = _OblYfzgXV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=3506032228 then error("L") end;end;local function _OWb33TBJX(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _OrjX4qkCW(i) local c=_OdRMTMFUU[i] if c~=nil then return c end;local o=_OXwLGdsvT[1]*3+1 for j=1,i-1 do local l1=_OblYfzgXV[j*3-2] local l2=_OblYfzgXV[j*3-1] local l3=_OblYfzgXV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_OblYfzgXV[i*3-2] local l2=_OblYfzgXV[i*3-1] local l3=_OblYfzgXV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_OblYfzgXV[o+j-1]) end;local s if l3>=128 then s=_OWb33TBJX(t,len) else s=table.concat(t) end _OdRMTMFUU[i]=s return s end;local _O5ra9DVGi=2263148549;
local _OJ88T24Gj=0;
if _O5ra9DVGi~=2263148549 then
while true do
_OJ88T24Gj=_OJ88T24Gj+1;
end;
end;
(function() if ((5*2)%2==0) then
local _OR0yygLtd=({[((23+1))]="56a"});
end; local _OCTC2IfzA = {}

local function _OXHsmRZDB(_OAh02XfNC)
 if _OAh02XfNC < 2 then return _OAh02XfNC end
 return _OXHsmRZDB(_OAh02XfNC-1) + _OXHsmRZDB(_OAh02XfNC-2)
end;function _OCTC2IfzA.process(_Os7fLPDzD, _OejudXVlE)
 _OejudXVlE = _OejudXVlE or {}
 local _OL9peknMF = {}
 local _OcOkBn4sG = {}
 for _Ogfxk7GvH, _OJgYiZJFI in ipairs(_Os7fLPDzD) do
 local _OabrEbkNJ = tostring(_OJgYiZJFI) .. _OrjX4qkCW(1) .. tostring(_Ogfxk7GvH)
 if not _OcOkBn4sG[_OabrEbkNJ] or _OejudXVlE.keepDupes then
 _OcOkBn4sG[_OabrEbkNJ] = true
 table.insert(_OL9peknMF, _OJgYiZJFI * 2 + (_OejudXVlE.bias or 0))
 end;end
 return _OL9peknMF
end;function _OCTC2IfzA.rotate(_OouAsHn8K, _OHJwswjfL)
 _OHJwswjfL = _OHJwswjfL % #_OouAsHn8K
 local _O1FCtoB5M = {}
 for _Ogfxk7GvH = 1, #_OouAsHn8K do
 _O1FCtoB5M[_Ogfxk7GvH] = _OouAsHn8K[((_Ogfxk7GvH + _OHJwswjfL - 1) % #_OouAsHn8K) + 1]
 end
 return _O1FCtoB5M
end;local _OzC59ObtN = 0
function _OCTC2IfzA.tick()
 _OzC59ObtN = _OzC59ObtN + 1
 return _OzC59ObtN
end;function _OCTC2IfzA.sum(...)
 local _OYB3oh6UO = 0
 local _OAh02XfNC = select(_OrjX4qkCW(2), ...)
 for _Ogfxk7GvH = 1, _OAh02XfNC do
 local _OJgYiZJFI = select(_Ogfxk7GvH, ...)
 _OYB3oh6UO = _OYB3oh6UO + (tonumber(_OJgYiZJFI) or 0)
 end
 return _OYB3oh6UO, _OAh02XfNC
end;local _OAWWxF3cP = _OrjX4qkCW(3)
_OCTC2IfzA.greeting = _OAWWxF3cP
_OCTC2IfzA.escaped = _OrjX4qkCW(4)
_OCTC2IfzA.long = string.rep(_OrjX4qkCW(5), 500) .. _OrjX4qkCW(6)

_OCTC2IfzA.fib = _OXHsmRZDB
setmetatable(_OCTC2IfzA, { __index = function(_OwG8n5uPQ, _OHJwswjfL) return _OrjX4qkCW(7) .. tostring(_OHJwswjfL) end;})

print(_OrjX4qkCW(8) .. _OXHsmRZDB(10))
local _OHFI0tluR = _OCTC2IfzA.process({1,2,3,4,5}, {bias = 7})
print(_OrjX4qkCW(9) .. _OCTC2IfzA.sum(1, 2, 3, _OHFI0tluR[1]))
local _O1FCtoB5M = _OCTC2IfzA.rotate({1,2,3,4,5}, 2)
print(_OrjX4qkCW(10) .. table.concat(_O1FCtoB5M, _OrjX4qkCW(11)))
print(_OrjX4qkCW(12) .. _OCTC2IfzA.tick() .. _OrjX4qkCW(11) .. _OCTC2IfzA.tick())
print(_OrjX4qkCW(13) .. #_OCTC2IfzA.greeting)
print(_OrjX4qkCW(14) .. tostring(_OCTC2IfzA.nothing)) if ((17*2)%2==1) then if ((31+31)%2==0) then
local _OEyFWkTSe=(32*32-32);
end; end; end)();