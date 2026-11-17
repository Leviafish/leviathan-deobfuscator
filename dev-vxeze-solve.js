'use strict';
// dev-vxeze-solve.js -- recover the per-block word-decode key material.
//
// The word decode is:
//   mix  = (61874 + blk*20638 + ins*27241 + blk*ins*1836 + srcPos*561 + kx*519) % 2^32
//   mix  = bxor(mix, 1412000199)
//   dec  = bxor(word, mix)
// with kx = bxor(key1, key2).  Given the runtime ground truth (word, dec,
// srcPos) we can SOLVE for kx per instruction and check whether it is
// constant per block -- no guessing required.
const fs = require('fs');
const path = require('path');

const DUMP = path.resolve(__dirname, 'out', 'vxeze-dump.txt');
const PROTO = path.resolve(__dirname, 'out', 'vxeze-proto.json');

const M32 = 0x100000000;
const mod = (x) => ((x % M32) + M32) % M32;
const bxor = (a, b) => (a ^ b) >>> 0;

// modular inverse of 519 mod 2^32 (519 is odd -> invertible), via BigInt
function invMod2_32(a) {
  const A = BigInt(a);
  const N = 1n << 32n;
  let x = A % N;
  for (let i = 0; i < 6; i++) x = (x * (2n - A * x)) % N;
  return Number(((x % N) + N) % N);
}
const INV519 = invMod2_32(519);
console.log('inv(519) mod 2^32 = ' + INV519 + '  (check: ' + mod(519 * INV519) + ')');
console.log('');

const txt = fs.readFileSync(DUMP, 'utf8');
const rows = [];
for (const line of txt.split(/\r?\n/)) {
  if (!line.startsWith('__VXI__')) continue;
  const p = line.split('\t');
  rows.push({
    blk: Number(p[1]) - 1,
    ins: Number(p[2]) - 1,
    word: Number(p[3]) >>> 0,
    dec: Number(p[4]) >>> 0,
    op: Number(p[5]),
    srcPos: Number(p[6]) >>> 0,
  });
}
console.log('instruction rows: ' + rows.length);

const proto = JSON.parse(fs.readFileSync(PROTO, 'utf8'));
const blocks = proto['518318'];
const blockKeys = new Map();
for (const k of Object.keys(blocks)) {
  const b = blocks[k];
  blockKeys.set(Number(k) - 1, b['303498'] >>> 0);
}

// --- solve kx per instruction ----------------------------------------------
const perBlock = new Map();
let mismatches = 0;
for (const r of rows) {
  const mix = bxor(r.word, r.dec);
  const mixRaw = bxor(mix, 1412000199);
  const base = mod(61874
    + (r.blk + 1) * 20638
    + (r.ins + 1) * 27241
    + (r.blk + 1) * (r.ins + 1) * 1836
    + mod(r.srcPos) * 561);
  const kx = mod(mod(mixRaw - base) * INV519) >>> 0;
  if (!perBlock.has(r.blk)) perBlock.set(r.blk, new Map());
  const m = perBlock.get(r.blk);
  m.set(kx, (m.get(kx) || 0) + 1);
  // round-trip check
  const rebuilt = bxor(mixRaw, 0);
  const checkMix = mod(base + kx * 519);
  if (checkMix !== mixRaw) mismatches++;
}
console.log('equation mismatches over all rows: ' + mismatches);
console.log('');

console.log('blk  distinct kx values   counts                        key2=block[303498]  bxor(kx,key2)');
let allConst = true;
for (const blk of [...perBlock.keys()].sort((a, b) => a - b)) {
  const m = perBlock.get(blk);
  const vals = [...m.entries()].sort((a, b) => b[1] - a[1]);
  if (vals.length !== 1) allConst = false;
  const key2 = blockKeys.get(blk);
  const parts = vals.slice(0, 4).map(([v, n]) => v + 'x' + n).join(' ');
  console.log(
    String(blk).padStart(3) + '  ' + String(vals.length).padStart(15) + '   ' + parts.padEnd(32) +
    '  ' + String(key2).padStart(18) + '  ' + (vals.length === 1 ? String(bxor(vals[0][0], key2) >>> 0).padStart(12) : '')
  );
}
console.log('');
console.log('kx constant within every block: ' + (allConst ? 'YES' : 'NO'));
