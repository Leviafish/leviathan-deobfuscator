-- dev-envprobe.lua — what environment access does the runtime actually have?
local out = {}
out.getfenv = type(getfenv)
out.getgenv = type(getgenv)
out.load = type(load)
out.loadstring = type(loadstring)

if type(getfenv) == "function" then
  local ok, e = pcall(function() return getfenv(1) end)
  out.getfenv1 = ok and type(e) or ("err:" .. tostring(e))
  if ok and type(e) == "table" then
    out.fenv1_print = tostring(e.print)
    out.fenv1_haskey = tostring(e.string)
  end
  local ok2, e2 = pcall(function() return getfenv(0) end)
  out.getfenv0 = ok2 and type(e2) or ("err:" .. tostring(e2))
  if ok2 and type(e2) == "table" then
    out.fenv0_print = tostring(e2.print)
    out.fenv0_string = tostring(e2.string)
  end
end

if type(getgenv) == "function" then
  local ok, e = pcall(function() return getgenv() end)
  out.getgenv_ok = ok and type(e) or ("err:" .. tostring(e))
  if ok and type(e) == "table" then
    out.genv_print = tostring(e.print)
    out.genv_string = tostring(e.string)
  end
end

out._G_type = type(_G)
if type(_G) == "table" then
  out._G_print = tostring(_G.print)
  out._G_string = tostring(_G.string)
end

-- the file scope of this chunk
out.this_print = tostring(print)
out.this_string = tostring(string)

for k, v in pairs(out) do print(k, tostring(v)) end
