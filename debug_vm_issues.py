#!/usr/bin/env python3
"""Debug specific VM issues identified in the original tests."""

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

def debug_chunk_probe_format():
    """Debug the chunk probe format issue."""
    
    # The original test was using this format:
    original_probe = '''local f, err = loadstring({json.dumps(ensure_ascii=False, obj=chunk)})
if not f then error(err, 0) end
local r = table.pack(f(11, nil, 33))
local out = {tostring(r.n)}
for i = 1, r.n do
    local v = r[i]
    out[#out + 1] = type(v) .. ':' .. tostring(v)
end
print('__returns__' .. table.concat(out, '|'))'''
    
    # Let's test this format with different scenarios
    test_cases = [
        {
            'name': 'top_level_return',
            'code': 'return 10, nil, 30',
            'description': 'Top level return with nil value'
        },
        {
            'name': 'function_return',
            'code': '''
local function get_values()
    return 10, nil, 30
end
return get_values()
''',
            'description': 'Function call returning values'
        },
        {
            'name': 'no_return',
            'code': 'print("hello")',
            'description': 'No return value'
        }
    ]
    
    print("=== Debugging Chunk Probe Format ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        print(f"Description: {test['description']}")
        
        # Create the probe with the test code
        probe = f'''local f, err = loadstring({repr(test['code'])})
if not f then error(err, 0) end
local r = table.pack(f(11, nil, 33))
local out = {{tostring(r.n)}}
for i = 1, r.n do
    local v = r[i]
    out[#out + 1] = type(v) .. ':' .. tostring(v)
end
print('__returns__' .. table.concat(out, '|'))'''
        
        # Test original code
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
                print(f"Original: {repr(orig_out)}")
                print(f"Obfuscated: {repr(obf_out)}")

def debug_string_formatting_differences():
    """Debug string formatting differences."""
    
    test_cases = [
        {
            'name': 'simple_print',
            'code': 'print("hello")',
            'expected': 'hello\n'
        },
        {
            'name': 'multiple_print',
            'code': 'print("hello", "world")',
            'expected': 'hello world\n'
        },
        {
            'name': 'string_concat',
            'code': 'local s = "hello" print(s .. " world")',
            'expected': 'hello world\n'
        }
    ]
    
    print("\n=== Debugging String Formatting Differences ===")
    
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
            
            # Compare results
            if orig_out == obf_out:
                print(f"✅ Results match")
            else:
                print(f"❌ Results differ:")
                print(f"Expected: {repr(test['expected'])}")
                print(f"Original: {repr(orig_out)}")
                print(f"Obfuscated: {repr(obf_out)}")

def debug_global_environment_issues():
    """Debug global environment issues."""
    
    test_cases = [
        {
            'name': 'readonly_table',
            'code': '''
_G.test_var = 42
print(_G.test_var)
''',
            'description': 'Attempting to modify readonly table'
        },
        {
            'name': 'string_library',
            'code': '''
local s = "hello world"
print(string.len(s), string.upper(s))
''',
            'description': 'Using string library functions'
        },
        {
            'name': 'table_library',
            'code': '''
local t = {1, 2, 3}
table.insert(t, 4)
print(table.concat(t, ","))
''',
            'description': 'Using table library functions'
        }
    ]
    
    print("\n=== Debugging Global Environment Issues ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        print(f"Description: {test['description']}")
        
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
            
            # Compare results
            if orig_out == obf_out:
                print(f"✅ Results match")
            else:
                print(f"❌ Results differ:")
                print(f"Original: {repr(orig_out)}")
                print(f"Obfuscated: {repr(obf_out)}")

def debug_vm_loader_code():
    """Debug the VM loader code to identify issues."""
    
    test_code = 'print("hello world")'
    
    print("\n=== Debugging VM Loader Code ===")
    
    # Obfuscate with different settings
    configs = [
        {'name': 'no_protections', 'anti_hook': False, 'anti_debug': False, 'anti_tamper': False},
        {'name': 'all_protections', 'anti_hook': True, 'anti_debug': True, 'anti_tamper': True},
    ]
    
    for config in configs:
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
            
            # Look for syntax errors
            if "syntax error" in obf_err.lower():
                print("Syntax error detected. Analyzing code...")
                lines = obf_code.split('\n')
                
                # Find the line with the error
                error_line = None
                for line in lines:
                    if "Expected identifier" in line or "syntax error" in line.lower():
                        error_line = line
                        break
                
                if error_line:
                    idx = lines.index(error_line)
                    start = max(0, idx-10)
                    end = min(len(lines), idx+10)
                    print("Code around error:")
                    for i in range(start, end):
                        marker = ">>> " if i == idx else "    "
                        print(f"{marker}{i+1:3}: {lines[i]}")
        else:
            print(f"✅ Execution successful: {repr(obf_out)}")

if __name__ == "__main__":
    print("Debugging VM Issues")
    print("=" * 50)
    
    debug_chunk_probe_format()
    debug_string_formatting_differences()
    debug_global_environment_issues()
    debug_vm_loader_code()
    
    print("\n" + "=" * 50)
    print("Debugging complete")