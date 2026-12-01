#!/usr/bin/env python3
"""Test script to identify String VM runtime issues."""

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

def test_function_call_semantics():
    """Test function call semantics and return value handling."""
    test_cases = [
        # Basic function call
        {
            "name": "basic_function",
            "code": """
local function add(a, b)
    return a + b
end
assert(add(10, 20) == 30)
print('basic-function-ok')
""",
            "expected": "basic-function-ok\n"
        },
        # Multiple return values
        {
            "name": "multiple_returns",
            "code": """
local function get_values()
    return 10, 20, nil, 40
end
local a, b, c, d = get_values()
assert(a == 10)
assert(b == 20)
assert(c == nil)
assert(d == 40)
print('multiple-returns-ok')
""",
            "expected": "multiple-returns-ok\n"
        },
        # Varargs forwarding
        {
            "name": "varargs_forwarding",
            "code": """
local function forward(...)
    return ...
end
local a, b, c = forward(10, nil, 30)
assert(a == 10)
assert(b == nil)
assert(c == 30)
print('varargs-forwarding-ok')
""",
            "expected": "varargs-forwarding-ok\n"
        },
        # Closure with upvalues
        {
            "name": "closure_upvalues",
            "code": """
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
""",
            "expected": "closure-upvalues-ok\n"
        },
        # Error handling
        {
            "name": "error_handling",
            "code": """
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
""",
            "expected": "error-handling-ok\n"
        }
    ]
    
    print("=== Testing Function Call Semantics ===")
    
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
            print(f"Code length: {len(obf_code)}")
            # Show first 500 chars of the obfuscated code
            print(f"Code preview: {obf_code[:500]}...")
            continue
            
        if obf_out != test['expected']:
            print(f"❌ Output mismatch:")
            print(f"Expected: {repr(test['expected'])}")
            print(f"Got: {repr(obf_out)}")
        else:
            print(f"✅ {test['name']} passed")

def test_executor_compatibility():
    """Test compatibility with different executors/environments."""
    test_cases = [
        {
            "name": "basic_globals",
            "code": """
print('test-string')
_G.test_var = 42
assert(_G.test_var == 42)
print('globals-ok')
""",
            "expected": "test-string\nglobals-ok\n"
        },
        {
            "name": "table_operations",
            "code": """
local t = {1, 2, 3}
table.insert(t, 4)
assert(t[4] == 4)
table.remove(t)
assert(#t == 3)
print('table-ops-ok')
""",
            "expected": "table-ops-ok\n"
        },
        {
            "name": "math_operations",
            "code": """
assert(math.floor(3.14) == 3)
assert(math.max(1, 5, 3) == 5)
assert(math.min(10, 2, 8) == 2)
print('math-ops-ok')
""",
            "expected": "math-ops-ok\n"
        }
    ]
    
    print("\n=== Testing Executor Compatibility ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        
        # Test original code
        orig_ret, orig_out, orig_err = run_luau(test['code'])
        if orig_ret != 0:
            print(f"❌ Original code failed: {orig_err}")
            continue
        
        # Test obfuscated code with different presets
        for preset in ['fast', 'balanced', 'strong', 'extreme', 'maximum']:
            ok, obf_code, stats = leviathan.obfuscate(test['code'], {
                'preset': preset,
                'seed': 42
            })
            
            if not ok:
                print(f"❌ {preset} obfuscation failed: {obf_code}")
                continue
                
            obf_ret, obf_out, obf_err = run_luau(obf_code)
            
            if obf_ret != 0:
                print(f"❌ {preset} obfuscated code failed:")
                print(f"Error: {obf_err}")
                if "syntax error" in obf_err.lower():
                    print("   (Syntax error detected)")
            elif obf_out != test['expected']:
                print(f"❌ {preset} output mismatch:")
                print(f"Expected: {repr(test['expected'])}")
                print(f"Got: {repr(obf_out)}")
            else:
                print(f"✅ {preset} passed")

def test_global_environment_handling():
    """Test global environment handling and isolation."""
    test_cases = [
        {
            "name": "global_isolation",
            "code": """
-- Test that VM doesn't leak into user globals
local original_var = _G.test_isolation
_G.test_isolation = "user_value"

-- Run VM code
local vm_code = [[
    local test = "vm_value"
    return test
]]

local f, err = loadstring(vm_code)
if f then
    local result = f()
    -- VM should not affect user globals
    assert(_G.test_isolation == "user_value")
    print('global-isolation-ok')
else
    error("VM load failed: " .. err)
end
""",
            "expected": "global-isolation-ok\n"
        }
    ]
    
    print("\n=== Testing Global Environment Handling ===")
    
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
        elif obf_out != test['expected']:
            print(f"❌ Output mismatch:")
            print(f"Expected: {repr(test['expected'])}")
            print(f"Got: {repr(obf_out)}")
        else:
            print(f"✅ {test['name']} passed")

if __name__ == "__main__":
    print("Testing String VM Runtime Issues")
    print("=" * 50)
    
    test_function_call_semantics()
    test_executor_compatibility()
    test_global_environment_handling()
    
    print("\n" + "=" * 50)
    print("Testing complete")