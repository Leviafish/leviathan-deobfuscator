import leviathan
from leviathan import build_program_blob, emit_program_loader, RNG, build_prologue

src = 'print("hello from render")\n'
rng = RNG(0)

# Simulate strong preset pipeline
prot = build_prologue(rng, {'anti_tamper': True}, {})
prot_code = prot['code']
print(f'prot_code: {prot_code}')

# Simulate transform pipeline (simplified)
code = src
# For strong preset, there would be more transforms, but let's keep it simple
program_text = prot_code + code
print(f'Program text: {repr(program_text)}')

blob = build_program_blob(program_text, RNG(0))
print(f'Blob meta: {blob["meta"]}')
print(f'Plain checksum: {blob["plain_checksum"]}')

loader = emit_program_loader(blob, RNG(0), {
    'secret_name': '_SECRET',
    'secret_value': 0,
    'anti_hook': True,
    'anti_debug': True,
    'strict_hooks': True,
})

# Find the checksum check in the generated code
code = loader['code']
for line in code.split('\n'):
    if 'sum ~=' in line and 'error' in line:
        print(f'Checksum check: {line.strip()}')
    if '_CHK=' in line:
        print(f'Integrity check: {line.strip()}')