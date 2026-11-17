'use strict';
// dev-vxeze-decode.js -- the Vxeze payload decoder.
//
// Recovered from the sample:
//   l_1__1I1 = 295932                (the anti-analysis seed; every environment
//                                     probe must pass for the seed to reach this)
//   I00loljll = (l_1__1I1*78385 + 338112) % 2^32 = 1722131452
//   iol0OIO0O01 = (bxor(1722131452, 1722131452)) & 255 = 0   <- the base85 shift
//   alphabet = string.char(69,36,59,...)                     <- 85 chars
//   data     = the 22195-char literal
//   outSize  = 17755
//   decode   : 5 chars -> 4 bytes, acc = acc*85 + ((idx + shift) % 85)
//   integrity: h = (107292985 + outSize*131) % 2147483629
//              h = (h*257 + byte(alphabet,i) + i) % 2147483629      for i=1..85
//              h = (h*257 + byte(data,i) + 85 + i) % 2147483629     for i=1..#data
//              h must equal 1659194035
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, 'samples', 'vxeze-init.lua');
const src = fs.readFileSync(SRC, 'utf8');
const body = src.split('\n').slice(1).join('\n');

function extract() {
  const cm = /local\s+I_l_____l__l_1l\s*=\s*string\.char\(([^)]*)\)/.exec(body);
  const alphabet = String.fromCharCode(...cm[1].split(',').map((x) => Number(x.trim())));
  const dm = /local\s+_o__II___0Oll\s*=\s*"([^"]*)"/.exec(body);
  const data = dm[1];
  const sizeM = /ij__i_Ij______j\(_o__II___0Oll\s*,\s*(\d+)\)/.exec(body);
  const outSize = Number(sizeM[1]);
  return { alphabet, data, outSize };
}

function decodePayload(opts = {}) {
  const { alphabet, data, outSize } = opts.extracted || extract();
  const SEED = opts.seed === undefined ? 295932 : opts.seed;
  const I00loljll = Number((BigInt(SEED) * 78385n + 338112n) & 0xffffffffn);
  const shift = (I00loljll ^ 1722131452) & 255;

  // integrity
  let h = (107292985 + outSize * 131) % 2147483629;
  for (let i = 0; i < alphabet.length; i++) {
    h = (h * 257 + alphabet.charCodeAt(i) + i + 1) % 2147483629;
  }
  for (let i = 0; i < data.length; i++) {
    h = (h * 257 + data.charCodeAt(i) + alphabet.length + i + 1) % 2147483629;
  }
  const integrityOk = h === 1659194035;

  // base85 decode
  const idx = new Map();
  for (let i = 0; i < alphabet.length; i++) idx.set(alphabet.charCodeAt(i), i);
  const out = Buffer.allocUnsafe(outSize);
  let p = 0;
  for (let i = 0; i + 4 < data.length; i += 5) {
    let acc = 0;
    for (let k = 0; k < 5; k++) {
      const v = idx.get(data.charCodeAt(i + k));
      if (v === undefined) throw new Error('bad base85 char at ' + (i + k) + ': ' + JSON.stringify(data[i + k]));
      acc = acc * 85 + ((v + shift) % 85);
    }
    out[p++] = Math.floor(acc / 16777216) % 256;
    out[p++] = Math.floor(acc / 65536) % 256;
    out[p++] = Math.floor(acc / 256) % 256;
    out[p++] = acc % 256;
  }
  return { alphabet, data, outSize, I00loljll, shift, integrityOk, integrity: h, bytes: out };
}

module.exports = { extract, decodePayload };

if (require.main === module) {
  const r = decodePayload();
  console.log('outSize        : ' + r.outSize);
  console.log('I00loljll      : ' + r.I00loljll);
  console.log('base85 shift   : ' + r.shift);
  console.log('integrity      : ' + r.integrity + ' (want 1659194035) -> ' + (r.integrityOk ? 'OK' : 'FAIL'));
  console.log('decoded bytes  : ' + r.bytes.length);
  console.log('first 64 hex   : ' + r.bytes.slice(0, 64).toString('hex'));
  console.log('');
  // what is it?
  const head = r.bytes.slice(0, 32).toString('latin1');
  console.log('first 32 raw   : ' + JSON.stringify(head));
  const printable = r.bytes.slice(0, 2000).toString('latin1');
  const printableRatio = (printable.match(/[\x20-\x7e\t\r\n]/g) || []).length / printable.length;
  console.log('printable ratio (first 2000): ' + (printableRatio * 100).toFixed(1) + '%');
  console.log('');
  // entropy-ish: distinct bytes
  const set = new Set(r.bytes);
  console.log('distinct bytes : ' + set.size);
  // does it look like Luau bytecode?
  console.log('starts with 0x1b (luau): ' + (r.bytes[0] === 0x1b));
  fs.writeFileSync(path.resolve(__dirname, 'out', 'vxeze-payload.bin'), r.bytes);
  console.log('written -> out/vxeze-payload.bin');
}
