-- Test Lua checksum for the simple case
local function lua_checksum(data)
    local sum = 0
    for i = 1, #data do
        local b = data:byte(i)
        sum = bit32.band(sum + b * 65599, 4294967295)
        sum = bit32.bxor(sum, bit32.rshift(sum, 13))
        sum = bit32.band(sum * 31 + 1, 4294967295)
    end
    return sum
end

-- Program text: 57 bytes
-- Length prefix: 57 = 0x39 -> [57, 0, 0, 0]
local prog_text = 'local _B30ffaa43 = 2177120720;print("hello from render")\n'
local full_data = string.char(57, 0, 0, 0) .. prog_text

local expected = 106590973
local lua_sum = lua_checksum(full_data)
print("Expected: " .. expected)
print("Lua got:  " .. lua_sum)
print("Match: " .. tostring(lua_sum == expected))
print("Data length: " .. #full_data)