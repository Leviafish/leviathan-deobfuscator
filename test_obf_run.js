const { obfuscate } = require('./core/obfuscate');
const { runLuau } = require('./core/obfuscate/runner');
const fs = require('fs');

async function test() {
  const src = 'print("hi")\n';
  console.log('Testing obfuscation + runtime...');
  
  const result = obfuscate(src, { 
    preset: 'maximum',
    seed: 123,
    antiHook: true,
    antiDebug: true,
    antiTamper: true,
    strictHooks: true,
    vmHarden: true,
    vmForceFallbackEnv: true,
  });
  
  if (!result.ok) {
    console.log('Obfuscation failed:', result.error);
    return;
  }
  
  fs.writeFileSync('test_output.lua', result.output);
  console.log('Obfuscation ok, running with luau...');
  
  const run = await runLuau(result.output, 30000);
  console.log('Exit code:', run.exitCode);
  console.log('Stdout:', run.stdout);
  console.log('Stderr:', run.stderr);
  if (run.timedOut) console.log('TIMED OUT');
}

test().catch(e => console.error('Error:', e.message, e.stack));