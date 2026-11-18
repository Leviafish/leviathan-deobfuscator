const { obfuscate } = require('./core/obfuscate');

async function test() {
  const src = 'print("hi")\n';
  console.log('Testing obfuscation of:', JSON.stringify(src));
  
  const result = obfuscate(src, { 
    preset: 'maximum',
    seed: 123,
    antiHook: false,
    antiDebug: false,
    antiTamper: false,
    strictHooks: false,
    vmHarden: false,
    vmForceFallbackEnv: true,
  });
  
  console.log('\n=== OBFUSCATE RESULT ===');
  console.log('ok:', result.ok);
  if (!result.ok) {
    console.log('error:', result.error);
  }
  console.log('stats:', JSON.stringify(result.stats, null, 2));
  if (result.output) {
    console.log('\n=== OUTPUT (first 500 chars) ===');
    console.log(result.output.slice(0, 500));
  }
}

test().catch(e => console.error('Error:', e.message, e.stack));