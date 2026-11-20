#!/usr/bin/env python3
"""Fuzz the obfuscator: obfuscate print("hi") across presets x seeds,
parse-check and execute every output with the vendored luau binary.
Reports exact file:line:col for any syntax failure."""
import subprocess, sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import leviathan

LUAU = os.path.join('vendor', 'luraph', 'bin', 'luau.exe')
TMP = 'fuzz_out'
os.makedirs(TMP, exist_ok=True)

SCRIPT = 'print("hi")'
presets = ['fast', 'balanced', 'strong', 'extreme', 'maximum']
seeds = list(range(1, 41))

fails = []
total = 0
for preset in presets:
    for seed in seeds:
        total += 1
        ok, out, stats = leviathan.obfuscate(SCRIPT, {'preset': preset, 'seed': seed})
        if not ok:
            fails.append((preset, seed, 'OBFAIL', out[:200]))
            continue
        path = os.path.join(TMP, f'{preset}_{seed}.lua')
        with open(path, 'w', encoding='utf-8') as f:
            f.write(out)
        # Execute with luau (parses + runs). print("hi") should print hi.
        try:
            r = subprocess.run([LUAU, path], capture_output=True, text=True, timeout=30)
            if r.returncode != 0:
                err = (r.stderr or r.stdout or '').strip()
                first = err.splitlines()[0] if err else 'no stderr'
                fails.append((preset, seed, 'LUAU', first))
            elif 'hi' not in (r.stdout or ''):
                fails.append((preset, seed, 'NOOUT', repr((r.stdout or '')[:80])))
        except subprocess.TimeoutExpired:
            fails.append((preset, seed, 'TIMEOUT', 'hang'))

print(f'TOTAL: {total}  FAIL: {len(fails)}')
for f in fails[:40]:
    print('FAIL:', f)
if fails:
    # dump first failing output for inspection
    preset, seed, kind, msg = fails[0]
    print('=== first fail detail:', preset, seed, kind, msg)
