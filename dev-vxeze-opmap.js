'use strict';
// dev-vxeze-opmap.js -- map every Vxeze opcode index to its dispatch branch.
//
// The interpreter computes a dispatch key from the opcode index:
//   A = (((op*52+89)%257)*18526
//        + ((blk*9+ins*85+op*91+163)%257)*16530
//        + ((blk*27263+ins*25052+op*23380+54611)%65521)*1635
//        + 41774) % 65521
//   B = (blk*9+ins*85+op*91+163) % 257
//   C = (blk*27263+ins*25052+op*23380+54611) % 65521
//   hash = ((A - B*16530 - C*1635 - 41774) % 65521) * 38879 % 65521
// The blk/ins terms cancel exactly, so hash depends only on the opcode index.
// This script verifies that cancellation numerically for every (blk,ins,op).
const fs = require('fs');
const path = require('path');

const DEC = path.resolve(__dirname, 'out', 'vxeze-decoded.lua');
const DUMP = path.resolve(__dirname, 'out', 'vxeze-dump.txt');

function rawHash(op, blk, ins) {
  const A = ((((op * 52 + 89) % 257) * 18526
    + ((blk * 9 + ins * 85 + op * 91 + 163) % 257) * 16530
    + ((blk * 27263 + ins * 25052 + op * 23380 + 54611) % 65521) * 1635
    + 41774) % 65521 + 65521) % 65521;
  const B = (blk * 9 + ins * 85 + op * 91 + 163) % 257;
  const C = (blk * 27263 + ins * 25052 + op * 23380 + 54611) % 65521;
  const t = ((A - B * 16530 - C * 1635 - 41774) % 65521 + 65521) % 65521;
  return (t * 38879) % 65521;
}

// --- verify the cancellation claim over a wide sample -----------------------
let bad = 0;
for (let op = 0; op < 82; op++) {
  for (const [blk, ins] of [[0, 0], [1, 0], [1, 1], [5, 17], [34, 99], [1000, 2000]]) {
    if (rawHash(op, blk, ins) !== rawHash(op, 0, 0)) bad++;
  }
}
console.log('cancellation check: ' + (bad === 0 ? 'PASS (0 mismatches over 492 samples)' : 'FAIL (' + bad + ')'));
console.log('');

// --- opcode table from the runtime dump -------------------------------------
const txt = fs.readFileSync(DUMP, 'utf8');
const ops = [];
for (const line of txt.split(/\r?\n/)) {
  const m = /^__VXOP__(\d+)\t/.exec(line);
  if (!m) continue;
  const p = line.split('\t');
  ops.push({ idx: Number(m[1]) - 1, name: p[1], fmt: Number(p[2]), push: Number(p[3]), wide: p[4] === 'true' });
}
console.log('opcodes from runtime dump: ' + ops.length);
if (ops.length !== 83) throw new Error('expected 83 opcodes, got ' + ops.length);

// --- branch conditions from the decoded interpreter --------------------------
const lines = fs.readFileSync(DEC, 'utf8').split(/\r?\n/);
const branch = new Map();
for (let i = 0; i < lines.length; i++) {
  const m = /_YboS\s*==\s*(\d+)/.exec(lines[i]);
  if (m) branch.set(Number(m[1]), i + 1);
}
console.log('branch conditions found: ' + branch.size);
console.log('');

// --- map ---------------------------------------------------------------------
const rows = [];
for (const o of ops) {
  const h = rawHash(o.idx, 0, 0);
  rows.push({ ...o, hash: h, line: branch.get(h) || null });
}
rows.sort((a, b) => (a.line || 99999) - (b.line || 99999));

console.log('idx  hash   fmt push wide  branch@  name');
const missing = [];
for (const r of rows) {
  if (!r.line) missing.push(r);
  console.log(
    String(r.idx).padStart(3) + '  ' + String(r.hash).padStart(5) + '   ' + r.fmt + '   ' +
    String(r.push).padStart(2) + '  ' + (r.wide ? 'Y' : '.') + '   ' +
    String(r.line || '-').padStart(6) + '  ' + r.name
  );
}
console.log('');
console.log('opcodes with NO branch (fall through to the error arm): ' + missing.length);
for (const m of missing) console.log('  idx=' + m.idx + ' hash=' + m.hash + ' fmt=' + m.fmt + ' name=' + m.name);

// --- usage frequency across the whole payload --------------------------------
const freq = new Map();
for (const line of txt.split(/\r?\n/)) {
  if (!line.startsWith('__VXI__')) continue;
  const p = line.split('\t');
  const op = Number(p[4]);
  freq.set(op, (freq.get(op) || 0) + 1);
}
console.log('');
console.log('=== opcode usage frequency (all 2664 instructions) ===');
const fl = [...freq.entries()].sort((a, b) => b[1] - a[1]);
let total = 0;
for (const [op, n] of fl) total += n;
console.log('distinct opcodes used: ' + fl.length + '   total instructions: ' + total);
const byName = new Map(rows.map((r) => [r.idx, r]));
for (const [op, n] of fl) {
  const r = byName.get(op);
  console.log('  idx=' + String(op).padStart(3) + '  x' + String(n).padStart(4) +
    '  fmt=' + r.fmt + ' push=' + r.push + ' wide=' + (r.wide ? 'Y' : '.') +
    '  branch@' + String(r.line).padStart(5) + '  ' + r.name);
}
