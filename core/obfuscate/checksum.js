'use strict';
// Checksum — the 32-bit integrity digest over a protected payload.
//
// WHY 32 BIT: the previous digest was a 16-bit sum. That is a 1-in-65,536
// collision space, which a determined attacker can brute force in seconds:
// patch one byte of the image, try 65,536 variants until the checksum
// matches again. 32 bits makes that 4 billion variants.
//
// WHAT THIS IS NOT: this is an INTEGRITY digest, not a cryptographic MAC.
// It reliably detects accidental corruption, a truncated payload and naive
// patching. It does NOT stop an attacker who can recompute the digest (they
// have the key and the anchor). Do not describe it as cryptographic.
//
// THE LUA MIRROR: the runtime computes the same value in Lua, so the two
// implementations must never drift. `luaChecksum()` generates the Lua source
// from the same constants — there is exactly one place where the algorithm
// is written down.
//
// The algorithm is restricted to operations that exist in Luau's bit32
// library. There is no 32-bit multiply there, so the mixing uses
// multiplication by small constants, which stays exact in a double.
//
// bit32 in Luau returns UNSIGNED 32-bit values, which matches the JS
// `>>> 0` semantics used below.

const MASK = 0xffffffff;

// The multipliers — the constants of the algorithm.
const K1 = 65599;   // prime, odd
const K2 = 31;      // odd
const SHIFT = 13;

function checksumBytes(bytes) {
  let h = 0;
  const n = bytes ? bytes.length : 0;
  for (let i = 0; i < n; i++) {
    const b = bytes[i] & 0xff;
    h = (h + b * K1) >>> 0;
    h = (h ^ (h >>> SHIFT)) >>> 0;
    h = (h * K2 + 1) >>> 0;
  }
  return h >>> 0;
}

// The expected value is compared against an UNSIGNED bit32 result, so it is
// kept unsigned too.
function toUnsigned32(x) {
  return x >>> 0;
}

// The Lua mirror. `src` is the variable holding the byte array, `band`,
// `bxor` and `rshift` are the accessor names in that file.
function luaChecksum(src, band, bxor, rshift) {
  console.error('[luaChecksum DEBUG] src=', src, 'band=', band, 'bxor=', bxor, 'rshift=', rshift);
  return [
    'local sum = 0',
    `for j = 1, #${src} do`,
    `local b = ${src}[j]`,
    `sum = ${band}(sum + b * ${K1}, 4294967295)`,
    `sum = ${bxor}(sum, ${rshift}(sum, ${SHIFT}))`,
    `sum = ${band}(sum * ${K2} + 1, 4294967295)`,
    'end',
  ].join('\n');
}

module.exports = { checksumBytes, toUnsigned32, luaChecksum, MASK, K1, K2, SHIFT };
