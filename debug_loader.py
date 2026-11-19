import leviathan
from leviathan import build_program_blob, emit_program_loader, RNG

src = 'print("hello from render")\n'
rng = RNG(0)
prot_code = 'local _B1626b5ec = 907877856;'
program_text = prot_code + src

blob = build_program_blob(program_text, RNG(0))
print(f'Blob meta: {blob["meta"]}')

loader = emit_program_loader(blob, RNG(0), {
    'secret_name': '_SECRET',
    'secret_value': 0,
    'anti_hook': True,
    'anti_debug': True,
    'strict_hooks': True,
})

print("=== LOADER CODE ===")
print(loader['code'])