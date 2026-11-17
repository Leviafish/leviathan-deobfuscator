'use strict';
// dev-vxeze-returns.js -- list every `return` in the chunk with its offset and
// a short context, so the early-exit paths can be found.
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

const from = Number(process.argv[2] || 0);
const to = Number(process.argv[3] || body.length);

const re = /\breturn\b/g;
let m;
let n = 0;
while ((m = re.exec(body)) !== null) {
  if (m.index < from || m.index > to) continue;
  n++;
  if (n > 80) { console.log('... more'); break; }
  console.log('@' + m.index + '  ...' + body.slice(Math.max(0, m.index - 110), m.index + 60).replace(/\t/g, ' -> ') + '...');
}
console.log('total in range: ' + n);
