import subprocess, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import leviathan

LUAU = os.path.join('vendor', 'luraph', 'bin', 'luau.exe')
SCRIPT = 'print("hi")'

ok, out, stats = leviathan.obfuscate(SCRIPT, {'preset': 'maximum', 'seed': 1})
print('obf ok:', ok, 'len:', len(out))
with open('fuzz_t1.lua', 'w', encoding='utf-8') as f:
    f.write(out)
r = subprocess.run([LUAU, 'fuzz_t1.lua'], capture_output=True, text=True, timeout=30)
print('rc:', r.returncode)
print('stdout:', repr(r.stdout[:200]))
print('stderr:', repr(r.stderr[:500]))
