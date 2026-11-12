-- dev-nilmsg.lua — does the ENGINE produce the exact native message when the
-- indexing is wrapped in pcall?
local ok, err = pcall(function() local o = nil; return o.x end)
print("plain   :", tostring(err))
local ok2, err2 = pcall(function() local o = nil; return o["new"] end)
print("bracket :", tostring(err2))
local ok3, err3 = pcall(function() local o = nil; o.x = 1 end)
print("assign  :", tostring(err3))
local ok4, err4 = pcall(function() local o = nil; o["new"] = 1 end)
print("assign[]:", tostring(err4))
