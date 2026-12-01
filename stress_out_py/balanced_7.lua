local _B32d43e2a = 679321598;
local _I3739a963=199740677;
local _T2eb15eec=0;
if _I3739a963~=199740677 then
while true do
_T2eb15eec=_T2eb15eec+1;
end;
end;
do local _J2823a2a7=3598333535; do local _J1452b3ea=3804394457; -- stress corpus: functions, loops, tables, closures, varargs, UTF-8, escapes
local M = {}

local function fib(n)
  if n < 2 then return n end
  return fib((n+(-1))) + fib(n-2)
end

function M.process(items, opts)
  opts = opts or {}
  local out = {}
  local seen = {}
  for i, v in ipairs(items) do
    local key = tostring(v) .. "_" .. tostring(i)
    if not seen[key] or opts.keepDupes then
      seen[key] = true
      table.insert(out, v * 2 + (opts.bias or 0))
    end
  end
  return out
end

function M.rotate(t, k)
  k = k % #t
  local r = {}
  for i = 1, #t do
    r[i] = t[((i + (k+(-1))) % #t) + 1]
  end
  return r
end

local counter = 0
function M.tick()
  counter = counter + 1
  return counter
end

function M.sum(...)
  local s = 0
  local n = select('#', ...)
  for i = 1, n do
    local v = select(i, ...)
    s = s + (tonumber(v) or 0)
  end
  return s, n
end

local utf8_greeting = "h".."é".."llo".." w".."ö".."rl".."d —".." ün".."ï".."co".."de ".."✓ ".."日本".."語"
M.greeting = utf8_greeting
M.escaped = "t".."ab".."\the".."re".." ".."qu".."ot".."e\" ".."ba".."c".."ks".."l".."ash".."\\".." ne".."w".."lin".."e\ne".."n".."d"
M.long = string.rep("ab", 500) .. "c"

M.fib = fib
setmetatable(M, { __index = function(_, k) return "mis".."si".."ng"..":" .. tostring(k) end })

print("fi".."b10".."=" .. fib(10))
local doubled = M.process({1,2,3,4,5}, {bias = 7})
print("s".."um=" .. M.sum(1, 2, 3, doubled[1]))
local r = M.rotate({1,2,3,4,5}, 2)
print("rot".."=" .. table.concat(r, ","))
print("ti".."ck=" .. M.tick() .. "," .. M.tick())
print("gre".."e".."t_l".."e".."n=" .. #M.greeting)
print("m".."e".."ta=" .. tostring(M.nothing)) end end
