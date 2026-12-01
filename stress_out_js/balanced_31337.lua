local _DR7IZSZo1 = 315941579-0; local _D3HfoQ1W2 = 335045894-0;

local _DQzJB4mQY="ee836d8mKfak1RpiZvBsLGDe5OXrSiKrERSsClZsjGJrEazejOLeCl8399xeuO7rEi4C/64C8v+3bdnaTKSkNpnaTMzJWlniRK9SOrWpoSPSfndAUFwLhuNXW+vQWN6IB/KZHTPI5izgDIJjQMRCG641Pgrh0T8q6JGpU4APALUSnRMsXWwZm3a4pVEvc6VMHma01R/zEt1rp1Rcpav3b3Xb+XHsoolWPeSuoaFe2oSKdf8m+t0ZnU0FZs6d3toTAY+eXC80z9=="
local _D5hAlWQGZ={} do local s="9q6b8/3+CjugGEiQedv4nhstrwy0lp1cxFDMZBmHLV5zOUaSJf2KYIkT7WXNPARo" for i=0,63 do _D5hAlWQGZ[string.byte(s,i+1)]=i end;end;local function _DBpw5mJFa(s) local o={} local n=0 local i=1 local L=_D5hAlWQGZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _DxwaOkJNS=_DBpw5mJFa(_DQzJB4mQY)
local _D05vRB2FT={24,2,2,1607,1009,190}
local _DOveztJLU={}
local _DYsb2WTnV={}
do local k=_D05vRB2FT[2] local V=_D05vRB2FT[3] local M=_D05vRB2FT[4] local A=_D05vRB2FT[5] local R=_D05vRB2FT[6] local K1=(((_D05vRB2FT[2]%3)+1)) local K2=(((_D05vRB2FT[2]%3)+2)) for j=1,#_DxwaOkJNS do local b=_DxwaOkJNS[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_DYsb2WTnV[j]=p
end;end;do local sum = 0
for j = 1, #_DYsb2WTnV do
local b = _DYsb2WTnV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(2010919638-_DR7IZSZo1) then error("_DR7IZSZo1") end;do local sum = 0
for j = 1, #_DYsb2WTnV do
local b = _DYsb2WTnV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(2010919638-_DR7IZSZo1) then error("_DR7IZSZo1") end;local c1=string.char local c2=loadstring local c3=bit32.bxor if string.char~=c1 or loadstring~=c2 or bit32.bxor~=c3 then error("_DR7IZSZo1") end;if string.char(65)~="A" then error("_DR7IZSZo1", 0) end;if table.concat({"a","b"})~="ab" then error("_DR7IZSZo1", 0) end;if type(string.char)~="function" or type(table.concat)~="function" then error("_DR7IZSZo1", 0) end;if _RAN4ouava then error("_DR7IZSZo1") end _RAN4ouava=true 
if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then error("_DR7IZSZo1") end;if script and getmetatable and getmetatable(script) then local m=getmetatable(script); if m and m.__tostring then error("_DR7IZSZo1") end;end;if script and script.__tostring then error("_DR7IZSZo1") end;local _mon2411=0
local function _tick() _mon2411=_mon2411+1; if _mon2411>50000000 then error("_DR7IZSZo1") end;end;if debug and debug.sethook and type(debug.sethook)=="function" then pcall(function() return debug.sethook(_tick,"",100000) end) end;local _op5558=(42*42-1764)==0; if not _op5558 then error("_DR7IZSZo1") end;local _op6901=(2^16-65536)==0; if not _op6901 then error("_DR7IZSZo1") end;local _op1006=bit32.band(4294967295,4294967295)==4294967295; if not _op1006 then error("_DR7IZSZo1") end;end end;local function _DyzL0kJVX(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _DEjGlXIhW(i) local c=_DOveztJLU[i] if c~=nil then return c end;local o=_D05vRB2FT[1]*3+1 for j=1,i-1 do local l1=_DYsb2WTnV[j*3-2] local l2=_DYsb2WTnV[j*3-1] local l3=_DYsb2WTnV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_DYsb2WTnV[i*3-2] local l2=_DYsb2WTnV[i*3-1] local l3=_DYsb2WTnV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_DYsb2WTnV[o+j-1]) end;local s if l3>=128 then s=_DyzL0kJVX(t,len) else s=table.concat(t) end _DOveztJLU[i]=s return s end;local _DMj7FjOvu=3134697569;
local _D04OofoDv=0;
if _DMj7FjOvu~=3134697569 then
while true do
_D04OofoDv=_D04OofoDv+1;
end;
end;
local function _D1qlq4guo() do local _DDCO8eDJp;
_DDCO8eDJp={8,{9,3},84};
end; (function() do local _DTuiq8Wyh=("_DkGx".."_DoI");
end; local _DHKTGMMhA = {}
;local function _DUZ604bTB(_DR5Z3CYbC)
 if _DR5Z3CYbC < 2 then
 return _DR5Z3CYbC
 end
 return _DUZ604bTB(_DR5Z3CYbC - 1) + _DUZ604bTB(_DR5Z3CYbC - (_DR7IZSZo1 - ((((bit32.bxor(315925741,17956)%4294967296)))+0-0)))
end
;function _DHKTGMMhA.process(_D6vmyqG2D, _D9MADBOZE)
 _D9MADBOZE = _D9MADBOZE or {}
 local _DvRmpsNXF = {}
 local _DZx4NBjmG = {}
 for _DWoXsU7YH, _DgLgY0iqI in ipairs(_D6vmyqG2D) do
 local _DlesYpRxJ = tostring(_DgLgY0iqI) .. (_DEjGlXIhW(_D3HfoQ1W2-335045893).."") .. tostring(_DWoXsU7YH)
 if not _DZx4NBjmG[_DlesYpRxJ] or _D9MADBOZE.keepDupes then
 _DZx4NBjmG[_DlesYpRxJ] = true
 table.insert(_DvRmpsNXF, _DgLgY0iqI * 2 + (_D9MADBOZE.bias or (((bit32.band(bit32.bxor((0xfdb3+0),(0xfdb3+0)),4294967295)))+0-0)))
 end;end
 return _DvRmpsNXF
end
;function _DHKTGMMhA.rotate(_DlLUDh9vK, _D2N4lZW5L)
 _D2N4lZW5L = _D2N4lZW5L % #_DlLUDh9vK
 local _DQ071BMPM = {}
 for _DWoXsU7YH = _DR7IZSZo1 - ((((bit32.bxor(315932779,8865)%4294967296)))+0-0), #_DlLUDh9vK do
 _DQ071BMPM[_DWoXsU7YH] = _DlLUDh9vK[((_DWoXsU7YH + _D2N4lZW5L - 1) % #_DlLUDh9vK) + 1]
 end
 return _DQ071BMPM
end
;if ((43*2)%2==0) then if ((26+26)%2==0) then
local _DYTiRn0Te=(39*39-39);
end; end;local _DQ7YN5bdN = (((bit32.band(bit32.bxor(58980,58980),4294967295)))+0-0)
;if ((69+69)%2==0) then if ((18*18-18)%2==0) then
local _DSpkxC22f=(4*4-4);
end; end;function _DHKTGMMhA.tick()
 _DQ7YN5bdN = _DQ7YN5bdN + (_DR7IZSZo1 - ((((bit32.bxor(315898906,57040)%4294967296)))+0-0))
 return _DQ7YN5bdN
end
;function _DHKTGMMhA.sum(...)
 local _DJAwmn2hO = _DR7IZSZo1 - (((bit32.band(bit32.bxor(0x12d44736,0xa5fd),4294967295)))+0-0)
 local _DR5Z3CYbC = select((_DEjGlXIhW(_D3HfoQ1W2-335045892)..""), ...)
 for _DWoXsU7YH = 1, _DR5Z3CYbC do
 local _DgLgY0iqI = select(_DWoXsU7YH, ...)
 _DJAwmn2hO = _DJAwmn2hO + (tonumber(_DgLgY0iqI) or (((bit32.band(bit32.bxor(0x31db,0x31db),4294967295)))+0-0))
 end
 return _DJAwmn2hO, _DR5Z3CYbC
end
;local _DbrBxEQ1P = (_DEjGlXIhW(_D3HfoQ1W2-335045891).._DEjGlXIhW(_D3HfoQ1W2-335045890).._DEjGlXIhW(_D3HfoQ1W2-335045889).._DEjGlXIhW(_D3HfoQ1W2-335045888).._DEjGlXIhW(_D3HfoQ1W2-335045887).."")
;_DHKTGMMhA.greeting = _DbrBxEQ1P
;_DHKTGMMhA.escaped = (_DEjGlXIhW(_D3HfoQ1W2-335045886).._DEjGlXIhW(_D3HfoQ1W2-335045885).._DEjGlXIhW(_D3HfoQ1W2-335045884).._DEjGlXIhW(_D3HfoQ1W2-335045883).._DEjGlXIhW(_D3HfoQ1W2-335045882).."")
;_DHKTGMMhA.long = string.rep((_DEjGlXIhW(_D3HfoQ1W2-335045881)..""), _DR7IZSZo1 - (((bit32.band((bit32.bxor(315921923,30420)+503-503),4294967295)))+0-0)) .. (_DEjGlXIhW(_D3HfoQ1W2-335045880).."")
;_DHKTGMMhA.fib = _DUZ604bTB
;setmetatable(_DHKTGMMhA, {
 __index = function(_DTvLyfZAQ, _D2N4lZW5L)
 return (_DEjGlXIhW(_D3HfoQ1W2-335045879).."") .. tostring(_D2N4lZW5L)
 end;
})
;print((_DEjGlXIhW(_D3HfoQ1W2-335045878).."") .. _DUZ604bTB((((bit32.band(bit32.bxor((48444+0),(48438+0)),4294967295)))+0-0)))
;local _DnF8IWVLR = _DHKTGMMhA.process({
 1;
 _DR7IZSZo1 - (((bit32.band(bit32.bxor((315886008+0),(60273+0)),4294967295)))+0-0);
 (((bit32.band(bit32.bxor((60039+0),(60036+0)),4294967295)))+0-0);
 _DR7IZSZo1 - (((bit32.band(bit32.bxor((0x12d48302+0),(0x61c5+0)),4294967295)))+0-0);
 (((bit32.band(bit32.bxor(57919,57914),4294967295)))+0-0);
}, {bias = (((bit32.band(bit32.bxor((0x93b2+0),(0x93b5+0)),4294967295)))+0-0)})
;print((_DEjGlXIhW(_D3HfoQ1W2-335045877).."") .. _DHKTGMMhA.sum(1, _DR7IZSZo1 - (((bit32.band(bit32.bxor((0x12d463d4+0),(0x811d+0)),4294967295)))+0-0), (((bit32.band((bit32.bxor(0xd4f4,0xd4f7)+758-758),4294967295)))+0-0), _DnF8IWVLR[1]))
;local _DQ071BMPM = _DHKTGMMhA.rotate({
 1;
 2;
 (((bit32.band(bit32.bxor(55326,55325),4294967295)))+0-0);
 (((bit32.band((bit32.bxor(0x8dde,0x8dda)+521-521),4294967295)))+0-0);
 (((bit32.band(bit32.bxor(0xa4a3,0xa4a6),4294967295)))+0-0);
}, 2)
;print((_DEjGlXIhW(_D3HfoQ1W2-335045876).."") .. table.concat(_DQ071BMPM, (_DEjGlXIhW(_D3HfoQ1W2-335045875).."")))
;print((_DEjGlXIhW(_D3HfoQ1W2-335045874).."") .. _DHKTGMMhA.tick() .. (_DEjGlXIhW(_D3HfoQ1W2-335045875).."") .. _DHKTGMMhA.tick())
;print((_DEjGlXIhW(_D3HfoQ1W2-335045873).._DEjGlXIhW(_D3HfoQ1W2-335045872).._DEjGlXIhW(_D3HfoQ1W2-335045871).."") .. #_DHKTGMMhA.greeting)
;print((_DEjGlXIhW(_D3HfoQ1W2-335045870).."") .. tostring(_DHKTGMMhA.nothing)) if ((80*80-80)%2==1) then if ((58+58)%2==0) then
local _DET0yVJzk={8,{4,7},36};
end; end; end)(); if ((4*4-4)%2==1) then do local _DdNXyjiAq;
_DdNXyjiAq=({[((77+1))]="daad"});
end; end; end;_D1qlq4guo();