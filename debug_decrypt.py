import leviathan
from leviathan import build_program_blob, RNG, decrypt_bytes, decode_b64

src = 'print("hello from render")\n'
rng = RNG(0)
prot_code = 'local _B1626b5ec = 907877856;'
program_text = prot_code + src
print(f'Program text: {repr(program_text)}')

blob = build_program_blob(program_text, RNG(0))
print(f'Blob meta: {blob["meta"]}')
print(f'Blob enc length: {blob["enc_length"]}')
print(f'Alphabet: {blob["alphabet"]}')
print(f'B64: {blob["b64"][:50]}...')

# Decrypt manually
enc = leviathan.decode_b64(blob['b64'], blob['alphabet'])
dec = leviathan.decrypt_bytes(enc, blob['meta']['secret'], blob['meta']['variant'], blob['meta']['mult'], blob['meta']['add'], blob['meta']['rot'])
length = int.from_bytes(dec[:4], 'little')
plain = dec[4:4+length]
print(f'Decrypted: {repr(plain.decode("utf-8"))}')
print(f'Plain length: {len(plain)}')
print(f'Expected length: {length}')