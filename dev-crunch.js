'use strict';

const fs = require('fs');
const path = require('path');

const tracePath = process.argv[2];
if (!tracePath) {
  console.error('usage: node dev-crunch.js <trace.txt> [outdir]');
  process.exit(1);
}
const outDir = process.argv[3] || path.dirname(tracePath);

const raw = fs.readFileSync(tracePath, 'utf8');
const lines = raw.split(/\r?\n/);

const hbs = [];
const cnts = [];
const sby = [];
const sbs = [];
const sch = [];
const libR = [];
const lib = [];
const gv = [];
const dumps = new Map();
const caps = new Map();
let err = null;
let endLine = null;

for (const line of lines) {
  if (line.startsWith('@HB@')) hbs.push(line.slice(4));
  else if (line.startsWith('@CNT@')) cnts.push(line.slice(5));
  else if (line.startsWith('@SBY@')) sby.push(line.slice(5));
  else if (line.startsWith('@SBS@')) sbs.push(line.slice(5));
  else if (line.startsWith('@SCH@')) sch.push(line.slice(5));
  else if (line.startsWith('@LIBR@')) libR.push(line.slice(6));
  else if (line.startsWith('@LIB@')) lib.push(line.slice(5));
  else if (line.startsWith('@GV@')) gv.push(line.slice(4));
  else if (line.startsWith('@BDUMPN@')) {
    const p = line.split('@');
    dumps.set(+p[2], { len: +p[3], parts: new Map() });
  } else if (line.startsWith('@BDUMP@')) {
    const p = line.split('@');
    const d = dumps.get(+p[2]);
    if (d) d.parts.set(+p[3], p[4]);
  } else if (line.startsWith('@SCAPN@')) {
    const p = line.split('@');
    if (!caps.has(+p[2])) caps.set(+p[2], { len: +p[3], parts: new Map() });
  } else if (line.startsWith('@SCAP@')) {
    const p = line.split('@');
    const c = caps.get(+p[2]);
    if (c) c.parts.set(+p[3], p[4]);
  } else if (line.startsWith('@ERR@')) err = line.slice(5);
  else if (line.startsWith('@END@')) endLine = line.slice(5);
}

function unhex(hex) {
  const out = Buffer.alloc(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

console.log('=== RUN SUMMARY ===');
console.log('end: ' + endLine + '  err: ' + err);
console.log('heartbeats: ' + hbs.length);
for (const h of hbs) console.log('  HB ' + h);
console.log('final counters:');
for (const c of cnts) console.log('  CNT ' + c);

console.log('\n=== GLOBAL LOOKUPS (' + gv.length + ') ===');
console.log(gv.join(', '));

console.log('\n=== LIB CALLS (' + lib.length + ') + RETURNS ===');
for (let i = 0; i < lib.length; i++) {
  const r = libR[i] ? '  -> ' + libR[i] : '';
  console.log('  ' + lib[i] + r);
}

console.log('\n=== STRING.BYTE SAMPLES (' + sby.length + ') ===');
const lenHist = {};
const distinct = new Set();
for (const s of sby) {
  const p = s.split('@');
  const len = p[0];
  lenHist[len] = (lenHist[len] || 0) + 1;
  distinct.add(p[3] || '');
}
console.log('length histogram: ' + JSON.stringify(lenHist));
console.log('distinct payloads: ' + distinct.size);
for (let i = 0; i < Math.min(60, sby.length); i++) console.log('  ' + sby[i]);

console.log('\n=== STRING.SUB SAMPLES (' + sbs.length + ') ===');
for (let i = 0; i < Math.min(40, sbs.length); i++) console.log('  ' + sbs[i]);

console.log('\n=== STRING.CHAR SAMPLES (' + sch.length + ') ===');
const chHist = {};
for (const s of sch) {
  const n = s.length / 2;
  chHist[n] = (chHist[n] || 0) + 1;
}
console.log('output-size histogram: ' + JSON.stringify(chHist));
for (let i = 0; i < Math.min(60, sch.length); i++) console.log('  ' + sch[i]);

for (const [id, d] of dumps) {
  if (!d.parts.size) continue;
  const idxs = [...d.parts.keys()].sort((a, b) => a - b);
  let hex = '';
  for (const ix of idxs) hex += d.parts.get(ix);
  const buf = unhex(hex);
  const fp = path.join(outDir, 'bufdump_' + id + '_len' + d.len + '.bin');
  fs.writeFileSync(fp, buf);
  console.log('\nbuffer dump ' + id + ': ' + d.len + ' bytes -> ' + fp);
  const head = buf.slice(0, 96);
  console.log('  head: ' + head.toString('hex').match(/.{1,32}/g).join(' '));
  const printable = head.toString('utf8').replace(/[\x00-\x1f\x7f-\xff]/g, '.');
  console.log('  ascii: ' + printable);
}

for (const [id, c] of caps) {
  if (!c.parts.size || c.len < 256) continue;
  const idxs = [...c.parts.keys()].sort((a, b) => a - b);
  let hex = '';
  for (const ix of idxs) hex += c.parts.get(ix);
  const buf = unhex(hex);
  const fp = path.join(outDir, 'cap_' + id + '_len' + c.len + '.bin');
  fs.writeFileSync(fp, buf);
  console.log('\ncapture ' + id + ': ' + c.len + ' bytes -> ' + fp);
  console.log('  head: ' + buf.slice(0, 64).toString('hex'));
  console.log('  ascii: ' + buf.slice(0, 64).toString('utf8').replace(/[\x00-\x1f\x7f-\xff]/g, '.'));
}
