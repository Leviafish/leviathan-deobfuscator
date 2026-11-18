const core = require('../core');
const fs = require('fs');

const src = [
  'local t = { a = 1, b = 2 }',
  'local function pick(k) return t[k] end',
  'for i = 1, 5 do t[i] = i * 3 end',
  'print(t.a, t.b, t[5], pick("a"))',
  'local same = { same = 7 }',
  'print(same.same)',
].join('\n') + '\n';

const r = core.obfuscate(src, { preset: 'maximum', seed: 42, antiHook: true, antiTamper: true, antiDebug: true });
if (r.ok) {
  fs.writeFileSync('../out/_debug_names.lua', r.output);
  console.log('Output length:', r.output.length);
  const lines = r.output.split('\n');
  console.log('Line 320-330:');
  for (let i = 318; i <= 325; i++) console.log((i+1) + ': ' + lines[i]);
} else {
  console.log('Error:', r.error);
}