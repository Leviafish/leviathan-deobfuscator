const core = require('../core');
const { runLuau } = require('../core/obfuscate/runner');
const fs = require('fs');

const src = [
  'local t = { a = 1, b = 2 }',
  'local function pick(k) return t[k] end',
  'for i = 1, 5 do t[i] = i * 3 end',
  'print(t.a, t.b, t[5], pick("a"))',
  'local same = { same = 7 }',
  'print(same.same)',
].join('\n') + '\n';

(async () => {
  for (const seed of [1, 2, 3, 4, 42]) {
    console.log('\n=== Seed', seed, '===');
    const r = core.obfuscate(src, { preset: 'maximum', seed });
    console.log('ok:', r.ok);
    if (r.ok) {
      fs.writeFileSync(`../out/_debug_seed${seed}.lua`, r.output);
      const res = await runLuau(r.output, 10000);
      console.log('Run ok:', res.ok, 'exitCode:', res.exitCode);
      console.log('Stdout:', JSON.stringify(res.stdout));
      console.log('Error:', res.error);
    } else {
      console.log('Error:', r.error);
    }
  }
})();