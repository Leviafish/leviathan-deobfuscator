'use strict';
// Roundtrip test for the stringvm cipher: encrypt -> decrypt must be identity
// for every variant x secret x mult/add/rot combination we can generate.
const path = require('path');
const fs = require('fs');

const src = fs.readFileSync(path.join(__dirname, 'core', 'obfuscate', 'stringvm.js'), 'utf8');
function extractFn(name) {
  const start = src.indexOf(`function ${name}(`);
  if (start < 0) throw new Error('fn not found: ' + name);
  let depth = 0, i = src.indexOf('{', start);
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) break; }
  }
  return src.slice(start, i + 1);
}
const effSrc = extractFn('effectiveVariant');
const encSrc = extractFn('encryptBytes');
const decSrc = extractFn('decryptBytes');
const { effectiveVariant, encryptBytes, decryptBytes } = new Function(
  effSrc + '\n' + encSrc + '\n' + decSrc +
  '\nreturn { effectiveVariant, encryptBytes, decryptBytes };'
)();

function rngFactory(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const mults = [17, 43, 69, 105, 131, 167, 193, 229];
const adds = [7, 19, 47, 81, 119, 155, 191, 227];

let fails = 0, total = 0;
const rand = rngFactory(1234);
for (let variant = 0; variant <= 7; variant++) {
  for (let secret = 0; secret < 256; secret += 7) {
    for (const mult of mults) {
      for (const add of adds) {
        const rot = Math.floor(rand() * 256);
        const plain = Buffer.from('print("hi") local x = 42 function foo(a) return a + x end foo(1)');
        const enc = encryptBytes(plain, secret, variant, mult, add, rot);
        const dec = decryptBytes(enc, secret, variant, mult, add, rot);
        total++;
        if (!dec.equals(plain)) {
          fails++;
          if (fails <= 5) {
            console.log(`FAIL variant=${variant} secret=${secret} mult=${mult} add=${add} rot=${rot}`);
            console.log('  plain:', plain.toString('hex').slice(0, 40));
            console.log('  dec  :', dec.toString('hex').slice(0, 40));
          }
        }
      }
    }
  }
}
console.log(`ROUNDTRIP: ${total} cases, ${fails} failures`);
process.exit(fails ? 1 : 0);
