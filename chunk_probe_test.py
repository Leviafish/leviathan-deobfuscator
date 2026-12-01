#!/usr/bin/env python3
"""Test the chunk probe format specifically to identify the issue."""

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

def test_chunk_probe_format():
    """Test the chunk probe format that was failing in the original tests."""
    
    # Test cases that were failing in the original tests
    test_cases = [
        {
            'name': 'top_level_return',
            'code': 'return 10, nil, 30',
            'probe': '''
local f, err = loadstring([==[
return 10, nil, 30
]==])
if not f then error(err, 0) end
local r = table.pack(f(11, nil, 33))
local out = {tostring(r.n)}
for i = 1, r.n do
    local v = r[i]
    out[#out + 1] = type(v) .. ':' .. tostring(v)
end
print('__returns__' .. table.concat(out, '|'))
'''
        },
        {
            'name': 'function_return',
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
local r = table.pack(f(11, nil, 33))
local out = {tostring(r.n)}
for i = 1, r.n do
    local v = r[i]
    out[#out + 1] = type(v) .. ':' .. tostring(v)
end
print('__returns__' .. table.concat(out, '|'))
'''
        }
    ]
    
    print("=== Testing Chunk Probe Format ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        
        # Test original probe
        orig_ret, orig_out, orig_err = run_luau(test['probe'])
        if orig_ret != 0:
            print(f"❌ Original probe failed: {orig_err}")
            continue
        
        print(f"✅ Original probe result: {repr(orig_out)}")
        
        # Test obfuscated probe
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
            
        obf_probe = test['probe'].replace(test['code'], obf_code)
        obf_ret, obf_out, obf_err = run_luau(obf_probe)
        
        if obf_ret != 0:
            print(f"❌ Obfuscated probe failed:")
            print(f"Error: {obf_err}")
            
            # Check for string parsing errors
            if "Malformed string" in obf_err:
                print("🔍 Malformed string error detected!")
                
                # Analyze the obfuscated probe for string issues
                lines = obf_probe.split('\n')
                
                # Look for incomplete strings
                for i, line in enumerate(lines):
                    if '"' in line:
                        quote_count = line.count('"')
                        if quote_count % 2 != 0:
                            print(f"Potential issue at line {i+1}: {line}")
                            # Show context
                            start = max(0, i-3)
                            end = min(len(lines), i+4)
                            print("Context:")
                            for j in range(start, end):
                                marker = ">>> " if j == i else "    "
                                print(f"{marker}{j+1:3}: {lines[j]}")
        else:
            print(f"✅ Obfuscated probe result: {repr(obf_out)}")
            
            # Compare results
            if orig_out == obf_out:
                print(f"✅ Results match")
            else:
                print(f"❌ Results differ:")
                print(f"Original: {repr(orig_out)}")
                print(f"Obfuscated: {repr(obf_out)}")

def test_direct_execution():
    """Test direct execution of the obfuscated code."""
    
    test_cases = [
        {
            'name': 'top_level_return',
            'code': 'return 10, nil, 30',
        },
        {
            'name': 'function_return',
            'code': '''
local function get_values()
    return 10, 20, nil, 40
end
return get_values()
''',
        }
    ]
    
    print("\n=== Testing Direct Execution ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        
        # Test original code
        orig_ret, orig_out, orig_err = run_luau(test['code'])
        if orig_ret != 0:
            print(f"❌ Original code failed: {orig_err}")
            continue
        
        print(f"✅ Original code result: {repr(orig_out)}")
        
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
            
        obf_ret, obf_out, obf_err = run_luau(obf_code)
        
        if obf_ret != 0:
            print(f"❌ Obfuscated code failed:")
            print(f"Error: {obf_err}")
        else:
            print(f"✅ Obfuscated code result: {repr(obf_out)}")

def test_vm_loader_with_arguments():
    """Test the VM loader with different argument scenarios."""
    
    test_code = '''
local function add(a, b)
    return a + b
end
return add(10, 20)
'''
    
    print("\n=== Testing VM Loader with Arguments ===")
    
    # Test different argument scenarios
    test_scenarios = [
        {'args': '', 'description': 'No arguments'},
        {'args': '()', 'description': 'Empty arguments'},
        {'args': '(1)', 'description': 'Single argument'},
        {'args': '(1, nil)', 'description': 'With nil argument'},
        {'args': '(1, nil, 3)', 'description': 'Multiple arguments with nil'},
    ]
    
    for scenario in test_scenarios:
        print(f"\n--- Testing {scenario['description']} ---")
        
        # Create probe with specific arguments
        probe = f'''
local f, err = loadstring([==[
{test_code}
]==])
if not f then error(err, 0) end
local r = table.pack(f{scenario['args']})
local out = {{tostring(r.n)}}
for i = 1, r.n do
    local v = r[i]
    out[#out + 1] = type(v) .. ':' .. tostring(v)
end
print('__returns__' .. table.concat(out, '|'))
'''
        
        # Test original probe
        orig_ret, orig_out, orig_err = run_luau(probe)
        if orig_ret != 0:
            print(f"❌ Original probe failed: {orig_err}")
            continue
        
        print(f"✅ Original probe result: {repr(orig_out)}")
        
        # Test obfuscated probe
        ok, obf_code, stats = leviathan.obfuscate(test_code, {
            'preset': 'maximum',
            'seed': 42,
            'anti_hook': True,
            'anti_debug': True,
            'anti_tamper': True
        })
        
        if not ok:
            print(f"❌ Obfuscation failed: {obf_code}")
            continue
            
        obf_probe = probe.replace(test_code, obf_code)
        obf_ret, obf_out, obf_err = run_luau(obf_probe)
        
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

def analyze_vm_output_structure():
    """Analyze the structure of VM output to understand the issue."""
    
    test_code = 'return 10, nil, 30'
    
    print("\n=== Analyzing VM Output Structure ===")
    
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
    
    # Create different probe formats to test
    probe_formats = [
        {
            'name': 'standard_probe',
            'probe': '''
local f, err = loadstring([==[
return 10, nil, 30
]==])
if not f then error(err, 0) end
local r = table.pack(f(11, nil, 33))
local out = {tostring(r.n)}
for i = 1, r.n do
    local v = r[i]
    out[#out + 1] = type(v) .. ':' .. tostring(v)
end
print('__returns__' .. table.concat(out, '|'))
'''
        },
        {
            'name': 'direct_call',
            'probe': '''
local f, err = loadstring([==[
return 10, nil, 30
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
            'name': 'no_pcall',
            'probe': '''
local f, err = loadstring([==[
return 10, nil, 30
]==])
if not f then error(err, 0) end
local r = f(11, nil, 33)
print('direct call result:', type(r), tostring(r))
'''
        }
    ]
    
    for probe_format in probe_formats:
        print(f"\n--- Testing {probe_format['name']} ---")
        
        # Test original
        orig_ret, orig_out, orig_err = run_luau(probe_format['probe'])
        if orig_ret != 0:
            print(f"❌ Original failed: {orig_err}")
            continue
        
        print(f"✅ Original result: {repr(orig_out)}")
        
        # Test obfuscated
        obf_probe = probe_format['probe'].replace('return 10, nil, 30', obf_code)
        obf_ret, obf_out, obf_err = run_luau(obf_probe)
        
        if obf_ret != 0:
            print(f"❌ Obfuscated failed:")
            print(f"Error: {obf_err}")
        else:
            print(f"✅ Obfuscated result: {repr(obf_out)}")
            
            # Compare results
            if orig_out == obf_out:
                print(f"✅ Results match")
            else:
                print(f"❌ Results differ:")
                print(f"Original: {repr(orig_out)}")
                print(f"Obfuscated: {repr(obf_out)}")

if __name__ == "__main__":
    print("Chunk Probe Format Testing")
    print("=" * 50)
    
    test_chunk_probe_format()
    test_direct_execution()
    test_vm_loader_with_arguments()
    analyze_vm_output_structure()
    
    print("\n" + "=" * 50)
    print("Testing complete")