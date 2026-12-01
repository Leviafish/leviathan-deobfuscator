local _D1400xEmY="utRlXlrcVtpZ+8+GHKw6HbrcUAZcnT+GYuMZLOMZAlrcn0YZVZ/9ttYZ/5D30+Bttuf8dx+ua65NaV1sHY0ae0+PfzL9iaWhHz5gTeFRVHdFTdSsPHw+ugma1e6a9+uVL8YMJ2iKrQL5y6oErONGEv+S66rEl0zLh99QF2etDCcftyna1XgNuxq0M5arbGTA296LxeRlgP8XZznYYMn4fQxk1novHLu+7Z=="
local _D2T6Jk4FZ={} do local s="AOVLHdvYw1Fi6CyucSQMNp7k53J+9aqxZTs8omzE/hI4GWKjl0BPrgfRXDUne2bt" for i=0,63 do _D2T6Jk4FZ[string.byte(s,i+1)]=i end;end;local function _DizZbUd0a(s) local o={} local n=0 local i=1 local L=_D2T6Jk4FZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _DyfZAnF8S=_DizZbUd0a(_D1400xEmY)
local _DIWVL0bUT={14,89,2,1609,1217,155}
local _DylrL0jNU={}
local _D3rqnzjQV={}
do local k=_DIWVL0bUT[2] local V=_DIWVL0bUT[3] local M=_DIWVL0bUT[4] local A=_DIWVL0bUT[5] local R=_DIWVL0bUT[6] local K1=(((_DIWVL0bUT[2]%3)+1)) local K2=(((_DIWVL0bUT[2]%3)+2)) for j=1,#_DyfZAnF8S do local b=_DyfZAnF8S[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_D3rqnzjQV[j]=p
end;end;do local sum = 0
for j = 1, #_D3rqnzjQV do
local b = _D3rqnzjQV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=3506032228 then error("L") end;end;local function _DOkJN05vX(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _D0EaUxwaW(i) local c=_DylrL0jNU[i] if c~=nil then return c end;local o=_DIWVL0bUT[1]*3+1 for j=1,i-1 do local l1=_D3rqnzjQV[j*3-2] local l2=_D3rqnzjQV[j*3-1] local l3=_D3rqnzjQV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_D3rqnzjQV[i*3-2] local l2=_D3rqnzjQV[i*3-1] local l3=_D3rqnzjQV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_D3rqnzjQV[o+j-1]) end;local s if l3>=128 then s=_DOkJN05vX(t,len) else s=table.concat(t) end _DylrL0jNU[i]=s return s end;local _DGyTQzJBi=3886855526;
local _DmQ5hAlWj=0;
if _DGyTQzJBi~=3886855526 then
while true do
_DmQ5hAlWj=_DmQ5hAlWj+1;
end;
end;
do do local _DpvPjCmRd;
_DpvPjCmRd=(bit32.band(bit32.bxor(101,197),255));
end; local _DHMqyc6gA = {}

local function _DJDp0FEAB(_D7XHKTGMC)
 if _D7XHKTGMC < 2 then return _D7XHKTGMC end
 return _DJDp0FEAB(_D7XHKTGMC-1) + _DJDp0FEAB(_D7XHKTGMC-2)
end;function _DHMqyc6gA.process(_DMhUZ604D, _DbTR5Z3CE)
 _DbTR5Z3CE = _DbTR5Z3CE or {}
 local _DYb6vmyqF = {}
 local _DG29MADBG = {}
 for _DOZvRmpsH, _DNXZx4NBI in ipairs(_DMhUZ604D) do
 local _DjmWoXsUJ = tostring(_DNXZx4NBI) .. _D0EaUxwaW(1) .. tostring(_DOZvRmpsH)
 if not _DG29MADBG[_DjmWoXsUJ] or _DbTR5Z3CE.keepDupes then
 _DG29MADBG[_DjmWoXsUJ] = true
 table.insert(_DYb6vmyqF, _DNXZx4NBI * 2 + (_DbTR5Z3CE.bias or 0))
 end;end
 return _DYb6vmyqF
end;function _DHMqyc6gA.rotate(_D7YgLgY0K, _DiqlesYpL)
 _DiqlesYpL = _DiqlesYpL % #_D7YgLgY0K
 local _DRxlLUDhM = {}
 for _DOZvRmpsH = 1, #_D7YgLgY0K do
 _DRxlLUDhM[_DOZvRmpsH] = _D7YgLgY0K[((_DOZvRmpsH + _DiqlesYpL - 1) % #_D7YgLgY0K) + 1]
 end
 return _DRxlLUDhM
end;local _D9v2N4lZN = 0
function _DHMqyc6gA.tick()
 _D9v2N4lZN = _D9v2N4lZN + 1
 return _D9v2N4lZN
end;function _DHMqyc6gA.sum(...)
 local _DW5Q071BO = 0
 local _D7XHKTGMC = select(_D0EaUxwaW(2), ...)
 for _DOZvRmpsH = 1, _D7XHKTGMC do
 local _DNXZx4NBI = select(_DOZvRmpsH, ...)
 _DW5Q071BO = _DW5Q071BO + (tonumber(_DNXZx4NBI) or 0)
 end
 return _DW5Q071BO, _D7XHKTGMC
end;local _DMPQ7YN5P = _D0EaUxwaW(3)
_DHMqyc6gA.greeting = _DMPQ7YN5P
_DHMqyc6gA.escaped = _D0EaUxwaW(4)
_DHMqyc6gA.long = string.rep(_D0EaUxwaW(5), 500) .. _D0EaUxwaW(6)

_DHMqyc6gA.fib = _DJDp0FEAB
setmetatable(_DHMqyc6gA, { __index = function(_DbdJAwmnQ, _DiqlesYpL) return _D0EaUxwaW(7) .. tostring(_DiqlesYpL) end;})

print(_D0EaUxwaW(8) .. _DJDp0FEAB(10))
local _D2hbrBxER = _DHMqyc6gA.process({1,2,3,4,5}, {bias = 7})
print(_D0EaUxwaW(9) .. _DHMqyc6gA.sum(1, 2, 3, _D2hbrBxER[1]))
local _DRxlLUDhM = _DHMqyc6gA.rotate({1,2,3,4,5}, 2)
print(_D0EaUxwaW(10) .. table.concat(_DRxlLUDhM, _D0EaUxwaW(11)))
print(_D0EaUxwaW(12) .. _DHMqyc6gA.tick() .. _D0EaUxwaW(11) .. _DHMqyc6gA.tick())
print(_D0EaUxwaW(13) .. #_DHMqyc6gA.greeting)
print(_D0EaUxwaW(14) .. tostring(_DHMqyc6gA.nothing)) if ((31*2+1)%2==0) then if ((67*67-67)%2==0) then
local _DpGFrm8be={4,{2,2},94};
end; end; if _Dc17xB0Nf==212 then local _DQ8rDGnrg={} for _DDh1PsQKh=1,2 do _DQ8rDGnrg[_DDh1PsQKh]=_DDh1PsQKh*4 end;end;end;