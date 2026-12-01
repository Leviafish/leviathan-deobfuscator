local _OKNTbHbr1 = 669120516+0; local _OCfdOxPA2 = 414585418*1;

local _O88T24GLY="K2p5D1m50nKilqkiCRu5Otb5O9Gi0n8ilRu5C9/ql9vqlqkiIif50I75q9XiC9vql9vqqgm5qxhqDdGiCqkiCqkiOgm501PYI1PYInkiOgm501PYcBFIdkWr0Hz2NUgQeCy1kxGTrxk0rN6NansBKXYaDqd4VRsJ2LYnqfkonEyPHWmCoR2QkUYUyeS2g8O5oBTm6quLMH2VKfv83773Dra3G00nCKrIAdg5x5WK3BbpF+DJqkuvxpCqZIHLkAmpFVymwS3Cuw6AV3rxSWxgZEaE3q=="
local _OMLre6VUZ={} do local s="ql6Fma5xnJ/EfQo2gkVKwPct1yT3UMD0OChLbjp9dev4uS7HsA+8BNZRiGWXzrYI" for i=0,63 do _OMLre6VUZ[string.byte(s,i+1)]=i end;end;local function _ODpu5IRka(s) local o={} local n=0 local i=1 local L=_OMLre6VUZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _Ob33TBJXS=_ODpu5IRka(_O88T24GLY)
local _OLOoJty9T={28,119,2,787,397,198}
local _OO3xPamDU={}
local _O6pg0eLfV={}
do local k=_OLOoJty9T[2] local V=_OLOoJty9T[3] local M=_OLOoJty9T[4] local A=_OLOoJty9T[5] local R=_OLOoJty9T[6] local K1=(((_OLOoJty9T[2]%3)+1)) local K2=(((_OLOoJty9T[2]%3)+2)) for j=1,#_Ob33TBJXS do local b=_Ob33TBJXS[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_O6pg0eLfV[j]=p
end;end;do local sum = 0
for j = 1, #_O6pg0eLfV do
local b = _O6pg0eLfV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(2199013242-_OKNTbHbr1) then error("_OKNTbHbr1", 1) end;do local sum = 0
for j = 1, #_O6pg0eLfV do
local b = _O6pg0eLfV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=(2199013242-_OKNTbHbr1) then error("_OKNTbHbr1", 1) end;local c1=string.char local c2=loadstring local c3=bit32.bxor if string.char~=c1 or loadstring~=c2 or bit32.bxor~=c3 then error("_OKNTbHbr1", 1) end;if string.char(65)~="A" then error("_OKNTbHbr1", 0) end;if table.concat({"a","b"})~="ab" then error("_OKNTbHbr1", 0) end;if type(string.char)~="function" or type(table.concat)~="function" then error("_OKNTbHbr1", 0) end;if _RANevnqfr then error("_OKNTbHbr1", 1) end _RANevnqfr=true 
if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then error("_OKNTbHbr1", 1) end;if script and getmetatable and getmetatable(script) then local m=getmetatable(script); if m and m.__tostring then error("_OKNTbHbr1", 1) end;end;if script and script.__tostring then error("_OKNTbHbr1", 1) end;local _mon2579=0
local function _tick() _mon2579=_mon2579+1; if _mon2579>50000000 then error("_OKNTbHbr1", 1) end;end;if debug and debug.sethook and type(debug.sethook)=="function" then pcall(function() return debug.sethook(_tick,"",100000) end) end;local _op4623=bit32.band(4294967295,4294967295)==4294967295; if not _op4623 then error("_OKNTbHbr1", 1) end;local _op8709=os.clock()>=0; if not _op8709 then error("_OKNTbHbr1", 1) end;local _op2417=(13*13-169)==0; if not _op2417 then error("_OKNTbHbr1", 1) end;end end;local function _OOoyzx2IX(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _ObBdPzeHW(i) local c=_OO3xPamDU[i] if c~=nil then return c end;local o=_OLOoJty9T[1]*3+1 for j=1,i-1 do local l1=_O6pg0eLfV[j*3-2] local l2=_O6pg0eLfV[j*3-1] local l3=_O6pg0eLfV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_O6pg0eLfV[i*3-2] local l2=_O6pg0eLfV[i*3-1] local l3=_O6pg0eLfV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_O6pg0eLfV[o+j-1]) end;local s if l3>=128 then s=_OOoyzx2IX(t,len) else s=table.concat(t) end _OO3xPamDU[i]=s return s end;local _ORRj0BsQy=3536814829;
local _OsJlku4dz=0;
if _ORRj0BsQy~=3536814829 then
while true do
_OsJlku4dz=_OsJlku4dz+1;
end;
end;
(function() do local _O2mh3tmXt;
_O2mh3tmXt={85,155};
end; do do local _OB0ql92ln="d0a7afacd";
end; local _O02XfNs7A = {}
;local function _OfLPDzejB(_OudXVlL9C)
 if _OudXVlL9C < 2 then
 return _OudXVlL9C
 end
 return _OfLPDzejB(_OudXVlL9C - 1) + _OfLPDzejB(_OudXVlL9C - (_OKNTbHbr1 - (((bit32.band((bit32.bxor(0x27e193a2,0x6ba0)+593-593),4294967295)))+0-0)))
end
;function _O02XfNs7A.process(_OpeknMcOD, _OkBn4sgfE)
 _OkBn4sgfE = _OkBn4sgfE or {}
 local _Oxk7GvJgF = {}
 local _OYiZJFabG = {}
 for _OrEbkNouH, _OAsHn8HJI in ipairs(_OpeknMcOD) do
 local _Owswjf1FJ = tostring(_OAsHn8HJI) .. (_ObBdPzeHW(_OCfdOxPA2-414585417).."") .. tostring(_OrEbkNouH)
 if not _OYiZJFabG[_Owswjf1FJ] or _OkBn4sgfE.keepDupes then
 _OYiZJFabG[_Owswjf1FJ] = true
 table.insert(_Oxk7GvJgF, _OAsHn8HJI * 2 + (_OkBn4sgfE.bias or (((bit32.band(bit32.bxor((0x94ef+0),(0x94ef+0)),4294967295)))+0-0)))
 end;end
 return _Oxk7GvJgF
end
;function _O02XfNs7A.rotate(_OCtoB5zCK, _O59ObtYBL)
 _O59ObtYBL = _O59ObtYBL % #_OCtoB5zCK
 local _O3oh6UAWM = {}
 for _OrEbkNouH = _OKNTbHbr1 - (((bit32.band(bit32.bxor((669077659+0),(43160+0)),4294967295)))+0-0), #_OCtoB5zCK do
 _O3oh6UAWM[_OrEbkNouH] = _OCtoB5zCK[((_OrEbkNouH + _O59ObtYBL - 1) % #_OCtoB5zCK) + 1]
 end
 return _O3oh6UAWM
end
;(function() end)();do local _OUT0SHUXe={7,{5,5},70};
end;local _OWxF3cwGN = ((((bit32.bxor(0x62c6,0x62c6)%4294967296)))+0-0)
;function _O02XfNs7A.tick()
 _OWxF3cwGN = _OWxF3cwGN + (_OKNTbHbr1 - ((((bit32.bxor(0x27e1b4f3,0x4cf0)%4294967296)))+0-0))
 return _OWxF3cwGN
end
;if ((46*2)%2==1) then do local _OPuZK86Kf;
_OPuZK86Kf=({[((69+1))]="f92a"});
end; end;function _O02XfNs7A.sum(...)
 local _O8n5uPHFO = _OKNTbHbr1 - (((bit32.band(bit32.bxor(0x27e11e43,0xe647),4294967295)))+0-0)
 local _OudXVlL9C = select((_ObBdPzeHW(_OCfdOxPA2-414585416)..""), ...)
 for _OrEbkNouH = 1, _OudXVlL9C do
 local _OAsHn8HJI = select(_OrEbkNouH, ...)
 _O8n5uPHFO = _O8n5uPHFO + (tonumber(_OAsHn8HJI) or (((bit32.band((bit32.bxor(6417,6417)+877-877),4294967295)))+0-0))
 end
 return _O8n5uPHFO, _OudXVlL9C
end
;local _OI0tlul3P = (_ObBdPzeHW(_OCfdOxPA2-414585415).._ObBdPzeHW(_OCfdOxPA2-414585414).._ObBdPzeHW(_OCfdOxPA2-414585413).._ObBdPzeHW(_OCfdOxPA2-414585412).._ObBdPzeHW(_OCfdOxPA2-414585411).._ObBdPzeHW(_OCfdOxPA2-414585410).._ObBdPzeHW(_OCfdOxPA2-414585409).."")
;_O02XfNs7A.greeting = _OI0tlul3P
;_O02XfNs7A.escaped = (_ObBdPzeHW(_OCfdOxPA2-414585408).._ObBdPzeHW(_OCfdOxPA2-414585407).._ObBdPzeHW(_OCfdOxPA2-414585406).._ObBdPzeHW(_OCfdOxPA2-414585405).._ObBdPzeHW(_OCfdOxPA2-414585404).._ObBdPzeHW(_OCfdOxPA2-414585403).._ObBdPzeHW(_OCfdOxPA2-414585402).."")
;_O02XfNs7A.long = string.rep((_ObBdPzeHW(_OCfdOxPA2-414585401)..""), _OKNTbHbr1 - (((bit32.band((bit32.bxor(0x27e12017,0xd607)+115-115),4294967295)))+0-0)) .. (_ObBdPzeHW(_OCfdOxPA2-414585400).."")
;_O02XfNs7A.fib = _OfLPDzejB
;setmetatable(_O02XfNs7A, {
 __index = function(_O3MaOoShQ, _O59ObtYBL)
 return (_ObBdPzeHW(_OCfdOxPA2-414585399).."") .. tostring(_O59ObtYBL)
 end;
})
;print((_ObBdPzeHW(_OCfdOxPA2-414585398).."") .. _OfLPDzejB((((bit32.band(bit32.bxor(8803,8809),4294967295)))+0-0)))
;local _Oy6HXwLGR = _O02XfNs7A.process({
 1;
 2;
 _OKNTbHbr1 - (((bit32.band((bit32.bxor(669074124,47821)+12-12),4294967295)))+0-0);
 ((((bit32.bxor(0x4c7c,0x4c78)%4294967296)))+0-0);
 (((bit32.band(bit32.bxor(7391,7386),4294967295)))+0-0);
}, {bias = (((bit32.band((bit32.bxor(13618,13621)+350-350),4294967295)))+0-0)})
;(function() end)();do local _OyFvNC9gg=("_OfJc".."_O1n");
end;print((_ObBdPzeHW(_OCfdOxPA2-414585397).."") .. _O02XfNs7A.sum(1, 2, _OKNTbHbr1 - ((((bit32.bxor(669067150,57231)%4294967296)))+0-0), _Oy6HXwLGR[1]))
;if ((90+90)%2==0) then
local _OENKjgdxj=({[((69+1))]="9ebc"});
end;local _O3oh6UAWM = _O02XfNs7A.rotate({
 1;
 2;
 (((bit32.band((bit32.bxor(0xd5ed,0xd5ee)+309-309),4294967295)))+0-0);
 (((bit32.band((bit32.bxor(0xf485,0xf481)+306-306),4294967295)))+0-0);
 (((bit32.band(bit32.bxor(0xad78,0xad7d),4294967295)))+0-0);
}, _OKNTbHbr1 - ((((bit32.bxor(0x27e1025f,0xfa5d)%4294967296)))+0-0))
;print((_ObBdPzeHW(_OCfdOxPA2-414585396).."") .. table.concat(_O3oh6UAWM, (_ObBdPzeHW(_OCfdOxPA2-414585395).."")))
;if ((36*2)%2==1) then do local _O2kWrb6gk=(bit32.band(bit32.bxor(331,101),255));
end; end;print((_ObBdPzeHW(_OCfdOxPA2-414585394).."") .. _O02XfNs7A.tick() .. (_ObBdPzeHW(_OCfdOxPA2-414585395).."") .. _O02XfNs7A.tick())
;print((_ObBdPzeHW(_OCfdOxPA2-414585393).._ObBdPzeHW(_OCfdOxPA2-414585392).._ObBdPzeHW(_OCfdOxPA2-414585391).."") .. #_O02XfNs7A.greeting)
;if ((19+19)%2==0) then
local _OVogfONyl=(7*7-7);
end;print((_ObBdPzeHW(_OCfdOxPA2-414585390).."") .. tostring(_O02XfNs7A.nothing)) if ((4*4-4)%2==1) then if ((12*2)%2==0) then
local _ODxPnrMXo={9,{9,8},57};
end; end; if _OWYnNliap==240 then local _OEDGV9Yqq={} for _O4haRFLOr=1,2 do _OEDGV9Yqq[_O4haRFLOr]=_O4haRFLOr*7 end;end;end; if ((56*2+1)%2==0) then do local _OxXO64jcu=({[((21+1))]="8700"});
end; end; end)();