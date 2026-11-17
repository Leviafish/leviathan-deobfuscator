'use strict';
// dev-vxeze-region.js — print raw source regions so the decode path can be
// read exactly (escapes intact, tabs shown as ->).
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

function show(label, start, len) {
  console.log('=== ' + label + ' [' + start + ' .. ' + (start + len) + '] ===');
  console.log(body.slice(start, start + len).replace(/\t/g, ' -> '));
  console.log('');
}

const regions = process.argv.slice(2).map((a) => a.split(':').map(Number));
if (regions.length) {
  for (const [s, l] of regions) show('region ' + s, s, l);
} else {
  show('cipher 144600', 144600, 1800);
  show('base85 146400', 146400, 2200);
}
