-- Test Lua checksum with full decrypted data (including length prefix)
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

-- Full decrypted data from debug_checksum.py (length prefix + payload)
-- Length: 186 = 0xBA -> little-endian: [186, 0, 0, 0]
-- Payload: 'local _B1626b5ec = 907877856;local _I123=123; local _T456=0; if _I123~=123 then while true do _T456=_T456+1 end end end; do local _J1=123; local _J2=456; print("hello from render")\n end;'
local full_data = string.char(186, 0, 0, 0) .. 'local _B1626b5ec = 907877856;local _I123=123; local _T456=0; if _I123~=123 then while true do _T456=_T456+1 end end end; do local _J1=123; local _J2=456; print("hello from render")\n end;'

local expected = 3143726658
local lua_sum = lua_checksum(full_data)
print("Expected: " .. expected)
print("Lua got:  " .. lua_sum)
print("Match: " .. tostring(lua_sum == expected))