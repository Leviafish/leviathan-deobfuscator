'use strict';
// String VM — pooled encrypted string table + runtime decoder.
//
// Why: inline per-string decryptors are trivially pattern-matched by every
// deobfuscator (rolling-XOR + string.char + table.concat is a known signature).
// A single pooled blob forces the analyzer to either emulate the decoder or
// execute the script.
//
// Emitted layout (names randomized, structure fixed so the counter-engine can
// parse it deterministically):
//
//   local <P> = { <encrypted bytes> }        -- blob: len section + string data
//   local <T> = { N, S, V, M, A, R }          -- count, secret, variant, mult, add, rot
//   local <C> = {}                            -- decode cache
//   local <Q> = {}                            -- decrypted blob
//   local function <D>(i) ... end             -- decoder
//
// Cipher variants (V):
//   0: p = bxor(b, k);  k = (k*M + b + A) & 255
//   1: p = (b - k) & 255; k = (k*M + p + A) & 255
//   2: p = (bxor(b, k) + R) & 255; k = (k + b) & 255
// Length section: 2 bytes per string (lo, hi); bit15 of hi marks UTF-8 payload.

// lazy require to avoid a circular dependency with transforms.js
function newName(rng, forbidden) {
  const { genObfuscatedIdentifier } = require('./transforms');
  for (let i = 0; i < 60; i++) {
    const n = genObfuscatedIdentifier(rng);
    if (!forbidden || !forbidden.has(n)) return n;
  }
  return genObfuscatedIdentifier(rng) + 'P';
}

const MULTIPLIERS = [17, 43, 69, 105, 131, 167, 193, 229];
const ADDENDS = [7, 19, 47, 81, 119, 155, 191, 227];

function bytesOf(str) {
  return Array.from(Buffer.from(String(str == null ? '' : str), 'utf8'));
}

function buildPool(entries, rng, forbidden) {
  // entries: [{ value: string }] in first-use order
  const variant = rng.randint(0, 2);
  const mult = rng.choice(MULTIPLIERS);
  const add = rng.choice(ADDENDS);
  const secret = rng.randint(0, 255);
  const rot = rng.randint(0, 255);

  // blob layout: [len1lo, len1hi, len2lo, len2hi, ...] then all string data
  const lens = [];
  const datas = [];
  const utfFlags = [];
  for (const e of entries) {
    const bytes = bytesOf(e.value);
    const isUtf = bytes.some((b) => b >= 0x80);
    utfFlags.push(isUtf);
    lens.push(bytes.length & 0xff, ((bytes.length >> 8) & 0x7f) | (isUtf ? 0x80 : 0));
    datas.push(bytes);
  }
  const plain = lens.slice();
  for (const d of datas) for (const b of d) plain.push(b);

  // Encryption (inverse of the Lua decoder):
  //   V0: ct = bxor(pt, k);              k = band(k*M + ct + A, 255)
  //   V1: ct = band(pt + k, 255);        k = band(k*M + pt + A, 255)
  //   V2: ct = bxor(band(pt - R, 255),k); k = band(k + ct, 255)
  let k = secret;
  const enc = [];
  for (const pt of plain) {
    let ct;
    if (variant === 0) { ct = (pt ^ k) & 255; k = (k * mult + ct + add) & 255; }
    else if (variant === 1) { ct = (pt + k) & 255; k = (k * mult + pt + add) & 255; }
    else { ct = ((pt - rot) & 255) ^ k; ct &= 255; k = (k + ct) & 255; }
    enc.push(ct);
  }

  const names = {
    P: newName(rng, forbidden),
    T: newName(rng, forbidden),
    C: newName(rng, forbidden),
    Q: newName(rng, forbidden),
    D: newName(rng, forbidden),
    U: newName(rng, forbidden),
  };
  const meta = { count: entries.length, secret, variant, mult, add, rot, utfFlags, names };
  return { entries, enc, meta, names };
}

function emitPool(pool) {
  const { enc, meta, names } = pool;
  const { P, T, C, Q, D, U } = names;
  const byteText = enc.map((b) => (rng0(enc, b) ? String(b) : '0x' + b.toString(16))).join(',');
  const needUtf = meta.utfFlags.some(Boolean);
  const lines = [];
  lines.push(`local ${P}={${byteText}}`);
  lines.push(`local ${T}={${meta.count},${meta.secret},${meta.variant},${meta.mult},${meta.add},${meta.rot}}`);
  lines.push(`local ${C}={}`);
  lines.push(`local ${Q}={}`);
  // decrypt whole blob once (Luau has NO bitwise operators — use bit32.band)
  lines.push(
    `do local k=${T}[2] local V=${T}[3] local M=${T}[4] local A=${T}[5] local R=${T}[6] for j=1,#${P} do local b=${P}[j] local p if V==0 then p=bit32.bxor(b,k) k=bit32.band(k*M+b+A,255) elseif V==1 then p=bit32.band(b-k,255) k=bit32.band(k*M+p+A,255) else p=bit32.band(bit32.bxor(b,k)+R,255) k=bit32.band(k+b,255) end ${Q}[j]=p end end`
  );
  if (needUtf) {
    lines.push(
      `local function ${U}(t,n) local o={} local i=1 while i<=n do local c=t[i] local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(t[i+1]-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(t[i+1]-128)*64+(t[i+2]-128) i=i+3 else cp=(c-240)*262144+(t[i+1]-128)*4096+(t[i+2]-128)*64+(t[i+3]-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end`
    );
  }
  lines.push(
    `local function ${D}(i) local c=${C}[i] if c~=nil then return c end local o=${T}[1]*2+1 for j=1,i-1 do local l1=${Q}[j*2-1] local l2=${Q}[j*2] o=o+(l1+(l2%128)*256) end local l1=${Q}[i*2-1] local l2=${Q}[i*2] local len=l1+(l2%128)*256 local t={} for j=1,len do t[j]=string.char(${Q}[o+j-1]) end local s if l2>=128 then s=${U}(t,len) else s=table.concat(t) end ${C}[i]=s return s end`
  );
  return { code: lines.join('\n') + '\n', names };
}

// deterministic byte formatting (hex for some bytes) — no RNG needed, keeps output stable
function rng0(arr, b) {
  return (b % 3) === 0;
}

// JS mirror of the decoder — used by the counter-engine (deobfuscator) to
// statically recover strings from a Leviathan build.
function decodePool(params, count) {
  const { enc, secret, variant, mult, add, rot } = params;
  const plain = [];
  let k = secret;
  for (const b of enc) {
    let p;
    if (variant === 0) { p = (b ^ k) & 255; k = (k * mult + b + add) & 255; }
    else if (variant === 1) { p = (b - k) & 255; k = (k * mult + p + add) & 255; }
    else { p = ((b ^ k) + rot) & 255; k = (k + b) & 255; }
    plain.push(p & 255);
  }
  const out = [];
  let off = count * 2;
  for (let i = 0; i < count; i++) {
    const l1 = plain[i * 2];
    const l2 = plain[i * 2 + 1];
    const len = l1 + (l2 % 128) * 256;
    const utf = l2 >= 128;
    const bytes = plain.slice(off, off + len);
    off += len;
    out.push({ bytes, utf });
  }
  return out;
}

function decodeString(entry) {
  const { bytes, utf } = entry;
  if (utf) return Buffer.from(bytes).toString('utf8');
  return bytes.map((b) => String.fromCharCode(b)).join('');
}

module.exports = { buildPool, emitPool, decodePool, decodeString, MULTIPLIERS, ADDENDS };
