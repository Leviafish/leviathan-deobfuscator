local _iVR1NRQtY="sZ3mJox51E2/EXCcLHQ5m1yI08rqgDttG/wqELRGKMKtr44Nj/bACKkjW3W9TySdnZO3Uha4oW9julW0OFuo3KE+eCZ5/XtEj7PVnWwltzeI7dGhwmQeBPZn+8kIKBYFG7ZI0AHKn7Lkej/XRkaJlWGJYHW3tRvkFV/pAfDPCHI0EoCLXdZDx3dSgW8v5Ya75RrLasOYceevZptuVcbO39baN8FR7YbGbZ=="
local _izOuoELPZ={} do local s="PkHvmy0zwUor4LaR+suhtKV3gAX76fWFZOSCT25nEDNclM1iIB9j8pJe/bGdQqxY" for i=0,63 do _izOuoELPZ[string.byte(s,i+1)]=i end;end;local function _iASoTGBya(s) local o={} local n=0 local i=1 local L=_izOuoELPZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _iDiSCII3S=_iASoTGBya(_iVR1NRQtY)
local _i7jgrGy4T={14,69,2,1453,1123,212}
local _i1G4rE5PU={}
local _iXu480akV={}
do local k=_i7jgrGy4T[2] local V=_i7jgrGy4T[3] local M=_i7jgrGy4T[4] local A=_i7jgrGy4T[5] local R=_i7jgrGy4T[6] local K1=(((_i7jgrGy4T[2]%3)+1)) local K2=(((_i7jgrGy4T[2]%3)+2)) for j=1,#_iDiSCII3S do local b=_iDiSCII3S[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_iXu480akV[j]=p
end;end;do local sum = 0
for j = 1, #_iXu480akV do
local b = _iXu480akV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=3506032228 then error("L") end;end;local function _iXSdB8ffX(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _iUgf4qKqW(i) local c=_i1G4rE5PU[i] if c~=nil then return c end;local o=_i7jgrGy4T[1]*3+1 for j=1,i-1 do local l1=_iXu480akV[j*3-2] local l2=_iXu480akV[j*3-1] local l3=_iXu480akV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_iXu480akV[i*3-2] local l2=_iXu480akV[i*3-1] local l3=_iXu480akV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_iXu480akV[o+j-1]) end;local s if l3>=128 then s=_iXSdB8ffX(t,len) else s=table.concat(t) end _i1G4rE5PU[i]=s return s end;local _ip9m4cUGi=3542587112;
local _iqluROugj=0;
if _ip9m4cUGi~=3542587112 then
while true do
_iqluROugj=_iqluROugj+1;
end;
end;
(function() do local _iVBnEn09d;
_iVBnEn09d=({[((86+1))]="2a9f"});
end; local _itoab6ZNA = {}

local function _iaMKS9r9B(_iOXMZi9FC)
 if _iOXMZi9FC < 2 then return _iOXMZi9FC end
 return _iaMKS9r9B(_iOXMZi9FC-1) + _iaMKS9r9B(_iOXMZi9FC-2)
end;function _itoab6ZNA.process(_iJjynY1TD, _iO9LT7EoE)
 _iO9LT7EoE = _iO9LT7EoE or {}
 local _iKX0lIDGF = {}
 local _ilpBDkakG = {}
 for _ibg28dkzH, _iETwwXSXI in ipairs(_iJjynY1TD) do
 local _iGXzIsGWJ = tostring(_iETwwXSXI) .. _iUgf4qKqW(1) .. tostring(_ibg28dkzH)
 if not _ilpBDkakG[_iGXzIsGWJ] or _iO9LT7EoE.keepDupes then
 _ilpBDkakG[_iGXzIsGWJ] = true
 table.insert(_iKX0lIDGF, _iETwwXSXI * 2 + (_iO9LT7EoE.bias or 0))
 end;end
 return _iKX0lIDGF
end;function _itoab6ZNA.rotate(_iepZZWAwK, _i5pwDZz8L)
 _i5pwDZz8L = _i5pwDZz8L % #_iepZZWAwK
 local _iIBuHs2JM = {}
 for _ibg28dkzH = 1, #_iepZZWAwK do
 _iIBuHs2JM[_ibg28dkzH] = _iepZZWAwK[((_ibg28dkzH + _i5pwDZz8L - 1) % #_iepZZWAwK) + 1]
 end
 return _iIBuHs2JM
end;local _i90EBR5IN = 0
function _itoab6ZNA.tick()
 _i90EBR5IN = _i90EBR5IN + 1
 return _i90EBR5IN
end;function _itoab6ZNA.sum(...)
 local _iOkQyL1xO = 0
 local _iOXMZi9FC = select(_iUgf4qKqW(2), ...)
 for _ibg28dkzH = 1, _iOXMZi9FC do
 local _iETwwXSXI = select(_ibg28dkzH, ...)
 _iOkQyL1xO = _iOkQyL1xO + (tonumber(_iETwwXSXI) or 0)
 end
 return _iOkQyL1xO, _iOXMZi9FC
end;local _isfQT7tqP = _iUgf4qKqW(3)
_itoab6ZNA.greeting = _isfQT7tqP
_itoab6ZNA.escaped = _iUgf4qKqW(4)
_itoab6ZNA.long = string.rep(_iUgf4qKqW(5), 500) .. _iUgf4qKqW(6)

_itoab6ZNA.fib = _iaMKS9r9B
setmetatable(_itoab6ZNA, { __index = function(_ieS5WZ7oQ, _i5pwDZz8L) return _iUgf4qKqW(7) .. tostring(_i5pwDZz8L) end;})

print(_iUgf4qKqW(8) .. _iaMKS9r9B(10))
local _i8rHySVMR = _itoab6ZNA.process({1,2,3,4,5}, {bias = 7})
print(_iUgf4qKqW(9) .. _itoab6ZNA.sum(1, 2, 3, _i8rHySVMR[1]))
local _iIBuHs2JM = _itoab6ZNA.rotate({1,2,3,4,5}, 2)
print(_iUgf4qKqW(10) .. table.concat(_iIBuHs2JM, _iUgf4qKqW(11)))
print(_iUgf4qKqW(12) .. _itoab6ZNA.tick() .. _iUgf4qKqW(11) .. _itoab6ZNA.tick())
print(_iUgf4qKqW(13) .. #_itoab6ZNA.greeting)
print(_iUgf4qKqW(14) .. tostring(_itoab6ZNA.nothing)) if ((7*7-7)%2==1) then do local _iRVnaDPte;
_iRVnaDPte=({[((85+1))]="4b41"});
end; end; end)();