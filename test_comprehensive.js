const { obfuscate } = require('./core/obfuscate');
const { runLuau } = require('./core/obfuscate/runner');
const fs = require('fs');

async function test(name, src, opts) {
  console.log(`\n=== ${name} ===`);
  const result = obfuscate(src, { preset: 'maximum', seed: 123, ...opts });
  if (!result.ok) { console.log('Obfuscation FAILED:', result.error); return false; }
  fs.writeFileSync(`test_${name}.lua`, result.output);
  const run = await runLuau(result.output, 30000);
  console.log('Exit:', run.exitCode, '| Stdout:', JSON.stringify(run.stdout), '| Stderr:', run.stderr);
  return run.exitCode === 0 && !run.stderr.includes('getinfo');
}

async function main() {
  await test('simple print', 'print("hi")\n', { vmForceFallbackEnv: true });
  await test('with functions', 'local function f() return 42 end print(f())\n', { vmForceFallbackEnv: true });
  await test('with tables', 'local t={1,2,3} for i,v in ipairs(t) do print(v) end\n', { vmForceFallbackEnv: true });
  await test('with math', 'print(math.floor(3.14), math.max(1,2,3))\n', { vmForceFallbackEnv: true });
  await test('recursion', 'local function fib(n) if n<2 then return n end return fib(n-1)+fib(n-2) end print(fib(10))\n', { vmForceFallbackEnv: true });
  await test('upvalues', 'local c=0 local function inc() c=c+1 return c end print(inc(),inc(),inc())\n', { vmForceFallbackEnv: true });
  await test('coroutines', 'local co=coroutine.create(function() for i=1,3 do coroutine.yield(i) end end) while coroutine.status(co)~="dead" do print(coroutine.resume(co)) end\n', { vmForceFallbackEnv: true });
  
  // Test with all protections enabled
  const fullOpts = { vmForceFallbackEnv: true, antiHook: true, antiDebug: true, antiTamper: true, strictHooks: true, vmHarden: true };
  await test('full protections', 'print("full test")\n', fullOpts);
  await test('full + math', 'print(math.sqrt(16))\n', fullOpts);
  
  console.log('\n=== All tests completed ===');
}

main().catch(e => console.error('Error:', e.message, e.stack));