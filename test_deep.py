import leviathan
import subprocess
import tempfile
import os

# More complex test cases
TEST_SCRIPTS = [
    ("simple", 'print("hello")\n'),
    ("functions", 'local function f() return 42 end print(f())\n'),
    ("tables", 'local t={1,2,3} for i,v in ipairs(t) do print(v) end\n'),
    ("math", 'print(math.floor(3.14), math.max(1,2,3))\n'),
    ("recursion", 'local function fib(n) if n<2 then return n end return fib(n-1)+fib(n-2) end print(fib(10))\n'),
    ("upvalues", 'local c=0 local function inc() c=c+1 return c end print(inc(),inc(),inc())\n'),
    ("coroutines", 'local co=coroutine.create(function() for i=1,3 do coroutine.yield(i) end end) while coroutine.status(co)~="dead" do print(coroutine.resume(co)) end\n'),
    ("nested", 'local function outer() local function inner() return 42 end return inner() end print(outer())\n'),
    ("strings", 'local s="hello world" print(s.."!")\n'),
    ("loops", 'for i=1,10 do if i%2==0 then print(i) end end\n'),
    # More complex cases
    ("closures", 'local function make_counter() local c=0 return function() c=c+1 return c end end local c1=make_counter() local c2=make_counter() print(c1(), c1(), c2())\n'),
    ("multiple_returns", 'local function f() return 1,2,3 end local a,b,c = f() print(a,b,c)\n'),
    ("varargs", 'local function sum(...) local s=0 for _,v in ipairs({...}) do s=s+v end return s end print(sum(1,2,3,4,5))\n'),
    ("table_ops", 'local t={a=1,b=2,c=3} for k,v in pairs(t) do print(k,v) end\n'),
    ("metatables", 'local mt={__add=function(a,b) return a.val+b.val end} local a=setmetatable({val=1},mt) local b=setmetatable({val=2},mt) print(a+b)\n'),
    ("error_handling", 'local ok,err = pcall(function() error("test") end) print(ok, err)\n'),
    ("modules", 'local M={} function M.foo() return "bar" end return M\n'),
    ("recursive_table", 'local t={} t.self=t print(t.self.self.self)\n'),
    ("utf8", 'local s="héllo wörld" print(#s, string.len(s))\n'),
]

FULL_OPTS = {'anti_hook': True, 'anti_debug': True, 'anti_tamper': True, 'strict_hooks': True, 'vm_harden': True, 'vm_force_fallback_env': True}

import leviathan
import subprocess
import tempfile
import os

def run_luau(source, timeout=30000):
    with tempfile.NamedTemporaryFile(mode='w', suffix='.lua', delete=False) as f:
        f.write(source)
        temp_file = f.name
    try:
        proc = subprocess.run([r'D:\leviathan-deobfuscator\vendor\luraph\bin\luau.exe', temp_file], capture_output=True, text=True, timeout=timeout/1000)
        return proc.returncode, proc.stdout, proc.stderr
    except Exception as e:
        return -1, '', str(e)
    finally:
        try:
            os.unlink(temp_file)
        except:
            pass

def test_preset(preset, seed):
    print(f'\n=== {preset} (seed: {seed}) ===')
    passed = 0
    failed = 0
    
    for name, src in TEST_SCRIPTS:
        result = leviathan.obfuscate(src, {'preset': preset, 'seed': seed, **FULL_OPTS})
        if not result[0]:
            print(f'  ❌ {name}: {result[1]}')
            failed += 1
            continue
        
        output = result[1]
        exit_code, stdout, stderr = run_luau(output)
        if exit_code == 0:
            print(f'  ✅ {name}: exit={exit_code}, stdout={stdout.strip()[:100]}')
            return 1, 0
        else:
            print(f'  ❌ {name}: exit={exit_code}, stderr={stderr.strip()[:200]}')
            return 0, 1
    
    return 0, 0

FULL_OPTS = {'anti_hook': True, 'anti_debug': True, 'anti_tamper': True, 'strict_hooks': True, 'vm_harden': True, 'vm_force_fallback_env': True}

import leviathan
import subprocess
import tempfile
import os

async def main():
    print('=== DEEP COMPREHENSIVE TEST ===')
    print('Testing all presets with full protections on extended test cases\n')
    
    PRESETS = ['fast', 'balanced', 'strong', 'extreme', 'maximum']
    FULL_OPTS = {'anti_hook': True, 'anti_debug': True, 'anti_tamper': True, 'strict_hooks': True, 'vm_harden': True, 'vm_force_fallback_env': True}
    
    results = {}
    total_passed = 0
    total_failed = 0
    
    for preset in PRESETS:
        for seed in [123, 456, 789]:
            key = f'{preset}-{seed}'
            passed = 0
            failed = 0
            for name, src in TEST_SCRIPTS:
                result = leviathan.obfuscate(src, {'preset': preset, 'seed': seed, **FULL_OPTS})
                if not result[0]:
                    print(f'  ❌ {name}: {result[1]}')
                    failed += 1
                    continue
                
                output = result[1]
                exit_code, stdout, stderr = run_luau(output)
                if exit_code == 0:
                    print(f'  ✅ {name}: exit={exit_code}, stdout={stdout.strip()[:100]}')
                    passed += 1
                else:
                    print(f'  ❌ {name}: exit={exit_code}, stderr={stderr.strip()[:200]}')
                    failed += 1
            
            results[key] = {'passed': passed, 'failed': failed}
            print(f'{key}: {passed}/{len(TEST_SCRIPTS)} ({failed} failed)')
            total_passed += passed
            total_failed += failed
    
    print('\n=== SUMMARY ===')
    for key, r in results.items():
        print(f'{key}: {r["passed"]}/{len(TEST_SCRIPTS)} ({r["failed"]} failed)')
    print(f'\nTotal: {total_passed} passed, {total_failed} failed')
    print(f'Success rate: {(total_passed / (total_passed + total_failed) * 100):.1f}%')

if __name__ == '__main__':
    import asyncio
    asyncio.run(main())