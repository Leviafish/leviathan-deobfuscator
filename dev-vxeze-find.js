'use strict';
// dev-vxeze-find.js — locate the key symbols in the Vxeze sample and print
// their definition sites, so the decode path can be reconstructed exactly.
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

function dec(s) {
  return s.replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\(\d{1,3})/g, (_, d) => String.fromCharCode(parseInt(d, 10)));
}

const NAMES = [
  '_o__IIIl____llII____IlllII',   // base85 source data
  '_lIlIIIjIIjllIlI',              // byte -> alphabet index
  'ij__i_Ij______j',               // the cipher (decrypt)
  '_o__II___0Oll',                 // base85 decoded buffer
  'IlIolI0lllIoOlIIl',             // handler table
  'ijIlolll00II',                  // constant
  'jlllljjlIIIlIIlIliiIlj',        // constant
  'ollljIllIlIIlI',                // big table 1
  'joOOO0iil',                     // big table 2
  'iIlOIoI0o',                     // bit32.bxor
  'loIllIIIO0Oo',                  // 6
  'lIO1I_1oo__I',                  // debug.info
  'iIlOi0ollllIIllIoljj',          // env table
  '_1ll___Illll7608',              // VM entry key
];

for (const nm of NAMES) {
  const re = new RegExp('(?:local\\s+)?' + nm.replace(/[$]/g, '\\$') + '\\s*=', 'g');
  const hits = [];
  let m;
  while ((m = re.exec(body)) !== null) hits.push(m.index);
  console.log(nm.padEnd(26) + ' defs at: ' + (hits.length ? hits.join(', ') : 'NOT FOUND (local or field)'));
  // count all occurrences
  let count = 0;
  const occ = new RegExp(nm.replace(/[$]/g, '\\$'), 'g');
  while ((m = occ.exec(body)) !== null) count++;
  console.log(' '.repeat(26) + ' occurrences: ' + count);
}
console.log('');

// print the region that DEFINES the base85 data and the lookup table
function show(label, startNeedle, len) {
  const i = body.indexOf(startNeedle);
  if (i < 0) { console.log('!! ' + label + ' not found'); return; }
  console.log('=== ' + label + ' @ ' + i + ' ===');
  console.log(dec(body.slice(i, i + len)));
  console.log('');
}
show('lookup table _lIlIIIjIIjllIlI', 'local\t_lIlIIIjIIjllIlI', 900);
show('base85 data _o__IIIl____llII____IlllII', 'local\t_o__IIIl____llII____IlllII', 400);
show('cipher ij__i_Ij______j', 'local\tij__i_Ij______j', 1400);
