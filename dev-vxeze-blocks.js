'use strict';
// dev-vxeze-blocks.js -- locate the block code regions empirically.
//
// The ground-truth dump gives every block's instruction words; this searches
// the container for the window that reproduces them, which pins down the
// block header layout without guessing.
const fs = require('fs');
const path = require('path');

const bin = fs.readFileSync(path.resolve(__dirname, 'out', 'vxeze-transformed-0.bin'));
const dump = fs.readFileSync(path.resolve(__dirname, 'out', 'vxeze-dump.txt'), 'utf8');

const blocks = new Map();
for (const line of dump.split(/\r?\n/)) {
  if (!line.startsWith('__VXI__')) continue;
  const p = line.split('\t');
  const bi = Number(p[0].slice('__VXI__'.length));
  const ii = Number(p[1]);
  if (!blocks.has(bi)) blocks.set(bi, []);
  blocks.get(bi).push({ ii, raw: Number(p[2]) >>> 0, op: Number(p[4]) });
}

function wordLE(buf, off) {
  return (buf[off] | (buf[off + 1] << 8) | (buf[off + 2] << 16) | (buf[off + 3] << 24)) >>> 0;
}
function wordBE(buf, off) {
  return ((buf[off] << 24) | (buf[off + 1] << 16) | (buf[off + 2] << 8) | buf[off + 3]) >>> 0;
}

const results = [];
for (const [bi, ins] of [...blocks.entries()].sort((a, b) => a[0] - b[0])) {
  const target = ins[0].raw;
  const hitsLE = [];
  const hitsBE = [];
  for (let off = 0; off + 4 <= bin.length; off++) {
    if (wordLE(bin, off) === target) hitsLE.push(off);
    if (wordBE(bin, off) === target) hitsBE.push(off);
  }
  // also try the SECOND instruction in case the first is a wide continuation
  const second = ins.length > 1 ? ins[1].raw : null;
  const hits2LE = [];
  const hits2BE = [];
  if (second !== null) {
    for (let off = 0; off + 4 <= bin.length; off++) {
      if (wordLE(bin, off) === second) hits2LE.push(off);
      if (wordBE(bin, off) === second) hits2BE.push(off);
    }
  }
  results.push({
    bi,
    count: ins.length,
    raw0: target,
    le: hitsLE.slice(0, 4),
    be: hitsBE.slice(0, 4),
    raw1: second,
    le2: hits2LE.slice(0, 4),
    be2: hits2BE.slice(0, 4),
  });
}

console.log('blk  count  raw0           LE hits                BE hits                raw1           LE2 hits');
for (const r of results) {
  console.log(
    String(r.bi).padStart(3) + '  ' + String(r.count).padStart(5) + '  ' +
    String(r.raw0).padStart(11) + '  ' + JSON.stringify(r.le).padEnd(19) + '  ' +
    JSON.stringify(r.be).padEnd(19) + '  ' + String(r.raw1).padStart(11) + '  ' + JSON.stringify(r.le2)
  );
}
console.log('');
console.log('ground-truth code offsets (jlIIlIlIllIOIl47):');
const gtBlocks = [];
for (const line of dump.split(/\r?\n/)) {
  if (!line.startsWith('__VXB__')) continue;
  const p = line.split('\t');
  gtBlocks.push({
    bi: Number(p[0].slice('__VXB__'.length)),
    count: Number(p[1]),
    lineInfoLen: Number(p[2]),
    p373748: Number(p[3]),
    olIl: Number(p[4]),
    ollll: Number(p[5]),
    key: Number(p[6]),
    codeOffset: Number(p[7]),
    lineInfoOffset: Number(p[8]),
  });
}
for (const g of gtBlocks) console.log('  bi=' + g.bi + ' count=' + g.count + ' lineInfoLen=' + g.lineInfoLen + ' codeOffset=' + g.codeOffset + ' lineInfoOffset=' + g.lineInfoOffset);

console.log('');
console.log('=== found vs reported code offset, and the bytes before it ===');
for (const r of results) {
  const g = gtBlocks.find((x) => x.bi === r.bi);
  if (!g) continue;
  const found = r.le[0];
  const pre = bin.slice(Math.max(0, found - 14), found).toString('hex').replace(/(..)/g, '$1 ').trim();
  console.log(
    'bi=' + String(r.bi).padStart(2) +
    ' reported=' + String(g.codeOffset).padStart(6) +
    ' found=' + String(found).padStart(6) +
    ' match=' + (found === g.codeOffset ? 'YES' : 'no') +
    '  bytesBefore=[' + pre + ']'
  );
}
