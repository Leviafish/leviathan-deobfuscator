local _Bd6787a2 = 2148513062;
local _I2500400b=3014911469;
local _T1e5e111f=0;
if _I2500400b~=3014911469 then
while true do
_T1e5e111f=_T1e5e111f+1;
end;
end;
do local _J30f416de=3899800946; do local _J18b958de=220642327; -- stress corpus: functions, loops, tables, closures, varargs, UTF-8, escapes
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

local utf8_greeting = "hé".."ll".."o".." wö".."rld".." —".." ün".."ï".."cod".."e".." ".."✓".." ".."日".."本語"
M.greeting = utf8_greeting
M.escaped = "tab".."\t".."her".."e ".."qu".."ot".."e".."\"".." ".."bac".."k".."sl".."as".."h".."\\ ".."ne".."wli".."ne\n".."end"
M.long = string.rep("ab", 500) .. "c"

M.fib = fib
setmetatable(M, { __index = function(_, k) return "mis".."sin".."g"..":" .. tostring(k) end })

print("fib".."10".."=" .. fib(10))
local doubled = M.process({1,2,3,4,5}, {bias = 7})
print("s".."u".."m".."=" .. M.sum(1, 2, 3, doubled[1]))
local r = M.rotate({1,2,3,4,5}, 2)
print("ro".."t=" .. table.concat(r, ","))
print("tic".."k=" .. M.tick() .. "," .. M.tick())
print("gr".."eet".."_l".."en=" .. #M.greeting)
print("me".."ta".."=" .. tostring(M.nothing)) end end
