local _B1626b5ec = 907877856;
local _I23d26a50=1709610132;
local _T2b7332db=0;
if _I23d26a50~=1709610132 then
while true do
_T2b7332db=_T2b7332db+1;
end;
end;
do local _J1f02d412=923670114; do local _J28540b2d=1972610719; -- stress corpus: functions, loops, tables, closures, varargs, UTF-8, escapes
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
      table.insert(out, (v+v) + (opts.bias or 0))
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

local utf8_greeting = "hél".."l".."o w".."ör".."l".."d ".."— ü".."n".."ïco".."d".."e ".."✓ 日".."本語"
M.greeting = utf8_greeting
M.escaped = "ta".."b\th".."ere".." ".."qu".."o".."t".."e".."\" ".."b".."ack".."s".."la".."s".."h\\ ".."new".."li".."n".."e\ne".."nd"
M.long = string.rep("ab", 500) .. "c"

M.fib = fib
setmetatable(M, { __index = function(_, k) return "m".."iss".."i".."n".."g:" .. tostring(k) end })

print("fib".."10=" .. fib(10))
local doubled = M.process({1,2,3,4,5}, {bias = 7})
print("sum".."=" .. M.sum(1, 2, 3, doubled[1]))
local r = M.rotate({1,2,3,4,5}, 2)
print("ro".."t=" .. table.concat(r, ","))
print("tic".."k=" .. M.tick() .. "," .. M.tick())
print("gre".."e".."t_l".."en=" .. #M.greeting)
print("m".."eta".."=" .. tostring(M.nothing)) end end
