'use strict';
// dev-vxeze-vm.js -- extract the VM region of the sample into a readable file.
// The sample separates statements with TABs; turning them into newlines makes
// the interpreter greppable and readable without changing any semantics.
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const OUT = path.resolve(__dirname, 'out', 'vxeze-vm.lua');

const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

function splitTabs(s) {
  let out = '';
  let i = 0;
  const n = s.length;
  let quote = null;
  let longEq = -1;
  while (i < n) {
    const c = s[i];
    if (longEq >= 0) {
      const close = ']' + '='.repeat(longEq) + ']';
      if (s.startsWith(close, i)) { out += s.slice(i, i + close.length); i += close.length; longEq = -1; continue; }
      out += c; i++;
      continue;
    }
    if (quote) {
      out += c;
      if (c === '\\') { out += s[i + 1] || ''; i += 2; continue; }
      if (c === quote) quote = null;
      i++;
      continue;
    }
    if (c === '-' && s[i + 1] === '-') {
      if (s[i + 2] === '[') {
        const m = /^\[(=*)\[/.exec(s.slice(i + 2, i + 14));
        if (m) {
          const close = ']' + m[1] + ']';
          const j = s.indexOf(close, i + 2);
          if (j >= 0) { out += s.slice(i, j + close.length); i = j + close.length; continue; }
        }
      }
      let j = i;
      while (j < n && s[j] !== '\n') { out += s[j]; j++; }
      i = j;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; out += c; i++; continue; }
    if (c === '[') {
      const m = /^\[(=*)\[/.exec(s.slice(i, i + 14));
      if (m) { longEq = m[1].length; out += m[0]; i += m[0].length; continue; }
    }
    if (c === '\t') { out += '\n'; i++; continue; }
    out += c; i++;
  }
  return out;
}

const vmStart = 12100;
const vmEnd = 67130;
const region = body.slice(vmStart, vmEnd);
const pretty = splitTabs(region);

fs.writeFileSync(OUT, pretty, 'utf8');
console.log('wrote ' + OUT + ' (' + pretty.length + ' bytes, ' + pretty.split('\n').length + ' lines)');
console.log('region: body[' + vmStart + ' .. ' + vmEnd + ')');
