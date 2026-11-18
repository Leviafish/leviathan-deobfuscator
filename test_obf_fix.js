const { obfuscate } = require('./core/obfuscate');

async function test() {
  const src = 'print("hi")\n';
  console.log('Testing obfuscation with maximum preset...');
  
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
  
  console.log('\n=== RESULT ===');
  console.log('ok:', result.ok);
  if (!result.ok) {
    console.log('error:', result.error);
  }
  console.log('stats:', JSON.stringify(result.stats, null, 2));
  if (result.output) {
    console.log('\nOutput length:', result.output.length);
  }
}

test().catch(e => console.error('Error:', e.message, e.stack));