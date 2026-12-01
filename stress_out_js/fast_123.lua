local _BBVSKGatY="OuuaE0gN0K+QUGLNKwhNKkgNAJNaBCpNK3aNK3aNKkgNAk/N8woQW0/NhIEDjO7EVhclBImfdJmoRDHUxg7C8krTnvQg6cV84CL7drvxTeD5iiKnWgr4wY/8pHu7vI9W0o8ZtY4n9lGHYh+4+bsefihSIh8rVPtlQMC2NQIlphaiJJmky8be6tXS0lxawqUQclnTxHzHisAJXzOcOphE6tZZwK8i+6l4vN=="
local _BFhknwZqZ={} do local s="J3iTgDb6hjBEeX5xa7UR/StcpMOLI1nlNw2Gz+yqomv4uCdZQkAKF8sfHPWrV0Y9" for i=0,63 do _BFhknwZqZ[string.byte(s,i+1)]=i end;end;local function _BNVLhiGTa(s) local o={} local n=0 local i=1 local L=_BFhknwZqZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _B4LPrqHES=_BNVLhiGTa(_BBVSKGatY)
local _BfjUUZN2T={14,34,0,1607,1223,185}
local _BAGBEreVU={}
local _Bofv6tXXV={}
do local k=_BfjUUZN2T[2] local V=_BfjUUZN2T[3] local M=_BfjUUZN2T[4] local A=_BfjUUZN2T[5] local R=_BfjUUZN2T[6] local K1=(((_BfjUUZN2T[2]%3)+1)) local K2=(((_BfjUUZN2T[2]%3)+2)) for j=1,#_B4LPrqHES do local b=_B4LPrqHES[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_Bofv6tXXV[j]=p
end;end;do local sum = 0
for j = 1, #_Bofv6tXXV do
local b = _Bofv6tXXV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=3506032228 then error("L", 0) end;end;local function _B5AN6uo9X(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _BzfD8zyVW(i) local c=_BAGBEreVU[i] if c~=nil then return c end;local o=_BfjUUZN2T[1]*3+1 for j=1,i-1 do local l1=_Bofv6tXXV[j*3-2] local l2=_Bofv6tXXV[j*3-1] local l3=_Bofv6tXXV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_Bofv6tXXV[i*3-2] local l2=_Bofv6tXXV[i*3-1] local l3=_Bofv6tXXV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_Bofv6tXXV[o+j-1]) end;local s if l3>=128 then s=_B5AN6uo9X(t,len) else s=table.concat(t) end _BAGBEreVU[i]=s return s end;local _BoBmE9a3i=2948833174;
local _Bck5DEYgj=0;
if _BoBmE9a3i~=2948833174 then
while true do
_Bck5DEYgj=_Bck5DEYgj+1;
end;
end;
(function() if ((72*72-72)%2==0) then
local _BSzJrs2Ud="d8854890c";
end; local _BfWIn2qMA = {}

local function _BTxotufaB(_BHacEjVkC)
 if _BHacEjVkC < 2 then return _BHacEjVkC end
 return _BTxotufaB(_BHacEjVkC-1) + _BTxotufaB(_BHacEjVkC-2)
end;function _BfWIn2qMA.process(_BSaMnxr6D, _BCpfOBoFE)
 _BCpfOBoFE = _BCpfOBoFE or {}
 local _B3yuWgepF = {}
 local _BJvxHruuG = {}
 for _BvKFhkejH, _BIbnunZvI in ipairs(_BSaMnxr6D) do
 local _BI4g8U2wJ = tostring(_BIbnunZvI) .. _BzfD8zyVW(1) .. tostring(_BvKFhkejH)
 if not _BJvxHruuG[_BI4g8U2wJ] or _BCpfOBoFE.keepDupes then
 _BJvxHruuG[_BI4g8U2wJ] = true
 table.insert(_B3yuWgepF, _BIbnunZvI * 2 + (_BCpfOBoFE.bias or 0))
 end;end
 return _B3yuWgepF
end;function _BfWIn2qMA.rotate(_B1oH8p7oK, _BffJe8OQL)
 _BffJe8OQL = _BffJe8OQL % #_B1oH8p7oK
 local _B5kxNPrxM = {}
 for _BvKFhkejH = 1, #_B1oH8p7oK do
 _B5kxNPrxM[_BvKFhkejH] = _B1oH8p7oK[((_BvKFhkejH + _BffJe8OQL - 1) % #_B1oH8p7oK) + 1]
 end
 return _B5kxNPrxM
end;local _BRa7Yzp1N = 0
function _BfWIn2qMA.tick()
 _BRa7Yzp1N = _BRa7Yzp1N + 1
 return _BRa7Yzp1N
end;function _BfWIn2qMA.sum(...)
 local _BMY8NNoiO = 0
 local _BHacEjVkC = select(_BzfD8zyVW(2), ...)
 for _BvKFhkejH = 1, _BHacEjVkC do
 local _BIbnunZvI = select(_BvKFhkejH, ...)
 _BMY8NNoiO = _BMY8NNoiO + (tonumber(_BIbnunZvI) or 0)
 end
 return _BMY8NNoiO, _BHacEjVkC
end;local _BoB7BNPdP = _BzfD8zyVW(3)
_BfWIn2qMA.greeting = _BoB7BNPdP
_BfWIn2qMA.escaped = _BzfD8zyVW(4)
_BfWIn2qMA.long = string.rep(_BzfD8zyVW(5), 500) .. _BzfD8zyVW(6)

_BfWIn2qMA.fib = _BTxotufaB
setmetatable(_BfWIn2qMA, { __index = function(_BBWZ1yFrQ, _BffJe8OQL) return _BzfD8zyVW(7) .. tostring(_BffJe8OQL) end;})

print(_BzfD8zyVW(8) .. _BTxotufaB(10))
local _BzrLpMqqR = _BfWIn2qMA.process({1,2,3,4,5}, {bias = 7})
print(_BzfD8zyVW(9) .. _BfWIn2qMA.sum(1, 2, 3, _BzrLpMqqR[1]))
local _B5kxNPrxM = _BfWIn2qMA.rotate({1,2,3,4,5}, 2)
print(_BzfD8zyVW(10) .. table.concat(_B5kxNPrxM, _BzfD8zyVW(11)))
print(_BzfD8zyVW(12) .. _BfWIn2qMA.tick() .. _BzfD8zyVW(11) .. _BfWIn2qMA.tick())
print(_BzfD8zyVW(13) .. #_BfWIn2qMA.greeting)
print(_BzfD8zyVW(14) .. tostring(_BfWIn2qMA.nothing)) if ((84*84-84)%2==1) then do local _BjTdiaXje={8,{7,5},57};
end; end; end)();