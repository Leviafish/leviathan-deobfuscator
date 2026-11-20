from leviathan import obfuscate

code = 'print("hello")'
ok, result, stats = obfuscate(code, {'preset': 'maximum', 'seed': 123})
print('OK:', ok)
print('Stats:', stats)
print('=== GENERATED OUTPUT ===')
print(result[:3000])
print('...')
print('=== LENGTH:', len(result), '===')

# Write to file for inspection
with open('test_output.lua', 'w') as f:
    f.write(result)
print('Written to test_output.lua')