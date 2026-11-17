'use strict';
// dev-vxeze-proto.js -- inspect the decoded Vxeze proto table.
const fs = require('fs');
const path = require('path');

const P = path.resolve(__dirname, 'out', 'vxeze-proto.json');
const proto = JSON.parse(fs.readFileSync(P, 'utf8'));

function kind(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}
function show(v, depth, maxDepth) {
  const k = kind(v);
  if (k === 'object') {
    const keys = Object.keys(v);
    if (depth >= maxDepth) return '{' + keys.length + ' keys}';
    const parts = [];
    for (const key of keys.slice(0, 40)) parts.push(key + '=' + show(v[key], depth + 1, maxDepth));
    return '{' + parts.join(', ') + (keys.length > 40 ? ', ...' : '') + '}';
  }
  if (k === 'array') return '[' + v.length + ']';
  if (k === 'string') return JSON.stringify(v);
  return String(v);
}

console.log('=== TOP LEVEL ===');
for (const k of Object.keys(proto)) {
  console.log('  ' + JSON.stringify(k) + ' : ' + show(proto[k], 1, 3));
}
console.log('');

const CONST_KEY = '___I1___II1_____I____';
const CODE_KEY = '518318';
const DEBUG_KEY = 'j___oOl0j166';

const consts = proto[CONST_KEY];
const code = proto[CODE_KEY];
const dbg = proto[DEBUG_KEY];

console.log('=== CONSTANTS (' + Object.keys(consts).length + ') ===');
for (const k of Object.keys(consts)) {
  const v = consts[k];
  console.log('  [' + k + '] ' + kind(v) + ' ' + show(v, 2, 4));
}
console.log('');

console.log('=== CODE (' + Object.keys(code).length + ' entries) ===');
for (const k of Object.keys(code)) {
  console.log('  [' + k + '] ' + show(code[k], 2, 5));
}
console.log('');

console.log('=== DEBUG (' + Object.keys(dbg).length + ' entries) ===');
for (const k of Object.keys(dbg)) {
  console.log('  [' + k + '] ' + kind(dbg[k]) + ' ' + show(dbg[k], 2, 4));
}
console.log('');

// raw JSON of the first few code entries, to see the exact shape
console.log('=== RAW first 3 code entries ===');
const ks = Object.keys(code);
for (const k of ks.slice(0, 3)) {
  console.log(k + ' -> ' + JSON.stringify(code[k]).slice(0, 1200));
}
