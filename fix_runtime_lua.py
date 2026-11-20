with open('core/obfuscate/vm/runtime.js', 'r') as f:
    content = f.read()

# Find the RUNTIME_LUA template string
start = content.find('const RUNTIME_LUA = `')
if start == -1:
    print("RUNTIME_LUA not found")
    exit(1)

# Find the end of the template (the closing backtick before `;`)
end = content.find('`;\n\nmodule.exports', start)
if end == -1:
    print("End of template not found")
    exit(1)

template = content[start:end+2]
print(f"Template length: {len(template)}")

# Fix all multi-statement lines in the template
# Pattern: multiple assignments/declarations on one line without semicolons

replacements = [
    # b64decode function
    ('local a = lut[C_BYTE(t,i)] local b = lut[C_BYTE(t,i+1)] local c = lut[C_BYTE(t,i+2)] local d = lut[C_BYTE(t,i+3)]',
     'local a = lut[C_BYTE(t,i)]; local b = lut[C_BYTE(t,i+1)]; local c = lut[C_BYTE(t,i+2)]; local d = lut[C_BYTE(t,i+3)]'),
    ('o[n+1] = C_FLOOR(v/65536)%256 o[n+2] = C_FLOOR(v/256)%256 o[n+3] = v%256',
     'o[n+1] = C_FLOOR(v/65536)%256; o[n+2] = C_FLOOR(v/256)%256; o[n+3] = v%256'),
    ('n = n + 3 i = i + 4',
     'n = n + 3; i = i + 4'),
    ('local a = lut[C_BYTE(t,i)] local b = lut[C_BYTE(t,i+1)] local c = lut[C_BYTE(t,i+2)]',
     'local a = lut[C_BYTE(t,i)]; local b = lut[C_BYTE(t,i+1)]; local c = lut[C_BYTE(t,i+2)]'),
    ('o[n+1] = C_FLOOR(v/1024)%256 o[n+2] = C_FLOOR(v/4)%256 n = n + 2',
     'o[n+1] = C_FLOOR(v/1024)%256; o[n+2] = C_FLOOR(v/4)%256; n = n + 2'),
    ('local a = lut[C_BYTE(t,i)] local b = lut[C_BYTE(t,i+1)]',
     'local a = lut[C_BYTE(t,i)]; local b = lut[C_BYTE(t,i+1)]'),
    ('o[n+1] = C_FLOOR(v/16)%256 n = n + 1',
     'o[n+1] = C_FLOOR(v/16)%256; n = n + 1'),
    # decryptimg function
    ('if eff == 0 then p = C_BXOR(b, k) k = C_BAND(k*mult + b + add, 255)',
     'if eff == 0 then p = C_BXOR(b, k); k = C_BAND(k*mult + b + add, 255)'),
    ('elseif eff == 1 then p = C_BAND(b - k, 255) k = C_BAND(k*mult + p + add, 255)',
     'elseif eff == 1 then p = C_BAND(b - k, 255); k = C_BAND(k*mult + p + add, 255)'),
    ('else p = C_BAND(C_BXOR(b, k) + rot, 255) k = C_BAND(k + b, 255) end',
     'else p = C_BAND(C_BXOR(b, k) + rot, 255); k = C_BAND(k + b, 255) end'),
    # tryenv
    ('local function tryenv(f) local ok, e = C_PCALL(f) if ok and C_TYPE(e) == "table" then return e end return nil end',
     'local function tryenv(f) local ok, e = C_PCALL(f); if ok and C_TYPE(e) == "table" then return e end; return nil end'),
]

for old, new in replacements:
    if old in template:
        template = template.replace(old, new)
        print(f"Fixed: {old[:50]}...")
    else:
        print(f"NOT FOUND: {old[:50]}...")

# Now also need to fix the dispatch loop area
# Find the dispatch loop in the template
dispatch_start = template.find('while true do')
if dispatch_start != -1:
    dispatch_end = template.find('end\nend\n  end\n  end\n`;', dispatch_start)
    if dispatch_end == -1:
        dispatch_end = template.find('return function()', dispatch_start)
    dispatch_section = template[dispatch_start:dispatch_end]
    
    # Fix all the op == handlers that have multiple statements
    dispatch_replacements = [
        ('if op == 0 then\n      -- NOP',
         'if op == 0 then\n      -- NOP'),
    ]
    
    # Fix common patterns in dispatch
    import re
    
    # Pattern: elseif op == N then ... ... (multiple statements without semicolons)
    def fix_dispatch_lines(match):
        line = match.group(0)
        # Skip if already has semicolons
        if ';' in line:
            return line
        # Split by spaces and look for multiple statements
        # Common pattern: "stack[sp-1] = C_BAND(stack[sp-1], stack[sp]); sp = sp - 1"
        # Already has semicolon, good
        # Pattern without: "local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = a & b; sp = sp - 1"
        return line
    
    # Let me do a more targeted fix for the dispatch loop
    # Lines like: "local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = a & b; sp = sp - 1"
    # Are already correct. But some might be missing semicolons.
    
    # Check for patterns without semicolons between statements
    lines = dispatch_section.split('\n')
    fixed_lines = []
    for line in lines:
        # Skip comments and simple lines
        stripped = line.strip()
        if not stripped or stripped.startswith('--') or stripped.startswith('elseif') or stripped.startswith('if ') or stripped.startswith('end') or stripped.startswith('else') or stripped.startswith('local op'):
            fixed_lines.append(line)
            continue
        # Check if line has multiple statements without semicolons
        # Heuristic: if it has ' = ' more than once and no ';'
        if line.count(' = ') > 1 and ';' not in line and not stripped.startswith('local '):
            # This might need fixing but be careful
            pass
        fixed_lines.append(line)
    
    # For now, let's just do targeted fixes for known problematic patterns in dispatch
    dispatch_fixes = [
        ('stack[sp-1] = C_BAND(stack[sp-1], stack[sp]); sp = sp - 1', 'stack[sp-1] = C_BAND(stack[sp-1], stack[sp]); sp = sp - 1'),
        ('stack[sp-1] = C_BOR(stack[sp-1], stack[sp]); sp = sp - 1', 'stack[sp-1] = C_BOR(stack[sp-1], stack[sp]); sp = sp - 1'),
        ('stack[sp-1] = C_BXOR(stack[sp-1], stack[sp]); sp = sp - 1', 'stack[sp-1] = C_BXOR(stack[sp-1], stack[sp]); sp = sp - 1'),
        ('stack[sp] = C_BNOT(stack[sp])', 'stack[sp] = C_BNOT(stack[sp])'),
        ('stack[sp-1] = C_LSHIFT(stack[sp-1], stack[sp]); sp = sp - 1', 'stack[sp-1] = C_LSHIFT(stack[sp-1], stack[sp]); sp = sp - 1'),
        ('stack[sp-1] = C_RSHIFT(stack[sp-1], stack[sp]); sp = sp - 1', 'stack[sp-1] = C_RSHIFT(stack[sp-1], stack[sp]); sp = sp - 1'),
        ('stack[sp] = C_ARSHIFT(stack[sp])', 'stack[sp] = C_ARSHIFT(stack[sp])'),
        ('stack[sp] = C_LROT(stack[sp], stack[sp-1]); sp = sp - 1', 'stack[sp] = C_LROT(stack[sp], stack[sp-1]); sp = sp - 1'),
        ('stack[sp] = C_RROT(stack[sp], stack[sp-1]); sp = sp - 1', 'stack[sp] = C_RROT(stack[sp], stack[sp-1]); sp = sp - 1'),
        ('local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = a & b; sp = sp - 1', 'local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = a & b; sp = sp - 1'),
        ('local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = a | b; sp = sp - 1', 'local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = a | b; sp = sp - 1'),
        ('local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = a ~ b; sp = sp - 1', 'local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = a ~ b; sp = sp - 1'),
        ('stack[sp] = ~stack[sp]', 'stack[sp] = ~stack[sp]'),
        ('local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = a << b; sp = sp - 1', 'local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = a << b; sp = sp - 1'),
        ('local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = a >> b; sp = sp - 1', 'local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = a >> b; sp = sp - 1'),
        ('local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = bit32.arshift(a, b); sp = sp - 1', 'local a = stack[sp-1]; local b = stack[sp]; stack[sp-1] = bit32.arshift(a, b); sp = sp - 1'),
    ]
    
    # These already have semicolons, good
    
    # Let me check for lines that DON'T have semicolons but should
    for line in lines:
        stripped = line.strip()
        if stripped and not stripped.startswith('--') and ';' not in stripped and ' = ' in stripped:
            # Count assignments
            eq_count = stripped.count(' = ')
            if eq_count > 1:
                print(f"Potential issue: {stripped[:80]}")
            # Also check for multiple local declarations
            if stripped.startswith('local ') and stripped.count('local ') > 1:
                print(f"Multiple locals: {stripped[:80]}")

# Rebuild content
new_content = content[:start] + template + content[end+2:]
with open('core/obfuscate/vm/runtime.js', 'w') as f:
    f.write(new_content)

print("Done")