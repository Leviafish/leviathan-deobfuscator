const { obfuscate } = require('./core/obfuscate');
const { runLuau } = require('./core/obfuscate/runner');
const fs = require('fs');

async function test(name, opts) {
  const src = `
local function fib(n)
  if n <= 1 then return n end
  return fib(n-1) + fib(n-2)
end

local t = {1, 2, 3, 4, 5}
local sum = 0
for _, v in ipairs(t) do
  sum = sum + v
end

print("fib(10) =", fib(10))
print("sum =", sum)
`;
  console.log(`\n=== ${name} ===`);
  const result = obfuscate(src, { preset: 'strong', seed: 123, ...opts });
  if (!result.ok) { console.error('BUILD FAILED:', result.error); return; }
  console.log('Output length:', result.output.length);
  fs.writeFileSync(`debug_${name}.lua`, result.output);
  
  console.log('Running with luau...');
  const run = await runLuau(result.output, 30000);
  console.log('Exit code:', run.exitCode);
  console.log('Stdout:', run.stdout);
  console.log('Stderr:', run.stderr);
}

async function main() {
  await test('wrapDepth=0', { vmLevel: 1, bytecodeVM: false, wrapDepth: 0, armorLevel: 0, antiHook: true, antiDebug: true, antiTamper: true, strictHooks: true, vmHarden: true, vmForceFallbackEnv: true });
  await test('wrapDepth=1', { vmLevel: 1, bytecodeVM: false, wrapDepth: 1, armorLevel: 1, antiHook: true, antiDebug: true, antiTamper: true, strictHooks: true, vmHarden: true, vmForceFallbackEnv: true });
  await test('wrapDepth=2', { vmLevel: 1, bytecodeVM: false, wrapDepth: 2, armorLevel: 2, antiHook: true, antiDebug: true, antiTamper: true, strictHooks: true, vmHarden: true, vmForceFallbackEnv: true });
  await test('wrapDepth=3', { vmLevel: 1, bytecodeVM: false, wrapDepth: 3, armorLevel: 3, antiHook: true, antiDebug: true, antiTamper: true, strictHooks: true, vmHarden: true, vmForceFallbackEnv: true });
}

main().catch(e => console.error('Error:', e.message, e.stack));