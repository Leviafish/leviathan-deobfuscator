'use strict';
// dev-vxeze-key.js -- find the value of l_1__1I1 (the base85 key seed).
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

console.log('=== l_1__1I1 sites ===');
let i = 0;
while ((i = body.indexOf('l_1__1I1', i)) >= 0) {
  console.log('@' + i + '  ...' + body.slice(Math.max(0, i - 110), i + 110).replace(/\t/g, ' -> ') + '...');
  console.log('');
  i += 8;
}

// solve  (x*78385 + 338112) % 2^32 == 1722131452
const M = 4294967296n;
const A = 78385n;
const B = 338112n;
const target = 1722131452n;
// modular inverse of A mod 2^32 (odd A)
function invMod2_32(a) {
  // Newton iteration
  let x = 1n;
  for (let k = 0; k < 6; k++) x = (x * (2n - a * x)) & 0xffffffffn;
  return x & 0xffffffffn;
}
const inv = invMod2_32(A);
const x = ((target - B) & 0xffffffffn) * inv & 0xffffffffn;
console.log('inv(78385) mod 2^32 = ' + inv);
console.log('x such that (x*78385+338112) mod 2^32 == 1722131452 : ' + x);
console.log('check: ' + ((x * A + B) & 0xffffffffn));
console.log('');

// and the actual computed value with l_1__1I1 = 17
const v17 = (17n * A + B) & 0xffffffffn;
console.log('with l_1__1I1 = 17 -> I00loljll = ' + v17);
console.log('  bxor(1670657, 1722131452) & 255 = ' + (Number(v17 ^ 1722131452n) & 255));
console.log('  bxor(target, target) & 255       = ' + (Number(1722131452n ^ 1722131452n) & 255));
