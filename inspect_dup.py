import re
src = open('fuzz_out_js/balanced_1.lua', encoding='utf-8').read()
lines = src.splitlines()
print('total lines:', len(lines))
print('sum-checks:', src.count('local sum = 0'))
print('b64 blobs:', len(re.findall(r'local _[A-Za-z0-9]+="[A-Za-z0-9+/=]{20,}"', src)))
print('decoder funcs:', len(re.findall(r'local function _[A-Za-z0-9]+\(i\)', src)))
print('loadstring refs:', src.count('loadstring'))
for i, l in enumerate(lines, 1):
    if 'loadstring' in l or 'local sum' in l:
        print(i, l[:110])
