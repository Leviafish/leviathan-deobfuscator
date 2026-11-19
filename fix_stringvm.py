with open('core/obfuscate/stringvm.js', 'r') as f:
    content = f.read()

old = '''lines.push(
    `do local k=${T}[2] local V=${T}[3] local M=${T}[4] local A=${T}[5] local R=${T}[6] local K1=${opKey} local K2=${opKey2} for j=1,#${P} do local b=${P}[j] local p if V==K1 then p=bit32.bxor(b,k) k=bit32.band(k*M+b+A,255) elif V==K2 then p=bit32.band(b-k,255) k=bit32.band(k*M+p+A,255) else p=bit32.band(bit32.bxor(b,k)+R,255) k=bit32.band(k+b,255) end ${Q}[j]=p end end`
);'''

new = '''lines.push(
    `do local k=${T}[2] local V=${T}[3] local M=${T}[4] local A=${T}[5] local R=${T}[6] local K1=${opKey} local K2=${opKey2} local K3=${opKey3} local K4=${opKey4} local K5=${opKey5} local K6=${opKey6} local K7=${opKey7} local K8=${opKey8} for j=1,#${P} do local b=${P}[j] local p if V==K1 then p=bit32.bxor(b,k) k=bit32.band(k*M+b+A,255) elif V==K2 then p=bit32.band(b-k,255) k=bit32.band(k*M+p+A,255) elif V==K3 then p=bit32.band(bit32.bxor(b,k)+R,255) k=bit32.band(k+b,255) elif V==K4 then p=bit32.band(b+k,255) k=bit32.band(k*M+p+A,255) elif V==K5 then p=bit32.band(bit32.bxor(b,k)+R,255) k=bit32.band(k*M+p+A,255) elif V==K6 then p=bit32.band(bit32.bxor(b,k)+R,255) k=bit32.band(k+b,255) elif V==K7 then p=bit32.band(bit32.bxor(b,k)+R,255) k=bit32.band(k+b,255) else p=bit32.band(bit32.bxor(b,k)+R,255) k=bit32.band(k+b,255) end ${Q}[j]=p end end`
);'''

if old in content:
    content = content.replace(old, new)
    with open('core/obfuscate/stringvm.js', 'w') as f:
        f.write(content)
    print('Replaced successfully')
else:
    print('Not found')
    # Show context
    idx = content.find('for j=1,#')
    if idx >= 0:
        print('Found near:', content[idx:idx+200])