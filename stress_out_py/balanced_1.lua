local _B2edd636a = 2072563059;
local _I8ae009f=742305452;
local _T2b232a5b=0;
if _I8ae009f~=742305452 then
while true do
_T2b232a5b=_T2b232a5b+1;
end;
end;
do local _J6906da8=3333450677; do local _J2ed46ce9=2370061519; -- stress corpus: functions, loops, tables, closures, varargs, UTF-8, escapes
local M = {}

local function fib(n)
  if n < 2 then return n end
  return fib(n-1) + fib(n-2)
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
    r[i] = t[((i + k - 1) % #t) + 1]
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

local utf8_greeting = "h".."é".."ll".."o w".."örl".."d ".."— ".."ü".."nï".."co".."de ".."✓".." 日本".."語"
M.greeting = utf8_greeting
M.escaped = "tab".."\t".."he".."re".." q".."uot".."e\"".." ".."b".."ac".."ksl".."a".."sh".."\\ n".."ew".."lin".."e".."\n".."en".."d"
M.long = string.rep("ab", 500) .. "c"

M.fib = fib
setmetatable(M, { __index = function(_, k) return "m".."iss".."ing"..":" .. tostring(k) end })

print("fib".."10".."=" .. fib(10))
local doubled = M.process({1,2,3,4,5}, {bias = 7})
print("s".."um".."=" .. M.sum(1, 2, 3, doubled[1]))
local r = M.rotate({1,2,3,4,5}, 2)
print("r".."ot".."=" .. table.concat(r, ","))
print("ti".."ck".."=" .. M.tick() .. "," .. M.tick())
print("gre".."e".."t_".."le".."n=" .. #M.greeting)
print("me".."ta=" .. tostring(M.nothing)) end end
