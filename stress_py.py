#!/usr/bin/env python3
"""Stress the Python pipeline with a real-script corpus across presets x seeds.
Baseline: run the raw corpus with luau, capture expected stdout.
Then obfuscate and diff outputs."""
import subprocess, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import leviathan

LUAU = os.path.join('vendor', 'luraph', 'bin', 'luau.exe')
CORPUS = 'stress_corpus.lua'
TMP = 'stress_out_py'
os.makedirs(TMP, exist_ok=True)

source = open(CORPUS, encoding='utf-8').read()

# baseline
r0 = subprocess.run([LUAU, CORPUS], capture_output=True, text=True, timeout=30)
if r0.returncode != 0:
    print('BASELINE FAIL:', r0.stderr[:400]); sys.exit(1)
expected = r0.stdout
print('BASELINE OK:')
print(expected)

presets = ['fast', 'balanced', 'strong', 'extreme', 'maximum']
seeds = [1, 7, 42, 99, 123, 777, 2024, 31337]
fails, total = [], 0

for preset in presets:
    for seed in seeds:
        total += 1
        ok, out, stats = leviathan.obfuscate(source, {'preset': preset, 'seed': seed})
        if not ok:
            fails.append((preset, seed, 'OBFAIL', str(out)[:150])); continue
        path = os.path.join(TMP, f'{preset}_{seed}.lua')
        with open(path, 'w', encoding='utf-8') as f:
            f.write(out)
        try:
            r = subprocess.run([LUAU, path], capture_output=True, text=True, timeout=60)
            if r.returncode != 0:
                msg = (r.stderr or '').strip().splitlines()[0] if r.stderr else 'no stderr'
                fails.append((preset, seed, 'LUAU', msg[:160])); continue
            if r.stdout != expected:
                fails.append((preset, seed, 'DIFF', f'got {r.stdout[:80]!r} want {expected[:80]!r}'))
        except subprocess.TimeoutExpired:
            fails.append((preset, seed, 'TIMEOUT', ''))

print(f'STRESS PY TOTAL: {total}  FAIL: {len(fails)}')
for f in fails[:25]:
    print('FAIL:', f)
sys.exit(1 if fails else 0)
