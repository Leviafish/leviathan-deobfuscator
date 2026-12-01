#!/usr/bin/env python3
"""Comprehensive test to understand the current state of the String VM."""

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

def test_vm_functionality():
    """Test the core VM functionality."""
    
    test_cases = [
        {
            'name': 'simple_function',
            'code': '''
local function add(a, b)
    return a + b
end
assert(add(10, 20) == 30)
print('function-test-ok')
''',
            'expected': 'function-test-ok\n'
        },
        {
            'name': 'multiple_returns',
            'code': '''
local function get_values()
    return 10, 20, nil, 40
end
local a, b, c, d = get_values()
assert(a == 10)
assert(b == 20)
assert(c == nil)
assert(d == 40)
print('multiple-returns-ok')
''',
            'expected': 'multiple-returns-ok\n'
        },
        {
            'name': 'varargs_forwarding',
            'code': '''
local function forward(...)
    return ...
end
local a, b, c = forward(10, nil, 30)
assert(a == 10)
assert(b == nil)
assert(c == 30)
print('varargs-forwarding-ok')
''',
            'expected': 'varargs-forwarding-ok\n'
        },
        {
            'name': 'closure_upvalues',
            'code': '''
local function create()
    local value = 0
    return function()
        value = value + 1
        return value
    end
end
local counter = create()
assert(counter() == 1)
assert(counter() == 2)
assert(counter() == 3)
print('closure-upvalues-ok')
''',
            'expected': 'closure-upvalues-ok\n'
        },
        {
            'name': 'error_handling',
            'code': '''
local function may_error(flag)
    if flag then
        error("test error")
    end
    return "ok"
end

local ok, result = pcall(may_error, false)
assert(ok and result == "ok")

local ok, err = pcall(may_error, true)
assert(not ok and string.find(err, "test error"))
print('error-handling-ok')
''',
            'expected': 'error-handling-ok\n'
        }
    ]
    
    print("=== Testing VM Functionality ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        
        # Test original code
        orig_ret, orig_out, orig_err = run_luau(test['code'])
        if orig_ret != 0:
            print(f"❌ Original code failed: {orig_err}")
            continue
        
        print(f"✅ Original code successful: {repr(orig_out)}")
        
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
            
            # Check for syntax errors
            if "syntax error" in obf_err.lower():
                print("Syntax error detected. Analyzing code...")
                lines = obf_code.split('\n')
                
                # Find the error location
                for i, line in enumerate(lines):
                    if "Expected identifier" in line or "syntax error" in line.lower():
                        print(f"Error at line {i+1}: {line}")
                        # Show context
                        start = max(0, i-5)
                        end = min(len(lines), i+6)
                        print("Context:")
                        for j in range(start, end):
                            marker = ">>> " if j == i else "    "
                            print(f"{marker}{j+1:3}: {lines[j]}")
                        break
        else:
            print(f"✅ Obfuscated code successful: {repr(obf_out)}")
            
            # Compare results
            if obf_out == test['expected']:
                print(f"✅ Output matches expected")
            else:
                print(f"❌ Output mismatch:")
                print(f"Expected: {repr(test['expected'])}")
                print(f"Got: {repr(obf_out)}")

def test_vm_presets():
    """Test VM with different presets."""
    
    test_code = '''
print("hello world")
'''
    
    print("\n=== Testing VM with Different Presets ===")
    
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
        else:
            print(f"✅ Execution successful: {repr(obf_out)}")

def test_vm_protections():
    """Test VM with different protection configurations."""
    
    test_code = '''
print("test")
'''
    
    print("\n=== Testing VM with Protections ===")
    
    # Test different protection combinations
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
            
            # Check for syntax errors
            if "syntax error" in obf_err.lower():
                print("Syntax error detected. Analyzing code...")
                lines = obf_code.split('\n')
                
                # Find the error location
                for i, line in enumerate(lines):
                    if "Expected identifier" in line or "syntax error" in line.lower():
                        print(f"Error at line {i+1}: {line}")
                        # Show context
                        start = max(0, i-5)
                        end = min(len(lines), i+6)
                        print("Context:")
                        for j in range(start, end):
                            marker = ">>> " if j == i else "    "
                            print(f"{marker}{j+1:3}: {lines[j]}")
                        break
        else:
            print(f"✅ Execution successful: {repr(obf_out)}")

def test_vm_edge_cases():
    """Test VM edge cases."""
    
    test_cases = [
        {
            'name': 'top_level_return',
            'code': 'return 42',
        },
        {
            'name': 'top_level_multiple_return',
            'code': 'return 10, nil, 30',
        },
        {
            'name': 'empty_function',
            'code': '''
local function empty() end
empty()
print('empty-function-ok')
''',
            'expected': 'empty-function-ok\n'
        },
        {
            'name': 'recursive_function',
            'code': '''
local function fib(n)
    if n < 2 then return n end
    return fib(n - 1) + fib(n - 2)
end
assert(fib(10) == 55)
print('recursive-function-ok')
''',
            'expected': 'recursive-function-ok\n'
        },
        {
            'name': 'metatable_operations',
            'code': '''
local t = setmetatable({value = 42}, {
    __index = function(self, key)
        return "default_" .. key
    end
})
assert(t.value == 42)
assert(t.missing == "default_missing")
print('metatable-ops-ok')
''',
            'expected': 'metatable-ops-ok\n'
        }
    ]
    
    print("\n=== Testing VM Edge Cases ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        
        # Test original code
        orig_ret, orig_out, orig_err = run_luau(test['code'])
        if orig_ret != 0:
            print(f"❌ Original code failed: {orig_err}")
            continue
        
        print(f"✅ Original code successful: {repr(orig_out)}")
        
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
            print(f"✅ Obfuscated code successful: {repr(obf_out)}")
            
            # Compare results if expected is provided
            if 'expected' in test:
                if obf_out == test['expected']:
                    print(f"✅ Output matches expected")
                else:
                    print(f"❌ Output mismatch:")
                    print(f"Expected: {repr(test['expected'])}")
                    print(f"Got: {repr(obf_out)}")

def test_vm_performance():
    """Test VM performance with different code sizes."""
    
    test_cases = [
        {
            'name': 'small_code',
            'code': 'print("hello")',
        },
        {
            'name': 'medium_code',
            'code': '''
local function add(a, b) return a + b end
local function sub(a, b) return a - b end
local function mul(a, b) return a * b end
local function div(a, b) return a / b end

for i = 1, 100 do
    add(i, i)
    sub(i, i)
    mul(i, i)
    div(i, i)
end
print("performance-test-ok")
''',
        },
        {
            'name': 'large_code',
            'code': '''
local function process_data(data)
    local result = {}
    for i = 1, #data do
        result[i] = data[i] * 2
    end
    return result
end

local data = {}
for i = 1, 1000 do
    data[i] = i
end

local result = process_data(data)
print("large-code-ok")
''',
        }
    ]
    
    print("\n=== Testing VM Performance ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        
        # Test obfuscation time
        import time
        start_time = time.time()
        
        ok, obf_code, stats = leviathan.obfuscate(test['code'], {
            'preset': 'maximum',
            'seed': 42,
            'anti_hook': True,
            'anti_debug': True,
            'anti_tamper': True
        })
        
        obfuscation_time = time.time() - start_time
        
        if not ok:
            print(f"❌ Obfuscation failed: {obf_code}")
            continue
            
        print(f"✅ Obfuscation successful in {obfuscation_time:.2f}s (VM: {stats.vm})")
        print(f"Code size: {len(obf_code)} bytes")
        
        # Test execution time
        start_time = time.time()
        
        obf_ret, obf_out, obf_err = run_luau(obf_code)
        
        execution_time = time.time() - start_time
        
        if obf_ret != 0:
            print(f"❌ Execution failed:")
            print(f"Error: {obf_err}")
        else:
            print(f"✅ Execution successful in {execution_time:.2f}s")
            print(f"Output: {repr(obf_out)}")

if __name__ == "__main__":
    print("Comprehensive String VM Testing")
    print("=" * 50)
    
    test_vm_functionality()
    test_vm_presets()
    test_vm_protections()
    test_vm_edge_cases()
    test_vm_performance()
    
    print("\n" + "=" * 50)
    print("Comprehensive testing complete")