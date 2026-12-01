local _isHVe4IM1 = 0x2889DA12;local _i7M5Zckw2 = 0x195AAE08;

local _iPMjp9m4Y="Fh7mZ8BsNAqVgHVqFMbEBqeNjXVPslIW7bp9A5YLSzIO1tvaeorgEdtVODzwMPdOmAaaDlIWLBnoTaViSqgIgAUdu1M3YDiNGOYTGTZaLoWF+T4xLTf80V29kC6K6I2t/x8wH1leKXFMA3/I2iqSIX2C/EWD+xSQU+vn5+T1eE+ALQpJRCd4TbWMtSgnQd8q9tFQg3bJm1M1yaZG6IhXIpnVmy9pk7h1M8ShFPC3taR4rRonJPjFDlQE7PjLBZ=="
local _icUGZqluZ={} do local s="eibSwnL371F5QW/sgqtMC6xN8+dITOApZ2B0RGkrouJVKU9DvP4alzXEjmfhHyYc" for i=0,63 do _icUGZqluZ[string.byte(s,i+1)]=i end;end;local function _iROugt6fa(s) local o={} local n=0 local i=1 local L=_icUGZqluZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _igf4qKqXS=_iROugt6fa(_iPMjp9m4Y)
local _iSdB8ffxT={21,42,2,1601,7,192}
local _iWQqEgDBU={}
local _iHkVsQZcV={}
do local k=_iSdB8ffxT[2] local V=_iSdB8ffxT[3] local M=_iSdB8ffxT[4] local A=_iSdB8ffxT[5] local R=_iSdB8ffxT[6] local K1=(((_iSdB8ffxT[2]%3)+1)) local K2=(((_iSdB8ffxT[2]%3)+2)) for j=1,#_igf4qKqXS do local b=_igf4qKqXS[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_iHkVsQZcV[j]=p
end;end;do local sum = 0
for j = 1, #_iHkVsQZcV do
local b = _iHkVsQZcV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(2391699858-_isHVe4IM1) then error("_isHVe4IM1", 0) end;do local sum = 0
for j = 1, #_iHkVsQZcV do
local b = _iHkVsQZcV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(2391699858-_isHVe4IM1) then error("_isHVe4IM1", 0) end;local c1=string.char local c2=loadstring local c3=bit32.bxor if string.char~=c1 or loadstring~=c2 or bit32.bxor~=c3 then error("_isHVe4IM1", 0) end;if string.char(65)~="A" then error("_isHVe4IM1") end;if table.concat({"a","b"})~="ab" then error("_isHVe4IM1") end;if type(string.char)~="function" or type(table.concat)~="function" then error("_isHVe4IM1") end;if _RANd01ght then error("_isHVe4IM1", 0) end _RANd01ght=true 
if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then error("_isHVe4IM1", 0) end;if script and getmetatable and getmetatable(script) then local m=getmetatable(script); if m and m.__tostring then error("_isHVe4IM1", 0) end;end;if script and script.__tostring then error("_isHVe4IM1", 0) end;local _mon2466=0
local function _tick() _mon2466=_mon2466+1; if _mon2466>50000000 then error("_isHVe4IM1", 0) end;end;if debug and debug.sethook and type(debug.sethook)=="function" then pcall(function() return debug.sethook(_tick,"",100000) end) end;local _op3917=(13*13-169)==0; if not _op3917 then error("_isHVe4IM1", 0) end;local _op4013=math.random()>=0; if not _op4013 then error("_isHVe4IM1", 0) end;local _op8992=math.floor(3.14159*1000)==3141; if not _op8992 then error("_isHVe4IM1", 0) end;end end;local function _ifg9QpGeX(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _ilS3r0NtW(i) local c=_iWQqEgDBU[i] if c~=nil then return c end;local o=_iSdB8ffxT[1]*3+1 for j=1,i-1 do local l1=_iHkVsQZcV[j*3-2] local l2=_iHkVsQZcV[j*3-1] local l3=_iHkVsQZcV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_iHkVsQZcV[i*3-2] local l2=_iHkVsQZcV[i*3-1] local l3=_iHkVsQZcV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_iHkVsQZcV[o+j-1]) end;local s if l3>=128 then s=_ifg9QpGeX(t,len) else s=table.concat(t) end _iWQqEgDBU[i]=s return s end;local _ihuGqN69u=324519273;
local _i5ZR2BW4v=0;
if _ihuGqN69u~=324519273 then
while true do
_i5ZR2BW4v=_i5ZR2BW4v+1;
end;
end;
(function() do local _iAkgDQ6On=(bit32.band(bit32.bxor(235,176),255));
end; local function _iu4XEyrEg() if ((19+19)%2==0) then
local _i7TvVUNSh=(bit32.band(bit32.bxor(411,42),255));
end; local _iMZi9FJjA = {}
;local function _iynY1TO9B(_iLT7EoKXC)
 if _iLT7EoKXC < 2 then
 return _iLT7EoKXC
 end
 return _iynY1TO9B(_iLT7EoKXC - 1) + _iynY1TO9B(_iLT7EoKXC - (_isHVe4IM1 - ((((bit32.bxor(680113982,27950)%4294967296)))+0-0)))
end
;function _iMZi9FJjA.process(_i0lIDGlpD, _iBDkakbgE)
 _iBDkakbgE = _iBDkakbgE or {}
 local _i28dkzETF = {}
 local _iwwXSXGXG = {}
 for _izIsGWepH, _iZZWAw5pI in ipairs(_i0lIDGlpD) do
 local _iwDZz8IBJ = tostring(_iZZWAw5pI) .. (_ilS3r0NtW(_i7M5Zckw2-425373191).."") .. tostring(_izIsGWepH)
 if not _iwwXSXGXG[_iwDZz8IBJ] or _iBDkakbgE.keepDupes then
 _iwwXSXGXG[_iwDZz8IBJ] = true
 table.insert(_i28dkzETF, _iZZWAw5pI * 2 + (_iBDkakbgE.bias or (((bit32.band(bit32.bxor(0xbdbc,0xbdbc),4294967295)))+0-0)))
 end;end
 return _i28dkzETF
end
;if ((89+89)%2==0) then
local _imzCjCwae="da6407cd8";
end;function _iMZi9FJjA.rotate(_iuHs2J90K, _iEBR5IOkL)
 _iEBR5IOkL = _iEBR5IOkL % #_iuHs2J90K
 local _iQyL1xsfM = {}
 for _izIsGWepH = _isHVe4IM1 - (((bit32.band(bit32.bxor(680128114,13411),4294967295)))+0-0), #_iuHs2J90K do
 _iQyL1xsfM[_izIsGWepH] = _iuHs2J90K[((_izIsGWepH + _iEBR5IOkL - 1) % #_iuHs2J90K) + 1]
 end
 return _iQyL1xsfM
end
;local _iQT7tqeSN = (((bit32.band(bit32.bxor(2192,2192),4294967295)))+0-0)
;function _iMZi9FJjA.tick()
 _iQT7tqeSN = _iQT7tqeSN + (_isHVe4IM1 - (((bit32.band(bit32.bxor((0x2889a1c7+0),(0x7bd6+0)),4294967295)))+0-0))
 return _iQT7tqeSN
end
;function _iMZi9FJjA.sum(...)
 local _i5WZ7o8rO = _isHVe4IM1 - ((((bit32.bxor(0x2889f1a0,0x2bb2)%4294967296)))+0-0)
 local _iLT7EoKXC = select((_ilS3r0NtW(_i7M5Zckw2-425373190)..""), ...)
 for _izIsGWepH = 1, _iLT7EoKXC do
 local _iZZWAw5pI = select(_izIsGWepH, ...)
 _i5WZ7o8rO = _i5WZ7o8rO + (tonumber(_iZZWAw5pI) or (((bit32.band(bit32.bxor(39012,39012),4294967295)))+0-0))
 end
 return _i5WZ7o8rO, _iLT7EoKXC
end
;local _iHySVMSMP = (_ilS3r0NtW(_i7M5Zckw2-425373189).._ilS3r0NtW(_i7M5Zckw2-425373188).._ilS3r0NtW(_i7M5Zckw2-425373187).."")
;_iMZi9FJjA.greeting = _iHySVMSMP
;_iMZi9FJjA.escaped = (_ilS3r0NtW(_i7M5Zckw2-425373186).._ilS3r0NtW(_i7M5Zckw2-425373185).._ilS3r0NtW(_i7M5Zckw2-425373184).._ilS3r0NtW(_i7M5Zckw2-425373183).._ilS3r0NtW(_i7M5Zckw2-425373182).."")
;_iMZi9FJjA.long = string.rep((_ilS3r0NtW(_i7M5Zckw2-425373181)..""), _isHVe4IM1 - (((bit32.band(bit32.bxor((0x2889c9c2+0),(0x11dc+0)),4294967295)))+0-0)) .. (_ilS3r0NtW(_i7M5Zckw2-425373180).."")
;_iMZi9FJjA.fib = _iynY1TO9B
;setmetatable(_iMZi9FJjA, {
 __index = function(_iKqZDiSCQ, _iEBR5IOkL)
 return (_ilS3r0NtW(_i7M5Zckw2-425373179).."") .. tostring(_iEBR5IOkL)
 end;
})
;print((_ilS3r0NtW(_i7M5Zckw2-425373178).."") .. _iynY1TO9B(_isHVe4IM1 - (((bit32.band((bit32.bxor(680121409,3657)+279-279),4294967295)))+0-0)))
;local _iII37jgrR = _iMZi9FJjA.process({
 1;
 2;
 (((bit32.band(bit32.bxor(0x4897,0x4894),4294967295)))+0-0);
 (((bit32.band(bit32.bxor((53980+0),(53976+0)),4294967295)))+0-0);
 _isHVe4IM1 - (((bit32.band(bit32.bxor((680095521+0),(46380+0)),4294967295)))+0-0);
}, {bias = ((((bit32.bxor(46013,46010)%4294967296)))+0-0)})
;print((_ilS3r0NtW(_i7M5Zckw2-425373177).."") .. _iMZi9FJjA.sum(1, 2, (((bit32.band((bit32.bxor(26434,26433)+334-334),4294967295)))+0-0), _iII37jgrR[1]))
;if ((25*2+1)%2==0) then do local _iCP4saJDf;
_iCP4saJDf="d062abccc";
end; end;local _iQyL1xsfM = _iMZi9FJjA.rotate({
 1;
 2;
 (((bit32.band(bit32.bxor(0x7f18,0x7f1b),4294967295)))+0-0);
 ((((bit32.bxor(27957,27953)%4294967296)))+0-0);
 (((bit32.band(bit32.bxor(0xbced,0xbce8),4294967295)))+0-0);
}, 2)
;print((_ilS3r0NtW(_i7M5Zckw2-425373176).."") .. table.concat(_iQyL1xsfM, (_ilS3r0NtW(_i7M5Zckw2-425373175).."")))
;print((_ilS3r0NtW(_i7M5Zckw2-425373174).."") .. _iMZi9FJjA.tick() .. (_ilS3r0NtW(_i7M5Zckw2-425373175).."") .. _iMZi9FJjA.tick())
;print((_ilS3r0NtW(_i7M5Zckw2-425373173).._ilS3r0NtW(_i7M5Zckw2-425373172).."") .. #_iMZi9FJjA.greeting)
;print((_ilS3r0NtW(_i7M5Zckw2-425373171).."") .. tostring(_iMZi9FJjA.nothing)) if ((69*2+1)%2==0) then do local _iWFA69jOi;
_iWFA69jOi={145,120};
end; end; end;_iu4XEyrEg(); if ((54*54-54)%2==1) then do local _iM3epeESo;
_iM3epeESo=("_ifV7".."_idp");
end; end; end)();