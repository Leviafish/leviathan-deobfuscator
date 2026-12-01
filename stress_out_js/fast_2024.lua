local _aAtCfolJY="2e2paVxdS/mMn+CZQTA5KLmpS36vcMCwXkZPh8Z/smXMU2QGvBcSO2QGitzQmNcNiM8rCNyCk7o58IqdQpI1jJIoZaDwU18koylEoOYk+w3c+5ZRF8WkAqQeOdLthft/JE1ICdwRNFrv18EEjELRQCobcE1QLPv4K215/214HRnGsbUL99vGXFRu1NBRFEzmaPt1M1pVnXUPvDrytmnsJALKVWpFJ32JQb=="
local _auVX9pNQZ={} do local s="1GtPUOWqxdsFJ9iYERTBrloS7M+vDzuwLVN/4jAc2X0mnf6Hb3e8KaC5QpkhIgyZ" for i=0,63 do _auVX9pNQZ[string.byte(s,i+1)]=i end;end;local function _asobvcUia(s) local o={} local n=0 local i=1 local L=_auVX9pNQZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _aNFc50UwS=_asobvcUia(_aAtCfolJY)
local _aeQpZqFkT={14,162,1,641,997,210}
local _a8tGrjOKU={}
local _a21MlqNTV={}
do local k=_aeQpZqFkT[2] local V=_aeQpZqFkT[3] local M=_aeQpZqFkT[4] local A=_aeQpZqFkT[5] local R=_aeQpZqFkT[6] local K1=(((_aeQpZqFkT[2]%3)+1)) local K2=(((_aeQpZqFkT[2]%3)+2)) for j=1,#_aNFc50UwS do local b=_aNFc50UwS[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_a21MlqNTV[j]=p
end;end;do local sum = 0
for j = 1, #_a21MlqNTV do
local b = _a21MlqNTV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=3506032228 then error("L", 0) end;end;local function _aPhOC64JX(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _aN3rWB8QW(i) local c=_a8tGrjOKU[i] if c~=nil then return c end;local o=_aeQpZqFkT[1]*3+1 for j=1,i-1 do local l1=_a21MlqNTV[j*3-2] local l2=_a21MlqNTV[j*3-1] local l3=_a21MlqNTV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_a21MlqNTV[i*3-2] local l2=_a21MlqNTV[i*3-1] local l3=_a21MlqNTV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_a21MlqNTV[o+j-1]) end;local s if l3>=128 then s=_aPhOC64JX(t,len) else s=table.concat(t) end _a8tGrjOKU[i]=s return s end;local _aF8gdPNSk=1944038981;
local _aQLqBcm2l=0;
if _aF8gdPNSk~=1944038981 then
while true do
_aQLqBcm2l=_aQLqBcm2l+1;
end;
end;
local function _aCxtq5Kuc() do local _a5V7r7k3d;
_a5V7r7k3d=("_aYQ9".."_afY");
end; local _aRHEcnBZA = {}

local function _acf3UYMMB(_awKbqVGJC)
 if _awKbqVGJC < 2 then return _awKbqVGJC end
 return _acf3UYMMB(_awKbqVGJC-1) + _acf3UYMMB(_awKbqVGJC-2)
end;function _aRHEcnBZA.process(_alXiPUnyD, _aLnMWJbaE)
 _aLnMWJbaE = _aLnMWJbaE or {}
 local _assFiqIvF = {}
 local _aBqgUYlnG = {}
 for _aUoy1yzoH, _aZcDsk9zI in ipairs(_alXiPUnyD) do
 local _alBnH8wrJ = tostring(_aZcDsk9zI) .. _aN3rWB8QW(1) .. tostring(_aUoy1yzoH)
 if not _aBqgUYlnG[_alBnH8wrJ] or _aLnMWJbaE.keepDupes then
 _aBqgUYlnG[_alBnH8wrJ] = true
 table.insert(_assFiqIvF, _aZcDsk9zI * 2 + (_aLnMWJbaE.bias or 0))
 end;end
 return _assFiqIvF
end;function _aRHEcnBZA.rotate(_aZQEVK8bK, _ahxROAH3L)
 _ahxROAH3L = _ahxROAH3L % #_aZQEVK8bK
 local _aCs69y2bM = {}
 for _aUoy1yzoH = 1, #_aZQEVK8bK do
 _aCs69y2bM[_aUoy1yzoH] = _aZQEVK8bK[((_aUoy1yzoH + _ahxROAH3L - 1) % #_aZQEVK8bK) + 1]
 end
 return _aCs69y2bM
end;local _acglUR98N = 0
function _aRHEcnBZA.tick()
 _acglUR98N = _acglUR98N + 1
 return _acglUR98N
end;function _aRHEcnBZA.sum(...)
 local _acqSO8rkO = 0
 local _awKbqVGJC = select(_aN3rWB8QW(2), ...)
 for _aUoy1yzoH = 1, _awKbqVGJC do
 local _aZcDsk9zI = select(_aUoy1yzoH, ...)
 _acqSO8rkO = _acqSO8rkO + (tonumber(_aZcDsk9zI) or 0)
 end
 return _acqSO8rkO, _awKbqVGJC
end;local _aRWAYKHvP = _aN3rWB8QW(3)
_aRHEcnBZA.greeting = _aRWAYKHvP
_aRHEcnBZA.escaped = _aN3rWB8QW(4)
_aRHEcnBZA.long = string.rep(_aN3rWB8QW(5), 500) .. _aN3rWB8QW(6)

_aRHEcnBZA.fib = _acf3UYMMB
setmetatable(_aRHEcnBZA, { __index = function(_aIcNxtpeQ, _ahxROAH3L) return _aN3rWB8QW(7) .. tostring(_ahxROAH3L) end;})

print(_aN3rWB8QW(8) .. _acf3UYMMB(10))
local _aPcaI29LR = _aRHEcnBZA.process({1,2,3,4,5}, {bias = 7})
print(_aN3rWB8QW(9) .. _aRHEcnBZA.sum(1, 2, 3, _aPcaI29LR[1]))
local _aCs69y2bM = _aRHEcnBZA.rotate({1,2,3,4,5}, 2)
print(_aN3rWB8QW(10) .. table.concat(_aCs69y2bM, _aN3rWB8QW(11)))
print(_aN3rWB8QW(12) .. _aRHEcnBZA.tick() .. _aN3rWB8QW(11) .. _aRHEcnBZA.tick())
print(_aN3rWB8QW(13) .. #_aRHEcnBZA.greeting)
print(_aN3rWB8QW(14) .. tostring(_aRHEcnBZA.nothing)) if ((24*24-24)%2==1) then do local _a8Y4C10Bg=(bit32.band(bit32.bxor(499,81),255));
end; end; end;_aCxtq5Kuc();