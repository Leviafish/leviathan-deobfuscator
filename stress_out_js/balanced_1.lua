local _EXsmOHVl1 = 0x2AF93714; local _ECV9oUju2 = 413255655;

local _EUYMldlMY="5y0oHKJRiv2Vqy79G9SbfbDbFPRommfR2h+lvGRomyw90Qw999Pb5bVlLGp9i6JR9GRoHKJRi9PbBPp900qRT9FR9hYRThsbB4FRTGp906XbRvwUj756A0CjqvdALe7VfoZ/91fzW+lMdDmVXJTeGzgCtVZQ49udg9FWu9rML+oOt62u5Y9HUPOy/6j8SJHRERs0H8cGJmpe41n1ElDqgAEIE6E0tRF8m8gLkV+smJE3tEEYRMPbjtGKrW+lycHR9Od1AAWmEA6ckKuiS4Tg5P=="
local _EEFCuMWYZ={} do local s="4UHmou81ReIj9Ti0Ff/qYxnJp7dwvtEAPkSysODXZrNMGz2QbB5KVC+cl3WghLa6" for i=0,63 do _EEFCuMWYZ[string.byte(s,i+1)]=i end;end;local function _Ef2Hv2Fva(s) local o={} local n=0 local i=1 local L=_EEFCuMWYZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _ERcX7u40S=_Ef2Hv2Fva(_EUYMldlMY)
local _EMDLBmi6T={27,24,0,1613,1237,47}
local _EOcLKjj7U={}
local _EqaEu8NDV={}
do local k=_EMDLBmi6T[2] local V=_EMDLBmi6T[3] local M=_EMDLBmi6T[4] local A=_EMDLBmi6T[5] local R=_EMDLBmi6T[6] local K1=(((_EMDLBmi6T[2]%3)+1)) local K2=(((_EMDLBmi6T[2]%3)+2)) for j=1,#_ERcX7u40S do local b=_ERcX7u40S[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_EqaEu8NDV[j]=p
end;end;do local sum = 0
for j = 1, #_EqaEu8NDV do
local b = _EqaEu8NDV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(4964806347-_EXsmOHVl1) then error("_EXsmOHVl1", 0) end;do local sum = 0
for j = 1, #_EqaEu8NDV do
local b = _EqaEu8NDV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(4964806347-_EXsmOHVl1) then error("_EXsmOHVl1") end;local c1=string.char local c2=loadstring local c3=bit32.bxor if string.char~=c1 or loadstring~=c2 or bit32.bxor~=c3 then error("_EXsmOHVl1") end;if string.char(65)~="A" then error("_EXsmOHVl1") end;if table.concat({"a","b"})~="ab" then error("_EXsmOHVl1") end;if type(string.char)~="function" or type(table.concat)~="function" then error("_EXsmOHVl1") end;if _RANbjhwa7 then error("_EXsmOHVl1") end _RANbjhwa7=true 
if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then error("_EXsmOHVl1") end;if script and getmetatable and getmetatable(script) then local m=getmetatable(script); if m and m.__tostring then error("_EXsmOHVl1") end;end;if script and script.__tostring then error("_EXsmOHVl1") end;local _mon4451=0
local function _tick() _mon4451=_mon4451+1; if _mon4451>50000000 then error("_EXsmOHVl1") end;end;if debug and debug.sethook and type(debug.sethook)=="function" then pcall(function() return debug.sethook(_tick,"",100000) end) end;local _op5771=bit32.bxor(65535,65535)==0; if not _op5771 then error("_EXsmOHVl1") end;local _op7371=os.clock()>=0; if not _op7371 then error("_EXsmOHVl1") end;local _op7710=(13*13-169)==0; if not _op7710 then error("_EXsmOHVl1") end;end end;local function _E2KKzMJWX(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _EaNcW8lOW(i) local c=_EOcLKjj7U[i] if c~=nil then return c end;local o=_EMDLBmi6T[1]*3+1 for j=1,i-1 do local l1=_EqaEu8NDV[j*3-2] local l2=_EqaEu8NDV[j*3-1] local l3=_EqaEu8NDV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_EqaEu8NDV[i*3-2] local l2=_EqaEu8NDV[i*3-1] local l3=_EqaEu8NDV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_EqaEu8NDV[o+j-1]) end;local s if l3>=128 then s=_E2KKzMJWX(t,len) else s=table.concat(t) end _EOcLKjj7U[i]=s return s end;local _EmxgczdNv=714047014;
local _EsB1I7wxw=0;
if _EmxgczdNv~=714047014 then
while true do
_EsB1I7wxw=_EsB1I7wxw+1;
end;
end;
(function() do local _EQvGR7O4q;
_EQvGR7O4q={7,{3,8},81};
end; do do local _EWIp3dedk;
_EWIp3dedk=(function() return 827 end)();
end; local _Ep971albA = {}
;local function _E9uS1fp1B(_EXXnfjzHC)
 if _EXXnfjzHC < 2 then
 return _EXXnfjzHC
 end
 return _E9uS1fp1B(_EXXnfjzHC - 1) + _E9uS1fp1B(_EXXnfjzHC - (_EXsmOHVl1 - (((bit32.band(bit32.bxor((720982902+0),(25700+0)),4294967295)))+0-0)))
end
;function _Ep971albA.process(_Er2t41NPD, _Eoxtmq57E)
 _Eoxtmq57E = _Eoxtmq57E or {}
 local _EjuecWypF = {}
 local _EjYt3GAQG = {}
 for _EvpHVXdmH, _ENObuA2OI in ipairs(_Er2t41NPD) do
 local _EwvLa5HJJ = tostring(_ENObuA2OI) .. (_EaNcW8lOW(_ECV9oUju2-413255654).."") .. tostring(_EvpHVXdmH)
 if not _EjYt3GAQG[_EwvLa5HJJ] or _Eoxtmq57E.keepDupes then
 _EjYt3GAQG[_EwvLa5HJJ] = true
 table.insert(_EjuecWypF, _ENObuA2OI * 2 + (_Eoxtmq57E.bias or ((((bit32.bxor(0x3df1,0x3df1)%4294967296)))+0-0)))
 end;end
 return _EjuecWypF
end
;function _Ep971albA.rotate(_ENheYiSrK, _ENsH5egkL)
 _ENsH5egkL = _ENsH5egkL % #_ENheYiSrK
 local _EQcGxWqfM = {}
 for _EvpHVXdmH = _EXsmOHVl1 - (((bit32.band(bit32.bxor((720983406+0),(25213+0)),4294967295)))+0-0), #_ENheYiSrK do
 _EQcGxWqfM[_EvpHVXdmH] = _ENheYiSrK[((_EvpHVXdmH + _ENsH5egkL - 1) % #_ENheYiSrK) + 1]
 end
 return _EQcGxWqfM
end
;local _E98a1gyLN = ((((bit32.bxor(0xa47d,0xa47d)%4294967296)))+0-0)
;(function() end)();do local _EuzrPocOe;
_EuzrPocOe=({[((88+1))]="cd4a"});
end;function _Ep971albA.tick()
 _E98a1gyLN = _E98a1gyLN + (_EXsmOHVl1 - (((bit32.band(bit32.bxor(721024502,49893),4294967295)))+0-0))
 return _E98a1gyLN
end
;function _Ep971albA.sum(...)
 local _EGxSir7MO = _EXsmOHVl1 - (((bit32.band(bit32.bxor((0x2af928a5+0),(0x1fb1+0)),4294967295)))+0-0)
 local _EXXnfjzHC = select((_EaNcW8lOW(_ECV9oUju2-413255653)..""), ...)
 for _EvpHVXdmH = 1, _EXXnfjzHC do
 local _ENObuA2OI = select(_EvpHVXdmH, ...)
 _EGxSir7MO = _EGxSir7MO + (tonumber(_ENObuA2OI) or (((bit32.band(bit32.bxor((0xc7c5+0),(0xc7c5+0)),4294967295)))+0-0))
 end
 return _EGxSir7MO, _EXXnfjzHC
end
;local _EHckMojNP = (_EaNcW8lOW(_ECV9oUju2-413255652).._EaNcW8lOW(_ECV9oUju2-413255651).._EaNcW8lOW(_ECV9oUju2-413255650).._EaNcW8lOW(_ECV9oUju2-413255649).._EaNcW8lOW(_ECV9oUju2-413255648).._EaNcW8lOW(_ECV9oUju2-413255647).._EaNcW8lOW(_ECV9oUju2-413255646).."")
;_Ep971albA.greeting = _EHckMojNP
;if ((27*2+1)%2==0) then do local _EU2uV390f;
_EU2uV390f=(19*19-19);
end; end;_Ep971albA.escaped = (_EaNcW8lOW(_ECV9oUju2-413255645).._EaNcW8lOW(_ECV9oUju2-413255644).._EaNcW8lOW(_ECV9oUju2-413255643).._EaNcW8lOW(_ECV9oUju2-413255642).._EaNcW8lOW(_ECV9oUju2-413255641).._EaNcW8lOW(_ECV9oUju2-413255640).._EaNcW8lOW(_ECV9oUju2-413255639).."")
;_Ep971albA.long = string.rep((_EaNcW8lOW(_ECV9oUju2-413255638)..""), _EXsmOHVl1 - (((bit32.band((bit32.bxor(0x2af98bc1,0xbee1)+241-241),4294967295)))+0-0)) .. (_EaNcW8lOW(_ECV9oUju2-413255637).."")
;_Ep971albA.fib = _E9uS1fp1B
;setmetatable(_Ep971albA, {
 __index = function(_ELbebyPOQ, _ENsH5egkL)
 return (_EaNcW8lOW(_ECV9oUju2-413255636).."") .. tostring(_ENsH5egkL)
 end;
})
;(function() end)();do local _E0MVaNJcg={11,185};
end;print((_EaNcW8lOW(_ECV9oUju2-413255635).."") .. _E9uS1fp1B((((bit32.band(bit32.bxor(20040,20034),4294967295)))+0-0)))
;local _EXNP7b15R = _Ep971albA.process({
 1;
 2;
 _EXsmOHVl1 - (((bit32.band((bit32.bxor(720985935,26718)+151-151),4294967295)))+0-0);
 _EXsmOHVl1 - ((((bit32.bxor(721026170,52074)%4294967296)))+0-0);
 _EXsmOHVl1 - (((bit32.band((bit32.bxor(0x2af92d0c,0x1a03)+922-922),4294967295)))+0-0);
}, {bias = (((bit32.band((bit32.bxor(59630,59625)+614-614),4294967295)))+0-0)})
;print((_EaNcW8lOW(_ECV9oUju2-413255634).."") .. _Ep971albA.sum(1, 2, (((bit32.band(bit32.bxor(41858,41857),4294967295)))+0-0), _EXNP7b15R[1]))
;local _EQcGxWqfM = _Ep971albA.rotate({
 1;
 _EXsmOHVl1 - ((((bit32.bxor(0x2af9df62,0xe870)%4294967296)))+0-0);
 (((bit32.band(bit32.bxor((0xc4c+0),(0xc4f+0)),4294967295)))+0-0);
 (((bit32.band(bit32.bxor(0x37f,0x37b),4294967295)))+0-0);
 _EXsmOHVl1 - (((bit32.band((bit32.bxor(0x2af9fcb5,0xcbba)+815-815),4294967295)))+0-0);
}, 2)
;if ((81*2)%2==1) then if ((29+29)%2==0) then
local _E5e4OMtdh=(9*9-9);
end; end;print((_EaNcW8lOW(_ECV9oUju2-413255633).."") .. table.concat(_EQcGxWqfM, (_EaNcW8lOW(_ECV9oUju2-413255632).."")))
;print((_EaNcW8lOW(_ECV9oUju2-413255631).."") .. _Ep971albA.tick() .. (_EaNcW8lOW(_ECV9oUju2-413255632).."") .. _Ep971albA.tick())
;print((_EaNcW8lOW(_ECV9oUju2-413255630).._EaNcW8lOW(_ECV9oUju2-413255629).."") .. #_Ep971albA.greeting)
;print((_EaNcW8lOW(_ECV9oUju2-413255628).."") .. tostring(_Ep971albA.nothing))
;if ((43*43-43)%2==0) then do local _EfIwkglzi=(bit32.band(bit32.bxor(69,473),255));
end; end;if ((36*36-36)%2==1) then if ((90*90-90)%2==0) then
local _EBxKDURSl="d766db3fb";
end; end; if _EbDjMdLhm==206 then local _EBqMfiqQn={} for _EYDD9Ue7o=1,2 do _EBqMfiqQn[_EYDD9Ue7o]=_EYDD9Ue7o*4 end;end;end; if ((75*2+1)%2==0) then do local _E64d0Eyir=(function() return 455 end)();
end; end; end)();