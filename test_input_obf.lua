local _B1626b5ec = 907877856;
local _SECRET = 0;
local _B30ffaa43="HXF65VUO3DpDLdJWnQLF2+m9a+KVverwlouSsTWcsWhSRHuPQRGfoH8qh+x5XOa+06lkDD7R/eD+SZz8E/E7cfnGWpBz4UPMN95nYw4Qb6tnyQrS/MRCMSk0HVcgSjcYrG+EY/AwdE7v3Jm6jRUmhx8edxJLIfGGoL5N/kHpKIhVMNqM+7DI5bGExbyqPPqHPQACQ365vKEWueoSuozYbtOQZvgPQRGfoHqNo6xEILCnSFOZGV3wzGnGWpBz0uoHmTpkEjWDruuZogarscuPQRGfoCIwNMoqS1CkXos9VIDZjevHLF+FqCnGWpBz5TsiRTbJLNVwp6vGYUZTc7Tndv1OhUjHPe898DpDLdJeSCJcSN+J3e0B8WadkDbJMVlf/xgCi7+FqCnGWpBz5T5RJBZqh+0be3s6VucEcQQUHaC1HUgdT+75U+ibs/O9tM96SmfNEARazB0qiTrs3CnGWpBz5Trxn1thj7sFJ7cIYu89TnjBWyeE6uZyT9ECxBAHNzMadn6MxnL/rI9zK42rMx0EGw9O3DpDLdJeGoVvdd5mIJnTVEcMAOkI1FL/aygnVEP7ZA6MVjBM+y8IqQNyudky6RXjsgo35vgPQRGfoHd+xOepgv5puYv+fceof5GKKDF23xgnVEqU34fvj4bZaUHIOjiIkgp6OijpXr5puD=="
local _L1c7048d0={}; do local s="QEYGoTklyIXJB3pFDtzZnNSMhvO+6qw1uarfWUcAg2xse7HCbdVimP9/LR0548jK"; for i=0,63 do _L1c7048d0[string.byte(s,i+1)]=i end; end;
local function _D18e0e398(s) local o={} local n=0 local i=1 local L=_L1c7048d0 local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)]; local b=L[string.byte(t,i+1)]; local c=L[string.byte(t,i+2)]; local d=L[string.byte(t,i+3)]; local v=a*262144+b*4096+c*64+d; o[n+1]=math.floor(v/65536)%256; o[n+2]=math.floor(v/256)%256; o[n+3]=v%256; n=n+3; i=i+4 end local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)]; local b=L[string.byte(t,i+1)]; local c=L[string.byte(t,i+2)]; local v=a*4096+b*64+c; o[n+1]=math.floor(v/1024)%256; o[n+2]=math.floor(v/4)%256; n=n+2 elseif rem==2 then local a=L[string.byte(t,i)]; local b=L[string.byte(t,i+1)]; local v=a*64+b; o[n+1]=math.floor(v/16)%256; n=n+1 end return o end;
local _OP2137=(42*42-1764)==0 if not _OP2137 then while true do end end;
local _OP5053=(13*13-169)==0 if not _OP5053 then while true do end end;
local _OP7290=(17*23-391)==0 if not _OP7290 then while true do end end;
local _P12ddb88c=_D18e0e398(_B30ffaa43)
local _T7d873b1={1,67,2,17,119,177}
local _Q2d0e548a={}
local C_STRING=string; local C_TABLE=table; local C_MATH=math; local C_BIT32=bit32; local C_DEBUG=debug; local C_OS=os; local C_TYPE=type; local C_CLOCK=tick; local _string=string; local _table=table
local C_UTF8=utf8
local function _U9b6538c(t,n) local o={} local i=1 while i<=n do local c=t[i] local cp if c<128 then cp=c; i=i+1 elseif c<224 then cp=(c-192)*64+(t[i+1]-128); i=i+2 elseif c<240 then cp=(c-224)*4096+(t[i+1]-128)*64+(t[i+2]-128); i=i+3 else cp=(c-240)*262144+(t[i+1]-128)*4096+(t[i+2]-128)*64+(t[i+3]-128); i=i+4 end; o[#o+1]=utf8.char(cp) end; return table.concat(o) end;
local _M1d7a619e=2437; if C_DEBUG and C_DEBUG.sethook and C_TYPE(C_DEBUG.sethook)=="function" then pcall(function() C_DEBUG.sethook(function() _M1d7a619e=_M1d7a619e+1 if _M1d7a619e>50000000 then error("L") end end, "", 100000) end) end;
do local k=_T7d873b1[2]; local V=_T7d873b1[3]; local M=_T7d873b1[4]; local A=_T7d873b1[5]; local R=_T7d873b1[6]; local eff=bit32.band(V+bit32.band(_T7d873b1[2],3),3); for j=1,#_P12ddb88c do local b=_P12ddb88c[j]; local p; if eff==0 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255) elseif eff==1 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255) else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255) end; _Q2d0e548a[j]=p end; end;
local sum = 0
for j = 1, #_Q2d0e548a do
local b = _Q2d0e548a[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end; if sum ~= 3426719051 then error("secret") end;local c1=C_STRING.char; local c2=loadstring; local c3=C_BIT32 and C_BIT32.bxor; if C_STRING.char~=c1 or loadstring~=c2 or C_BIT32.bxor~=c3 then error("L") end; if C_DEBUG and C_DEBUG.sethook and C_TYPE(C_DEBUG.sethook)=="function" then local ok,h=pcall(function() return C_DEBUG.sethook() end) if ok and h then error("L") end end; if _RAN then error("L") end; _RAN=true; if _G["saveinstance"] or _G["SaveInstance"] or _G["serialize"] or _G["Serialize"] or _G["decompile"] or _G["Decompile"] or _G["getscriptbytecode"] then error("L") end; local _mon8505=0;if C_DEBUG and C_DEBUG.sethook and C_TYPE(C_DEBUG.sethook)=="function" then pcall(function() C_DEBUG.sethook(function() _mon8505=_mon8505+1 if _mon8505>50000000 then error("L") end end, "", 100000) end) end; local _op3462=((17*23-391)==0) if not _op3462 then error("L") end; local _op5633=((17*23-391)==0) if not _op5633 then error("L") end; local _op7511=((17*23-391)==0) if not _op7511 then error("L") end;
local _CHK=3426719051; if _CHK~=3426719051 then error("L") end;
local function _D2f8ad318(i) local o=_T7d873b1[1]*4+1; local l1=_Q2d0e548a[1]; local l2=_Q2d0e548a[2]; local l3=_Q2d0e548a[3]; local l4=_Q2d0e548a[4]; local len=l1+l2*256+l3*65536+(l4%128)*16777216; local t={}; for j=1,len do t[j]=_string.char(_Q2d0e548a[o+j-1]) end; local s = (l4>=128 and _U9b6538c(t,len) or _table.concat(t)); return s end;
do local src=_D2f8ad318(1); local f,err=loadstring(src); if not f then error(err or "L") end; f() end