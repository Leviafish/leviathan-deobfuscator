local _EtzPiNXPY="lEhx3d5OlA9ORxmO3PuO3d5OFJxOFPmO3J/O3J/O3d5OFdWOLPBOFdWOBmeL2i7MAO0XyZV17+VuKEI+ML/4SgkbrBA6HbdG19Kzr28XHtFRrONdI+kVlg00OHXEpZaiNnCtRdyRthnkdQvqEYCc13qfaj6MAH0XW/cwAAZtQQ/+OYVE+63aohJf0KQA2n7Aq7hYbIvkwAAAsxmCgbqMC7XtjkfwlthK7x=="
local _EDgz4C49Z={} do local s="OE+Y5LF3uerqQjJt/z7bW0pDmSiKZ4RhxTUnvG91B8yVcsPXANwH6fgCk2IMaldo" for i=0,63 do _EDgz4C49Z[string.byte(s,i+1)]=i end;end;local function _ELmNMK4wa(s) local o={} local n=0 local i=1 local L=_EDgz4C49Z local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _EbyPOXNPS=_ELmNMK4wa(_EtzPiNXPY)
local _E7b15bZHT={14,4,0,1471,1151,17}
local _EJxgfQxaU={}
local _EFIQ1EVeV={}
do local k=_E7b15bZHT[2] local V=_E7b15bZHT[3] local M=_E7b15bZHT[4] local A=_E7b15bZHT[5] local R=_E7b15bZHT[6] local K1=(((_E7b15bZHT[2]%3)+1)) local K2=(((_E7b15bZHT[2]%3)+2)) for j=1,#_EbyPOXNPS do local b=_EbyPOXNPS[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_EFIQ1EVeV[j]=p
end;end;do local sum = 0
for j = 1, #_EFIQ1EVeV do
local b = _EFIQ1EVeV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=3506032228 then error("L", 0) end;end;local function _ERcX7u40X(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _EyTm2WflW(i) local c=_EJxgfQxaU[i] if c~=nil then return c end;local o=_E7b15bZHT[1]*3+1 for j=1,i-1 do local l1=_EFIQ1EVeV[j*3-2] local l2=_EFIQ1EVeV[j*3-1] local l3=_EFIQ1EVeV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_EFIQ1EVeV[i*3-2] local l2=_EFIQ1EVeV[i*3-1] local l3=_EFIQ1EVeV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_EFIQ1EVeV[o+j-1]) end;local s if l3>=128 then s=_ERcX7u40X(t,len) else s=table.concat(t) end _EJxgfQxaU[i]=s return s end;local _EXEbq5dvi=3602607137;
local _E1yUYMldj=0;
if _EXEbq5dvi~=3602607137 then
while true do
_E1yUYMldj=_E1yUYMldj+1;
end;
end;
local function _EtY4AlIHc() do local _Ex7OFEcyd=2757;
end; local _EriOIuhiA = {}

local function _EesPOhFGB(_EnXp971aC)
 if _EnXp971aC < 2 then return _EnXp971aC end
 return _EesPOhFGB(_EnXp971aC-1) + _EesPOhFGB(_EnXp971aC-2)
end;function _EriOIuhiA.process(_Elb9uS1fD, _Ep1XXnfjE)
 _Ep1XXnfjE = _Ep1XXnfjE or {}
 local _EzHr2t41F = {}
 local _ENPoxtmqG = {}
 for _E57juecWH, _EypjYt3GI in ipairs(_Elb9uS1fD) do
 local _EAQvpHVXJ = tostring(_EypjYt3GI) .. _EyTm2WflW(1) .. tostring(_E57juecWH)
 if not _ENPoxtmqG[_EAQvpHVXJ] or _Ep1XXnfjE.keepDupes then
 _ENPoxtmqG[_EAQvpHVXJ] = true
 table.insert(_EzHr2t41F, _EypjYt3GI * 2 + (_Ep1XXnfjE.bias or 0))
 end;end
 return _EzHr2t41F
end;function _EriOIuhiA.rotate(_EdmNObuAK, _E2OwvLa5L)
 _E2OwvLa5L = _E2OwvLa5L % #_EdmNObuAK
 local _EHJNheYiM = {}
 for _E57juecWH = 1, #_EdmNObuAK do
 _EHJNheYiM[_E57juecWH] = _EdmNObuAK[((_E57juecWH + _E2OwvLa5L - 1) % #_EdmNObuAK) + 1]
 end
 return _EHJNheYiM
end;local _ESrNsH5eN = 0
function _EriOIuhiA.tick()
 _ESrNsH5eN = _ESrNsH5eN + 1
 return _ESrNsH5eN
end;function _EriOIuhiA.sum(...)
 local _EgkQcGxWO = 0
 local _EnXp971aC = select(_EyTm2WflW(2), ...)
 for _E57juecWH = 1, _EnXp971aC do
 local _EypjYt3GI = select(_E57juecWH, ...)
 _EgkQcGxWO = _EgkQcGxWO + (tonumber(_EypjYt3GI) or 0)
 end
 return _EgkQcGxWO, _EnXp971aC
end;local _Eqf98a1gP = _EyTm2WflW(3)
_EriOIuhiA.greeting = _Eqf98a1gP
_EriOIuhiA.escaped = _EyTm2WflW(4)
_EriOIuhiA.long = string.rep(_EyTm2WflW(5), 500) .. _EyTm2WflW(6)

_EriOIuhiA.fib = _EesPOhFGB
setmetatable(_EriOIuhiA, { __index = function(_EyLGxSirQ, _E2OwvLa5L) return _EyTm2WflW(7) .. tostring(_E2OwvLa5L) end;})

print(_EyTm2WflW(8) .. _EesPOhFGB(10))
local _E7MHckMoR = _EriOIuhiA.process({1,2,3,4,5}, {bias = 7})
print(_EyTm2WflW(9) .. _EriOIuhiA.sum(1, 2, 3, _E7MHckMoR[1]))
local _EHJNheYiM = _EriOIuhiA.rotate({1,2,3,4,5}, 2)
print(_EyTm2WflW(10) .. table.concat(_EHJNheYiM, _EyTm2WflW(11)))
print(_EyTm2WflW(12) .. _EriOIuhiA.tick() .. _EyTm2WflW(11) .. _EriOIuhiA.tick())
print(_EyTm2WflW(13) .. #_EriOIuhiA.greeting)
print(_EyTm2WflW(14) .. tostring(_EriOIuhiA.nothing)) if ((34*2+1)%2==0) then do local _EIoirssNe=(bit32.band(bit32.bxor(39,195),255));
end; end; end;_EtY4AlIHc();