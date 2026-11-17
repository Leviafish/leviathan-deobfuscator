'use strict';
// dev-vxeze-deep.js — deep structure scan of the Vxeze sample.
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

function dec(s) {
  return s.replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\(\d{1,3})/g, (_, d) => String.fromCharCode(parseInt(d, 10)));
}

// the long literal
const longRe = /"([^"]{5000,})"/g;
let m;
while ((m = longRe.exec(body)) !== null) {
  console.log('LONG LITERAL at offset ' + m.index + ' length ' + m[1].length);
  const alphabet = m[1];
  console.log('  first 80 : ' + JSON.stringify(alphabet.slice(0, 80)));
  console.log('  last  40 : ' + JSON.stringify(alphabet.slice(-40)));
  console.log('  unique   : ' + new Set(alphabet).size);
  console.log('  --- 1200 chars BEFORE ---');
  console.log(dec(body.slice(Math.max(0, m.index - 1200), m.index)));
  console.log('  --- 600 chars AFTER ---');
  console.log(dec(body.slice(m.index + m[1].length, m.index + m[1].length + 600)));
}
console.log('');

// every long-ish literal (potential payload parts), with context
console.log('=== literals over 120 chars ===');
const litRe = /"((?:[^"\\]|\\.)*)"/g;
while ((m = litRe.exec(body)) !== null) {
  if (m[1].length < 120) continue;
  console.log('offset ' + m.index + ' len ' + m[1].length + ' : ' + JSON.stringify(dec(m[1]).slice(0, 100)));
}
console.log('');

// find the Luau error-message strings -> they tell us which VM dialect
const errMsgs = [...body.matchAll(/"((?:[^"\\]|\\.)*)"/g)]
  .map((x) => dec(x[1]))
  .filter((s) => /invalid |attempt to |malformed|expected|unknown |cannot /.test(s));
console.log('=== VM error messages (' + errMsgs.length + ') ===');
[...new Set(errMsgs)].forEach((s) => console.log('   ' + JSON.stringify(s)));
