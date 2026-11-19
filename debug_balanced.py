import leviathan

src = 'print("hello")\n'
result = leviathan.obfuscate(src, {'preset': 'balanced', 'seed': 789, 'anti_hook': True, 'anti_debug': True, 'anti_tamper': True, 'strict_hooks': True, 'vm_harden': True, 'vm_force_fallback_env': True})

print(f'OK: {result[0]}')
if result[0]:
    code = result[1]
    print(f'Code length: {len(code)}')
    print(f'VM: {result[2].vm}')
    print(f'VM Level: {result[2].vm_level}')
    # Check if code contains VM loader
    if 'local _SECRET' in code or 'local _B' in code and '= "' in code[:200]:
        print('Contains VM loader')
    else:
        print('Transform pipeline (no VM)')
else:
    print(f'Error: {result[1]}')