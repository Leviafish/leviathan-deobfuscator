local _avxGxTfO1 = 665048492*1; local _aTuirxQI2 = 430085380-0;

local _a60sF8gdY="iwpNt7px+HKzX+L547JclnLZeXJc0b6MoxXWM5ghi+P9x+P9HIghz1YuoLlmOEFIFiNhpnLZ0MA5u7WTgRUA6u2MoTChWV0m5KUAx3tq1N56zihk9Xbv9vyuHMQo3lLOybLR2YIIQhKj/mNVhtvCD12SSF9N0kZYlHaCrt2tE9kbF/qeNJLTi8GSpc2OrIBAsMyOU5KVSo72+L6lLA6pjsdJecyer8JNVDB67LqAf6FhBx/O2x4c9AjsizYjzSn6hG/2K3a9YOukl0=="
local _aPNSCQLqZ={} do local s="RSU7L9VAKBqXCgGN0leWF+ncEfkMYZOmau4Jtbdorh8DH3yxwipzvI1P6s2/j5QT" for i=0,63 do _aPNSCQLqZ[string.byte(s,i+1)]=i end;end;local function _aBcm2v6Ua(s) local o={} local n=0 local i=1 local L=_aPNSCQLqZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _a8QPhOC6S=_aBcm2v6Ua(_a60sF8gdY)
local _a4JyXGiIT={25,198,1,1621,647,114}
local _aMSsUdEmU={}
local _akLZJkWQV={}
do local k=_a4JyXGiIT[2] local V=_a4JyXGiIT[3] local M=_a4JyXGiIT[4] local A=_a4JyXGiIT[5] local R=_a4JyXGiIT[6] local K1=(((_a4JyXGiIT[2]%3)+1)) local K2=(((_a4JyXGiIT[2]%3)+2)) for j=1,#_a8QPhOC6S do local b=_a8QPhOC6S[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_akLZJkWQV[j]=p
end;end;do local sum = 0
for j = 1, #_akLZJkWQV do
local b = _akLZJkWQV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(898375785-_avxGxTfO1) then error("_avxGxTfO1", 0) end;do local sum = 0
for j = 1, #_akLZJkWQV do
local b = _akLZJkWQV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(898375785-_avxGxTfO1) then error("_avxGxTfO1", 1) end;local c1=string.char local c2=loadstring local c3=bit32.bxor if string.char~=c1 or loadstring~=c2 or bit32.bxor~=c3 then error("_avxGxTfO1", 1) end;if string.char(65)~="A" then error("_avxGxTfO1") end;if table.concat({"a","b"})~="ab" then error("_avxGxTfO1") end;if type(string.char)~="function" or type(table.concat)~="function" then error("_avxGxTfO1") end;if _RAN4cx6mc then error("_avxGxTfO1", 1) end _RAN4cx6mc=true 
if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then error("_avxGxTfO1", 1) end;if script and getmetatable and getmetatable(script) then local m=getmetatable(script); if m and m.__tostring then error("_avxGxTfO1", 1) end;end;if script and script.__tostring then error("_avxGxTfO1", 1) end;local _mon6175=0
local function _tick() _mon6175=_mon6175+1; if _mon6175>50000000 then error("_avxGxTfO1", 1) end;end;if debug and debug.sethook and type(debug.sethook)=="function" then pcall(function() return debug.sethook(_tick,"",100000) end) end;local _op9413=(2^16-65536)==0; if not _op9413 then error("_avxGxTfO1", 1) end;local _op1179=(256*256-65536)==0; if not _op1179 then error("_avxGxTfO1", 1) end;local _op9292=math.floor(3.14159*1000)==3141; if not _op9292 then error("_avxGxTfO1", 1) end;end end;local function _a6CSxNv1X(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _a22pIeRaW(i) local c=_aMSsUdEmU[i] if c~=nil then return c end;local o=_a4JyXGiIT[1]*3+1 for j=1,i-1 do local l1=_akLZJkWQV[j*3-2] local l2=_akLZJkWQV[j*3-1] local l3=_akLZJkWQV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_akLZJkWQV[i*3-2] local l2=_akLZJkWQV[i*3-1] local l3=_akLZJkWQV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_akLZJkWQV[o+j-1]) end;local s if l3>=128 then s=_a6CSxNv1X(t,len) else s=table.concat(t) end _aMSsUdEmU[i]=s return s end;local _aTt55yk5r=2236809203;
local _aXu3ipxes=0;
if _aTt55yk5r~=2236809203 then
while true do
_aXu3ipxes=_aXu3ipxes+1;
end;
end;
do do local _a4FVpfCzm=(function() return 433 end)();
end; local function _anfebGo5f() if ((72*2)%2==0) then
local _ayifliGog=({[((13+1))]="4997"});
end; local _abqVGJlXA = {}
;local function _aiPUnyLnB(_aMWJbassC)
 if _aMWJbassC < 2 then
 return _aMWJbassC
 end
 return _aiPUnyLnB(_aMWJbassC - 1) + _aiPUnyLnB(_aMWJbassC - (_avxGxTfO1 - ((((bit32.bxor(0x27a39010,0x45ba)%4294967296)))+0-0)))
end
;function _abqVGJlXA.process(_aFiqIvBqD, _agUYlnUoE)
 _agUYlnUoE = _agUYlnUoE or {}
 local _ay1yzoZcF = {}
 local _aDsk9zlBG = {}
 for _anH8wrZQH, _aEVK8bhxI in ipairs(_aFiqIvBqD) do
 local _aROAH3CsJ = tostring(_aEVK8bhxI) .. (_a22pIeRaW(_aTuirxQI2-430085379).."") .. tostring(_anH8wrZQH)
 if not _aDsk9zlBG[_aROAH3CsJ] or _agUYlnUoE.keepDupes then
 _aDsk9zlBG[_aROAH3CsJ] = true
 table.insert(_ay1yzoZcF, _aEVK8bhxI * 2 + (_agUYlnUoE.bias or (((bit32.band((bit32.bxor(0x9f8a,0x9f8a)+871-871),4294967295)))+0-0)))
 end;end
 return _ay1yzoZcF
end
;function _abqVGJlXA.rotate(_a69y2bcgK, _alUR98cqL)
 _alUR98cqL = _alUR98cqL % #_a69y2bcgK
 local _aSO8rkRWM = {}
 for _anH8wrZQH = _avxGxTfO1 - (((bit32.band(bit32.bxor((0x27a3cdc4+0),(0x186f+0)),4294967295)))+0-0), #_a69y2bcgK do
 _aSO8rkRWM[_anH8wrZQH] = _a69y2bcgK[((_anH8wrZQH + _alUR98cqL - 1) % #_a69y2bcgK) + 1]
 end
 return _aSO8rkRWM
end
;local _aAYKHvIcN = (((bit32.band(bit32.bxor(0xe2b,0xe2b),4294967295)))+0-0)
;if ((32*2)%2==0) then
local _aFkQqElfe="d9732b432";
end;function _abqVGJlXA.tick()
 _aAYKHvIcN = _aAYKHvIcN + (_avxGxTfO1 - (((bit32.band(bit32.bxor((665030669+0),(17830+0)),4294967295)))+0-0))
 return _aAYKHvIcN
end
;function _abqVGJlXA.sum(...)
 local _aNxtpePcO = _avxGxTfO1 - (((bit32.band(bit32.bxor((664995503+0),(54019+0)),4294967295)))+0-0)
 local _aMWJbassC = select((_a22pIeRaW(_aTuirxQI2-430085378)..""), ...)
 for _anH8wrZQH = 1, _aMWJbassC do
 local _aEVK8bhxI = select(_anH8wrZQH, ...)
 _aNxtpePcO = _aNxtpePcO + (tonumber(_aEVK8bhxI) or (((bit32.band((bit32.bxor(19886,19886)+166-166),4294967295)))+0-0))
 end
 return _aNxtpePcO, _aMWJbassC
end
;local _aaI29LEnP = (_a22pIeRaW(_aTuirxQI2-430085377).._a22pIeRaW(_aTuirxQI2-430085376).._a22pIeRaW(_aTuirxQI2-430085375).._a22pIeRaW(_aTuirxQI2-430085374).._a22pIeRaW(_aTuirxQI2-430085373).."")
;_abqVGJlXA.greeting = _aaI29LEnP
;_abqVGJlXA.escaped = (_a22pIeRaW(_aTuirxQI2-430085372).._a22pIeRaW(_aTuirxQI2-430085371).._a22pIeRaW(_aTuirxQI2-430085370).._a22pIeRaW(_aTuirxQI2-430085369).._a22pIeRaW(_aTuirxQI2-430085368).._a22pIeRaW(_aTuirxQI2-430085367).."")
;_abqVGJlXA.long = string.rep((_a22pIeRaW(_aTuirxQI2-430085366)..""), _avxGxTfO1 - (((bit32.band((bit32.bxor(665027416,20704)+19-19),4294967295)))+0-0)) .. (_a22pIeRaW(_aTuirxQI2-430085365).."")
;_abqVGJlXA.fib = _aiPUnyLnB
;setmetatable(_abqVGJlXA, {
 __index = function(_aDNYNFc5Q, _alUR98cqL)
 return (_a22pIeRaW(_aTuirxQI2-430085364).."") .. tostring(_alUR98cqL)
 end;
})
;print((_a22pIeRaW(_aTuirxQI2-430085363).."") .. _aiPUnyLnB(_avxGxTfO1 - (((bit32.band((bit32.bxor(0x27a38868,0x5dca)+432-432),4294967295)))+0-0)))
;local _a0UweQpZR = _abqVGJlXA.process({
 1;
 _avxGxTfO1 - (((bit32.band((bit32.bxor(0x27a3a149,0x74e3)+247-247),4294967295)))+0-0);
 (((bit32.band(bit32.bxor(0x94a0,0x94a3),4294967295)))+0-0);
 (((bit32.band(bit32.bxor((52626+0),(52630+0)),4294967295)))+0-0);
 _avxGxTfO1 - (((bit32.band((bit32.bxor(665024068,41955)+305-305),4294967295)))+0-0);
}, {bias = _avxGxTfO1 - (((bit32.band(bit32.bxor(0x27a3d27a,0x7df),4294967295)))+0-0)})
;print((_a22pIeRaW(_aTuirxQI2-430085362).."") .. _abqVGJlXA.sum(1, 2, (((bit32.band(bit32.bxor(0xbf3a,0xbf39),4294967295)))+0-0), _a0UweQpZR[1]))
;local _aSO8rkRWM = _abqVGJlXA.rotate({
 1;
 2;
 ((((bit32.bxor(0x9149,0x914a)%4294967296)))+0-0);
 (((bit32.band((bit32.bxor(0xc781,0xc785)+782-782),4294967295)))+0-0);
 (((bit32.band(bit32.bxor((0x7470+0),(0x7475+0)),4294967295)))+0-0);
}, 2)
;print((_a22pIeRaW(_aTuirxQI2-430085361).."") .. table.concat(_aSO8rkRWM, (_a22pIeRaW(_aTuirxQI2-430085360).."")))
;print((_a22pIeRaW(_aTuirxQI2-430085359).."") .. _abqVGJlXA.tick() .. (_a22pIeRaW(_aTuirxQI2-430085360).."") .. _abqVGJlXA.tick())
;print((_a22pIeRaW(_aTuirxQI2-430085358).._a22pIeRaW(_aTuirxQI2-430085357).._a22pIeRaW(_aTuirxQI2-430085356).."") .. #_abqVGJlXA.greeting)
;print((_a22pIeRaW(_aTuirxQI2-430085355).."") .. tostring(_abqVGJlXA.nothing)) if ((83*83-83)%2==1) then do local _ajyhFwmLh;
_ajyhFwmLh=(bit32.band(bit32.bxor(113,357),255));
end; end; end;_anfebGo5f(); if ((90*2)%2==1) then do local _ad8tFEnNn;
_ad8tFEnNn=(40*40-40);
end; end; if _aKoxK5xio==228 then local _atRFzmUgp={} for _amJGQJQ8q=1,2 do _atRFzmUgp[_amJGQJQ8q]=_amJGQJQ8q*5 end;end;end;