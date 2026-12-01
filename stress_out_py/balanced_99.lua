local _B2ac10d6c = 1717422782;
local _I12b2cc27=2841927730;
local _T234a3fc2=0;
if _I12b2cc27~=2841927730 then
while true do
_T234a3fc2=_T234a3fc2+1;
end;
end;
do local _J1a4db53e=2599412197; do local _J8f6dfde=3698822307; -- stress corpus: functions, loops, tables, closures, varargs, UTF-8, escapes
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
      table.insert(out, (v+v) + (opts.bias or 0))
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

local utf8_greeting = "hé".."l".."lo".." wö".."rl".."d ".."—".." ".."ün".."ï".."cod".."e".." ".."✓ ".."日本語"
M.greeting = utf8_greeting
M.escaped = "t".."ab\t".."he".."r".."e ".."qu".."ote".."\" ".."ba".."ck".."s".."las".."h\\".." ne".."w".."li".."ne\n".."end"
M.long = string.rep("ab", 500) .. "c"

M.fib = fib
setmetatable(M, { __index = function(_, k) return "mi".."s".."s".."in".."g"..":" .. tostring(k) end })

print("f".."i".."b1".."0".."=" .. fib(10))
local doubled = M.process({1,2,3,4,5}, {bias = 7})
print("su".."m".."=" .. M.sum(1, 2, 3, doubled[1]))
local r = M.rotate({1,2,3,4,5}, 2)
print("r".."ot=" .. table.concat(r, ","))
print("t".."ick".."=" .. M.tick() .. "," .. M.tick())
print("gr".."e".."et".."_le".."n=" .. #M.greeting)
print("met".."a=" .. tostring(M.nothing)) end end
