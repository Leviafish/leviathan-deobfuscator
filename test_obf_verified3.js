const core = require('./core');

async function test() {
  const src = 'print("hi")\n';
  console.log('Testing obfuscateVerified WITH vmForceFallbackEnv: true...');
  
  const result = await core.obfuscateVerified(src, { 
    preset: 'maximum',
    seed: 123,
    vmForceFallbackEnv: true,  // This is what the bot now passes
  });
  
  console.log('\n=== RESULT ===');
  console.log('ok:', result.ok);
  if (!result.ok) {
    console.log('error:', result.error);
  }
  console.log('stats:', JSON.stringify(result.stats, null, 2));
}

test().catch(e => console.error('Error:', e.message, e.stack));