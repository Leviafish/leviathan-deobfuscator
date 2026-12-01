local _YGq7mCQy1 = 297683017; local _YpQy3lYE2 = 605538302;

local _YvBDbBljY="MdMhPbLhaDrEd3IEdVeha4A87wxqECkh8AuqEmY88FUqfCkh84j8FFUqdRMha4z8rw+qNm68PM688dMh8/lhrg7ENq7Ed5j8rbShSgd3snHjT9CrgCQBR9+b1msYg8DAjvWBJUDgqEnjdMViMg8jCYNgYmj6XBsH8cSzGTmGKVBFvipKCIDh8I3TE7Ci4FrYd42Dtp7ibceISVp9sdPItr4yQUx/5TeyllNB8GNyey6Ul3p3PEghMniT5Y2Jw6aG+NPrlvgx6Uorv8=="
local _YXPzCe6wZ={} do local s="8ah4MJLoUs05mB7PdG6/bZSXR2+VCnfNFzYAw1kKxHyi9pOrQjWDglveTuc3qtEI" for i=0,63 do _YXPzCe6wZ[string.byte(s,i+1)]=i end;end;local function _YRhTHtEia(s) local o={} local n=0 local i=1 local L=_YXPzCe6wZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _Yc1aVYtYS=_YRhTHtEia(_YvBDbBljY)
local _YM9wj1jpT={25,140,0,1609,191,100}
local _YSpp25PoU={}
local _YaPu0DArV={}
do local k=_YM9wj1jpT[2] local V=_YM9wj1jpT[3] local M=_YM9wj1jpT[4] local A=_YM9wj1jpT[5] local R=_YM9wj1jpT[6] local K1=(((_YM9wj1jpT[2]%3)+1)) local K2=(((_YM9wj1jpT[2]%3)+2)) for j=1,#_Yc1aVYtYS do local b=_Yc1aVYtYS[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_YaPu0DArV[j]=p
end;end;do local sum = 0
for j = 1, #_YaPu0DArV do
local b = _YaPu0DArV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(3672546374-_YGq7mCQy1) then error("_YGq7mCQy1", 0) end;do local sum = 0
for j = 1, #_YaPu0DArV do
local b = _YaPu0DArV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(3672546374-_YGq7mCQy1) then error("_YGq7mCQy1") end;local c1=string.char local c2=loadstring local c3=bit32.bxor if string.char~=c1 or loadstring~=c2 or bit32.bxor~=c3 then error("_YGq7mCQy1") end;if string.char(65)~="A" then error("_YGq7mCQy1", 0) end;if table.concat({"a","b"})~="ab" then error("_YGq7mCQy1", 0) end;if type(string.char)~="function" or type(table.concat)~="function" then error("_YGq7mCQy1", 0) end;if _RAN8418nf then error("_YGq7mCQy1") end _RAN8418nf=true 
if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then error("_YGq7mCQy1") end;if script and getmetatable and getmetatable(script) then local m=getmetatable(script); if m and m.__tostring then error("_YGq7mCQy1") end;end;if script and script.__tostring then error("_YGq7mCQy1") end;local _mon3404=0
local function _tick() _mon3404=_mon3404+1; if _mon3404>50000000 then error("_YGq7mCQy1") end;end;if debug and debug.sethook and type(debug.sethook)=="function" then pcall(function() return debug.sethook(_tick,"",100000) end) end;local _op7049=(13*13-169)==0; if not _op7049 then error("_YGq7mCQy1") end;local _op2215=#"Leviathan"==9; if not _op2215 then error("_YGq7mCQy1") end;local _op1388=bit32.band(4294967295,4294967295)==4294967295; if not _op1388 then error("_YGq7mCQy1") end;end end;local function _Y4QwxVB2X(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _Y4piUM7UW(i) local c=_YSpp25PoU[i] if c~=nil then return c end;local o=_YM9wj1jpT[1]*3+1 for j=1,i-1 do local l1=_YaPu0DArV[j*3-2] local l2=_YaPu0DArV[j*3-1] local l3=_YaPu0DArV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_YaPu0DArV[i*3-2] local l2=_YaPu0DArV[i*3-1] local l3=_YaPu0DArV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_YaPu0DArV[o+j-1]) end;local s if l3>=128 then s=_Y4QwxVB2X(t,len) else s=table.concat(t) end _YSpp25PoU[i]=s return s end;local _Yfdqctb0q=2642607512;
local _YWAzY3f9r=0;
if _Yfdqctb0q~=2642607512 then
while true do
_YWAzY3f9r=_YWAzY3f9r+1;
end;
end;
local function _YMVHHZQZk() do local _YJHYTXaAl;
_YJHYTXaAl=(bit32.band(bit32.bxor(323,322),255));
end; do if ((25*2)%2==0) then
local _YOf09abff=(function() return 590 end)();
end; local _YwbHtCujA = {}
;local function _YDRjJF0PB(_YLne9BHPC)
 if _YLne9BHPC < 2 then
 return _YLne9BHPC
 end
 return _YDRjJF0PB(_YLne9BHPC - 1) + _YDRjJF0PB(_YLne9BHPC - (_YGq7mCQy1 - ((((bit32.bxor(0x11be846b,0xcc2c)%4294967296)))+0-0)))
end
;function _YwbHtCujA.process(_Y1QqWu6UD, _Y76Fnw3QE)
 _Y76Fnw3QE = _Y76Fnw3QE or {}
 local _YjO2scRgF = {}
 local _Y8CyY9Z8G = {}
 for _YviqlePFH, _YkUyAEfXI in ipairs(_Y1QqWu6UD) do
 local _YKotbedIJ = tostring(_YkUyAEfXI) .. (_Y4piUM7UW(_YpQy3lYE2-605538301).."") .. tostring(_YviqlePFH)
 if not _Y8CyY9Z8G[_YKotbedIJ] or _Y76Fnw3QE.keepDupes then
 _Y8CyY9Z8G[_YKotbedIJ] = true
 table.insert(_YjO2scRgF, _YkUyAEfXI * 2 + (_Y76Fnw3QE.bias or (((bit32.band(bit32.bxor(0x8ea5,0x8ea5),4294967295)))+0-0)))
 end;end
 return _YjO2scRgF
end
;function _YwbHtCujA.rotate(_Y1J1Bu2IK, _Y1mCMgIdL)
 _Y1mCMgIdL = _Y1mCMgIdL % #_Y1J1Bu2IK
 local _YOSFovFyM = {}
 for _YviqlePFH = _YGq7mCQy1 - (((bit32.band(bit32.bxor(297682172,3252),4294967295)))+0-0), #_Y1J1Bu2IK do
 _YOSFovFyM[_YviqlePFH] = _Y1J1Bu2IK[((_YviqlePFH + _Y1mCMgIdL - 1) % #_Y1J1Bu2IK) + 1]
 end
 return _YOSFovFyM
end
;local _YTG3ZNFGN = (((bit32.band((bit32.bxor(5273,5273)+498-498),4294967295)))+0-0)
;function _YwbHtCujA.tick()
 _YTG3ZNFGN = _YTG3ZNFGN + (_YGq7mCQy1 - (((bit32.band((bit32.bxor(0x11be0aad,0x42e5)+915-915),4294967295)))+0-0))
 return _YTG3ZNFGN
end
;function _YwbHtCujA.sum(...)
 local _Y2qox8AIO = _YGq7mCQy1 - ((((bit32.bxor(0x11be0b02,0x434b)%4294967296)))+0-0)
 local _YLne9BHPC = select((_Y4piUM7UW(_YpQy3lYE2-605538300)..""), ...)
 for _YviqlePFH = 1, _YLne9BHPC do
 local _YkUyAEfXI = select(_YviqlePFH, ...)
 _Y2qox8AIO = _Y2qox8AIO + (tonumber(_YkUyAEfXI) or ((((bit32.bxor(30181,30181)%4294967296)))+0-0))
 end
 return _Y2qox8AIO, _YLne9BHPC
end
;local _YU1S9aeOP = (_Y4piUM7UW(_YpQy3lYE2-605538299).._Y4piUM7UW(_YpQy3lYE2-605538298).._Y4piUM7UW(_YpQy3lYE2-605538297).._Y4piUM7UW(_YpQy3lYE2-605538296).._Y4piUM7UW(_YpQy3lYE2-605538295).."")
;_YwbHtCujA.greeting = _YU1S9aeOP
;_YwbHtCujA.escaped = (_Y4piUM7UW(_YpQy3lYE2-605538294).._Y4piUM7UW(_YpQy3lYE2-605538293).._Y4piUM7UW(_YpQy3lYE2-605538292).._Y4piUM7UW(_YpQy3lYE2-605538291).._Y4piUM7UW(_YpQy3lYE2-605538290).._Y4piUM7UW(_YpQy3lYE2-605538289).."")
;_YwbHtCujA.long = string.rep((_Y4piUM7UW(_YpQy3lYE2-605538288)..""), _YGq7mCQy1 - (((bit32.band(bit32.bxor((297727621+0),(45264+0)),4294967295)))+0-0)) .. (_Y4piUM7UW(_YpQy3lYE2-605538287).."")
;_YwbHtCujA.fib = _YDRjJF0PB
;setmetatable(_YwbHtCujA, {
 __index = function(_YVZCvGikQ, _Y1mCMgIdL)
 return (_Y4piUM7UW(_YpQy3lYE2-605538286).."") .. tostring(_Y1mCMgIdL)
 end;
})
;print((_Y4piUM7UW(_YpQy3lYE2-605538285).."") .. _YDRjJF0PB(((((bit32.bxor(0xc8f6,0xc8fc)%4294967296)))+0-0)))
;local _YFtIdWgLR = _YwbHtCujA.process({
 1;
 2;
 ((((bit32.bxor(34538,34537)%4294967296)))+0-0);
 (((bit32.band((bit32.bxor(58198,58194)+252-252),4294967295)))+0-0);
 ((((bit32.bxor(0xbc15,0xbc10)%4294967296)))+0-0);
}, {bias = (((bit32.band(bit32.bxor(0x3a74,0x3a73),4294967295)))+0-0)})
;print((_Y4piUM7UW(_YpQy3lYE2-605538284).."") .. _YwbHtCujA.sum(1, 2, _YGq7mCQy1 - (((bit32.band((bit32.bxor(0x11beca10,0x8256)+48-48),4294967295)))+0-0), _YFtIdWgLR[1]))
;local _YOSFovFyM = _YwbHtCujA.rotate({
 1;
 2;
 (((bit32.band(bit32.bxor((0xf3a1+0),(0xf3a2+0)),4294967295)))+0-0);
 (((bit32.band(bit32.bxor(0xc3ea,0xc3ee),4294967295)))+0-0);
 _YGq7mCQy1 - ((((bit32.bxor(297700176,49940)%4294967296)))+0-0);
}, 2)
;print((_Y4piUM7UW(_YpQy3lYE2-605538283).."") .. table.concat(_YOSFovFyM, (_Y4piUM7UW(_YpQy3lYE2-605538282).."")))
;print((_Y4piUM7UW(_YpQy3lYE2-605538281).."") .. _YwbHtCujA.tick() .. (_Y4piUM7UW(_YpQy3lYE2-605538282).."") .. _YwbHtCujA.tick())
;print((_Y4piUM7UW(_YpQy3lYE2-605538280).._Y4piUM7UW(_YpQy3lYE2-605538279).._Y4piUM7UW(_YpQy3lYE2-605538278).."") .. #_YwbHtCujA.greeting)
;print((_Y4piUM7UW(_YpQy3lYE2-605538277).."") .. tostring(_YwbHtCujA.nothing)) if ((64*2)%2==1) then do local _Yf7ZiN8Bg;
_Yf7ZiN8Bg="d4a4c154d";
end; end; if _YQ1cmrhCh==218 then local _YDpjZuugi={} for _YCbyx0Ftj=1,2 do _YDpjZuugi[_YCbyx0Ftj]=_YCbyx0Ftj*6 end;end;end; if ((8*2+1)%2==0) then do local _YfNbTPy3m;
_YfNbTPy3m={7,{4,9},96};
end; end; end;_YMVHHZQZk();