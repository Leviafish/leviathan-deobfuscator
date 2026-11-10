'use strict';
// Seeded RNG — JS port of Leviathan create_secure_random_generator.
// Deterministic when seed is given (needed for reproducible builds + tests).
// When seed is null, mixes crypto random + time + pid, same spirit as Python.

const crypto = require('crypto');

// mulberry32-based 64-bit-ish stream, plus helpers mirroring Python random.Random API subset.
function createRng(seed) {
  let s;
  if (seed === null || seed === undefined) {
    // Mix 32 bits crypto + Date.now + pid
    const buf = crypto.randomBytes(4);
    s = buf.readUInt32LE(0) ^ (Date.now() & 0xffffffff) ^ (process.pid << 17) ^ Math.floor(Math.random() * 0xffffffff);
  } else {
    s = Number(seed) >>> 0;
    if (s === 0) s = 81985529216486895 % 4294967296 || 123456789;
  }
  // warm up (mirror python 24x getrandbits)
  function next32() {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0);
  }
  for (let i = 0; i < 24; i++) next32();

  function getrandbits(k) {
    if (k <= 32) return (next32() >>> (32 - k)) >>> 0;
    // 64-bit: combine two 32s
    const hi = next32(), lo = next32();
    if (k === 64) return (hi * 4294967296 + lo) >>> 0; // JS numbers lose precision >2^53, good enough for RNG
    let v = hi * 4294967296 + lo;
    const bits = k;
    const shift = 64 - bits;
    // approximate truncation
    v = Math.floor(v / Math.pow(2, shift));
    return v;
  }

  const rng = {
    // Python-compatible subset
    randint(a, b) {
      a = Math.ceil(a); b = Math.floor(b);
      if (b < a) [a, b] = [b, a];
      const range = b - a + 1;
      return a + Math.floor((next32() / 4294967296) * range);
    },
    choice(arr) {
      if (!arr || arr.length === 0) return undefined;
      return arr[Math.floor((next32() / 4294967296) * arr.length)];
    },
    shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor((next32() / 4294967296) * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
    sample(arr, k) {
      const copy = arr.slice();
      this.shuffle(copy);
      return copy.slice(0, Math.min(k, copy.length));
    },
    random() { return next32() / 4294967296; },
    getrandbits,
    // JS-native helpers
    int(lo, hi) { return this.randint(lo, hi); },
    pick(arr) { return this.choice(arr); },
    _next32: next32,
  };
  return rng;
}

function hashSeedFromText(text) {
  let h = 2166136261 >>> 0;
  const str = String(text || '');
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}

module.exports = { createRng, hashSeedFromText };
