local _ndlWGbk01 = 487791143+0; local _nYtBcdIK2 = 245250156-0;

local _nUd7JrcuY="ZeNw2aZiWRVrp9yPCaGi+Wa/WQCbARRbrRRbrnYw1cOYmtX/WE0PzTH5ZH9uTf50TNr+bDhNzKh4xctzIJNYaCR++DhNzPOYR/8FNXHQoOyDxglaejUhSuHSyUMehBFE42gXmd0yUeROniota0m+G1Mqwf7yBbwtgiisiHSJPj0WUihwk6U+beXG5C0zEfAOYzzfssODGox+CJxnKrMKreAo/Iww5IfMvGfwf0ghWWSOAsO6jPHgBCnvHJIIZZSo3EwXzKwRIv=="
local _nSVp1ClNZ={} do local s="ZJGqLgocaXxSH+nPv4ew8pDl12fuVAUKt396I5B/smdiEbW7jNOYMhFTy0kzQrRC" for i=0,63 do _nSVp1ClNZ[string.byte(s,i+1)]=i end;end;local function _nFl0fi9na(s) local o={} local n=0 local i=1 local L=_nSVp1ClNZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _n6e1AFgYS=_nFl0fi9na(_nUd7JrcuY)
local _ndwoRIf7T={24,0,1,1181,299,37}
local _nUOXIXGkU={}
local _nefdqPPIV={}
do local k=_ndwoRIf7T[2] local V=_ndwoRIf7T[3] local M=_ndwoRIf7T[4] local A=_ndwoRIf7T[5] local R=_ndwoRIf7T[6] local K1=(((_ndwoRIf7T[2]%3)+1)) local K2=(((_ndwoRIf7T[2]%3)+2)) for j=1,#_n6e1AFgYS do local b=_n6e1AFgYS[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_nefdqPPIV[j]=p
end;end;do local sum = 0
for j = 1, #_nefdqPPIV do
local b = _nefdqPPIV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(4610961363-_ndlWGbk01) then error("_ndlWGbk01", 0) end;do local sum = 0
for j = 1, #_nefdqPPIV do
local b = _nefdqPPIV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(4610961363-_ndlWGbk01) then error("_ndlWGbk01") end;local c1=string.char local c2=loadstring local c3=bit32.bxor if string.char~=c1 or loadstring~=c2 or bit32.bxor~=c3 then error("_ndlWGbk01") end;if string.char(65)~="A" then error("_ndlWGbk01", 0) end;if table.concat({"a","b"})~="ab" then error("_ndlWGbk01", 0) end;if type(string.char)~="function" or type(table.concat)~="function" then error("_ndlWGbk01", 0) end;if _RAN2m8nhp then error("_ndlWGbk01") end _RAN2m8nhp=true 
if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then error("_ndlWGbk01") end;if script and getmetatable and getmetatable(script) then local m=getmetatable(script); if m and m.__tostring then error("_ndlWGbk01") end;end;if script and script.__tostring then error("_ndlWGbk01") end;local _mon9110=0
local function _tick() _mon9110=_mon9110+1; if _mon9110>50000000 then error("_ndlWGbk01") end;end;if debug and debug.sethook and type(debug.sethook)=="function" then pcall(function() return debug.sethook(_tick,"",100000) end) end;local _op7868=math.floor(3.14159*1000)==3141; if not _op7868 then error("_ndlWGbk01") end;local _op8290=(17*23-391)==0; if not _op8290 then error("_ndlWGbk01") end;local _op6280=(2^16-65536)==0; if not _op6280 then error("_ndlWGbk01") end;end end;local function _nm67qG15X(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _n8byurZHW(i) local c=_nUOXIXGkU[i] if c~=nil then return c end;local o=_ndwoRIf7T[1]*3+1 for j=1,i-1 do local l1=_nefdqPPIV[j*3-2] local l2=_nefdqPPIV[j*3-1] local l3=_nefdqPPIV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_nefdqPPIV[i*3-2] local l2=_nefdqPPIV[i*3-1] local l3=_nefdqPPIV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_nefdqPPIV[o+j-1]) end;local s if l3>=128 then s=_nm67qG15X(t,len) else s=table.concat(t) end _nUOXIXGkU[i]=s return s end;local _nzkaSxubu=537345151;
local _nOrcCRiRv=0;
if _nzkaSxubu~=537345151 then
while true do
_nOrcCRiRv=_nOrcCRiRv+1;
end;
end;
(function() do local _nAKuP83Qp;
_nAKuP83Qp=(function() return 909 end)();
end; (function() do local _ntCG9kKej;
_ntCG9kKej=(bit32.band(bit32.bxor(398,217),255));
end; local _nnzkOumMA = {}
;local function _n2uXyi1wB(_naTN24mLC)
 if _naTN24mLC < 2 then
 return _naTN24mLC
 end
 return _n2uXyi1wB(_naTN24mLC - 1) + _n2uXyi1wB(_naTN24mLC - (_ndlWGbk01 - ((((bit32.bxor(487820201,37260)%4294967296)))+0-0)))
end
;function _nnzkOumMA.process(_nElcRRsrD, _nubn9J9kE)
 _nubn9J9kE = _nubn9J9kE or {}
 local _nkIsyAzQF = {}
 local _nyu3uELHG = {}
 for _nKoustPnH, _nkRthtcJI in ipairs(_nElcRRsrD) do
 local _nmDxS4YBJ = tostring(_nkRthtcJI) .. (_n8byurZHW(_nYtBcdIK2-245250155).."") .. tostring(_nKoustPnH)
 if not _nyu3uELHG[_nmDxS4YBJ] or _nubn9J9kE.keepDupes then
 _nyu3uELHG[_nmDxS4YBJ] = true
 table.insert(_nkIsyAzQF, _nkRthtcJI * 2 + (_nubn9J9kE.bias or (((bit32.band((bit32.bxor(32377,32377)+556-556),4294967295)))+0-0)))
 end;end
 return _nkIsyAzQF
end
;function _nnzkOumMA.rotate(_nj1G03BjK, _nMYmyH9EL)
 _nMYmyH9EL = _nMYmyH9EL % #_nj1G03BjK
 local _n10UdekFM = {}
 for _nKoustPnH = _ndlWGbk01 - ((((bit32.bxor(0x1d1397c0,0x8de6)%4294967296)))+0-0), #_nj1G03BjK do
 _n10UdekFM[_nKoustPnH] = _nj1G03BjK[((_nKoustPnH + _nMYmyH9EL - 1) % #_nj1G03BjK) + 1]
 end
 return _n10UdekFM
end
;local _nPV9YNZ0N = (((bit32.band(bit32.bxor((64508+0),(64508+0)),4294967295)))+0-0)
;function _nnzkOumMA.tick()
 _nPV9YNZ0N = _nPV9YNZ0N + (_ndlWGbk01 - (((bit32.band((bit32.bxor(487832459,41389)+871-871),4294967295)))+0-0))
 return _nPV9YNZ0N
end
;if ((48*2)%2==0) then do local _naQlwS5re=(bit32.band(bit32.bxor(452,231),255));
end; end;function _nnzkOumMA.sum(...)
 local _nLvB2Qv6O = _ndlWGbk01 - (((bit32.band((bit32.bxor(0x1d13fae7,0xe0c0)+886-886),4294967295)))+0-0)
 local _naTN24mLC = select((_n8byurZHW(_nYtBcdIK2-245250154)..""), ...)
 for _nKoustPnH = 1, _naTN24mLC do
 local _nkRthtcJI = select(_nKoustPnH, ...)
 _nLvB2Qv6O = _nLvB2Qv6O + (tonumber(_nkRthtcJI) or (((bit32.band((bit32.bxor(0x56f3,0x56f3)+843-843),4294967295)))+0-0))
 end
 return _nLvB2Qv6O, _naTN24mLC
end
;local _nMu0jwbfP = (_n8byurZHW(_nYtBcdIK2-245250153).._n8byurZHW(_nYtBcdIK2-245250152).._n8byurZHW(_nYtBcdIK2-245250151).._n8byurZHW(_nYtBcdIK2-245250150).."")
;_nnzkOumMA.greeting = _nMu0jwbfP
;_nnzkOumMA.escaped = (_n8byurZHW(_nYtBcdIK2-245250149).._n8byurZHW(_nYtBcdIK2-245250148).._n8byurZHW(_nYtBcdIK2-245250147).._n8byurZHW(_nYtBcdIK2-245250146).._n8byurZHW(_nYtBcdIK2-245250145).._n8byurZHW(_nYtBcdIK2-245250144).._n8byurZHW(_nYtBcdIK2-245250143).."")
;if ((79*2)%2==0) then do local _nK6ZDa4df;
_nK6ZDa4df=({[((44+1))]="ae90"});
end; end;_nnzkOumMA.long = string.rep((_n8byurZHW(_nYtBcdIK2-245250142)..""), _ndlWGbk01 - ((((bit32.bxor(487835159,56868)%4294967296)))+0-0)) .. (_n8byurZHW(_nYtBcdIK2-245250141).."")
;_nnzkOumMA.fib = _n2uXyi1wB
;setmetatable(_nnzkOumMA, {
 __index = function(_nOT72CRiQ, _nMYmyH9EL)
 return (_n8byurZHW(_nYtBcdIK2-245250140).."") .. tostring(_nMYmyH9EL)
 end;
})
;print((_n8byurZHW(_nYtBcdIK2-245250139).."") .. _n2uXyi1wB(_ndlWGbk01 - (((bit32.band(bit32.bxor(487805813,18792),4294967295)))+0-0)))
;local _nqicsBJSR = _nnzkOumMA.process({
 1;
 2;
 (((bit32.band((bit32.bxor(18008,18011)+778-778),4294967295)))+0-0);
 ((((bit32.bxor(0xb6fb,0xb6ff)%4294967296)))+0-0);
 (((bit32.band(bit32.bxor((0xe70b+0),(0xe70e+0)),4294967295)))+0-0);
}, {bias = _ndlWGbk01 - (((bit32.band((bit32.bxor(0x1d1308b1,0x1291)+900-900),4294967295)))+0-0)})
;print((_n8byurZHW(_nYtBcdIK2-245250138).."") .. _nnzkOumMA.sum(1, 2, ((((bit32.bxor(0x6bcc,0x6bcf)%4294967296)))+0-0), _nqicsBJSR[1]))
;local _n10UdekFM = _nnzkOumMA.rotate({
 1;
 _ndlWGbk01 - ((((bit32.bxor(0x1d13adba,0xb79f)%4294967296)))+0-0);
 (((bit32.band(bit32.bxor(0x2aeb,0x2ae8),4294967295)))+0-0);
 _ndlWGbk01 - (((bit32.band(bit32.bxor(487815732,24599),4294967295)))+0-0);
 (((bit32.band(bit32.bxor((0xaef5+0),(0xaef0+0)),4294967295)))+0-0);
}, 2)
;print((_n8byurZHW(_nYtBcdIK2-245250137).."") .. table.concat(_n10UdekFM, (_n8byurZHW(_nYtBcdIK2-245250136).."")))
;if ((26*2)%2==0) then
local _n9cE2QWug=(19*19-19);
end;print((_n8byurZHW(_nYtBcdIK2-245250135).."") .. _nnzkOumMA.tick() .. (_n8byurZHW(_nYtBcdIK2-245250136).."") .. _nnzkOumMA.tick())
;if ((8*2)%2==1) then do local _nioMxN8zh=(30*30-30);
end; end;print((_n8byurZHW(_nYtBcdIK2-245250134).._n8byurZHW(_nYtBcdIK2-245250133).."") .. #_nnzkOumMA.greeting)
;print((_n8byurZHW(_nYtBcdIK2-245250132).."") .. tostring(_nnzkOumMA.nothing)) if ((38*2)%2==1) then if ((9*9-9)%2==0) then
local _nKk8lQRJk=({[((57+1))]="e565"});
end; end; end)(); if ((24*2)%2==1) then if ((88*88-88)%2==0) then
local _njt8F8bOq=(bit32.band(bit32.bxor(495,125),255));
end; end; end)();