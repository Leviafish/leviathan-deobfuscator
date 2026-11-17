'use strict';
// dev-vxeze-checkpatch.js -- inspect the patched file around the edits.
const fs = require('fs');
const path = require('path');
const f = path.resolve(__dirname, 'out', 'vxeze-patched.lua');
const s = fs.readFileSync(f, 'utf8');
console.log('__DUMPPROTO call sites: ' + (s.match(/__DUMPPROTO\(_YbqI\)/g) || []).length);
console.log('__DUMPPROTO def sites: ' + (s.match(/__DUMPPROTO/g) || []).length);
const i = s.indexOf('__DUMPPROTO(_YbqI)');
console.log('');
console.log('--- 700 chars around the injection (escapes shown) ---');
console.log(s.slice(Math.max(0, i - 700), i + 300).replace(/\t/g, ' -> '));
console.log('');
console.log('--- the seed line ---');
const j = s.indexOf('l_1__1I1=295932');
console.log(s.slice(Math.max(0, j - 120), j + 160).replace(/\t/g, ' -> '));
