const { obfuscate } = require('./core/obfuscate');
const fs = require('fs');

async function test(name, opts) {
  const src = 'print("hello")\n';
  console.log(`\n=== ${name} ===`);
  const result = obfuscate(src, { preset: 'strong', seed: 123, ...opts });
  if (!result.ok) { console.error('BUILD FAILED:', result.error); return; }
  console.log('Output length:', result.output.length);
  fs.writeFileSync(`debug_${name}.lua`, result.output);
  console.log('First 500 chars:');
  console.log(result.output.slice(0, 500));
}

async function main() {
  // Test with increasing wrapDepth
  await test('wrapDepth=0', { vmLevel: 1, bytecodeVM: false, wrapDepth: 0, armorLevel: 0, antiHook: true, antiDebug: true, antiTamper: true, strictHooks: true, vmHarden: true, vmForceFallbackEnv: true });
  await test('wrapDepth=1', { vmLevel: 1, bytecodeVM: false, wrapDepth: 1, armorLevel: 1, antiHook: true, antiDebug: true, antiTamper: true, strictHooks: true, vmHarden: true, vmForceFallbackEnv: true });
  await test('wrapDepth=2', { vmLevel: 1, bytecodeVM: false, wrapDepth: 2, armorLevel: 2, antiHook: true, antiDebug: true, antiTamper: true, strictHooks: true, vmHarden: true, vmForceFallbackEnv: true });
  await test('wrapDepth=3', { vmLevel: 1, bytecodeVM: false, wrapDepth: 3, armorLevel: 3, antiHook: true, antiDebug: true, antiTamper: true, strictHooks: true, vmHarden: true, vmForceFallbackEnv: true });
}

main().catch(e => console.error('Error:', e.message, e.stack));