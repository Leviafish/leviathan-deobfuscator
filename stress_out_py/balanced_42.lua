local _B272b55c2 = 1455594327;
local _I23ad1f48=2416962937;
local _T33ec8381=0;
if _I23ad1f48~=2416962937 then
while true do
_T33ec8381=_T33ec8381+1;
end;
end;
do local _J337b48ff=271990204; do local _Jcd0aa66=3929613472; -- stress corpus: functions, loops, tables, closures, varargs, UTF-8, escapes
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

local utf8_greeting = "hél".."lo ".."wö".."rl".."d ".."— ".."ü".."nïc".."ode".." ".."✓ 日".."本".."語"
M.greeting = utf8_greeting
M.escaped = "tab".."\th".."er".."e".." qu".."o".."te".."\"".." b".."ack".."sl".."as".."h".."\\".." ne".."wl".."i".."ne\n".."e".."nd"
M.long = string.rep("ab", 500) .. "c"

M.fib = fib
setmetatable(M, { __index = function(_, k) return "m".."i".."ss".."i".."ng:" .. tostring(k) end })

print("f".."i".."b".."10=" .. fib(10))
local doubled = M.process({1,2,3,4,5}, {bias = 7})
print("sum".."=" .. M.sum(1, 2, 3, doubled[1]))
local r = M.rotate({1,2,3,4,5}, 2)
print("r".."o".."t".."=" .. table.concat(r, ","))
print("ti".."c".."k".."=" .. M.tick() .. "," .. M.tick())
print("gre".."e".."t_l".."en=" .. #M.greeting)
print("me".."ta".."=" .. tostring(M.nothing)) end end
