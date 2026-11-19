import leviathan
src = 'print("hello from render")\n'
ok, output, stats = leviathan.obfuscate(src, {'preset': 'maximum', 'seed': 123})
print(f'OK: {ok}')
print(f'Stats: {stats.preset}, {stats.output_bytes} bytes, VM: {stats.vm}')