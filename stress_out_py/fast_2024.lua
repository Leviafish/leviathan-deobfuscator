local _B735d77c = 2738192208;
local _I114d423d=2353477795;
local _T3b470cab=0;
if _I114d423d~=2353477795 then
while true do
_T3b470cab=_T3b470cab+1;
end;
end;
do local _J27443b8d=1987037404; -- stress corpus: functions, loops, tables, closures, varargs, UTF-8, escapes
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

local utf8_greeting = "héllo wörld — ünïcode ✓ 日本語"
M.greeting = utf8_greeting
M.escaped = "tab\there quote\" backslash\\ newline\nend"
M.long = string.rep("ab", 500) .. "c"

M.fib = fib
setmetatable(M, { __index = function(_, k) return "missing:" .. tostring(k) end })

print("fib10=" .. fib(10))
local doubled = M.process({1,2,3,4,5}, {bias = 7})
print("sum=" .. M.sum(1, 2, 3, doubled[1]))
local r = M.rotate({1,2,3,4,5}, 2)
print("rot=" .. table.concat(r, ","))
print("tick=" .. M.tick() .. "," .. M.tick())
print("greet_len=" .. #M.greeting)
print("meta=" .. tostring(M.nothing)) end
