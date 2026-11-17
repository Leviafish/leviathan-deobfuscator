'use strict';
// dev-vxeze-globals.js -- probe which globals the vendored Luau exposes.
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const LUAU = path.resolve(__dirname, 'vendor', 'luraph', 'bin', 'luau.exe');
const OUT = path.resolve(__dirname, 'out', 'vxeze-globals.lua');

const names = [
  'getfenv', 'setfenv', 'getgenv', 'loadstring', 'load', 'dofile', 'require',
  'os', 'io', 'debug', 'coroutine', 'bit32', 'buffer', 'utf8', 'string.pack',
  'string.unpack', 'table.unpack', 'table.move', 'math.ult', 'task', 'game',
  'tick', 'time', 'wait', 'spawn', 'delay', 'typeof', 'Instance', 'typeof',
  'string.format', 'table.freeze', 'os.clock', 'os.time', 'os.exit',
  'coroutine.isyieldable', 'coroutine.close', 'debug.info', 'debug.traceback',
];

const code = names.map((n) => {
  const parts = n.split('.');
  let expr = n;
  if (parts.length === 2) {
    expr = 'type(' + parts[0] + ')=="table" and type(' + parts[0] + '.' + parts[1] + ') or "no-table"';
  }
  return 'print("' + n + '", ' + expr + ')';
}).join('\n');

fs.writeFileSync(OUT, code, 'utf8');
const res = cp.spawnSync(LUAU, [OUT], { encoding: 'utf8', timeout: 60000 });
console.log(res.stdout || '');
if (res.stderr) console.log('STDERR: ' + res.stderr.trim());
console.log('exit: ' + res.status);
