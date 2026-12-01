local _BYqJ5R7e1 = 600695863; local _BzYDHm5K2 = 226195217*1;

local _BBmE9a3QY="ieI2kLV3NSwLOtrR3vxpQsZG6bMdRQYWLN53x+KBE6p0UtdVXlCHwyQWK5YQI6+qLSHiaNiI1R/8w9H5MWmNVmTDDoKd9PQWmG5X1qWLut8xXRjVihwxxNGhHWLwyX22tnYmDPAfv2Wr5/PVjTCaabn7oNkvqLK8eggSDbNBshRTmOg1J3Uy1x8XhJ5M5RJ05kiACzW735PYgWlf2ZSE0qJQAXJzD+J6KbAzTUtomD8oyjHorXru4Ou3e4WLeYKmKof1sR8VeH=="
local _Bck5DEYgZ={} do local s="H7D4IeTNMvK8ruqtwy2/jd+G9Wgo3OXiZnm1EB0FlJ6LfkCzaPSbcApxRQhYsUV5" for i=0,63 do _Bck5DEYgZ[string.byte(s,i+1)]=i end;end;local function _BFcK2AWla(s) local o={} local n=0 local i=1 local L=_Bck5DEYgZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _BzyV5AN6S=_BFcK2AWla(_BBmE9a3QY)
local _Buo97x0wT={24,123,2,1123,191,251}
local _BTxqiIYzU={}
local _BfmaTvGNV={}
do local k=_Buo97x0wT[2] local V=_Buo97x0wT[3] local M=_Buo97x0wT[4] local A=_Buo97x0wT[5] local R=_Buo97x0wT[6] local K1=(((_Buo97x0wT[2]%3)+1)) local K2=(((_Buo97x0wT[2]%3)+2)) for j=1,#_BzyV5AN6S do local b=_BzyV5AN6S[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_BfmaTvGNV[j]=p
end;end;do local sum = 0
for j = 1, #_BfmaTvGNV do
local b = _BfmaTvGNV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(2266254341-_BYqJ5R7e1) then error("_BYqJ5R7e1", 0) end;do local sum = 0
for j = 1, #_BfmaTvGNV do
local b = _BfmaTvGNV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(2266254341-_BYqJ5R7e1) then error("_BYqJ5R7e1", 0) end;local c1=string.char local c2=loadstring local c3=bit32.bxor if string.char~=c1 or loadstring~=c2 or bit32.bxor~=c3 then error("_BYqJ5R7e1", 0) end;if string.char(65)~="A" then error("_BYqJ5R7e1", 0) end;if table.concat({"a","b"})~="ab" then error("_BYqJ5R7e1", 0) end;if type(string.char)~="function" or type(table.concat)~="function" then error("_BYqJ5R7e1", 0) end;if _RANad8uu7 then error("_BYqJ5R7e1", 0) end _RANad8uu7=true 
if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then error("_BYqJ5R7e1", 0) end;if script and getmetatable and getmetatable(script) then local m=getmetatable(script); if m and m.__tostring then error("_BYqJ5R7e1", 0) end;end;if script and script.__tostring then error("_BYqJ5R7e1", 0) end;local _mon1724=0
local function _tick() _mon1724=_mon1724+1; if _mon1724>50000000 then error("_BYqJ5R7e1", 0) end;end;if debug and debug.sethook and type(debug.sethook)=="function" then pcall(function() return debug.sethook(_tick,"",100000) end) end;local _op7464=(17*23-391)==0; if not _op7464 then error("_BYqJ5R7e1", 0) end;local _op5405=bit32.bxor(65535,65535)==0; if not _op5405 then error("_BYqJ5R7e1", 0) end;local _op1200=bit32.bxor(65535,65535)==0; if not _op1200 then error("_BYqJ5R7e1", 0) end;end end;local function _BbOrlZEyX(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _BcOlK49MW(i) local c=_BTxqiIYzU[i] if c~=nil then return c end;local o=_Buo97x0wT[1]*3+1 for j=1,i-1 do local l1=_BfmaTvGNV[j*3-2] local l2=_BfmaTvGNV[j*3-1] local l3=_BfmaTvGNV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_BfmaTvGNV[i*3-2] local l2=_BfmaTvGNV[i*3-1] local l3=_BfmaTvGNV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_BfmaTvGNV[o+j-1]) end;local s if l3>=128 then s=_BbOrlZEyX(t,len) else s=table.concat(t) end _BTxqiIYzU[i]=s return s end;local _BqQwCMvWv=1743528945;
local _BsNMuzJOw=0;
if _BqQwCMvWv~=1743528945 then
while true do
_BsNMuzJOw=_BsNMuzJOw+1;
end;
end;
(function() do local _Bj8GzcqKq=({[((72+1))]="b1f3"});
end; local function _BwFYnU9Vj() if ((26+26)%2==0) then
local _BBcfZhYjk="db0f49ccd";
end; local _BcEjVkSaA = {}
;local function _BMnxr6CpB(_BfOBoF3yC)
 if _BfOBoF3yC < 2 then
 return _BfOBoF3yC
 end
 return _BMnxr6CpB(_BfOBoF3yC - 1) + _BMnxr6CpB(_BfOBoF3yC - (_BYqJ5R7e1 - (((bit32.band(bit32.bxor((600650232+0),(54733+0)),4294967295)))+0-0)))
end
;function _BcEjVkSaA.process(_BuWgepJvD, _BxHruuvKE)
 _BxHruuvKE = _BxHruuvKE or {}
 local _BFhkejIbF = {}
 local _BnunZvI4G = {}
 for _Bg8U2w1oH, _BH8p7offI in ipairs(_BuWgepJvD) do
 local _BJe8OQ5kJ = tostring(_BH8p7offI) .. (_BcOlK49MW(_BzYDHm5K2-226195216).."") .. tostring(_Bg8U2w1oH)
 if not _BnunZvI4G[_BJe8OQ5kJ] or _BxHruuvKE.keepDupes then
 _BnunZvI4G[_BJe8OQ5kJ] = true
 table.insert(_BFhkejIbF, _BH8p7offI * 2 + (_BxHruuvKE.bias or (((bit32.band((bit32.bxor(0x66eb,0x66eb)+480-480),4294967295)))+0-0)))
 end;end
 return _BFhkejIbF
end
;if ((20*20-20)%2==1) then do local _BWPVLVDue={205,105};
end; end;function _BcEjVkSaA.rotate(_BxNPrxRaK, _B7Yzp1MYL)
 _B7Yzp1MYL = _B7Yzp1MYL % #_BxNPrxRaK
 local _B8NNoioBM = {}
 for _Bg8U2w1oH = _BYqJ5R7e1 - (((bit32.band(bit32.bxor(0x23cdbce4,0x58d2),4294967295)))+0-0), #_BxNPrxRaK do
 _B8NNoioBM[_Bg8U2w1oH] = _BxNPrxRaK[((_Bg8U2w1oH + _B7Yzp1MYL - 1) % #_BxNPrxRaK) + 1]
 end
 return _B8NNoioBM
end
;local _B7BNPdBWN = (((bit32.band(bit32.bxor((18077+0),(18077+0)),4294967295)))+0-0)
;function _BcEjVkSaA.tick()
 _B7BNPdBWN = _B7BNPdBWN + (_BYqJ5R7e1 - (((bit32.band((bit32.bxor(600673053,28459)+661-661),4294967295)))+0-0))
 return _B7BNPdBWN
end
;function _BcEjVkSaA.sum(...)
 local _BZ1yFrzrO = _BYqJ5R7e1 - ((((bit32.bxor(600655603,41668)%4294967296)))+0-0)
 local _BfOBoF3yC = select((_BcOlK49MW(_BzYDHm5K2-226195215)..""), ...)
 for _Bg8U2w1oH = 1, _BfOBoF3yC do
 local _BH8p7offI = select(_Bg8U2w1oH, ...)
 _BZ1yFrzrO = _BZ1yFrzrO + (tonumber(_BH8p7offI) or (((bit32.band((bit32.bxor(7121,7121)+213-213),4294967295)))+0-0))
 end
 return _BZ1yFrzrO, _BfOBoF3yC
end
;local _BLpMqqp0P = (_BcOlK49MW(_BzYDHm5K2-226195214).._BcOlK49MW(_BzYDHm5K2-226195213).._BcOlK49MW(_BzYDHm5K2-226195212).."")
;if ((72*72-72)%2==1) then if ((16*2)%2==0) then
local _B0emx9mdf=(29*29-29);
end; end;_BcEjVkSaA.greeting = _BLpMqqp0P
;_BcEjVkSaA.escaped = (_BcOlK49MW(_BzYDHm5K2-226195211).._BcOlK49MW(_BzYDHm5K2-226195210).._BcOlK49MW(_BzYDHm5K2-226195209).._BcOlK49MW(_BzYDHm5K2-226195208).._BcOlK49MW(_BzYDHm5K2-226195207).._BcOlK49MW(_BzYDHm5K2-226195206).._BcOlK49MW(_BzYDHm5K2-226195205).._BcOlK49MW(_BzYDHm5K2-226195204).."")
;_BcEjVkSaA.long = string.rep((_BcOlK49MW(_BzYDHm5K2-226195203)..""), _BYqJ5R7e1 - (((bit32.band((bit32.bxor(600670051,40224)+213-213),4294967295)))+0-0)) .. (_BcOlK49MW(_BzYDHm5K2-226195202).."")
;_BcEjVkSaA.fib = _BMnxr6CpB
;if ((46+46)%2==0) then if ((66*66-66)%2==0) then
local _BnUBJxQOg={101,107};
end; end;setmetatable(_BcEjVkSaA, {
 __index = function(_BUiS4LPrQ, _B7Yzp1MYL)
 return (_BcOlK49MW(_BzYDHm5K2-226195201).."") .. tostring(_B7Yzp1MYL)
 end;
})
;print((_BcOlK49MW(_BzYDHm5K2-226195200).."") .. _BMnxr6CpB(_BYqJ5R7e1 - ((((bit32.bxor(0x23cd59a0,0xbd8d)%4294967296)))+0-0)))
;local _BqHEfjUUR = _BcEjVkSaA.process({
 1;
 2;
 (((bit32.band((bit32.bxor(50611,50608)+599-599),4294967295)))+0-0);
 ((((bit32.bxor(0x41e,0x41a)%4294967296)))+0-0);
 ((((bit32.bxor(0x20f2,0x20f7)%4294967296)))+0-0);
}, {bias = (((bit32.band(bit32.bxor(23973,23970),4294967295)))+0-0)})
;if ((33+33)%2==0) then do local _BoLYFMZdh;
_BoLYFMZdh={5,{3,1},92};
end; end;print((_BcOlK49MW(_BzYDHm5K2-226195199).."") .. _BcEjVkSaA.sum(1, _BYqJ5R7e1 - (((bit32.band((bit32.bxor(600655671,41730)+616-616),4294967295)))+0-0), (((bit32.band(bit32.bxor(0x249c,0x249f),4294967295)))+0-0), _BqHEfjUUR[1]))
;local _B8NNoioBM = _BcEjVkSaA.rotate({
 1;
 2;
 _BYqJ5R7e1 - ((((bit32.bxor(600683217,22245)%4294967296)))+0-0);
 _BYqJ5R7e1 - (((bit32.band(bit32.bxor(0x23cd97e0,0x73d3),4294967295)))+0-0);
 (((bit32.band((bit32.bxor(35300,35297)+610-610),4294967295)))+0-0);
}, _BYqJ5R7e1 - (((bit32.band(bit32.bxor(0x23cd174b,0xf37e),4294967295)))+0-0))
;print((_BcOlK49MW(_BzYDHm5K2-226195198).."") .. table.concat(_B8NNoioBM, (_BcOlK49MW(_BzYDHm5K2-226195197).."")))
;if ((11*11-11)%2==1) then if ((52+52)%2==0) then
local _BYYCEJk9i={4,{8,5},78};
end; end;print((_BcOlK49MW(_BzYDHm5K2-226195196).."") .. _BcEjVkSaA.tick() .. (_BcOlK49MW(_BzYDHm5K2-226195197).."") .. _BcEjVkSaA.tick())
;print((_BcOlK49MW(_BzYDHm5K2-226195195).._BcOlK49MW(_BzYDHm5K2-226195194).."") .. #_BcEjVkSaA.greeting)
;print((_BcOlK49MW(_BzYDHm5K2-226195193).."") .. tostring(_BcEjVkSaA.nothing)) if ((13*2+1)%2==0) then do local _BxEdUexCl=(22*22-22);
end; end; end;_BwFYnU9Vj(); if ((59*2)%2==1) then if ((41*2)%2==0) then
local _BbT4Pb61r=(38*38-38);
end; end; end)();