local _B735d77c = 2738192208;
local _I2e89cdba=861224728;
local _T26c62c0d=0;
if _I2e89cdba~=861224728 then
while true do
_T26c62c0d=_T26c62c0d+1;
end;
end;
do local _Jd050cb3=3722502091; do local _J20fc089e=1133002446; -- stress corpus: functions, loops, tables, closures, varargs, UTF-8, escapes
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
  counter = (counter-(-1))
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

local utf8_greeting = "hé".."ll".."o".." ".."wö".."rld".." — ".."ün".."ï".."co".."de".." ".."✓ ".."日本語"
M.greeting = utf8_greeting
M.escaped = "t".."ab\t".."h".."e".."re ".."qu".."ot".."e".."\" ".."ba".."ck".."s".."las".."h".."\\ ".."n".."ewl".."ine".."\ne".."n".."d"
M.long = string.rep("ab", 500) .. "c"

M.fib = fib
setmetatable(M, { __index = function(_, k) return "mi".."ssi".."ng"..":" .. tostring(k) end })

print("fi".."b1".."0".."=" .. fib(10))
local doubled = M.process({1,2,3,4,5}, {bias = 7})
print("su".."m".."=" .. M.sum(1, 2, 3, doubled[1]))
local r = M.rotate({1,2,3,4,5}, 2)
print("rot".."=" .. table.concat(r, ","))
print("tic".."k".."=" .. M.tick() .. "," .. M.tick())
print("g".."re".."et_".."l".."e".."n".."=" .. #M.greeting)
print("me".."ta".."=" .. tostring(M.nothing)) end end
