'use strict';
const fs = require('fs');
const path = require('path');
const phosphor = require('./core/engines/phosphor.js');

const D = path.join(process.env.USERPROFILE, 'Downloads', 'source_deobfuscated');
const outDir = path.join(D, 'phosphor');

const srcPath = process.argv[2] || path.join(D, 'source.deobfuscated.lua');
const budgetArg = parseInt(process.argv[3], 10) || 120;
(async () => {
  const src = fs.readFileSync(srcPath, 'utf8');
  const nokey = phosphor.stripKeySystem(src);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'source_nokey.lua'), nokey);
  console.log('[dev] source ' + src.length + ' chars -> nokey ' + nokey.length + ' chars (cut ' + (src.length - nokey.length) + ')');
  const res = await phosphor.dump(nokey, { budgetSeconds: budgetArg, outDir, livePath: path.join(outDir, 'phosphor_live.log') }, (p) => {
    if (p && p.note) console.log('[dev] ' + p.note);
  });
  console.log('[dev] ok=' + res.ok + ' stats=' + JSON.stringify(res.stats || {}));
  for (const a of res.artifacts || []) {
    const p = a.path || path.join(outDir, a.name);
    if (a.content !== undefined && !a.path) fs.writeFileSync(p, a.content);
    console.log('[dev] artifact ' + a.name + ' -> ' + p);
  }
  if (res.output) console.log('\n' + res.output);
})().catch((e) => {
  console.error('[dev] FATAL ' + ((e && e.stack) || e));
  process.exit(1);
});
