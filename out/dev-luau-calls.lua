-- dev-luau-calls.lua — what does real Luau accept for parenthesis-free calls?
local function try(name, f)
  local ok, err = pcall(f)
  print(name, ok, ok and "ok" or tostring(err):sub(1, 70))
end

try('error "str"', function() error("boom") end)
try('error var', function() local m = "x" error(m) end)
try('error 42', function() error(42) end)
try('error "a".."b"', function() error("a".."b") end)
try('print "str"', function() print("hi") end)
try('error("a".."b")', function() error("a".."b") end)
try('f(a)(b)', function() local function f(x) return function(y) return y end end return f(1)(2) end)
try('error{}', function() error({}) end)
try('error nil', function() error(nil) end)
try('error true', function() error(true) end)
try('error -1', function() error(-1) end)
try('error f()', function() local function g() return "g" end error(g()) end)
