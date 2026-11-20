import re, subprocess, sys

path = sys.argv[1] if len(sys.argv) > 1 else 'fuzz_out_js/balanced_1.lua'
src = open(path, encoding='utf-8').read()

# Number every error("<secret>"...) trap occurrence uniquely
counter = [0]
def repl(m):
    counter[0] += 1
    return f'error("TRAP{counter[0]:03d}", 0)'
tagged = re.sub(r'error\("_[A-Za-z0-9]+",\s*0\)', repl, src)
# also error("<secret>", 1) and bare error("secret")
counter2 = counter[0]
def repl2(m):
    counter2_ = counter2 + 1
    return f'error("TRAP{counter2_:03d}", 1)'
tagged = re.sub(r'error\("_[A-Za-z0-9]+",\s*1\)', lambda m: f'error("TRAP{counter[0]+1:03d}", 1)', tagged)

open('trap_tagged.lua', 'w', encoding='utf-8').write(tagged)
r = subprocess.run(['vendor/luraph/bin/luau.exe', 'trap_tagged.lua'],
                   capture_output=True, text=True, timeout=30)
print('rc:', r.returncode)
print('stdout:', r.stdout[:300])
print('stderr:', r.stderr[:300])
# Which trap fired?
m = re.search(r'TRAP(\d+)', r.stderr + r.stdout)
if m:
    n = int(m.group(1))
    # find the source line containing TRAP<n>
    for i, line in enumerate(tagged.splitlines(), 1):
        if f'TRAP{n:03d}' in line:
            print(f'TRAP {n:03d} at line {i}:')
            print(line[:400])
            break
else:
    print('no trap fired' if r.returncode == 0 else 'other error')
