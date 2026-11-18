const core = require('./core');

async function test() {
  const src = 'print("hi")\n';
  console.log('Testing obfuscateVerified of:', JSON.stringify(src));
  
  const result = await core.obfuscateVerified(src, { 
    preset: 'maximum',
    seed: 123,
    antiHook: false,
    antiDebug: false,
    antiTamper: false,
    strictHooks: false,
    vmHarden: false,
    vmForceFallbackEnv: true,
  });
  
  console.log('\n=== OBFUSCATE VERIFIED RESULT ===');
  console.log('ok:', result.ok);
  if (!result.ok) {
    console.log('error:', result.error);
  }
  console.log('stats:', JSON.stringify(result.stats, null, 2));
}

test().catch(e => console.error('Error:', e.message, e.stack));