# Mimic Lua bit32 operations exactly in Python
def lua_rshift(x, n):
    # Lua bit32.rshift treats input as unsigned 32-bit
    x = x & 0xFFFFFFFF
    return (x >> n) & 0xFFFFFFFF

def lua_band(x, mask):
    return x & mask

def lua_bxor(x, y):
    return (x ^ y) & 0xFFFFFFFF

def step_checksum_lua(sum_val, b):
    sum_val = (sum_val + b * 65599) & 0xFFFFFFFF
    rshift = (sum_val >> 13) & 0xFFFFFFFF  # Python >> on positive is logical
    sum_val = (sum_val ^ rshift) & 0xFFFFFFFF
    sum_val = (sum_val * 31 + 1) & 0xFFFFFFFF
    return sum_val

def step_checksum_lua_bit32(sum_val, b):
    sum_val = (sum_val + b * 65599) & 0xFFFFFFFF
    rshift = (sum_val >> 13) & 0xFFFFFFFF
    sum_val = (sum_val ^ rshift) & 0xFFFFFFFF
    sum_val = (sum_val * 31 + 1) & 0xFFFFFFFF
    return sum_val

test_bytes = [108, 111, 99, 97, 108, 32, 95, 66, 49, 54, 50, 54, 98, 53, 101, 99, 32, 61, 32, 57, 48, 55, 56, 55, 55, 56, 53, 54, 59, 108, 111, 99, 97, 108, 32, 115, 61, 34, 104, 101, 108, 108, 111, 32, 102, 114, 111, 109, 32, 114, 101, 110, 100, 101, 114, 34, 41, 10]

sum_val = 0
for i, b in enumerate(test_bytes):
    sum_val = step_checksum_lua(sum_val, b)
    if i < 10:
        print(f"Byte {i+1}: {b} -> sum={sum_val}")

print(f"Final: {sum_val}")
print(f"Expected: 3143726658")
print(f"Match: {sum_val == 3143726658}")