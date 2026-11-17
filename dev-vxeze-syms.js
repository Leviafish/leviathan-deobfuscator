'use strict';
// dev-vxeze-syms.js -- map every local function / table binding in the sample.
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

const defs = [];
const re = /(?:local\s+)?(?:function\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(|(?:([A-Za-z_][A-Za-z0-9_]*)\s*=\s*function\s*\())/g;
let m;
while ((m = re.exec(body)) !== null) {
  const name = m[1] || m[2];
  if (!name) continue;
  defs.push({ name, pos: m.index, kind: m[1] ? 'function' : 'closure' });
}

// only the VM region (the IIFE that holds the interpreter)
const VM_START = 12100;
const VM_END = 67130;
const vm = defs.filter((d) => d.pos >= VM_START && d.pos <= VM_END);

console.log('total bindings: ' + defs.length + '   inside VM region: ' + vm.length);
console.log('');

const want = process.argv.slice(2);
if (want.length) {
  for (const w of want) {
    const hits = defs.filter((d) => d.name === w);
    if (!hits.length) { console.log(w + ': NOT FOUND'); continue; }
    for (const h of hits) {
      console.log('=== ' + w + ' @' + h.pos + ' (' + h.kind + ') ===');
      console.log(body.slice(h.pos, h.pos + (process.env.VXLEN ? Number(process.env.VXLEN) : 700)).replace(/\t/g, ' -> '));
      console.log('');
    }
  }
} else {
  // group by prefix family so the naming scheme is visible
  const families = new Map();
  for (const d of vm) {
    const key = d.name.replace(/[0-9]+$/, '#');
    if (!families.has(key)) families.set(key, []);
    families.get(key).push(d);
  }
  console.log('--- binding names (sorted) ---');
  console.log([...new Set(vm.map((d) => d.name))].sort().join(' '));
  console.log('');
  console.log('--- first 120 bindings with offsets ---');
  for (const d of vm.slice(0, 120)) console.log('  ' + String(d.pos).padStart(6) + '  ' + d.kind.padEnd(9) + ' ' + d.name);
}
