local _YGYz3YpIY="VOj4p7M4vInzWoPFkoHFkjy4VHazmtKFWSRzmuez4QM4BqszdtfFWyrz58q78VpXX6jR8cCcazCM8u3tISQ15xKRP0zD9cUfpoP87M3BJhsP1heums3hr72/1pDTZ8DuX4rAVJhv5EzkJzoBYTnFW9CQIgxxzpdRKEciSXXX16RyOuO11AxY9v/eXcFMPt4pjED9Ayjz/p05DNOx9c5hJccxgIoyI6Dhl4=="
local _YTndozBFZ={} do local s="zgu9YsSrk3HhDTl6Ee+Rn8VBbKPCF/vc4at0o2dmZfGLwNUWpQiAMjyx57qOI1JX" for i=0,63 do _YTndozBFZ[string.byte(s,i+1)]=i end;end;local function _Yzc17lgVa(s) local o={} local n=0 local i=1 local L=_YTndozBFZ local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end;local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end;local _YvGikFtIS=_Yzc17lgVa(_YGYz3YpIY)
local _YdWgLFQtT={14,213,0,1481,1231,115}
local _YjBOUJuGU={}
local _YdHyjpjMV={}
do local k=_YdWgLFQtT[2] local V=_YdWgLFQtT[3] local M=_YdWgLFQtT[4] local A=_YdWgLFQtT[5] local R=_YdWgLFQtT[6] local K1=(((_YdWgLFQtT[2]%3)+1)) local K2=(((_YdWgLFQtT[2]%3)+2)) for j=1,#_YvGikFtIS do local b=_YvGikFtIS[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);
elseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);
else p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);
end
_YdHyjpjMV[j]=p
end;end;do local sum = 0
for j = 1, #_YdHyjpjMV do
local b = _YdHyjpjMV[j]
sum = bit32.band(sum + b * 65599, 4294967295)
sum = bit32.bxor(sum, bit32.rshift(sum, 13))
sum = bit32.band(sum * 31 + 1, 4294967295)
end;if sum~=3506032228 then error("L", 0) end;end;local function _YaVYtYM9X(t,n) local o={} local i=1 while i<=n do local c=string.byte(t[i]) local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(string.byte(t[i+1])-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(string.byte(t[i+1])-128)*64+(string.byte(t[i+2])-128) i=i+3 else cp=(c-240)*262144+(string.byte(t[i+1])-128)*4096+(string.byte(t[i+2])-128)*64+(string.byte(t[i+3])-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end;local function _Yd1fIyc1W(i) local c=_YjBOUJuGU[i] if c~=nil then return c end;local o=_YdWgLFQtT[1]*3+1 for j=1,i-1 do local l1=_YdHyjpjMV[j*3-2] local l2=_YdHyjpjMV[j*3-1] local l3=_YdHyjpjMV[j*3] o=o+(l1+l2*256+(l3%128)*65536) end;local l1=_YdHyjpjMV[i*3-2] local l2=_YdHyjpjMV[i*3-1] local l3=_YdHyjpjMV[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(_YdHyjpjMV[o+j-1]) end;local s if l3>=128 then s=_YaVYtYM9X(t,len) else s=table.concat(t) end _YjBOUJuGU[i]=s return s end;local _YPzCe6wRk=525636662;
local _YTHtEiujl=0;
if _YPzCe6wRk~=525636662 then
while true do
_YTHtEiujl=_YTHtEiujl+1;
end;
end;
do do local _YLdBRu4td;
_YLdBRu4td=("_Y4XG".."_Y8A");
end; local _Yec0wS4UA = {}

local function _YX3uc0LZB(_Ym9wbHtCC)
 if _Ym9wbHtCC < 2 then return _Ym9wbHtCC end
 return _YX3uc0LZB(_Ym9wbHtCC-1) + _YX3uc0LZB(_Ym9wbHtCC-2)
end;function _Yec0wS4UA.process(_YujDRjJFD, _Y0PLne9BE)
 _Y0PLne9BE = _Y0PLne9BE or {}
 local _YHP1QqWuF = {}
 local _Y6U76FnwG = {}
 for _Y3QjO2scH, _YRg8CyY9I in ipairs(_YujDRjJFD) do
 local _YZ8viqleJ = tostring(_YRg8CyY9I) .. _Yd1fIyc1W(1) .. tostring(_Y3QjO2scH)
 if not _Y6U76FnwG[_YZ8viqleJ] or _Y0PLne9BE.keepDupes then
 _Y6U76FnwG[_YZ8viqleJ] = true
 table.insert(_YHP1QqWuF, _YRg8CyY9I * 2 + (_Y0PLne9BE.bias or 0))
 end;end
 return _YHP1QqWuF
end;function _Yec0wS4UA.rotate(_YPFkUyAEK, _YfXKotbeL)
 _YfXKotbeL = _YfXKotbeL % #_YPFkUyAEK
 local _YdI1J1BuM = {}
 for _Y3QjO2scH = 1, #_YPFkUyAEK do
 _YdI1J1BuM[_Y3QjO2scH] = _YPFkUyAEK[((_Y3QjO2scH + _YfXKotbeL - 1) % #_YPFkUyAEK) + 1]
 end
 return _YdI1J1BuM
end;local _Y2I1mCMgN = 0
function _Yec0wS4UA.tick()
 _Y2I1mCMgN = _Y2I1mCMgN + 1
 return _Y2I1mCMgN
end;function _Yec0wS4UA.sum(...)
 local _YIdOSFovO = 0
 local _Ym9wbHtCC = select(_Yd1fIyc1W(2), ...)
 for _Y3QjO2scH = 1, _Ym9wbHtCC do
 local _YRg8CyY9I = select(_Y3QjO2scH, ...)
 _YIdOSFovO = _YIdOSFovO + (tonumber(_YRg8CyY9I) or 0)
 end
 return _YIdOSFovO, _Ym9wbHtCC
end;local _YFyTG3ZNP = _Yd1fIyc1W(3)
_Yec0wS4UA.greeting = _YFyTG3ZNP
_Yec0wS4UA.escaped = _Yd1fIyc1W(4)
_Yec0wS4UA.long = string.rep(_Yd1fIyc1W(5), 500) .. _Yd1fIyc1W(6)

_Yec0wS4UA.fib = _YX3uc0LZB
setmetatable(_Yec0wS4UA, { __index = function(_YFG2qox8Q, _YfXKotbeL) return _Yd1fIyc1W(7) .. tostring(_YfXKotbeL) end;})

print(_Yd1fIyc1W(8) .. _YX3uc0LZB(10))
local _YAIU1S9aR = _Yec0wS4UA.process({1,2,3,4,5}, {bias = 7})
print(_Yd1fIyc1W(9) .. _Yec0wS4UA.sum(1, 2, 3, _YAIU1S9aR[1]))
local _YdI1J1BuM = _Yec0wS4UA.rotate({1,2,3,4,5}, 2)
print(_Yd1fIyc1W(10) .. table.concat(_YdI1J1BuM, _Yd1fIyc1W(11)))
print(_Yd1fIyc1W(12) .. _Yec0wS4UA.tick() .. _Yd1fIyc1W(11) .. _Yec0wS4UA.tick())
print(_Yd1fIyc1W(13) .. #_Yec0wS4UA.greeting)
print(_Yd1fIyc1W(14) .. tostring(_Yec0wS4UA.nothing)) if ((12*2+1)%2==0) then do local _YWk6S7XXg=(18*18-18);
end; end; if _YxN92fXhh==226 then local _YSdoiavBi={} for _YnvBDbBlj=1,2 do _YSdoiavBi[_YnvBDbBlj]=_YnvBDbBlj*7 end;end;end;