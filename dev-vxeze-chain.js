'use strict';
// dev-vxeze-chain.js -- extract the opcode dispatch chain and the name hash.
//
// The interpreter dispatches on _YboS = hash(opcodeName) - _Ybok, so the
// semantics of each of the 82 opcodes is a branch in one big if/elseif chain.
// This script lists every branch condition with its source line, plus the
// hash function itself, so the chain can be translated systematically.
const fs = require('fs');
const path = require('path');

const DEC = path.resolve(__dirname, 'out', 'vxeze-decoded.lua');
const lines = fs.readFileSync(DEC, 'utf8').split(/\r?\n/);

console.log('=== branch conditions (_YboS == N) ===');
let n = 0;
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  const m = /_YboS\s*==\s*(\d+)/.exec(l);
  if (m) {
    n++;
    console.log(String(i + 1).padStart(5) + '  _YboS==' + m[1].padEnd(5));
  }
}
console.log('total branch conditions: ' + n);
console.log('');

console.log('=== _Ybod (mod 9) buckets ===');
let b = 0;
for (let i = 0; i < lines.length; i++) {
  if (/_Ybod\s*==\s*\d/.test(lines[i])) {
    b++;
    console.log(String(i + 1).padStart(5) + '  ' + lines[i].trim());
  }
}
console.log('total mod-9 buckets: ' + b);
console.log('');

console.log('=== other comparands in the chain ===');
const seen = new Map();
for (let i = 2600; i < 3800 && i < lines.length; i++) {
  const l = lines[i];
  for (const m of l.matchAll(/_Ybo[A-Za-z]*\s*==\s*(\d+)/g)) {
    const k = m[0].replace(/\s+/g, '');
    if (!seen.has(k)) seen.set(k, []);
    seen.get(k).push(i + 1);
  }
}
for (const [k, v] of seen) console.log('  ' + k.padEnd(22) + ' x' + v.length + '  first@' + v[0]);
console.log('');

console.log('=== hash function _YbXh ===');
for (let i = 0; i < lines.length; i++) {
  if (/_YbXh/.test(lines[i]) && /(local\s+)?function\s+_YbXh|_YbXh\s*=\s*function/.test(lines[i])) {
    console.log('def at line ' + (i + 1));
    for (let j = i; j < Math.min(i + 60, lines.length); j++) console.log(String(j + 1).padStart(5) + ': ' + lines[j]);
    break;
  }
}
console.log('');
console.log('=== all _YbXh mentions ===');
for (let i = 0; i < lines.length; i++) {
  if (/_YbXh/.test(lines[i])) console.log(String(i + 1).padStart(5) + ': ' + lines[i].trim());
}
