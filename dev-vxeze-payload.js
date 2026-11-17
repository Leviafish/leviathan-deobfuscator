'use strict';
// dev-vxeze-payload.js -- correlate the decoded proto with the raw payload bytes.
const fs = require('fs');
const path = require('path');

const bin = fs.readFileSync(path.resolve(__dirname, 'out', 'vxeze-payload.bin'));
const proto = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'out', 'vxeze-proto.json'), 'utf8'));

const CONST_KEY = '___I1___II1_____I____';
const CODE_KEY = '518318';

const offsets = Object.keys(proto[CONST_KEY]).map((k) => proto[CONST_KEY][k]).sort((a, b) => a - b);
console.log('payload size : ' + bin.length);
console.log('constant offsets: ' + offsets.length + '  first=' + offsets[0] + '  last=' + offsets[offsets.length - 1]);
console.log('all: ' + offsets.join(','));
console.log('');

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

console.log('=== payload [0..256] ===');
console.log(hexdump(bin, 0, 256));
console.log('');

console.log('=== bytes at the first 24 constant offsets ===');
for (const off of offsets.slice(0, 24)) {
  const slice = bin.slice(off, off + 48);
  let asc = '';
  for (const b of slice) asc += (b >= 32 && b < 127) ? String.fromCharCode(b) : '.';
  console.log('  @' + String(off).padStart(6) + ' : ' + asc + '   | ' + slice.toString('hex').slice(0, 48));
}
console.log('');

const instrs = proto[CODE_KEY];
const keys = Object.keys(instrs).map(Number).sort((a, b) => a - b);
console.log('=== instruction records (35) ===');
console.log('idx  303498       373748  489009  601308  904641  Il______1l508  j___iii_l1__________111  jlIIlIlIllIOIl47  _olIlIIllIllIIjlllli  ollll1IlIllIl1ll1446');
for (const k of keys) {
  const r = instrs[k];
  console.log(
    String(k).padStart(3) + '  ' +
    String(r['303498']).padStart(11) + '  ' +
    String(r['373748']).padStart(6) + '  ' +
    String(r['489009']).padStart(6) + '  ' +
    String(r['601308']).padStart(6) + '  ' +
    String(r['904641']).padStart(6) + '  ' +
    String(r['Il______1l508']).padStart(13) + '  ' +
    String(r['j___iii_l1__________111']).padStart(21) + '  ' +
    String(r['jlIIlIlIllIOIl47']).padStart(15) + '  ' +
    String(r['_olIlIIllIllIIjlllli']).padStart(20) + '  ' +
    String(r['ollll1IlIllIl1ll1446']).padStart(18)
  );
}
console.log('');

// gaps between the three offsets of each record, and the payload bytes there
console.log('=== payload region of record 1 ===');
const r1 = instrs['1'];
console.log('jlIIlIlIllIOIl47=' + r1['jlIIlIlIllIOIl47'] + ' Il______1l508=' + r1['Il______1l508'] + ' j___iii=' + r1['j___iii_l1__________111']);
console.log(hexdump(bin, r1['jlIIlIlIllIOIl47'], 160));
console.log('');
console.log('=== payload region of record 35 ===');
const r35 = instrs['35'];
console.log(hexdump(bin, r35['jlIIlIlIllIOIl47'], 160));
