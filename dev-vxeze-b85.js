'use strict';
// dev-vxeze-b85.js — implement the Vxeze base85 payload decoder in JS and
// dump the decoded bytes.
//
// The decoder (from the sample):
//   alphabet  = string.char(69,36,59,...)          -- 85 chars
//   data      = the long literal
//   outSize   = 17755
//   checks    = (107292985 + outSize*131) % 2147483629
//               then over the alphabet:  h = (h*257 + byte + i) % 2147483629
//               then over the data:      h = (h*257 + byte + 85 + i) % 2147483629
//               must equal 1659194035
//   decode    : every 5 chars -> 4 bytes, acc = acc*85 + ((idx + key) % 85)
//               where key = (IIIIIl1OllOO01 bxor 1722131452) & 255
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

// --- extract the alphabet from string.char(...) ---
const charRe = /local\s+I_l_____l__l_1l\s*=\s*string\.char\(([^)]*)\)/;
const cm = charRe.exec(body);
if (!cm) throw new Error('alphabet not found');
const alphabet = String.fromCharCode(...cm[1].split(',').map((x) => Number(x.trim())));
console.log('alphabet length: ' + alphabet.length + ' unique: ' + new Set(alphabet).size);
console.log('alphabet: ' + JSON.stringify(alphabet));

// --- extract the data string (the long literal assigned to _o__II___0Oll) ---
const dataM = /local\s+_o__II___0Oll\s*=\s*"([^"]*)"/.exec(body);
if (!dataM) throw new Error('payload string not found');
const data = dataM[1];
console.log('data length: ' + data.length);

// --- extract IIIIIl1OllOO01 ---
let keySrc = null;
const km = /local\s+IIIIIl1OllOO01\s*=\s*([^;\n]{1,200})/.exec(body);
if (km) keySrc = km[1];
console.log('IIIIIl1OllOO01 expr: ' + (keySrc || 'NOT FOUND'));

module.exports = { alphabet, data, keySrc, body };

if (require.main === module) {
  // where is IIIIIl1OllOO01 defined?
  const idx = body.indexOf('IIIIIl1OllOO01');
  console.log('');
  console.log('--- all IIIIIl1OllOO01 sites ---');
  let i = 0;
  let n = 0;
  while ((i = body.indexOf('IIIIIl1OllOO01', i)) >= 0 && n < 8) {
    console.log('@' + i + ': ' + body.slice(Math.max(0, i - 120), i + 120).replace(/\t/g, ' -> '));
    console.log('');
    i += 1; n++;
  }
}
