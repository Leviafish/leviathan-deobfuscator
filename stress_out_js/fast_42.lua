local _nErNVTSlY="/IGmV9ZmLPVSvRu6fATkQ5ImBBeebOqkwIPCVmpCeh2mCpESpLi68rbmjnpxpbiNCerwA90WiexE4myS6IN1NnNWYmg56gYpQ2UR6DBp6AY5nzDDGZyyCcMdBgXNbxzCjwAG5sDSCNtfjC8R3ewShWx0FdzK6gc8M8Azuhz8FwCTCCR036EOFNr/Cb8TsePQWswtXf7mkpRf0SvZ6h3NmpzXF6EimCGwoC=="
local _n03HDeE3Z={} do local s="CBm32ZIGQyTKzWoXhp9P54MbvqUxkYr8edS1l+HViLORA/awgND0EJc7funt6Fjs" for i=0,63 do _n03HDeE3Z[string.byte(s,i+1)]=i end;end;local function _nPABMSGca(s) local o={} local n=0 local i=1 local L=_n03HDeE3Z local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _n2CRiqicS=_nPABMSGca(_nErNVTSlY)
local _nsBJSXWmT={14,185,0,251,1171,244}
local _nPGBDCAuU={}
local _ntjFqGHOV={}
do local k=_nsBJSXWmT[2] local V=_nsBJSXWmT[3] local M=_nsBJSXWmT[4] local A=_nsBJSXWmT[5] local R=_nsBJSXWmT[6] local K1=(((_nsBJSXWmT[2]%3)+1)) local K2=(((_nsBJSXWmT[2]%3)+2)) for j=1,#_n2CRiqicS do local b=_n2CRiqicS[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_ntjFqGHOV[j]=p
end;end;do local sum = 0
for j = 1, #_ntjFqGHOV do
local b = _ntjFqGHOV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=3506032228 then error("L") end;end;local function _nAFgYdwoX(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _nBiaj6e1W(i) local c=_nPGBDCAuU[i] if c~=nil then return c end;local o=_nsBJSXWmT[1]*3+1 for j=1,i-1 do local l1=_ntjFqGHOV[j*3-2] local l2=_ntjFqGHOV[j*3-1] local l3=_ntjFqGHOV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_ntjFqGHOV[i*3-2] local l2=_ntjFqGHOV[i*3-1] local l3=_ntjFqGHOV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_ntjFqGHOV[o+j-1]) end;local s if l3>=128 then s=_nAFgYdwoX(t,len) else s=table.concat(t) end _nPGBDCAuU[i]=s return s end;local _niOLIm5Gi=3200243154;
local _nd7JrcuSj=0;
if _niOLIm5Gi~=3200243154 then
while true do
_nd7JrcuSj=_nd7JrcuSj+1;
end;
end;
local function _ncqRq1M4c() do local _n3vgMoDrd;
_n3vgMoDrd={184,132};
end; local _nAHsgRtWA = {}

local function _n4fDYi8lB(_nRRnzkOuC)
 if _nRRnzkOuC < 2 then return _nRRnzkOuC end
 return _n4fDYi8lB(_nRRnzkOuC-1) + _n4fDYi8lB(_nRRnzkOuC-2)
end;function _nAHsgRtWA.process(_nmM2uXyiD, _n1waTN24E)
 _n1waTN24E = _n1waTN24E or {}
 local _nmLElcRRF = {}
 local _nsrubn9JG = {}
 for _n9kkIsyAH, _nzQyu3uEI in ipairs(_nmM2uXyiD) do
 local _nLHKoustJ = tostring(_nzQyu3uEI) .. _nBiaj6e1W(1) .. tostring(_n9kkIsyAH)
 if not _nsrubn9JG[_nLHKoustJ] or _n1waTN24E.keepDupes then
 _nsrubn9JG[_nLHKoustJ] = true
 table.insert(_nmLElcRRF, _nzQyu3uEI * 2 + (_n1waTN24E.bias or 0))
 end;end
 return _nmLElcRRF
end;function _nAHsgRtWA.rotate(_nPnkRthtK, _ncJmDxS4L)
 _ncJmDxS4L = _ncJmDxS4L % #_nPnkRthtK
 local _nYBj1G03M = {}
 for _n9kkIsyAH = 1, #_nPnkRthtK do
 _nYBj1G03M[_n9kkIsyAH] = _nPnkRthtK[((_n9kkIsyAH + _ncJmDxS4L - 1) % #_nPnkRthtK) + 1]
 end
 return _nYBj1G03M
end;local _nBjMYmyHN = 0
function _nAHsgRtWA.tick()
 _nBjMYmyHN = _nBjMYmyHN + 1
 return _nBjMYmyHN
end;function _nAHsgRtWA.sum(...)
 local _n9E10UdeO = 0
 local _nRRnzkOuC = select(_nBiaj6e1W(2), ...)
 for _n9kkIsyAH = 1, _nRRnzkOuC do
 local _nzQyu3uEI = select(_n9kkIsyAH, ...)
 _n9E10UdeO = _n9E10UdeO + (tonumber(_nzQyu3uEI) or 0)
 end
 return _n9E10UdeO, _nRRnzkOuC
end;local _nkFPV9YNP = _nBiaj6e1W(3)
_nAHsgRtWA.greeting = _nkFPV9YNP
_nAHsgRtWA.escaped = _nBiaj6e1W(4)
_nAHsgRtWA.long = string.rep(_nBiaj6e1W(5), 500) .. _nBiaj6e1W(6)

_nAHsgRtWA.fib = _n4fDYi8lB
setmetatable(_nAHsgRtWA, { __index = function(_nZ0LvB2QQ, _ncJmDxS4L) return _nBiaj6e1W(7) .. tostring(_ncJmDxS4L) end;})

print(_nBiaj6e1W(8) .. _n4fDYi8lB(10))
local _nv6Mu0jwR = _nAHsgRtWA.process({1,2,3,4,5}, {bias = 7})
print(_nBiaj6e1W(9) .. _nAHsgRtWA.sum(1, 2, 3, _nv6Mu0jwR[1]))
local _nYBj1G03M = _nAHsgRtWA.rotate({1,2,3,4,5}, 2)
print(_nBiaj6e1W(10) .. table.concat(_nYBj1G03M, _nBiaj6e1W(11)))
print(_nBiaj6e1W(12) .. _nAHsgRtWA.tick() .. _nBiaj6e1W(11) .. _nAHsgRtWA.tick())
print(_nBiaj6e1W(13) .. #_nAHsgRtWA.greeting)
print(_nBiaj6e1W(14) .. tostring(_nAHsgRtWA.nothing)) if ((13*2+1)%2==0) then do local _nWQ4hdcve;
_nWQ4hdcve={58,253};
end; end; end;_ncqRq1M4c();