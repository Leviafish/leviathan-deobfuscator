-- Debug the checksum step by step
local function step_checksum(sum, b)
    sum = bit32.band(sum + b * 65599, 4294967295)
    print("After add: " .. sum)
    local rshift = bit32.rshift(sum, 13)
    print("Rshift: " .. rshift)
    sum = bit32.bxor(sum, rshift)
    print("After xor: " .. sum)
    sum = bit32.band(sum * 31 + 1, 4294967295)
    print("After mul: " .. sum)
    return sum
end

local sum = 0
local test_bytes = {108, 111, 99, 97, 108, 32, 95, 66, 49, 54, 50, 54, 98, 53, 101, 99, 32, 61, 32, 57, 48, 55, 56, 55, 55, 56, 53, 54, 59, 108, 111, 99, 97, 108, 32, 115, 61, 34, 104, 101, 108, 108, 111, 32, 102, 114, 111, 109, 32, 114, 101, 110, 100, 101, 114, 34, 41, 10}

for i, b in ipairs(test_bytes) do
    print("--- Byte " .. i .. ": " .. b)
    sum = step_checksum(sum, b)
end

print("Final sum: " .. sum)
print("Expected: 3143726658")