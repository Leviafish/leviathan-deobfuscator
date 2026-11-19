import leviathan
from leviathan import build_program_blob, RNG, checksum_bytes

# Test with a larger payload (simulating strong+ preset)
src = 'print("hello from render")\n'
rng = RNG(0)
prot_code = 'local _B1626b5ec = 907877856;'
# Add some wrapper code to simulate higher preset
wrapper_code = 'local _I123=123; local _T456=0; if _I123~=123 then while true do _T456=_T456+1 end end end; do local _J1=123; local _J2=456; '
program_text = prot_code + wrapper_code + src + ' end;'
print(f'Program text length: {len(program_text)}')
print(f'Program text: {repr(program_text)}')

blob = build_program_blob(program_text, RNG(0))
print(f'Blob meta: {blob["meta"]}')
print(f'Plain checksum: {blob["plain_checksum"]}')
print(f'Enc length: {blob["enc_length"]}')

# Decrypt manually
from leviathan import decrypt_bytes, decode_b64
enc = decode_b64(blob['b64'], blob['alphabet'])
dec = decrypt_bytes(enc, blob['meta']['secret'], blob['meta']['variant'], blob['meta']['mult'], blob['meta']['add'], blob['meta']['rot'])
length = int.from_bytes(dec[:4], 'little')
plain = dec[4:4+length]
print(f'Decrypted length: {len(plain)}')
print(f'Expected length: {length}')
print(f'Decrypted plaintext: {repr(plain.decode("utf-8"))}')

# Compute checksum in Python
py_checksum = checksum_bytes(dec)
print(f'Python checksum of decrypted: {py_checksum}')
print(f'Blob plain_checksum: {blob["plain_checksum"]}')
print(f'Match: {py_checksum == blob["plain_checksum"]}')

# Now simulate Lua checksum computation
def lua_checksum(data):
    sum_val = 0
    for b in data:
        sum_val = (sum_val + b * 65599) & 0xFFFFFFFF
        sum_val ^= (sum_val >> 13)
        sum_val = (sum_val * 31 + 1) & 0xFFFFFFFF
    return sum_val

lua_checksum_val = lua_checksum(dec)
print(f'Lua-style checksum: {lua_checksum_val}')
print(f'Match blob: {lua_checksum_val == blob["plain_checksum"]}')