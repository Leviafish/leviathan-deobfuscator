'use strict';
// dev-vxeze-scan.js — reconnaissance on the Vxeze sample.
// Prints: decoded escape-string literals, the shape of the file, the
// environment tables, and any payload-looking blobs.
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

console.log('total bytes : ' + src.length);
console.log('body bytes  : ' + body.length);
console.log('');

// --- 1. decode every \ddd / \xhh escape run and show the readable ones ---
function decodeEscapes(s) {
  return s.replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\(\d{1,3})/g, (_, d) => String.fromCharCode(parseInt(d, 10)));
}

const litRe = /"((?:[^"\\]|\\.)*)"/g;
let m;
const lits = [];
while ((m = litRe.exec(body)) !== null) lits.push(m[1]);
console.log('string literals: ' + lits.length);
const decoded = lits.map(decodeEscapes);
const readable = decoded.filter((d) => /[A-Za-z]{3,}/.test(d) && d.length < 120);
const uniq = [...new Set(readable)];
console.log('readable literals: ' + uniq.length);
uniq.slice(0, 120).forEach((d) => console.log('   ' + JSON.stringify(d)));
console.log('');

// --- 2. the raw (undecoded) literals, longest first ---
const rawUniq = [...new Set(lits)].sort((a, b) => b.length - a.length);
console.log('=== longest raw literals ===');
rawUniq.slice(0, 15).forEach((d) => console.log('   len=' + d.length + '  ' + JSON.stringify(d.slice(0, 160))));
console.log('');

// --- 3. top-level local assignments ---
const assigns = [...body.matchAll(/local\s+([A-Za-z_][A-Za-z0-9_]*)\s*=/g)].map((x) => x[1]);
console.log('local assignments: ' + assigns.length);
console.log('   ' + assigns.slice(0, 60).join(' '));
console.log('');

// --- 4. structural markers ---
const markers = {
  'bit32.bxor': (body.match(/bit32/g) || []).length,
  'string.char': (body.match(/string\.char/g) || []).length,
  'string.byte': (body.match(/string\.byte/g) || []).length,
  'table.concat': (body.match(/table\.concat/g) || []).length,
  'loadstring': (body.match(/loadstring/g) || []).length,
  'while true': (body.match(/while\s+true/g) || []).length,
  'getgenv': (body.match(/getgenv/g) || []).length,
  'getfenv': (body.match(/getfenv/g) || []).length,
  'debug.info': (body.match(/debug\.info/g) || []).length,
  'task.spawn': (body.match(/task\.spawn/g) || []).length,
  'HttpGet': (body.match(/HttpGet/g) || []).length,
  'function(': (body.match(/function\s*\(/g) || []).length,
  'pcall': (body.match(/pcall/g) || []).length,
  'tonumber': (body.match(/tonumber/g) || []).length,
  '\\\\x': (body.match(/\\x/g) || []).length,
  '\\\\ddd': (body.match(/\\\d{3}/g) || []).length,
};
console.log('=== marker counts ===');
for (const [k, v] of Object.entries(markers)) console.log('   ' + k.padEnd(16) + v);
console.log('');

// --- 5. the first 1500 chars, decoded for readability ---
console.log('=== first 1500 chars (escapes decoded) ===');
console.log(decodeEscapes(body.slice(0, 1500)));
