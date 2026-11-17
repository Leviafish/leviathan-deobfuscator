'use strict';
// dev-vxeze-find2.js — locate specific symbols and print their raw context.
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

const names = process.argv.slice(2);
for (const nm of names) {
  console.log('########## ' + nm + ' ##########');
  let i = 0;
  let n = 0;
  while ((i = body.indexOf(nm, i)) >= 0 && n < 6) {
    console.log('@' + i + '  ...' + body.slice(Math.max(0, i - 150), i + 150).replace(/\t/g, ' -> ') + '...');
    console.log('');
    i += nm.length; n++;
  }
  if (n === 0) console.log('  (not found)');
}
