'use strict';
// dev-vxeze-transform.js -- validate the per-byte offset transform.
//
// The payload is base85 -> 17 755 raw bytes -> per-byte transform keyed by the
// byte's offset.  The transform uses a 556-entry key table that is a literal in
// the sample, so it has to be extracted from the source at runtime.
//
// The transform (hook "jllO1lOOlI8440"):
//   blk = floor(off/32) + 1
//   k   = key[blk] or 2228772161
//   mix = (3181083919 + (off+1)*18840 + blk*16154 + (k%2^32)*13607
//          + bxor(off+1, k%2^32)*20318 + 631495953) % 2^32
//   mix = bxor(mix, 473206768)
//   rot = (mix>>24)%7 + 1
//   b   = ror8(byte, rot)
//   b   = (b - 189 - ((mix>>16)&0xFF)) % 256
//   b   = (b*209) & 0xFF
//   b   = bxor(b, mix&0xFF)
//   b   = (b - ((mix>>8)&0xFF)) % 256
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const { decodePayload } = require('./dev-vxeze-decode.js');

const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

function extractKeyTable() {
  const m = /ollljIllIlIIlI\s*=\s*\{([^}]*)\}/.exec(body);
  if (!m) throw new Error('key table not found');
  const tbl = new Map();
  const re = /\[(\d+)\]\s*=\s*(\d+)/g;
  let x;
  while ((x = re.exec(m[1])) !== null) tbl.set(Number(x[1]), Number(x[2]) >>> 0);
  return tbl;
}

const M32 = 0x100000000;
const mod = (x) => ((x % M32) + M32) % M32;
const bxor = (a, b) => (a ^ b) >>> 0;
const ror8 = (b, r) => (((b >>> r) | (b << (8 - r))) & 0xff) >>> 0;

function transform(byte, off, key) {
  const blk = Math.floor(off / 32) + 1;
  const k = (key.get(blk) || 2228772161) >>> 0;
  const off1 = mod(off + 1);
  const blkU = mod(blk);
  let mix = mod(3181083919 + off1 * 18840 + blkU * 16154
    + mod(k) * 13607 + bxor(off1, mod(k)) * 20318 + 631495953);
  mix = bxor(mix, 473206768);
  const rot = ((mix >>> 24) % 7) + 1;
  let b = ror8(byte, rot);
  b = ((b - 189 - ((mix >>> 16) & 0xff)) % 256 + 256) % 256;
  b = (b * 209) & 0xff;
  b = bxor(b, mix & 0xff);
  b = ((b - ((mix >>> 8) & 0xff)) % 256 + 256) % 256;
  return b & 0xff;
}

const key = extractKeyTable();
console.log('key table entries: ' + key.size + '   max index: ' + Math.max(...key.keys()));
const payload = decodePayload();
console.log('payload bytes: ' + payload.bytes.length + '  integrity: ' + (payload.integrityOk ? 'OK' : 'FAIL'));
console.log('');

for (const base of [0, 1]) {
  const out = Buffer.allocUnsafe(payload.bytes.length);
  for (let i = 0; i < payload.bytes.length; i++) out[i] = transform(payload.bytes[i], i + base, key);
  console.log('--- offset base ' + base + ' ---');
  console.log('  first 32 hex : ' + out.slice(0, 32).toString('hex'));
  console.log('  first 32 txt : ' + JSON.stringify(out.slice(0, 32).toString('latin1')));
  console.log('  @5..16       : ' + JSON.stringify(out.slice(5, 16).toString('latin1')));
  console.log('  printable %  : ' + (out.slice(0, 3000).toString('latin1').match(/[\x20-\x7e\t\r\n]/g) || []).length / 3000 * 100);
  fs.writeFileSync(path.resolve(__dirname, 'out', 'vxeze-transformed-' + base + '.bin'), out);
}
console.log('');
console.log('ground truth: constant 1 = "type" at payload offset 5 (1-based)');
console.log('constant 2 = "function" at 10, 3 = "pcall" at 19, 4 = "table" at 25, 5 = "game" at 31');
