const fs = require('fs');
const path = require('path');

const STREAM = 'C:/Users/maiye/Downloads/source_deobfuscated/vm_bytecode_loader.bin';
const buf = fs.readFileSync(STREAM);

function readLEB(off) {
  let result = 0, shift = 1, pos = off;
  while (true) {
    const b = buf[pos++];
    result += (b & 127) * shift;
    if (b < 128) break;
    shift *= 128;
  }
  return { value: result, end: pos };
}

const magic = [buf[0], buf[1], buf[2]];
const hdr = readLEB(3);
console.log('magic: ' + magic.map(x => x.toString(16)).join(' ') + '  header LEB: ' + hdr.value + ' (ends @' + hdr.end + ')');

const items = [];
let pos = hdr.end;
let stringCount = 0;
while (pos < 7965) {
  const t = buf[pos];
  if (t === 245 || t === 208) {
    items.push({ type: t, off: pos, value: -buf[pos + 1] });
    pos += 2;
  } else if (t === 249) {
    const v = buf.readInt32LE(pos + 1);
    items.push({ type: t, off: pos, value: v });
    pos += 5;
  } else if (t === 239) {
    items.push({ type: t, off: pos, value: buf.readUInt16LE(pos + 1) });
    pos += 3;
  } else if (t === 130) {
    items.push({ type: t, off: pos, value: buf.readInt16LE(pos + 1) });
    pos += 3;
  } else if (t === 4) {
    items.push({ type: t, off: pos, value: buf.readUInt32LE(pos + 1) });
    pos += 5;
  } else if (t === 61) {
    items.push({ type: t, off: pos, value: buf.readDoubleLE(pos + 1) });
    pos += 9;
  } else if (t === 214) {
    items.push({ type: t, off: pos, value: buf.readFloatLE(pos + 1) });
    pos += 5;
  } else if (t === 147) {
    const lo = buf.readUInt32LE(pos + 1);
    const hi = buf.readUInt32LE(pos + 5);
    items.push({ type: t, off: pos, value: hi === 4294967295 ? lo - 4294967296 : lo + hi * 4294967296, lo, hi });
    pos += 9;
  } else if (t === 210) {
    items.push({ type: t, off: pos, value: -(buf[pos + 1] + buf[pos + 2] * 256) });
    pos += 3;
  } else if (t === 120) {
    const len = readLEB(pos + 1);
    const str = buf.slice(len.end, len.end + len.value).toString('latin1');
    items.push({ type: t, off: pos, value: str, len: len.value });
    pos = len.end + len.value;
    stringCount++;
  } else if (t === 139 || t === 110) {
    items.push({ type: t, off: pos, value: null });
    pos += 1;
  } else {
    console.log('UNKNOWN type ' + t + ' @' + pos + ' — stopping constants walk');
    break;
  }
}
console.log('constants walked: ' + items.length + ' items, ended @' + pos + ' (strings: ' + stringCount + ')');

const logLines = fs.readFileSync('D:/Ommi-Deobfuscator/dev_itemlog.txt', 'utf8').split('\n');
const logItems = [];
for (const l of logLines) {
  const m = l.match(/^t(\d+)@(\d+)(?:=(-?\d+))?(?: str\[(.*?)\])?/);
  if (m) logItems.push({ type: +m[1], off: +m[2], num: m[3] !== undefined ? +m[3] : null, str: m[4] });
}
let mism = 0;
const n = Math.min(items.length, logItems.length);
for (let i = 0; i < n; i++) {
  const a = items[i], b = logItems[i];
  if (a.off !== b.off || a.type !== b.type) { mism++; if (mism < 6) console.log('LOG MISMATCH ' + i + ': mine t' + a.type + '@' + a.off + ' vs log t' + b.type + '@' + b.off); }
}
console.log('item log cross-check: ' + n + ' compared, mismatches: ' + mism);

const INSTR_START = 7965;
const INSTR_COUNT = Math.floor((72565 - INSTR_START) / 4);
console.log('instruction count: ' + INSTR_COUNT);

const opcodes = new Array(INSTR_COUNT + 1).fill(0);
const cArr = new Array(INSTR_COUNT + 1).fill(0);
const RArr = new Array(INSTR_COUNT + 1).fill(0);
const xArr = new Array(INSTR_COUNT + 1).fill(0);
const DArr = new Array(INSTR_COUNT + 1).fill(null);
const eArr = new Array(INSTR_COUNT + 1).fill(null);
const IArr = new Array(INSTR_COUNT + 1).fill(null);
const patches = [];

function resolveByte(byte, i, constTarget, arithTarget) {
  const T = byte & 7, V = byte >> 3;
  if (T === 1) arithTarget[i] = i + V;
  else if (T === 4) arithTarget[i] = i - V;
  else arithTarget[i] = V;
  if (T === 0) constTarget[i] = { poolRef: V };
  else if (T === 2) patches.push({ target: constTarget, idx: i, V });
  return { T, V };
}

for (let i = 1; i <= INSTR_COUNT; i++) {
  const o = INSTR_START + (i - 1) * 4;
  const a = buf[o], b = buf[o + 1], c = buf[o + 2], d = buf[o + 3];
  opcodes[i] = d;
  resolveByte(a, i, DArr, cArr);
  resolveByte(b, i, eArr, RArr);
  resolveByte(c, i, IArr, xArr);
}

const dump = fs.readFileSync('D:/Ommi-Deobfuscator/dev_instrdump.txt', 'utf8').split('\n');
let dm = 0, dc = 0;
for (const l of dump) {
  const f = l.split('|');
  if (f.length < 8) continue;
  const idx = +f[0] + 1, op = +f[1], aT = +f[2], aV = +f[3], bT = +f[4], bV = +f[5], cT = +f[6], cV = +f[7];
  const o = INSTR_START + (idx - 1) * 4;
  const a = buf[o], b = buf[o + 1], c = buf[o + 2], d = buf[o + 3];
  dc++;
  if (op !== d || aT !== (a & 7) || aV !== (a >> 3) || bT !== (b & 7) || bV !== (b >> 3) || cT !== (c & 7) || cV !== (c >> 3)) {
    dm++;
    if (dm < 4) console.log('DUMP MISMATCH row ' + idx);
  }
}
console.log('instr dump cross-check: ' + dc + ' rows, mismatches: ' + dm);
console.log('patches collected: ' + patches.length);

function range(arr) {
  let lo = Infinity, hi = -Infinity, nils = 0;
  for (let i = 1; i < arr.length; i++) {
    const v = arr[i];
    if (v === null || v === undefined) { nils++; continue; }
    if (typeof v !== 'number') continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return { lo, hi, nils };
}
console.log('cArr (a-arith): ' + JSON.stringify(range(cArr)));
console.log('RArr (b-arith): ' + JSON.stringify(range(RArr)));
console.log('xArr (c-arith): ' + JSON.stringify(range(xArr)));
console.log('DArr set: ' + DArr.filter(x => x !== null).length + '  eArr set: ' + eArr.filter(x => x !== null).length + '  IArr set: ' + IArr.filter(x => x !== null).length);

const opDist = {};
for (let i = 1; i <= INSTR_COUNT; i++) opDist[opcodes[i]] = (opDist[opcodes[i]] || 0) + 1;
const distStr = Object.entries(opDist).sort((x, y) => y[1] - x[1]).slice(0, 20).map(x => x[0] + ':' + x[1]).join(' ');
console.log('top opcodes: ' + distStr);

fs.writeFileSync('D:/Ommi-Deobfuscator/dev_arrays.json', JSON.stringify({
  itemCount: items.length,
  instrCount: INSTR_COUNT,
  patchCount: patches.length,
  opcodes: opcodes,
  cArr, RArr, xArr,
  DArr: DArr.map(x => x === null ? null : x.poolRef),
  eArr: eArr.map(x => x === null ? null : x.poolRef),
  IArr: IArr.map(x => x === null ? null : x.poolRef)
}));
console.log('arrays written to dev_arrays.json');
