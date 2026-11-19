import leviathan
from leviathan import build_program_blob, emit_program_loader, RNG, build_prologue

src = 'print("hello from render")\n'
rng = RNG(0)

prot = build_prologue(rng, {'anti_tamper': True}, {})
prot_code = prot['code']
program_text = prot_code + src

blob = build_program_blob(program_text, RNG(0))

loader = emit_program_loader(blob, RNG(0), {
    'secret_name': '_SECRET',
    'secret_value': 0,
    'anti_hook': True,
    'anti_debug': True,
    'strict_hooks': True,
})

# Print the loader code to inspect
print("=== LOADER CODE ===")
print(loader['code'])