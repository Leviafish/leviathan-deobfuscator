const core = require('../core');
const harness = require('../core/obfuscate/harness');
const fs = require('fs');

const tc = harness.CORPUS.find(c => c.name === 'names-and-tables');
console.log('Test case:', tc.name);
console.log('Source length:', tc.source.length);

const r = core.obfuscate(tc.source, { preset: 'maximum', seed: 42, antiHook: true, antiTamper: true, antiDebug: true });
if (r.ok) {
  fs.writeFileSync('out/_debug_names.lua', r.output);
  console.log('Output length:', r.output.length);
  const lines = r.output.split('\n');
  console.log('Line 320-330:');
  for (let i = 318; i <= 325; i++) console.log((i+1) + ': ' + lines[i]);
} else {
  console.log('Error:', r.error);
}