'use strict';
// dev-vxeze-freq.js -- exact opcode frequency from the runtime dump.
const fs = require('fs');
const path = require('path');

const txt = fs.readFileSync(path.resolve(__dirname, 'out', 'vxeze-dump.txt'), 'utf8');
const freq = new Map();
let lines = 0;
const weird = new Map();
for (const line of txt.split(/\r?\n/)) {
  if (!line.startsWith('__VXI__')) continue;
  lines++;
  const p = line.split('\t');
  const op = Number(p[4]);
  if (!Number.isInteger(op) || op < 0 || op > 82) {
    const k = JSON.stringify(p);
    weird.set(k, (weird.get(k) || 0) + 1);
    continue;
  }
  freq.set(op, (freq.get(op) || 0) + 1);
}
console.log('instruction lines: ' + lines);
console.log('in-range opcodes: ' + [...freq.values()].reduce((a, b) => a + b, 0));
console.log('distinct in-range opcodes: ' + freq.size);
console.log('out-of-range lines: ' + [...weird.values()].reduce((a, b) => a + b, 0));
for (const [k, n] of [...weird.entries()].slice(0, 10)) console.log('  x' + n + '  ' + k);
console.log('');
const fl = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
for (const [op, n] of fl) console.log('  idx=' + String(op).padStart(3) + '  x' + String(n).padStart(4));
