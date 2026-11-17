'use strict';
// dev-vxeze-container.js -- parse the Vxeze container layout.
const fs = require('fs');
const path = require('path');

const bin = fs.readFileSync(path.resolve(__dirname, 'out', 'vxeze-transformed-0.bin'));

function hexdump(buf, start, len) {
  const lines = [];
  for (let i = 0; i < len; i += 16) {
    const chunk = buf.slice(start + i, start + i + 16);
    let hex = '';
    let asc = '';
    for (let j = 0; j < 16; j++) {
      const b = chunk[j];
      if (b === undefined) { hex += '   '; asc += ' '; continue; }
      hex += b.toString(16).padStart(2, '0') + ' ';
      asc += (b >= 32 && b < 127) ? String.fromCharCode(b) : '.';
    }
    lines.push((start + i).toString().padStart(6) + '  ' + hex + ' |' + asc + '|');
  }
  return lines.join('\n');
}

function readVarint(buf, pos) {
  let value = 0;
  let shift = 0;
  let p = pos;
  while (p < buf.length) {
    const b = buf[p++];
    value += (b & 0x7f) * Math.pow(2, shift);
    if ((b & 0x80) === 0) return { value, next: p };
    shift += 7;
    if (shift > 35) throw new Error('varint too long at ' + pos);
  }
  throw new Error('varint truncated at ' + pos);
}

console.log('container size: ' + bin.length);
console.log('byte[0] = 0x' + bin[0].toString(16) + '   byte[1] = 0x' + bin[1].toString(16));
const cv = readVarint(bin, 2);
console.log('varint at [2] = ' + cv.value + '  (next byte index ' + cv.next + ')');
console.log('');

// --- constants --------------------------------------------------------------
let pos = cv.next;
const constants = [];
for (let i = 0; i < cv.value; i++) {
  const len = readVarint(bin, pos);
  const start = len.next;
  const end = start + len.value;
  constants.push({ index: i + 1, offset: start, length: len.value, text: bin.slice(start, end).toString('latin1') });
  pos = end;
}
console.log('constants parsed: ' + constants.length);
console.log('first 8:');
for (const c of constants.slice(0, 8)) console.log('  [' + c.index + '] @' + c.offset + ' len=' + c.length + '  ' + JSON.stringify(c.text));
console.log('last 3:');
for (const c of constants.slice(-3)) console.log('  [' + c.index + '] @' + c.offset + ' len=' + c.length + '  ' + JSON.stringify(c.text));
console.log('constants end at: ' + pos);
console.log('');

// --- compare with ground truth ---------------------------------------------
const dump = fs.readFileSync(path.resolve(__dirname, 'out', 'vxeze-dump.txt'), 'utf8');
const gt = [];
for (const line of dump.split(/\r?\n/)) {
  if (!line.startsWith('__VXC__')) continue;
  const p = line.split('\t');
  gt.push(p[1]);
}
console.log('ground-truth constants: ' + gt.length);
let mismatch = 0;
for (let i = 0; i < Math.min(gt.length, constants.length); i++) {
  if (gt[i] !== constants[i].text) {
    mismatch++;
    if (mismatch <= 5) console.log('  MISMATCH [' + (i + 1) + '] gt=' + JSON.stringify(gt[i]) + ' js=' + JSON.stringify(constants[i].text));
  }
}
console.log('constant mismatches: ' + mismatch);
console.log('');

console.log('=== container bytes after the constants ===');
console.log(hexdump(bin, pos, 192));
