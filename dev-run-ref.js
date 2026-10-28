'use strict';
const fs = require('fs');
const path = require('path');
const phosphor = require('D:/Ommi-Deobfuscator/core/engines/phosphor.js');
const srcPath = 'C:/Users/maiye/Downloads/source_deobfuscated/refined/source_instr2.lua';
const outDir = 'C:/Users/maiye/Downloads/source_deobfuscated/refined/run1';
const budget = parseInt(process.argv[2], 10) || 7200;
const livePath = process.argv[3] || path.join(outDir, 'ref_live.log');
(async () => {
  const src = fs.readFileSync(srcPath, 'utf8');
  fs.mkdirSync(outDir, { recursive: true });
  const res = await phosphor.dump(src, { budgetSeconds: budget, outDir, livePath, keyStringGlobals: true }, (p) => { if (p && p.note) console.log('[ref] ' + p.note); });
  console.log('[ref] ok=' + res.ok + ' stats=' + JSON.stringify(res.stats || {}));
  for (const a of res.artifacts || []) {
    const p = a.path || path.join(outDir, a.name);
    if (a.content !== undefined && !a.path) fs.writeFileSync(p, a.content);
    console.log('[ref] artifact ' + a.name + ' -> ' + p);
  }
  if (res.output) console.log('\n' + res.output);
})().catch((e) => { console.error('[ref] FATAL ' + ((e && e.stack) || e)); process.exit(1); });
