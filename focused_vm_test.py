#!/usr/bin/env python3
"""Focused test to identify specific String VM runtime issues."""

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

def test_vm_with_different_presets():
    """Test the VM with different presets to identify issues."""
    
    # Test case that should work in all presets
    test_code = """
local function add(a, b)
    return a + b
end
assert(add(10, 20) == 30)
print('success')
"""
    
    print("=== Testing VM with Different Presets ===")
    
    for preset in ['fast', 'balanced', 'strong', 'extreme', 'maximum']:
        print(f"\n--- Testing {preset} preset ---")
        
        # Test obfuscation
        ok, obf_code, stats = leviathan.obfuscate(test_code, {
            'preset': preset,
            'seed': 42
        })
        
        if not ok:
            print(f"❌ Obfuscation failed: {obf_code}")
            continue
            
        print(f"✅ Obfuscation successful (VM: {stats.vm})")
        
        # Test execution
        obf_ret, obf_out, obf_err = run_luau(obf_code)
        
        if obf_ret != 0:
            print(f"❌ Execution failed:")
            print(f"Error: {obf_err}")
            if "syntax error" in obf_err.lower():
                print("   (Syntax error detected)")
                # Show the problematic code
                lines = obf_code.split('\n')
                for i, line in enumerate(lines, 1):
                    if "syntax error" in obf_err.lower() and i > max(0, len(lines)-20):
                        print(f"   {i:3}: {line}")
        else:
            print(f"✅ Execution successful: {obf_out.strip()}")

def test_vm_with_enhanced_protections():
    """Test the VM with enhanced protections enabled."""
    
    test_code = """
print('test')
"""
    
    print("\n=== Testing VM with Enhanced Protections ===")
    
    # Test with different protection combinations
    protection_configs = [
        {'name': 'no_protections', 'anti_hook': False, 'anti_debug': False, 'anti_tamper': False},
        {'name': 'anti_hook_only', 'anti_hook': True, 'anti_debug': False, 'anti_tamper': False},
        {'name': 'anti_debug_only', 'anti_hook': False, 'anti_debug': True, 'anti_tamper': False},
        {'name': 'anti_tamper_only', 'anti_hook': False, 'anti_debug': False, 'anti_tamper': True},
        {'name': 'all_protections', 'anti_hook': True, 'anti_debug': True, 'anti_tamper': True},
    ]
    
    for config in protection_configs:
        print(f"\n--- Testing {config['name']} ---")
        
        ok, obf_code, stats = leviathan.obfuscate(test_code, {
            'preset': 'maximum',
            'seed': 42,
            'anti_hook': config['anti_hook'],
            'anti_debug': config['anti_debug'],
            'anti_tamper': config['anti_tamper'],
            'strict_hooks': True,
            'vm_harden': True,
            'vm_force_fallback_env': True
        })
        
        if not ok:
            print(f"❌ Obfuscation failed: {obf_code}")
            continue
            
        print(f"✅ Obfuscation successful (VM: {stats.vm})")
        
        # Test execution
        obf_ret, obf_out, obf_err = run_luau(obf_code)
        
        if obf_ret != 0:
            print(f"❌ Execution failed:")
            print(f"Error: {obf_err}")
            if "syntax error" in obf_err.lower():
                print("   (Syntax error detected)")
                # Show the problematic code around the error
                lines = obf_code.split('\n')
                error_line = None
                for line in lines:
                    if "Expected identifier" in line or "syntax error" in line.lower():
                        error_line = line
                        break
                
                if error_line:
                    idx = lines.index(error_line)
                    start = max(0, idx-5)
                    end = min(len(lines), idx+5)
                    for i in range(start, end):
                        marker = ">>> " if i == idx else "    "
                        print(f"{marker}{i+1:3}: {lines[i]}")
        else:
            print(f"✅ Execution successful: {obf_out.strip()}")

def test_vm_function_call_edge_cases():
    """Test edge cases in function call handling."""
    
    test_cases = [
        {
            'name': 'top_level_return',
            'code': 'return 42, nil, "test"',
            'expected': '__returns__3|number:42|type:nil|string:test\n'
        },
        {
            'name': 'multiple_nil_returns',
            'code': '''
local function f()
    return nil, nil, nil
end
local a, b, c = f()
print(type(a), type(b), type(c))
''',
            'expected': 'nil nil nil\n'
        },
        {
            'name': 'mixed_return_types',
            'code': '''
local function f()
    return 42, "hello", true, nil, function() return "nested" end
end
local a, b, c, d, e = f()
print(a, b, c, type(d), type(e))
''',
            'expected': '42 hello true nil function\n'
        }
    ]
    
    print("\n=== Testing Function Call Edge Cases ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        
        # Test original code
        orig_ret, orig_out, orig_err = run_luau(test['code'])
        if orig_ret != 0:
            print(f"❌ Original code failed: {orig_err}")
            continue
        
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
            # For return value tests, we need to use the chunk_probe format
            probe_code = f"""
local f, err = loadstring({repr(obf_code)})
if not f then error(err, 0) end
local r = table.pack(f(11, nil, 33))
local out = {{tostring(r.n)}}
for i = 1, r.n do
    local v = r[i]
    out[#out + 1] = type(v) .. ':' .. tostring(v)
end
print('__returns__' .. table.concat(out, '|'))
"""
            probe_ret, probe_out, probe_err = run_luau(probe_code)
            
            if probe_ret == 0 and test['expected'] in probe_out:
                print(f"✅ Return values correct")
            else:
                print(f"❌ Return values mismatch:")
                print(f"Expected: {repr(test['expected'])}")
                print(f"Got: {repr(probe_out)}")

def test_vm_global_environment_issues():
    """Test global environment and executor compatibility issues."""
    
    test_cases = [
        {
            'name': 'readonly_table_modification',
            'code': '''
_G.test_var = 42
print(_G.test_var)
''',
            'expected': '42\n'
        },
        {
            'name': 'string_library_usage',
            'code': '''
local s = "hello world"
print(string.len(s), string.upper(s))
''',
            'expected': '11 HELLO WORLD\n'
        },
        {
            'name': 'table_library_usage',
            'code': '''
local t = {1, 2, 3}
table.insert(t, 4)
print(table.concat(t, ","))
''',
            'expected': '1,2,3,4\n'
        }
    ]
    
    print("\n=== Testing Global Environment Issues ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        
        # Test original code
        orig_ret, orig_out, orig_err = run_luau(test['code'])
        if orig_ret != 0:
            print(f"❌ Original code failed: {orig_err}")
            continue
        
        print(f"✅ Original code successful: {orig_out.strip()}")
        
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
        elif obf_out != test['expected']:
            print(f"❌ Output mismatch:")
            print(f"Expected: {repr(test['expected'])}")
            print(f"Got: {repr(obf_out)}")
        else:
            print(f"✅ Obfuscated code successful")

if __name__ == "__main__":
    print("Focused String VM Runtime Testing")
    print("=" * 50)
    
    test_vm_with_different_presets()
    test_vm_with_enhanced_protections()
    test_vm_function_call_edge_cases()
    test_vm_global_environment_issues()
    
    print("\n" + "=" * 50)
    print("Focused testing complete")