#!/usr/bin/env python3
"""Investigate top-level return statement issues in the String VM."""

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

def test_top_level_return_scenarios():
    """Test various top-level return scenarios to identify the issue."""
    
    test_cases = [
        {
            'name': 'simple_return',
            'code': 'return 42',
        },
        {
            'name': 'multiple_return_values',
            'code': 'return 10, nil, 30',
        },
        {
            'name': 'return_with_expression',
            'code': 'return 10 + 20',
        },
        {
            'name': 'return_string',
            'code': 'return "hello"',
        },
        {
            'name': 'return_nil',
            'code': 'return nil',
        },
        {
            'name': 'no_return',
            'code': 'print("hello")',
        }
    ]
    
    print("=== Testing Top-Level Return Scenarios ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        
        # Test original code
        orig_ret, orig_out, orig_err = run_luau(test['code'])
        if orig_ret != 0:
            print(f"❌ Original code failed: {orig_err}")
            continue
        
        print(f"✅ Original code successful")
        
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
            
        print(f"✅ Obfuscation successful (VM: {stats.vm})")
        
        # Test execution
        obf_ret, obf_out, obf_err = run_luau(obf_code)
        
        if obf_ret != 0:
            print(f"❌ Execution failed:")
            print(f"Error: {obf_err}")
            
            # Check for string parsing errors
            if "Malformed string" in obf_err:
                print("🔍 Malformed string error detected!")
                
                # Analyze the obfuscated code for string issues
                lines = obf_code.split('\n')
                
                # Look for potential string parsing issues
                string_lines = []
                for i, line in enumerate(lines):
                    if '"' in line or "'" in line:
                        string_lines.append((i+1, line))
                
                print("String-containing lines:")
                for line_num, line in string_lines[:10]:  # Show first 10
                    print(f"  {line_num}: {line}")
                    
                # Check for incomplete strings
                incomplete_strings = []
                for line_num, line in string_lines:
                    if line.count('"') % 2 != 0 or line.count("'") % 2 != 0:
                        incomplete_strings.append((line_num, line))
                
                if incomplete_strings:
                    print("Potential incomplete strings:")
                    for line_num, line in incomplete_strings[:5]:
                        print(f"  {line_num}: {line}")
        else:
            print(f"✅ Execution successful: {repr(obf_out)}")

def examine_vm_loader_code():
    """Examine the VM loader code to understand how top-level returns are handled."""
    
    test_code = 'return 42'
    
    print("\n=== Examining VM Loader Code ===")
    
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
    
    # Analyze the VM loader code
    lines = obf_code.split('\n')
    
    print("\n=== VM Loader Code Analysis ===")
    
    # Look for key components
    components = {
        'loadstring_call': [],
        'pcall_wrapping': [],
        'function_call': [],
        'return_handling': [],
        'string_literals': []
    }
    
    for i, line in enumerate(lines):
        if 'loadstring' in line:
            components['loadstring_call'].append((i+1, line))
        if 'pcall' in line:
            components['pcall_wrapping'].append((i+1, line))
        if 'f(' in line or 'f (' in line:
            components['function_call'].append((i+1, line))
        if 'return' in line:
            components['return_handling'].append((i+1, line))
        if '"' in line or "'" in line:
            components['string_literals'].append((i+1, line))
    
    # Print component analysis
    for component, lines in components.items():
        print(f"\n{component.replace('_', ' ').title()}:")
        for line_num, line in lines[:5]:  # Show first 5
            print(f"  {line_num}: {line}")
    
    # Test the obfuscated code
    print("\n=== Testing Obfuscated Code ===")
    obf_ret, obf_out, obf_err = run_luau(obf_code)
    
    if obf_ret != 0:
        print(f"❌ Execution failed: {obf_err}")
        
        # Look for the specific error location
        if "Malformed string" in obf_err:
            print("\n🔍 Searching for malformed string in code...")
            
            # Check each line for string issues
            for i, line in enumerate(lines):
                if '"' in line:
                    # Count quotes
                    quote_count = line.count('"')
                    if quote_count % 2 != 0:
                        print(f"Potential issue at line {i+1}: {line}")
                        # Show surrounding context
                        start = max(0, i-3)
                        end = min(len(lines), i+4)
                        print("Context:")
                        for j in range(start, end):
                            marker = ">>> " if j == i else "    "
                            print(f"{marker}{j+1:3}: {lines[j]}")
    else:
        print(f"✅ Execution successful: {repr(obf_out)}")

def test_minimal_vm_case():
    """Test the minimal VM case to isolate the issue."""
    
    print("\n=== Testing Minimal VM Case ===")
    
    # Test with minimal protections
    test_code = 'return 42'
    
    for preset in ['fast', 'balanced', 'strong', 'extreme', 'maximum']:
        print(f"\n--- Testing {preset} preset ---")
        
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
            print(f"❌ Execution failed: {obf_err}")
        else:
            print(f"✅ Execution successful: {repr(obf_out)}")

def investigate_string_encoding():
    """Investigate string encoding issues in the VM."""
    
    test_cases = [
        {
            'name': 'simple_string',
            'code': 'return "hello"',
        },
        {
            'name': 'string_with_quotes',
            'code': 'return \'hello "world"\'',
        },
        {
            'name': 'string_with_escapes',
            'code': 'return "hello\\nworld"',
        },
        {
            'name': 'unicode_string',
            'code': 'return "héllo"',
        }
    ]
    
    print("\n=== Investigating String Encoding ===")
    
    for test in test_cases:
        print(f"\n--- Testing {test['name']} ---")
        
        # Test original code
        orig_ret, orig_out, orig_err = run_luau(test['code'])
        if orig_ret != 0:
            print(f"❌ Original code failed: {orig_err}")
            continue
        
        print(f"✅ Original code successful")
        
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
            
        print(f"✅ Obfuscation successful (VM: {stats.vm})")
        
        # Test execution
        obf_ret, obf_out, obf_err = run_luau(obf_code)
        
        if obf_ret != 0:
            print(f"❌ Execution failed: {obf_err}")
            
            # Check for string parsing issues
            if "Malformed string" in obf_err:
                print("🔍 Malformed string error detected!")
                
                # Analyze the obfuscated code
                lines = obf_code.split('\n')
                
                # Look for problematic strings
                for i, line in enumerate(lines):
                    if '"' in line:
                        quote_count = line.count('"')
                        if quote_count % 2 != 0:
                            print(f"Potential issue at line {i+1}: {line}")
        else:
            print(f"✅ Execution successful: {repr(obf_out)}")

if __name__ == "__main__":
    print("Investigating Top-Level Return Issues")
    print("=" * 50)
    
    test_top_level_return_scenarios()
    examine_vm_loader_code()
    test_minimal_vm_case()
    investigate_string_encoding()
    
    print("\n" + "=" * 50)
    print("Investigation complete")