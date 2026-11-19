const { obfuscate } = require('./core/obfuscate');
const { runLuau } = require('./core/obfuscate/runner');
const fs = require('fs');

const TEST_SCRIPTS = [
  { name: 'simple', src: 'print("hello")\n' },
  { name: 'functions', src: 'local function f() return 42 end print(f())\n' },
  { name: 'tables', src: 'local t={1,2,3} for i,v in ipairs(t) do print(v) end\n' },
  { name: 'math', src: 'print(math.floor(3.14), math.max(1,2,3))\n' },
  { name: 'recursion', src: 'local function fib(n) if n<2 then return n end return fib(n-1)+fib(n-2) end print(fib(10))\n' },
  { name: 'upvalues', src: 'local c=0 local function inc() c=c+1 return c end print(inc(),inc(),inc())\n' },
  { name: 'coroutines', src: 'local co=coroutine.create(function() for i=1,3 do coroutine.yield(i) end end) while coroutine.status(co)~="dead" do print(coroutine.resume(co)) end\n' },
  { name: 'nested', src: 'local function outer() local function inner() return 42 end return inner() end print(outer())\n' },
  { name: 'strings', src: 'local s="hello world" print(s.."!")\n' },
  { name: 'loops', src: 'for i=1,10 do if i%2==0 then print(i) end end\n' },
];

const PRESETS = ['fast', 'balanced', 'strong', 'extreme', 'maximum'];
const FULL_OPTS = { antiHook: true, antiDebug: true, antiTamper: true, strictHooks: true, vmHarden: true, vmForceFallbackEnv: true };

async function testPreset(preset, seed) {
  console.log(`\n=== ${preset} (seed: ${seed}) ===`);
  let passed = 0;
  let failed = 0;
  
  for (const script of TEST_SCRIPTS) {
    try {
      const result = obfuscate(script.src, { preset, seed, ...FULL_OPTS });
      if (!result.ok) {
        console.log(`  ❌ ${script.name}: ${result.error}`);
        failed++;
        continue;
      }
      
      const run = await runLuau(result.output, 30000);
      if (run.exitCode !== 0) {
        console.log(`  ❌ ${script.name}: runtime error (exit ${run.exitCode}): ${run.stderr}`);
        failed++;
      } else {
        passed++;
      }
    } catch (e) {
      console.log(`  ❌ ${script.name}: exception: ${e.message}`);
      failed++;
    }
  }
  
  console.log(`  Result: ${passed}/${TEST_SCRIPTS.length} passed`);
  return { passed, failed };
}

async function main() {
  console.log('=== DEEP COMPREHENSIVE TEST ===');
  console.log('Testing all presets with full protections on 10 test scripts');
  console.log('This will take several minutes...\n');
  
  const results = {};
  let totalPassed = 0;
  let totalFailed = 0;
  
  for (const preset of PRESETS) {
    for (const seed of [123, 456, 789]) {
      const key = `${preset}-${seed}`;
      results[key] = await testPreset(preset, seed);
      totalPassed += results[key].passed;
      totalFailed += results[key].failed;
    }
  }
  
  console.log('\n=== SUMMARY ===');
  for (const [key, r] of Object.entries(results)) {
    console.log(`${key}: ${r.passed}/${TEST_SCRIPTS.length} (${r.failed} failed)`);
  }
  console.log(`\nTotal: ${totalPassed} passed, ${totalFailed} failed`);
  console.log(`Success rate: ${(totalPassed / (totalPassed + totalFailed) * 100).toFixed(1)}%`);
}

main().catch(e => console.error('Error:', e.message, e.stack));