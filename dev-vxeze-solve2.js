'use strict';
// dev-vxeze-solve2.js -- test the word-decode equation against ground truth.
//
// The runtime dump decoded every instruction with key1 == key2 == block key,
// so kx = bxor(key1,key2) = 0.  This checks the remaining terms exactly.
const fs = require('fs');
const path = require('path');

const DUMP = path.resolve(__dirname, 'out', 'vxeze-dump.txt');
const PROTO = path.resolve(__dirname, 'out', 'vxeze-proto.json');

const M32 = 0x100000000;
const mod = (x) => ((x % M32) + M32) % M32;
const bxor = (a, b) => (a ^ b) >>> 0;

const txt = fs.readFileSync(DUMP, 'utf8');
const rows = [];
for (const line of txt.split(/\r?\n/)) {
  if (!line.startsWith('__VXI__')) continue;
  const p = line.split('\t');
  rows.push({
    bi: Number(p[0].slice('__VXI__'.length)),
    ii: Number(p[1]),
    word: Number(p[2]) >>> 0,
    dec: Number(p[3]) >>> 0,
    op: Number(p[4]),
    srcPos: Number(p[5]) >>> 0,
  });
}

const proto = JSON.parse(fs.readFileSync(PROTO, 'utf8'));
const blocks = proto['518318'];
const blockKey = new Map();
for (const k of Object.keys(blocks)) blockKey.set(Number(k), blocks[k]['303498'] >>> 0);

function base(blk, ins, srcPos) {
  return mod(61874
    + blk * 20638
    + ins * 27241
    + blk * ins * 1836
    + mod(srcPos) * 561);
}

let ok = 0, bad = 0;
const samples = [];
for (const r of rows) {
  const mix = bxor(r.word, r.dec);
  const mixRaw = bxor(mix, 1412000199);
  const b = base(r.bi, r.ii, r.srcPos);
  if (b === mixRaw) ok++;
  else {
    bad++;
    if (samples.length < 6) samples.push({ r, mixRaw, b, diff: mod(mixRaw - b) });
  }
}
console.log('kx=0 hypothesis:  ok=' + ok + '  bad=' + bad);
for (const s of samples) {
  console.log('  bi=' + s.r.bi + ' ii=' + s.r.ii + ' word=' + s.r.word + ' dec=' + s.r.dec +
    ' srcPos=' + s.r.srcPos + '  mixRaw=' + s.mixRaw + ' base=' + s.b + ' diff=' + s.diff +
    '  diff/519=' + (s.diff % 519 === 0 ? s.diff / 519 : 'n/a'));
}
console.log('');

// --- if kx != 0, is it constant per block? --------------------------------
function invMod2_32(a) {
  const A = BigInt(a);
  const N = 1n << 32n;
  let x = A % N;
  for (let i = 0; i < 6; i++) x = (x * (2n - A * x)) % N;
  return Number(((x % N) + N) % N);
}
const INV = invMod2_32(519);
const perBlock = new Map();
for (const r of rows) {
  const mix = bxor(bxor(r.word, r.dec), 1412000199);
  const diff = mod(mix - base(r.bi, r.ii, r.srcPos));
  const kx = mod(diff * INV) >>> 0;
  if (!perBlock.has(r.bi)) perBlock.set(r.bi, new Map());
  const m = perBlock.get(r.bi);
  m.set(kx, (m.get(kx) || 0) + 1);
}
console.log('per-block kx distribution (blockIdx as passed to the hook):');
for (const bi of [...perBlock.keys()].sort((a, b) => a - b)) {
  const vals = [...perBlock.get(bi).entries()].sort((a, b) => b[1] - a[1]);
  console.log('  bi=' + String(bi).padStart(3) + '  distinct=' + String(vals.length).padStart(3) +
    '  ' + vals.slice(0, 3).map(([v, n]) => v + 'x' + n).join(' ') +
    '   blockKey=' + blockKey.get(bi));
}
