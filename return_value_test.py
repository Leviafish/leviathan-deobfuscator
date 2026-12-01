#!/usr/bin/env python3
"""Detailed test for return value handling issues in the String VM."""

import sys
import os
import subprocess
import tempfile
from pathlib import Path

# Add the current directory to Python path
sys.path.append('.')

import leviathan

def run_luau(source, timeout=20):
    """Run Luau on the given source code."""
    fd, path = tempfile.mkstemp(suffix=".lua")
    os.close(fd)
    try:
        Path(path).write_text(source, encoding="utf-8")
        proc = subprocess.run(
            [r"D:\leviathan-deobfuscator\vendor\luraph\bin\luau.exe", path],
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        return proc.returncode, proc.stdout, proc.stderr
    finally:
        os.unlink(path)

def test_return_value_handling():
    """Test return value handling in detail."""
    
    # Test cases that specifically check return value handling
    test_cases = [
        {
            'name': 'simple_return',
            'code': 'return 42',
            'probe': '''
local f, err = loadstring([==[
return 42
]==])
if not f then error(err, 0) end
local r = table.pack(f())
local out = {tostring(r.n)}
for i = 1, r.n do
    local v = r[i]
    out[#out + 1] = type(v) .. ':' .. tostring(v)
end
print('__returns__' .. table.concat(out, '|'))
'''
        },
        {
            'name': 'multiple_return_values',
            'code': 'return 10, 20, nil, 40',
            'probe': '''
local f, err = loadstring([==[
return 10, 20, nil, 40
]==])
if not f then error(err, 0) end
local r = table.pack(f())
local out = {tostring(r.n)}
for i = 1, r.n do
    local v = r[i]
    out[#out + 1] = type(v) .. ':' .. tostring(v)
end
print('__returns__' .. table.concat(out, '|'))
'''
        },
        {
            'name': 'function_call_return',
            'code': '''
local function get_values()
    return 10, 20, nil, 40
end
return get_values()
''',
            'probe': '''
local f, err = loadstring([==[
local function get_values()
    return 10, 20, nil, 40
end
return get_values()
]==])
if not f then error(err, 0) end
local r = table.pack(f())
local out = {tostring(r.n)}
for i = 1, r.n do
    local v = r[i]
    out[#out + 1] = type(v) .. ':' .. tostring(v)
end
print('__returns__' .. table.concat(out, '|'))
'''
        },
        {
            'name': 'no_return',
            'code': 'print("hello")',
            'probe': '''
local f, err = loadstring([==[
print("hello")
]==])
if not f then error(err, 0) end
local r = table.pack(f())
local out = {tostring(r.n)}
for i = 1, r.n do
    local v = r[i]
    out[#out + 1] = type(v) .. ':' .. tostring(v)
end
print('__returns__' .. table.concat(out, '|'))
'''
        }
    ]
    
    print("=== Detailed Return Value Testing ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        
        # Test original code
        orig_ret, orig_out, orig_err = run_luau(test['probe'])
        if orig_ret != 0:
            print(f"❌ Original probe failed: {orig_err}")
            continue
        
        print(f"✅ Original probe result: {repr(orig_out)}")
        
        # Test obfuscated code
        ok, obf_code, stats = leviathan.obfuscate(test['code'], {
            'preset': 'maximum',
            'seed': 42,
            'anti_hook': True,
            'anti_debug': True,
            'anti_tamper': True
        })
        
        if not ok:
            print(f"❌ Obfuscation failed: {obf_code}")
            continue
            
        obf_ret, obf_out, obf_err = run_luau(test['probe'].replace(test['code'], obf_code))
        
        if obf_ret != 0:
            print(f"❌ Obfuscated probe failed:")
            print(f"Error: {obf_err}")
        else:
            print(f"✅ Obfuscated probe result: {repr(obf_out)}")
            
            # Compare results
            if orig_out == obf_out:
                print(f"✅ Results match")
            else:
                print(f"❌ Results differ:")
                print(f"Original: {repr(orig_out)}")
                print(f"Obfuscated: {repr(obf_out)}")

def test_vm_loader_function():
    """Test the VM loader function specifically."""
    
    # Create a simple test case
    test_code = 'print("hello world")'
    
    print("\n=== Testing VM Loader Function ===")
    
    # Obfuscate the code
    ok, obf_code, stats = leviathan.obfuscate(test_code, {
        'preset': 'maximum',
        'seed': 42,
        'anti_hook': True,
        'anti_debug': True,
        'anti_tamper': True
    })
    
    if not ok:
        print(f"❌ Obfuscation failed: {obf_code}")
        return
        
    print(f"✅ Obfuscation successful (VM: {stats.vm})")
    print(f"Code length: {len(obf_code)}")
    
    # Show the first few lines of the obfuscated code
    lines = obf_code.split('\n')
    print(f"First 10 lines:")
    for i, line in enumerate(lines[:10]):
        print(f"  {i+1:2}: {line}")
    
    # Test execution
    obf_ret, obf_out, obf_err = run_luau(obf_code)
    
    if obf_ret != 0:
        print(f"❌ Execution failed:")
        print(f"Error: {obf_err}")
        
        # Show error context
        if "syntax error" in obf_err.lower():
            print("Error context:")
            lines = obf_code.split('\n')
            for i, line in enumerate(lines):
                if "Expected identifier" in line or "syntax error" in line.lower():
                    start = max(0, i-3)
                    end = min(len(lines), i+4)
                    for j in range(start, end):
                        marker = ">>> " if j == i else "    "
                        print(f"{marker}{j+1:3}: {lines[j]}")
    else:
        print(f"✅ Execution successful: {repr(obf_out)}")

def test_vm_argument_handling():
    """Test VM argument handling and function call semantics."""
    
    test_cases = [
        {
            'name': 'function_with_arguments',
            'code': '''
local function add(a, b)
    return a + b
end
return add(10, 20)
''',
            'expected': '__returns__1|number:30\n'
        },
        {
            'name': 'function_with_nil_arguments',
            'code': '''
local function process(a, b, c)
    return type(a), type(b), type(c)
end
return process(10, nil, "test")
''',
            'expected': '__returns__3|number:10|type:nil|string:test\n'
        },
        {
            'name': 'varargs_function',
            'code': '''
local function sum(...)
    local total = 0
    for i = 1, select('#', ...) do
        total = total + select(i, ...)
    end
    return total
end
return sum(1, 2, 3, 4, 5)
''',
            'expected': '__returns__1|number:15\n'
        }
    ]
    
    print("\n=== Testing VM Argument Handling ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        
        # Test original code
        probe = f'''
local f, err = loadstring({repr(test['code'])})
if not f then error(err, 0) end
local r = table.pack(f())
local out = {{tostring(r.n)}}
for i = 1, r.n do
    local v = r[i]
    out[#out + 1] = type(v) .. ':' .. tostring(v)
end
print('__returns__' .. table.concat(out, '|'))
'''
        
        orig_ret, orig_out, orig_err = run_luau(probe)
        if orig_ret != 0:
            print(f"❌ Original probe failed: {orig_err}")
            continue
        
        print(f"✅ Original probe result: {repr(orig_out)}")
        
        # Test obfuscated code
        ok, obf_code, stats = leviathan.obfuscate(test['code'], {
            'preset': 'maximum',
            'seed': 42,
            'anti_hook': True,
            'anti_debug': True,
            'anti_tamper': True
        })
        
        if not ok:
            print(f"❌ Obfuscation failed: {obf_code}")
            continue
            
        obf_ret, obf_out, obf_err = run_luau(probe.replace(test['code'], obf_code))
        
        if obf_ret != 0:
            print(f"❌ Obfuscated probe failed:")
            print(f"Error: {obf_err}")
        else:
            print(f"✅ Obfuscated probe result: {repr(obf_out)}")
            
            # Compare results
            if orig_out == obf_out:
                print(f"✅ Results match")
            else:
                print(f"❌ Results differ:")
                print(f"Expected: {repr(test['expected'])}")
                print(f"Original: {repr(orig_out)}")
                print(f"Obfuscated: {repr(obf_out)}")

if __name__ == "__main__":
    print("Detailed String VM Return Value Testing")
    print("=" * 50)
    
    test_return_value_handling()
    test_vm_loader_function()
    test_vm_argument_handling()
    
    print("\n" + "=" * 50)
    print("Detailed testing complete")