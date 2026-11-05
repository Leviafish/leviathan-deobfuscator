'use strict';

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { makeWorkspace, writeIn, cleanup } = require('../workspace');

const LUAU = [path.join(__dirname, '..', '..', 'vendor', 'luraph', 'bin', 'luau.exe'), path.join(__dirname, '..', '..', 'vendor', 'luraph', 'bin', 'luau')].find((p) => fs.existsSync(p)) || path.join(__dirname, '..', '..', 'vendor', 'luraph', 'bin', 'luau.exe');
const BUDGET_SECONDS = parseInt(process.env.PHOS_BUDGET || '', 10) || 240;
const MAX_TRACE_LINES = Math.max(100000, parseInt(process.env.PHOS_MAX_TRACE_LINES || '', 10) || 500000);

function pickBracket(src) {
  for (let n = 3; n < 64; n++) {
    const open = '[' + '='.repeat(n) + '[';
    const close = ']' + '='.repeat(n) + ']';
    if (!src.includes(close)) return { open, close };
  }
  return null;
}

function stripKeySystem(decoded) {
  const src = String(decoded || '');
  const m = /(^|\n)_G\.SlugID\s*=/.exec(src);
  if (!m || m.index + m[1].length <= 0) return src;
  return src.slice(m.index + m[1].length);
}

const ENV_LUA = `
local __T0 = os.clock()
local __BUDGET = __BUDGET_SECONDS__
local __reads = 0
local __hexbuf = table.create(8192)

local function hexStr(s)
  local chars = '0123456789ABCDEF'
  local out = table.create(#s * 2)
  for i = 1, #s do
    local byte = string.byte(s, i)
    out[i * 2 - 1] = string.sub(chars, math.floor(byte / 16) + 1, math.floor(byte / 16) + 1)
    out[i * 2] = string.sub(chars, byte % 16 + 1, byte % 16 + 1)
  end
  return table.concat(out)
end

local cnt = { buf = 0, sb = 0, ss = 0, sc = 0, cat = 0, stub = 0, lib = 0, wr = 0, tn = 0, ts = 0 }
local __OMNI_BRIDGE = nil
local function cntLine(tag)
  return '@CNT@' .. tag .. '@' .. cnt.buf .. ',' .. cnt.sb .. ',' .. cnt.ss .. ',' .. cnt.sc .. ',' .. cnt.cat .. ',' .. cnt.stub .. ',' .. cnt.lib .. ',' .. cnt.wr .. ',' .. cnt.tn .. ',' .. cnt.ts
end
local function tickBudget()
  __reads += 1
  if __reads % 8192 == 0 then
    if os.clock() - __T0 > __BUDGET then
      if __OMNI_BRIDGE then __OMNI_BRIDGE() end
      print(cntLine('budget'))
      error('__OMNI_BUDGET__', 0)
    end
    if __reads % 1048576 == 0 then
      print(cntLine('hb'))
    end
  end
end

local waitCalls = 0
local function tickHard()
  if os.clock() - __T0 > __BUDGET then
    print(cntLine('hard'))
    error('__OMNI_BUDGET__', 0)
  end
end

local realTypeof = (typeof ~= nil) and typeof or type
local realBuffer = buffer
local bufIds = {}
local nextBufId = 0

local function bufId(b)
  local id = bufIds[b]
  if id == nil then
    nextBufId += 1
    id = nextBufId
    bufIds[b] = id
  end
  return id
end

local function makeSignal()
  local s = {}
  s.__rbxkind = 'RBXScriptSignal'
  s.Connect = function(self, f)
    local c = {}
    c.Connected = true
    c.Disconnect = function()
      c.Connected = false
    end
    return c
  end
  s.Once = s.Connect
  s.Wait = function(self)
    tickHard()
    return nil
  end
  return s
end

local Vector3mt = {}
local Vector3 = {}
Vector3.new = function(x, y, z)
  local v = {}
  v.__rbxkind = 'Vector3'
  v.X = tonumber(x) or 0
  v.Y = tonumber(y) or 0
  v.Z = tonumber(z) or 0
  return setmetatable(v, Vector3mt)
end
Vector3mt.__add = function(a, b)
  return Vector3.new(a.X + b.X, a.Y + b.Y, a.Z + b.Z)
end
Vector3mt.__sub = function(a, b)
  return Vector3.new(a.X - b.X, a.Y - b.Y, a.Z - b.Z)
end
Vector3mt.__mul = function(a, b)
  if type(a) == 'number' then
    return Vector3.new(a * b.X, a * b.Y, a * b.Z)
  end
  if type(b) == 'number' then
    return Vector3.new(a.X * b, a.Y * b, a.Z * b)
  end
  return Vector3.new(a.X * b.X, a.Y * b.Y, a.Z * b.Z)
end
Vector3mt.__div = function(a, b)
  if type(b) == 'number' then
    return Vector3.new(a.X / b, a.Y / b, a.Z / b)
  end
  return Vector3.new(a.X / b.X, a.Y / b.Y, a.Z / b.Z)
end
Vector3mt.__unm = function(a)
  return Vector3.new(-a.X, -a.Y, -a.Z)
end
Vector3mt.__eq = function(a, b)
  return a.X == b.X and a.Y == b.Y and a.Z == b.Z
end
Vector3mt.__tostring = function(a)
  return tostring(a.X) .. ', ' .. tostring(a.Y) .. ', ' .. tostring(a.Z)
end
Vector3mt.__index = function(t, k)
  if k == 'Magnitude' then
    return math.sqrt(t.X * t.X + t.Y * t.Y + t.Z * t.Z)
  end
  if k == 'Unit' then
    local m = math.sqrt(t.X * t.X + t.Y * t.Y + t.Z * t.Z)
    if m > 0 then
      return Vector3.new(t.X / m, t.Y / m, t.Z / m)
    end
    return Vector3.new(0, 0, 0)
  end
  return nil
end

Vector3.zero = Vector3.new(0, 0, 0)
Vector3.one = Vector3.new(1, 1, 1)
Vector3.xAxis = Vector3.new(1, 0, 0)
Vector3.yAxis = Vector3.new(0, 1, 0)
Vector3.zAxis = Vector3.new(0, 0, 1)

local Vector2mt = {}
local Vector2 = {}
Vector2.new = function(x, y)
  local v = {}
  v.__rbxkind = 'Vector2'
  v.X = tonumber(x) or 0
  v.Y = tonumber(y) or 0
  return setmetatable(v, Vector2mt)
end
Vector2.zero = Vector2.new(0, 0)
Vector2.one = Vector2.new(1, 1)
Vector2mt.__add = function(a, b)
  return Vector2.new(a.X + b.X, a.Y + b.Y)
end
Vector2mt.__sub = function(a, b)
  return Vector2.new(a.X - b.X, a.Y - b.Y)
end
Vector2mt.__mul = function(a, b)
  if type(a) == 'number' then
    return Vector2.new(a * b.X, a * b.Y)
  end
  if type(b) == 'number' then
    return Vector2.new(a.X * b, a.Y * b)
  end
  return Vector2.new(a.X * b.X, a.Y * b.Y)
end
Vector2mt.__div = function(a, b)
  if type(b) == 'number' then
    return Vector2.new(a.X / b, a.Y / b)
  end
  return Vector2.new(a.X / b.X, a.Y / b.Y)
end
Vector2mt.__unm = function(a)
  return Vector2.new(-a.X, -a.Y)
end
Vector2mt.__eq = function(a, b)
  return a.X == b.X and a.Y == b.Y
end
Vector2mt.__tostring = function(a)
  return tostring(a.X) .. ', ' .. tostring(a.Y)
end
Vector2mt.__index = function(t, k)
  if k == 'Magnitude' then
    return math.sqrt(t.X * t.X + t.Y * t.Y)
  end
  if k == 'Unit' then
    local m = math.sqrt(t.X * t.X + t.Y * t.Y)
    if m > 0 then
      return Vector2.new(t.X / m, t.Y / m)
    end
    return Vector2.new(0, 0)
  end
  return nil
end

local CFrame = {}
CFrame.new = function(a, b, c)
  local x = tonumber(a) or 0
  local y = tonumber(b) or 0
  local z = tonumber(c) or 0
  local cf = {}
  cf.__rbxkind = 'CFrame'
  cf.X = x
  cf.Y = y
  cf.Z = z
  cf.Position = Vector3.new(x, y, z)
  cf.LookVector = Vector3.new(0, 0, -1)
  cf.RightVector = Vector3.new(1, 0, 0)
  cf.UpVector = Vector3.new(0, 1, 0)
  local mt = {}
  mt.__mul = function(p, q)
    return p
  end
  mt.__tostring = function(p)
    return tostring(p.X) .. ', ' .. tostring(p.Y) .. ', ' .. tostring(p.Z)
  end
  setmetatable(cf, mt)
  return cf
end
CFrame.identity = CFrame.new(0, 0, 0)
CFrame.Angles = function()
  return CFrame.new(0, 0, 0)
end
CFrame.fromEulerAnglesXYZ = CFrame.Angles

local UDim = {}
UDim.new = function(s, o)
  return { __rbxkind = 'UDim', Scale = s or 0, Offset = o or 0 }
end

local UDim2 = {}
UDim2.new = function(xs, xo, ys, yo)
  return {
    __rbxkind = 'UDim2',
    X = { Scale = xs or 0, Offset = xo or 0 },
    Y = { Scale = ys or 0, Offset = yo or 0 },
  }
end

local Color3 = {}
Color3.new = function(r, g, b)
  return { __rbxkind = 'Color3', R = r or 0, G = g or 0, B = b or 0 }
end
Color3.fromRGB = function(r, g, b)
  return { __rbxkind = 'Color3', R = (r or 0) / 255, G = (g or 0) / 255, B = (b or 0) / 255 }
end
Color3.fromHSV = function(h, s, v)
  return { __rbxkind = 'Color3', R = v or 0, G = v or 0, B = v or 0 }
end

local function genGuid()
  local chars = '0123456789abcdef'
  local segs = { 8, 4, 4, 4, 12 }
  local t = {}
  for si = 1, 5 do
    if si > 1 then
      t[#t + 1] = '-'
    end
    for i = 1, segs[si] do
      local n = math.random(0, 15)
      t[#t + 1] = string.sub(chars, n + 1, n + 1)
    end
  end
  return table.concat(t)
end

local function makeEnumItem(name, value, etype)
  return { __rbxkind = 'EnumItem', Name = name, Value = value, EnumType = etype }
end

local function makeEnumType(name, items)
  local t = {}
  t.__rbxkind = 'EnumType'
  t.Name = name
  for i, it in ipairs(items) do
    t[it.Name] = it
    it.EnumType = t
  end
  t.GetEnumItems = function(self)
    local out = {}
    for i, it in ipairs(items) do
      out[i] = it
    end
    return out
  end
  return t
end

local enumTypes = {}
enumTypes.Material = makeEnumType('Material', {
  makeEnumItem('Plastic', 256),
  makeEnumItem('Wood', 512),
  makeEnumItem('Slate', 800),
  makeEnumItem('Concrete', 816),
  makeEnumItem('CorrodedMetal', 1040),
  makeEnumItem('DiamondPlate', 1056),
  makeEnumItem('Foil', 1072),
  makeEnumItem('Grass', 1280),
  makeEnumItem('Ice', 1536),
  makeEnumItem('Marble', 1552),
  makeEnumItem('Granite', 1568),
  makeEnumItem('Brick', 848),
  makeEnumItem('Pebble', 864),
  makeEnumItem('Sand', 1296),
  makeEnumItem('Fabric', 1312),
  makeEnumItem('Snow', 1328),
  makeEnumItem('Neon', 288),
  makeEnumItem('Glass', 272),
  makeEnumItem('Metal', 1088),
  makeEnumItem('WoodPlanks', 528),
})
enumTypes.KeyCode = makeEnumType('KeyCode', {
  makeEnumItem('A', 97),
  makeEnumItem('B', 98),
  makeEnumItem('C', 99),
  makeEnumItem('D', 100),
  makeEnumItem('E', 101),
  makeEnumItem('F', 102),
  makeEnumItem('G', 103),
  makeEnumItem('H', 104),
  makeEnumItem('I', 105),
  makeEnumItem('J', 106),
  makeEnumItem('K', 107),
  makeEnumItem('L', 108),
  makeEnumItem('M', 109),
  makeEnumItem('N', 110),
  makeEnumItem('O', 111),
  makeEnumItem('P', 112),
  makeEnumItem('Q', 113),
  makeEnumItem('R', 114),
  makeEnumItem('S', 115),
  makeEnumItem('T', 116),
  makeEnumItem('U', 117),
  makeEnumItem('V', 118),
  makeEnumItem('W', 119),
  makeEnumItem('X', 120),
  makeEnumItem('Y', 121),
  makeEnumItem('Z', 122),
  makeEnumItem('One', 49),
  makeEnumItem('Two', 50),
  makeEnumItem('Three', 51),
  makeEnumItem('LeftShift', 304),
  makeEnumItem('LeftControl', 306),
  makeEnumItem('Tab', 9),
  makeEnumItem('Space', 32),
  makeEnumItem('Escape', 27),
  makeEnumItem('Return', 13),
})
enumTypes.UserInputType = makeEnumType('UserInputType', {
  makeEnumItem('MouseButton1', 0),
  makeEnumItem('MouseButton2', 1),
  makeEnumItem('Keyboard', 4),
  makeEnumItem('MouseMovement', 3),
  makeEnumItem('Touch', 7),
})
local Enum = {}
setmetatable(Enum, {
  __index = function(t, k)
    if enumTypes[k] then
      return enumTypes[k]
    end
    local et = makeEnumType(k, { makeEnumItem('Unknown', 0) })
    enumTypes[k] = et
    return et
  end,
})

local INSTANCE_CLASSES = {
  Folder = true, Part = true, MeshPart = true, UnionOperation = true, Model = true,
  Script = true, LocalScript = true, ModuleScript = true, Tool = true, Humanoid = true,
  RemoteEvent = true, RemoteFunction = true, BindableEvent = true, BindableFunction = true,
  ProximityPrompt = true, ScreenGui = true, Frame = true, TextLabel = true, TextButton = true,
  ImageButton = true, ImageLabel = true, TextBox = true, ScrollingFrame = true,
  UIListLayout = true, UIGridLayout = true, UIPadding = true, UIStroke = true,
  BillboardGui = true, SurfaceGui = true, Attachment = true, Weld = true, WeldConstraint = true,
  Player = true, Highlight = true, ParticleEmitter = true, Sound = true, SoundService = true,
  Animation = true, AnimationController = true, Animator = true, BodyVelocity = true,
  LinearVelocity = true, AlignPosition = true, AlignOrientation = true, Beam = true,
  ClickDetector = true, SelectionBox = true, BillboardGui = true, Value = true,
  IntValue = true, StringValue = true, BoolValue = true, NumberValue = true,
  ObjectValue = true, CFrameValue = true, Vector3Value = true, RayValue = true,
  BrickColorValue = true, Camera = true, Light = true, PointLight = true,
  SpotLight = true, SurfaceLight = true, Fire = true, Smoke = true, Sparkles = true,
}

local function makeInstance(className, extraMethods, extraProps)
  local inst
  inst = {
    __rbxkind = 'Instance',
    __className = className,
    __iname = className,
  }
  local methods = {}
  methods.Destroy = function(self) end
  methods.FindFirstChild = function(self, n) return nil end
  methods.FindFirstChildOfClass = function(self, c) return nil end
  methods.FindFirstChildWhichIsA = function(self, c) return nil end
  methods.FindFirstAncestor = function(self, c) return nil end
  methods.WaitForChild = function(self, n) return nil end
  methods.GetChildren = function(self) return {} end
  methods.GetDescendants = function(self) return {} end
  methods.IsA = function(self, c) return c == className end
  methods.IsAncestorOf = function(self, o) return false end
  methods.IsDescendantOf = function(self, o) return false end
  methods.GetPropertyChangedSignal = function(self, p) return makeSignal() end
  methods.ClearAllChildren = function(self) end
  methods.Clone = function(self) return makeInstance(className) end
  methods.Destroying = makeSignal()
  methods.AncestryChanged = makeSignal()
  methods.Changed = makeSignal()
  methods.GetAttribute = function(self, k) return nil end
  methods.SetAttribute = function(self, k, v) return nil end
  methods.GetAttributes = function(self) return {} end
  if extraMethods then
    for k, v in pairs(extraMethods) do
      methods[k] = v
    end
  end
  local mt = {}
  mt.__metatable = 'The metatable is locked'
  mt.__index = function(t, k)
    if k == 'ClassName' then
      return t.__className
    end
    if k == 'Name' then
      return t.__iname
    end
    if k == 'Parent' then
      return nil
    end
    if extraProps and extraProps[k] ~= nil then
      return extraProps[k]
    end
    local m = methods[k]
    if m then
      return m
    end
    error(className .. '.' .. tostring(k) .. ' is not a valid member of ' .. className)
  end
  mt.__newindex = function(t, k, v)
    if k == 'Name' then
      t.__iname = v
      return
    end
    error('unable to assign property ' .. tostring(k) .. ' on ' .. className .. ' (readonly)')
  end
  mt.__len = function()
    error('attempt to get length of Instance ' .. className)
  end
  mt.__tostring = function(t)
    return t.__iname
  end
  setmetatable(inst, mt)
  return inst
end

local services = {}
local function makeService(name)
  if services[name] then
    return services[name]
  end
  local extra = {}
  local props = {}
  if name == 'RunService' then
    extra.IsClient = function(self) return true end
    extra.IsServer = function(self) return false end
    extra.IsStudio = function(self) return false end
    extra.IsRunMode = function(self) return true end
    extra.IsEdit = function(self) return false end
    extra.IsRemote = function(self) return false end
    extra.Heartbeat = makeSignal()
    extra.RenderStepped = makeSignal()
    extra.PreRender = makeSignal()
    extra.PreSimulation = makeSignal()
    extra.PostSimulation = makeSignal()
    extra.PreAnimation = makeSignal()
    extra.Stepped = makeSignal()
  elseif name == 'HttpService' then
    extra.GenerateGUID = function(self, wrap) return genGuid() end
    extra.GetAsync = function(self, u) return '' end
    extra.PostAsync = function(self, u, d) return '' end
    extra.RequestAsync = function(self, o)
      return { Success = true, StatusCode = 200, Body = '{}', Headers = {} }
    end
    extra.JSONEncode = function(self, x) return '{}' end
    extra.JSONDecode = function(self, s) return {} end
    extra.UrlEncode = function(self, s) return tostring(s) end
  elseif name == 'Players' then
    props.LocalPlayer = makeInstance('Player')
    extra.GetPlayers = function(self) return {} end
    extra.PlayerAdded = makeSignal()
    extra.PlayerRemoving = makeSignal()
  elseif name == 'Lighting' then
    props.Ambient = Color3.fromRGB(0, 0, 0)
    props.Brightness = 3
    props.ClockTime = 14
    props.GeographicLatitude = 41.7
  elseif name == 'Workspace' then
    props.Gravity = 196.2
    props.CurrentCamera = makeInstance('Camera')
  elseif name == 'TweenService' then
    extra.Create = function(self, obj, info, props)
      return { Play = function(self) end, Cancel = function(self) end, Completed = makeSignal() }
    end
  elseif name == 'UserInputService' then
    extra.InputBegan = makeSignal()
    extra.InputEnded = makeSignal()
    extra.WindowFocused = makeSignal()
    extra.WindowFocusReleased = makeSignal()
    extra.IsKeyDown = function(self, k) return false end
    extra.MouseIconEnabled = true
  elseif name == 'ReplicatedStorage' or name == 'ServerStorage' or name == 'ReplicatedFirst' then
    props[1] = nil
  elseif name == 'CoreGui' then
    props.Name = 'CoreGui'
  end
  local s = makeInstance(name, extra, props)
  services[name] = s
  return s
end

local gameInst = makeInstance('DataModel', {
  GetService = function(self, n)
    return makeService(n)
  end,
}, {
  PlaceId = 0,
  GameId = 0,
  CreatorId = 0,
  CreatorType = 'User',
  JobId = genGuid(),
  Workspace = makeService('Workspace'),
  Players = makeService('Players'),
  Lighting = makeService('Lighting'),
})
local workspaceInst = makeService('Workspace')

local traceBuffer = {}
local bufList = {}
local capString
local NUM_OPS = { 'readu8', 'readu16', 'readu32', 'readi8', 'readi16', 'readi32', 'readf32', 'readf64' }
for _, op in ipairs(NUM_OPS) do
  traceBuffer[op] = function(b, off)
    tickBudget()
    cnt.buf += 1
    local v = realBuffer[op](b, off)
    print('@BR@' .. bufId(b) .. '@' .. op .. '@' .. tostring(off) .. '@' .. tostring(v))
    return v
  end
end
traceBuffer.readstring = function(b, off, n)
  tickBudget()
  cnt.buf += 1
  local s = realBuffer.readstring(b, off, n)
  if type(s) == 'string' and #s >= 16 then
    capString(s)
  end
  local shown = s
  if #shown > 8192 then
    shown = string.sub(shown, 1, 8192)
  end
  print('@BS@' .. bufId(b) .. '@readstring@' .. tostring(off) .. '@' .. tostring(n) .. '@' .. hexStr(shown))
  return s
end
traceBuffer.tostring = function(b, off, n)
  tickBudget()
  cnt.buf += 1
  local s = realBuffer.tostring(b, off, n)
  if type(s) == 'string' and #s >= 16 then
    capString(s)
  end
  local shown = s
  if #shown > 8192 then
    shown = string.sub(shown, 1, 8192)
  end
  print('@BS@' .. bufId(b) .. '@tostring@' .. tostring(off) .. '@' .. tostring(n) .. '@' .. hexStr(shown))
  return s
end
traceBuffer.create = function(n)
  local b = realBuffer.create(n)
  print('@BNEW@' .. bufId(b) .. '@' .. tostring(n))
  bufList[#bufList + 1] = b
  return b
end
traceBuffer.fromstring = function(s)
  local b = realBuffer.fromstring(s)
  print('@BFROM@' .. bufId(b) .. '@' .. #s)
  bufList[#bufList + 1] = b
  return b
end
traceBuffer.copy = function(dst, doff, src, soff, n)
  tickBudget()
  realBuffer.copy(dst, doff, src, soff, n)
  print('@BCOPY@' .. bufId(dst) .. '@' .. tostring(doff) .. '@' .. bufId(src) .. '@' .. tostring(soff) .. '@' .. tostring(n))
end
traceBuffer.len = function(b)
  return realBuffer.len(b)
end
traceBuffer.fill = function(b, o, n, v)
  return realBuffer.fill(b, o, n, v)
end
traceBuffer.writestring = function(b, o, s)
  tickBudget()
  cnt.wr += 1
  local shown = tostring(s)
  if #shown > 96 then
    shown = string.sub(shown, 1, 96)
  end
  print('@BW@' .. bufId(b) .. '@writestring@' .. tostring(o) .. '@' .. hexStr(shown))
  return realBuffer.writestring(b, o, s)
end
for _, op in ipairs({ 'writeu8', 'writeu16', 'writeu32', 'writei8', 'writei16', 'writei32', 'writef32', 'writef64' }) do
  traceBuffer[op] = function(b, o, v)
    tickBudget()
    cnt.wr += 1
    print('@BW@' .. bufId(b) .. '@' .. op .. '@' .. tostring(o) .. '@' .. tostring(v))
    return realBuffer[op](b, o, v)
  end
end

local realStringByte = string.byte
local realStringSub = string.sub
local realStringChar = string.char
local realConcat = table.concat
local capIds = {}
local capNextId = 0
local capTotalBytes = 0
local CAP_CHUNK = 3800
local CAP_MAX_CHUNKS = 400
local CAP_MAX_STRINGS = 6000
local CAP_MAX_TOTAL = 24000000
local execStarted = false
local strSample = 1200
capString = function(s)
  local id = capIds[s]
  if id ~= nil then
    return id
  end
  if capNextId >= CAP_MAX_STRINGS or capTotalBytes >= CAP_MAX_TOTAL then
    return 0
  end
  if #s < 16 then
    return 0
  end
  capNextId += 1
  id = capNextId
  capIds[s] = id
  local n = #s
  capTotalBytes += n
  local chunks = math.floor((n + CAP_CHUNK - 1) / CAP_CHUNK)
  if chunks > CAP_MAX_CHUNKS then
    chunks = CAP_MAX_CHUNKS
  end
  print('@SCAPN@' .. id .. '@' .. n .. '@' .. chunks)
  for c = 1, chunks do
    local a = (c - 1) * CAP_CHUNK + 1
    local b = math.min(a + CAP_CHUNK - 1, n)
    print('@SCAP@' .. id .. '@' .. (c - 1) .. '@' .. hexStr(realStringSub(s, a, b)))
  end
  return id
end
local strProxy = {}
for k, v in pairs(string) do
  strProxy[k] = v
end
strProxy.byte = function(s, i, j)
  tickBudget()
  cnt.sb += 1
  if cnt.sb < 8192 or cnt.sb % 256 == 0 then
    local sl = -1
    if type(s) == 'string' then
      sl = #s
    end
    print('@SBB@' .. cnt.sb .. '@' .. sl .. '@' .. tostring(i) .. '@' .. tostring(j))
  end
  if type(s) == 'string' and capTotalBytes < CAP_MAX_TOTAL then
    local id = capString(s)
    if id > 0 then
      local a = i or 1
      local b = j
      if b == nil then
        if i == nil then
          b = #s
        else
          b = a
        end
      end
      if b ~= a and b - a >= 1 and b - a <= 4096 then
        print('@SBR@' .. id .. '@' .. a .. '@' .. b .. '@' .. hexStr(realStringSub(s, a, b)))
      end
    end
  end
  return realStringByte(s, i, j)
end
strProxy.sub = function(s, i, j)
  tickBudget()
  cnt.ss += 1
  local sl2 = -1
  if type(s) == 'string' then
    sl2 = #s
  end
  if cnt.ss < 8192 or cnt.ss % 256 == 0 then
    print('@SUS@' .. cnt.ss .. '@' .. sl2 .. '@' .. tostring(i) .. '@' .. tostring(j))
  end
  if type(s) == 'string' and capTotalBytes < CAP_MAX_TOTAL then
    capString(s)
    if strSample > 0 and execStarted then
      strSample -= 1
      print('@SBS@' .. #s .. '@' .. tostring(i) .. '@' .. tostring(j))
    end
    if type(i) == 'number' and type(j) == 'number' and j - i >= 15 then
      local id = capIds[s]
      if id and id > 0 then
        print('@SS@' .. id .. '@' .. i .. '@' .. j)
      end
    end
  end
  return realStringSub(s, i, j)
end
strProxy.char = function(...)
  tickBudget()
  cnt.sc += 1
  local args = { ... }
  local out = realStringChar(table.unpack(args))
  local parts = {}
  for ai = 1, #args do
    parts[ai] = tostring(args[ai])
  end
  print('@SCH2@' .. cnt.sc .. '@' .. table.concat(parts, ',') .. '@' .. hexStr(out))
  if #out >= 16 and capTotalBytes < CAP_MAX_TOTAL then
    capString(out)
  end
  if strSample > 0 and execStarted and #out > 0 then
    strSample -= 1
    print('@SCH@' .. hexStr(out))
  end
  return out
end
local tblProxy = {}
for k, v in pairs(table) do
  tblProxy[k] = v
end
tblProxy.concat = function(t, sep, i, j)
  tickBudget()
  cnt.cat += 1
  local out = realConcat(t, sep, i, j)
  if type(out) == 'string' and #out > 64 and capTotalBytes < CAP_MAX_TOTAL then
    capString(out)
  end
  return out
end
local stubCache = {}
local stubCount = 0
local makeStub
local stubMt = {}
local stubSample = 800
stubMt.__index = function(t, k)
  tickBudget()
  cnt.stub += 1
  local nk = t.__stubname .. '.' .. tostring(k)
  if stubSample > 0 and execStarted then
    stubSample -= 1
    print('@STB@' .. nk)
  end
  local v = stubCache[nk]
  if v == nil then
    v = makeStub(nk)
  end
  rawset(t, k, v)
  return v
end
stubMt.__newindex = function() end
stubMt.__call = function(t)
  tickHard()
  if stubSample > 0 and execStarted then
    stubSample -= 1
    print('@STC@' .. t.__stubname)
  end
  return makeStub(t.__stubname .. '()')
end
stubMt.__tostring = function(t)
  return t.__stubname
end
stubMt.__len = function()
  return 0
end
stubMt.__eq = function()
  return false
end
stubMt.__concat = function()
  return ''
end
stubMt.__add = function()
  return 0
end
stubMt.__sub = function()
  return 0
end
stubMt.__mul = function()
  return 0
end
stubMt.__div = function()
  return 0
end
stubMt.__mod = function()
  return 0
end
stubMt.__pow = function()
  return 0
end
stubMt.__unm = function()
  return 0
end
stubMt.__lt = function()
  return false
end
stubMt.__le = function()
  return false
end
makeStub = function(name)
  local v = stubCache[name]
  if v ~= nil then
    return v
  end
  if stubCount >= 4000 then
    return nil
  end
  stubCount += 1
  v = { __stubname = name }
  stubCache[name] = v
  return setmetatable(v, stubMt)
end
local gvLogs = 0

local libSample = 300
local function wrapLib(tbl, name)
  local proxy = {}
  for k, v in pairs(tbl) do
    if type(v) == 'function' then
      proxy[k] = function(...)
        tickBudget()
        cnt.lib += 1
        if libSample > 0 and (execStarted or __reads > 150000) then
          libSample -= 1
          local parts = {}
          local n = select('#', ...)
          if n > 5 then
            n = 5
          end
          for a = 1, n do
            local av = select(a, ...)
            local tv = type(av)
            if tv == 'number' then
              parts[a] = tostring(av)
            elseif tv == 'string' then
              parts[a] = 's' .. #av
            else
              parts[a] = tv
            end
          end
          print('@LIB@' .. name .. '.' .. k .. '@' .. table.concat(parts, ','))
          local rs = table.pack(v(...))
          local rparts = {}
          for a = 1, math.min(rs.n, 3) do
            local av = rs[a]
            local tv = type(av)
            if tv == 'number' then
              rparts[a] = tostring(av)
            elseif tv == 'string' then
              rparts[a] = 's' .. #av
            else
              rparts[a] = tv
            end
          end
          print('@LIBR@' .. name .. '.' .. k .. '@' .. table.concat(rparts, ','))
          return table.unpack(rs, 1, rs.n)
        end
        return v(...)
      end
    else
      proxy[k] = v
    end
  end
  return proxy
end
local realTostring = tostring
local realTonumber = tonumber

local env = {}
env._G = env
env._VERSION = 'Luau'
env.game = gameInst
env.workspace = workspaceInst
env.Workspace = workspaceInst
env.script = makeInstance('Script')
env.Enum = Enum
env.Vector3 = Vector3
env.Vector2 = Vector2
env.CFrame = CFrame
env.UDim = UDim
env.UDim2 = UDim2
env.Color3 = Color3
env.BrickColor = { new = function(n) return { __rbxkind = 'BrickColor', Name = tostring(n) } end, palette = function() return {} end }
env.NumberRange = { new = function(a, b) return { __rbxkind = 'NumberRange', Min = a or 0, Max = b or a or 0 } end }
env.NumberSequence = { new = function(a) return { __rbxkind = 'NumberSequence' } end }
env.ColorSequence = { new = function(a) return { __rbxkind = 'ColorSequence' } end }
env.TweenInfo = { new = function(t, d, e, n, r, b) return { __rbxkind = 'TweenInfo' } end }
env.Ray = { new = function(o, d) return { __rbxkind = 'Ray', Origin = o, Direction = d } end }
env.Region3 = { new = function(a, b) return { __rbxkind = 'Region3' } end }
env.Random = {
  new = function(seed)
    local state = (tonumber(seed) or os.time()) % 2147483647
    if state <= 0 then
      state = 1
    end
    local r = {}
    local function nxt()
      state = (state * 48271) % 2147483647
      return state
    end
    r.NextInteger = function(self, a, b)
      if a and b then
        return a + (nxt() % (b - a + 1))
      end
      return nxt()
    end
    r.NextNumber = function(self, a, b)
      local f = nxt() / 2147483647
      if a and b then
        return a + f * (b - a)
      end
      return f
    end
    r.NextNumberVector3 = function(self, a, b)
      return Vector3.new(0, 0, 0)
    end
    r.Clone = function(self)
      return Random.new(state)
    end
    return r
  end,
}
env.DateTime = {
  now = function()
    return { UnixTimestamp = os.time(), UnixTimestampMillis = os.time() * 1000 }
  end,
  fromUnixTimestamp = function(t)
    return { UnixTimestamp = t, UnixTimestampMillis = t * 1000 }
  end,
  fromLocalTime = function(t)
    return DateTime.now()
  end,
}
env.Instance = {
  new = function(cls, parent)
    if not INSTANCE_CLASSES[cls] then
      error('Instance.new: ' .. tostring(cls) .. ' is not a valid class name')
    end
    return makeInstance(cls)
  end,
}
env.task = {
  spawn = function(f, ...)
    tickHard()
    local args = { ... }
    local ok, e = pcall(f, unpack(args))
    return ok, e
  end,
  defer = function(f, ...)
    tickHard()
    local args = { ... }
    local ok, e = pcall(f, unpack(args))
    return ok, e
  end,
  delay = function(d, f, ...)
    tickHard()
    local args = { ... }
    local ok, e = pcall(f, unpack(args))
    return ok, e
  end,
  wait = function()
    tickHard()
    waitCalls += 1
    if waitCalls < 10 then
      print('@WAIT@' .. waitCalls)
    end
    return 0
  end,
  cancel = function() end,
}
env.print = function(...)
  local parts = {}
  for i = 1, select('#', ...) do
    parts[#parts + 1] = tostring(select(i, ...))
  end
  print('@P@' .. hexStr(table.concat(parts, ' '):sub(1, 4096)))
end
env.warn = function(...)
  local parts = {}
  for i = 1, select('#', ...) do
    parts[#parts + 1] = tostring(select(i, ...))
  end
  print('@W@' .. hexStr(table.concat(parts, ' '):sub(1, 4096)))
end
env.error = error
env.assert = assert
env.pcall = function(f, ...)
  tickBudget()
  return pcall(f, ...)
end
env.xpcall = function(f, h, ...)
  tickBudget()
  return xpcall(f, h, ...)
end
env.select = select
env.type = type
env.typeof = function(v)
  if type(v) == 'table' then
    local k = rawget(v, '__rbxkind')
    if k then
      return k
    end
  end
  return realTypeof(v)
end
env.ipairs = ipairs
env.pairs = function(t, ...)
  tickBudget()
  return pairs(t, ...)
end
env.next = next
env.unpack = table.unpack or unpack
env.pack = table.pack
env.rawget = rawget
env.rawset = rawset
env.rawequal = rawequal
env.rawlen = rawlen
env.setmetatable = setmetatable
env.getmetatable = getmetatable
env.tonumber = function(v, base)
  tickBudget()
  cnt.tn += 1
  if libSample > 0 and (execStarted or __reads > 150000) then
    libSample -= 1
    local ok, s = pcall(realTostring, v)
    print('@LIB@g.tonumber@' .. (ok and hexStr(tostring(s):sub(1, 50)) or '?'))
  end
  return realTonumber(v, base)
end
env.tostring = function(v)
  tickBudget()
  cnt.ts += 1
  if libSample > 0 and (execStarted or __reads > 150000) then
    libSample -= 1
    local ok, s = pcall(realTostring, v)
    print('@LIB@g.tostring@' .. (ok and hexStr(tostring(s):sub(1, 50)) or '?'))
  end
  return realTostring(v)
end
env.require = function(m)
  if type(m) == 'string' then
    error('require: module ' .. tostring(m) .. ' not found')
  end
  error('require: invalid module')
end
env.getfenv = function(f)
  return env
end
env.setfenv = function(f, t)
  return f
end
env.getgenv = function()
  return env
end
env.getrawmetatable = function(o)
  return getmetatable(o)
end
env.debug = debug
env.iscclosure = function(f)
  if type(f) ~= 'function' then
    return false
  end
  local ok, s = pcall(debug.info, f, 's')
  return ok and (s == '=[C]' or s == '[C]')
end
env.islclosure = function(f)
  if type(f) ~= 'function' then
    return false
  end
  return not env.iscclosure(f)
end
env.identifyexecutor = function()
  return 'Krml'
end
env.setreadonly = function(t, r) end
env.isreadonly = function(t)
  return false
end
env.tick = function()
  return os.clock()
end
env.time = function()
  return math.floor(os.clock() * 1000)
end
env.elapsedTime = function()
  return os.clock()
end
env.wait = function(t)
  tickHard()
  waitCalls += 1
  if waitCalls < 10 then
    print('@WAIT@' .. waitCalls)
  end
  return 0
end
env.spawn = function(f, ...)
  return env.task.spawn(f, ...)
end
env.delay = function(d, f, ...)
  return env.task.delay(d, f, ...)
end
env.collectgarbage = function()
  return 0
end
env.gcinfo = function()
  return 0
end
env.newproxy = function(x)
  return setmetatable({}, {})
end
env.loadstring = function(s, chunk)
  tickBudget()
  if type(s) == 'string' then
    if #s > 200 then
      local n = 0
      local i = 1
      while i <= #s do
        local e2 = math.min(i + 3800 - 1, #s)
        print('@SRC@' .. n .. '@' .. hexStr(string.sub(s, i, e2)))
        n += 1
        i = e2 + 1
      end
      print('@SRCLEN@' .. #s)
    end
  end
  local f, e = loadstring(s, chunk)
  if not f then
    return nil, e
  end
  setfenv(f, env)
  return function(...)
    tickBudget()
    return f(...)
  end
end
env.load = env.loadstring
env.string = strProxy
env.math = wrapLib(math, 'math')
env.os = wrapLib(os, 'os')
env.table = tblProxy
env.coroutine = coroutine
env.bit32 = wrapLib(bit32, 'bit32')
env.utf8 = utf8
env.buffer = traceBuffer
env.shared = {}
if __KEYSTR__ then
  env.__AR = {}
  env.__EX = 0
  env.__EXECC = 0
  env.__OMNI_TICK = tickBudget
  __OMNI_BRIDGE = function()
    local exl = env.__EXL
    if type(exl) == 'table' then
      for k2, v2 in next, exl do
        print('@EXL@', k2, v2)
      end
    end
    local ar2 = env.__AR
    if type(ar2) == 'table' then
      for k3, v3 in next, ar2 do
        if type(k3) == 'table' then
          print('@ARLEN@', v3, tostring(#k3))
        end
      end
    end
  end
end
setmetatable(env, {
  __index = function(t, k)
    execStarted = true
    if gvLogs < 2000 then
      gvLogs += 1
      print('@GV@' .. __reads .. '@' .. tostring(k))
    end
    if __KEYSTR__ and type(k) == 'string' and k ~= 'Path2DControlPoint' and string.sub(k, 1, 2) ~= '__' then
      rawset(t, k, tostring(k))
      return tostring(k)
    end
    local s = makeStub(tostring(k))
    if s then
      rawset(t, k, s)
    end
    return s
  end,
})

local src = __BR_OPEN__
__SOURCE__
__BR_CLOSE__
local fn, err = loadstring(src, 'target')
if not fn then
  print('@ERR@parse:' .. hexStr(tostring(err or '?'):sub(1, 400)))
  print('@END@parse-fail')
  return
end
setfenv(fn, env)
local ok, rerr = pcall(fn)
if not ok then
  local msg = tostring(rerr or '')
  if msg:find('__OMNI_BUDGET__') then
    print('@ERR@budget')
  else
    print('@ERR@runtime:' .. hexStr(msg:sub(1, 500)))
  end
end
pcall(function()
  for bi = 1, #bufList do
    local b = bufList[bi]
    local n = realBuffer.len(b)
    if n > 0 then
      print('@BDUMPN@' .. bi .. '@' .. n)
      local chunks = math.floor((n + CAP_CHUNK - 1) / CAP_CHUNK)
      if chunks > 220 then
        chunks = 220
      end
      for c = 1, chunks do
        local a = (c - 1) * CAP_CHUNK
        local e = math.min(a + CAP_CHUNK, n)
        if e > a then
          print('@BDUMP@' .. bi .. '@' .. (c - 1) .. '@' .. hexStr(realBuffer.readstring(b, a, e - a)))
        end
      end
    end
  end
end)
print('@END@done reads=' .. __reads)
`

function buildHarness(source, budgetSeconds, keyStr) {
  const br = pickBracket(String(source || ''));
  if (!br) return null;
  return ENV_LUA.replace('__BUDGET_SECONDS__', String(budgetSeconds))
    .replaceAll('__KEYSTR__', keyStr ? 'true' : 'false')
    .replace('__BR_OPEN__', br.open)
    .replace('__BR_CLOSE__', br.close)
    .replace('__SOURCE__', () => String(source || ''));
}

function parseTrace(stdout) {
  const lines = String(stdout || '').split(/\r?\n/);
  const reads = [];
  const strings = [];
  const buffers = new Map();
  const copies = [];
  const prints = [];
  const warns = [];
  const srcChunks = new Map();
  const captures = new Map();
  const gv = [];
  const libs = [];
  let srcLen = 0;
  let err = null;
  let truncated = false;
  for (let i = 0; i < lines.length; i++) {
    if (i >= MAX_TRACE_LINES) {
      truncated = true;
      break;
    }
    const line = lines[i];
    if (line.startsWith('@BR@')) {
      const p = line.split('@');
      if (p.length >= 6) reads.push({ buf: +p[2], op: p[3], off: +p[4], val: p[5] });
    } else if (line.startsWith('@BS@')) {
      const p = line.split('@');
      if (p.length >= 7) strings.push({ buf: +p[2], op: p[3], off: +p[4], len: +p[5], hex: p[6] });
    } else if (line.startsWith('@BNEW@')) {
      const p = line.split('@');
      if (p.length >= 4) buffers.set(+p[2], { size: +p[3], reads: 0 });
    } else if (line.startsWith('@BCOPY@')) {
      const p = line.split('@');
      if (p.length >= 7) copies.push({ dst: +p[2], dstOff: +p[3], src: +p[4], srcOff: +p[5], n: +p[6] });
    } else if (line.startsWith('@P@')) {
      prints.push(line.slice(3));
    } else if (line.startsWith('@W@')) {
      warns.push(line.slice(3));
    } else if (line.startsWith('@SRC@')) {
      const p = line.split('@');
      if (p.length >= 4) {
        const idx = +p[2];
        srcChunks.set(idx, (srcChunks.get(idx) || '') + p[3]);
      }
    } else if (line.startsWith('@SRCLEN@')) {
      srcLen = parseInt(line.slice(8), 10) || 0;
    } else if (line.startsWith('@SCAPN@')) {
      const p = line.split('@');
      if (p.length >= 5) {
        const id = +p[2];
        if (!captures.has(id)) captures.set(id, { len: +p[3], chunks: +p[4], parts: new Map() });
      }
    } else if (line.startsWith('@SCAP@')) {
      const p = line.split('@');
      if (p.length >= 5) {
        const id = +p[2];
        const c = captures.get(id);
        if (c) c.parts.set(+p[3], p[4]);
      }
    } else if (line.startsWith('@GV@')) {
      if (gv.length < 2000) gv.push(line.slice(4));
    } else if (line.startsWith('@LIB@')) {
      if (libs.length < 500) libs.push(line.slice(5));
    } else if (line.startsWith('@ERR@')) {
      err = line.slice(5);
    }
  }
  for (const r of reads) {
    const b = buffers.get(r.buf);
    if (b) b.reads++;
  }
  return { reads, strings, buffers, copies, prints, warns, srcChunks, srcLen, captures, gv, libs, err, truncated, totalLines: lines.length };
}

function unhex(hex) {
  const out = [];
  for (let i = 0; i < hex.length; i += 2) out.push(parseInt(hex.substr(i, 2), 16));
  return Buffer.from(out);
}

function preview(buf, max = 160) {
  const s = buf.toString('utf8');
  return s.replace(/[\x00-\x1f\x7f-\x9f]/g, (c) => '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0')).slice(0, max);
}

function readHeadTail(p, headBytes, tailBytes) {
  const st = fs.statSync(p);
  if (st.size <= headBytes + tailBytes) return fs.readFileSync(p, 'utf8');
  const fd = fs.openSync(p, 'r');
  try {
    const hb = Buffer.alloc(headBytes);
    const n1 = fs.readSync(fd, hb, 0, headBytes, 0);
    const tb = Buffer.alloc(tailBytes);
    const n2 = fs.readSync(fd, tb, 0, tailBytes, Math.max(0, st.size - tailBytes));
    return hb.slice(0, n1).toString('utf8') + '\n@OMNI_MID_TRUNCATED@\n' + tb.slice(0, n2).toString('utf8');
  } finally {
    fs.closeSync(fd);
  }
}

async function runLuau(harnessPath, timeoutMs, livePath) {
  return new Promise((resolve) => {
    const capFile = livePath || (harnessPath + '.out.log');
    let capFd = null;
    try {
      capFd = fs.openSync(capFile, 'w');
    } catch (e) {
      capFd = null;
    }
    const proc = spawn(LUAU, [harnessPath], { windowsHide: true, stdio: ['ignore', capFd !== null ? capFd : 'pipe', 'pipe'] });
    if (capFd === null) {
      proc.stdout.on('data', () => {});
    }
    let errOut = '';
    let done = false;
    const timer = setTimeout(() => proc.kill('SIGKILL'), timeoutMs);
    proc.stderr.on('data', (d) => {
      if (errOut.length < 10 * 1024 * 1024) errOut += d;
    });
    const finish = (extra) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      let out = '';
      if (capFd !== null) {
        try {
          out = readHeadTail(capFile, 200 * 1024 * 1024, 100 * 1024 * 1024);
        } catch (e) {
          out = '';
        }
        try {
          fs.closeSync(capFd);
        } catch (e) {}
      }
      resolve(Object.assign({ out, errOut }, extra));
    };
    proc.on('error', (e) => {
      finish({ killed: true, error: e.message });
    });
    proc.on('close', (code) => {
      finish({ code });
    });
  });
}

async function dump(patchedSource, opts, onProgress) {
  const src = String(patchedSource || '');
  const budgetSeconds = Math.min(14400, Math.max(10, (opts && opts.budgetSeconds) || BUDGET_SECONDS));
  const timeoutMs = (opts && opts.timeoutMs) || (budgetSeconds + 30) * 1000;
  const outDir = (opts && opts.outDir) || null;
  onProgress && onProgress({ stage: 'phosphor', note: 'building sandbox + fake Roblox env', pct: 15 });
  const ws = makeWorkspace('phos_');
  try {
    const harness = buildHarness(src, budgetSeconds, opts && opts.keyStringGlobals);
    if (!harness) return { ok: false, error: 'phosphor: no safe bracket level found for embedding' };
    const hp = writeIn(ws, 'harness.luau', harness);
    onProgress && onProgress({ stage: 'phosphor', note: `running loader VM (budget ${budgetSeconds}s)`, pct: 40 });
    const r = await runLuau(hp, timeoutMs, (opts && opts.livePath) || null);
    const t = parseTrace(r.out);
    const caps = [];
    for (const [id, c] of t.captures) {
      if (!c.parts.size) continue;
      const idxs = [...c.parts.keys()].sort((a, b) => a - b);
      let hex = '';
      for (const ix of idxs) hex += c.parts.get(ix);
      caps.push({ id, len: c.len, buf: unhex(hex) });
    }
    caps.sort((a, b) => b.len - a.len);
    onProgress && onProgress({ stage: 'phosphor', note: 'parsing trace', pct: 80 });

    const lines = [];
    lines.push('Phosphor devirtualization trace report');
    lines.push('');
    lines.push(`harness exit        : ${r.code}${r.error ? ' (' + r.error + ')' : ''}`);
    if (r.errOut) lines.push(`luau stderr         : ${r.errOut.split('\n')[0].slice(0, 200)}`);
    lines.push(`trace lines         : ${t.totalLines}${t.truncated ? ' (TRUNCATED)' : ''}`);
    lines.push(`buffers created     : ${t.buffers.size}`);
    for (const [id, b] of t.buffers) lines.push(`  buffer ${id}: ${b.size} bytes, ${b.reads} reads`);
    lines.push(`buffer copies       : ${t.copies.length}`);
    const opCounts = {};
    for (const rd of t.reads) opCounts[rd.op] = (opCounts[rd.op] || 0) + 1;
    lines.push(`numeric reads       : ${t.reads.length} — ${Object.entries(opCounts).map(([k, v]) => k + '=' + v).join(', ')}`);
    lines.push(`string reads        : ${t.strings.length}`);
    lines.push(`runtime messages    : ${t.prints.length} print(s), ${t.warns.length} warn(s)`);
    lines.push(`loadstring captures : ${t.srcChunks.size ? 'YES (' + t.srcLen + ' chars)' : 'none'}`);
    lines.push(`string captures     : ${t.captures.size}`);
    for (const c of caps.slice(0, 8)) lines.push(`  cap${c.id}: ${c.len} bytes: ${preview(c.buf.slice(0, 64))}`);
    lines.push(`missing-global lookups: ${t.gv.length}${t.gv.length ? ' -> ' + t.gv.slice(0, 25).join(', ') : ''}`);
    lines.push(`lib call samples     : ${t.libs.length}`);
    for (const l of t.libs.slice(0, 60)) lines.push('  ' + l);
    if (t.err) lines.push(`harness error       : ${t.err.slice(0, 200)}`);
    lines.push('');
    lines.push('first 60 reads:');
    for (const rd of t.reads.slice(0, 60)) lines.push(`  buf${rd.buf} ${rd.op}@${rd.off} = ${rd.val}`);
    lines.push('');
    lines.push('string reads (first 40):');
    for (const s of t.strings.slice(0, 40)) lines.push(`  buf${s.buf} ${s.op}@${s.off} len=${s.len}: ${preview(unhex(s.hex))}`);
    if (t.prints.length) {
      lines.push('');
      lines.push('runtime messages:');
      for (const p of t.prints.slice(0, 30)) lines.push('  [print] ' + preview(unhex(p)));
      for (const p of t.warns.slice(0, 30)) lines.push('  [warn] ' + preview(unhex(p)));
    }
    const report = lines.join('\n');

    const artifacts = [{ name: 'phosphor_report.txt', content: report }];
    if (outDir) {
      const fs = require('fs');
      const path2 = require('path');
      fs.mkdirSync(outDir, { recursive: true });
      const tracePath = path2.join(outDir, 'phosphor_trace.txt');
      fs.writeFileSync(tracePath, r.out.slice(0, 256 * 1024 * 1024));
      artifacts.push({ name: 'phosphor_trace.txt', path: tracePath });
      if (t.srcChunks.size) {
        let captured = '';
        const idxs = [...t.srcChunks.keys()].sort((a, b) => a - b);
        for (const ix of idxs) captured += unhex(t.srcChunks.get(ix)).toString('utf8');
        if (captured.length > 40) {
          const capPath = path2.join(outDir, 'captured_source.lua');
          fs.writeFileSync(capPath, captured);
          artifacts.push({ name: 'captured_source.lua', path: capPath });
        }
      }
      for (const c of caps) {
        if (c.buf.length >= 256) {
          const cp = path2.join(outDir, 'phosphor_cap_' + c.id + '_len' + c.len + '.bin');
          fs.writeFileSync(cp, c.buf);
          artifacts.push({ name: 'phosphor_cap_' + c.id, path: cp });
        }
      }
    }

    const reads = t.reads.length;
    return {
      ok: reads > 0 || t.strings.length > 0,
      partial: true,
      output: report,
      log: lines,
      stats: { reads, strings: t.strings.length, buffers: t.buffers.size, copies: t.copies.length, err: t.err },
      artifacts,
    };
  } finally {
    cleanup(ws);
  }
}

async function run(source, opts, onProgress) {
  const decoded = String(source || '');
  const patched = stripKeySystem(decoded);
  onProgress && onProgress({ stage: 'phosphor', note: 'key system stripped (' + (decoded.length - patched.length) + ' chars removed)', pct: 10 });
  const res = await dump(patched, opts, onProgress);
  if (res && res.artifacts) {
    res.artifacts.push({ name: 'source_nokey.lua', content: patched });
  }
  return res;
}

module.exports = { run, dump, stripKeySystem, buildHarness, parseTrace, unhex, label: 'Phosphor VM devirtualizer', id: 'phosphor' };
