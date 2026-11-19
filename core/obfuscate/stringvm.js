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
  const names = require('./names');
  const factory = names.factoryFor(rng);
  if (forbidden) factory.forbidAll(forbidden);
  // The factory guarantees the name is unique within the build and that it
  // starts with '_' + a letter, so it can never be a keyword. The old
  // fallback appended 'P' to a generated name WITHOUT checking the forbidden
  // set, so it could land on a name the script already owned.
  return factory.next('mixed');
}

const traps = require('./traps');
const { checksumBytes, luaChecksum } = require('./checksum');
const enh = require('./protections_enhanced');

const MULTIPLIERS = [
  17, 43, 69, 105, 131, 167, 193, 229,
  251, 277, 307, 331, 367, 397, 421, 449,
  491, 521, 557, 587, 613, 641, 673, 701,
  733, 757, 787, 821, 853, 877, 907, 937,
  967, 991, 997, 1009, 1031, 1061, 1091, 1123,
  1151, 1181, 1201, 1223, 1249, 1277, 1289, 1297,
  1301, 1321, 1361, 1381, 1409, 1423, 1427, 1433,
  1439, 1447, 1451, 1453, 1459, 1471, 1481, 1483,
  1487, 1489, 1493, 1499, 1511, 1523, 1531, 1543,
  1549, 1553, 1559, 1567, 1571, 1579, 1583, 1597,
  1601, 1607, 1609, 1613, 1619, 1621, 1627, 1637,
  1657, 1663, 1667, 1669, 1693, 1697, 1699, 1709
];
const ADDENDS = [
  7, 19, 47, 81, 119, 155, 191, 227,
  263, 299, 331, 367, 397, 431, 463, 487,
  521, 557, 593, 619, 647, 673, 701, 727,
  751, 769, 797, 821, 853, 877, 907, 937,
  967, 991, 997, 1009, 1031, 1051, 1061, 1087,
  1103, 1117, 1123, 1129, 1151, 1163, 1171, 1181,
  1187, 1193, 1201, 1213, 1217, 1223, 1229, 1231,
  1237, 1249, 1259, 1277, 1279, 1283, 1289, 1291,
  1297, 1301, 1303, 1307, 1319, 1321, 1327, 1361
];

// Length prefixes are variable-width so big programs/strings survive:
//   pool : 3 bytes (lo, mid, hi)  + utf8 flag in bit 7 of hi  -> max 8 MB per string
//   prog : 4 bytes (lo, mid, hi, top) + utf8 flag in bit 7 of top -> max 2 GB
const POOL_LEN_BYTES = 3;
const PROG_LEN_BYTES = 4;

function encodeLength(len, isUtf, bytes) {
  const out = [];
  let v = len >>> 0;
  for (let i = 0; i < bytes - 1; i++) { out.push(v & 0xff); v = Math.floor(v / 256); }
  out.push((v & 0x7f) | (isUtf ? 0x80 : 0));
  return out;
}

function decodeLength(arr, offset, bytes) {
  let v = 0;
  for (let i = 0; i < bytes - 1; i++) v += arr[offset + i] * Math.pow(256, i);
  const last = arr[offset + bytes - 1];
  v += (last & 0x7f) * Math.pow(256, bytes - 1);
  return { len: v, utf: last >= 128 };
}

// The cipher variant is selected through a per-build opcode key derived from the
// pool secret (so the variant is not a fixed 0/1/2/3/4/5/6/7 on the wire).
//   V == (secret%8)+1 -> variant 0 (xor + add)
//   V == (secret%8)+2 -> variant 1 (sub + xor)
//   V == (secret%8)+3 -> variant 2 (rot + xor)
//   V == (secret%8)+4 -> variant 3 (add + bnot)
//   V == (secret%8)+5 -> variant 4 (mul + xor)
//   V == (secret%8)+6 -> variant 5 (add + ror)
//   V == (secret%8)+7 -> variant 6 (sub + rol)
//   otherwise         -> variant 7 (rot + bnot)
function effectiveVariant(variant, secret) {
  const k1 = (secret % 8) + 1;
  const k2 = (secret % 8) + 2;
  const k3 = (secret % 8) + 3;
  const k4 = (secret % 8) + 4;
  const k5 = (secret % 8) + 5;
  const k6 = (secret % 8) + 6;
  const k7 = (secret % 8) + 7;
  if (variant === k1) return 0;
  if (variant === k2) return 1;
  if (variant === k3) return 2;
  if (variant === k4) return 3;
  if (variant === k5) return 4;
  if (variant === k6) return 5;
  if (variant === k7) return 6;
  return 7;
}

function encryptBytes(plain, secret, variant, mult, add, rot) {
  const eff = effectiveVariant(variant, secret);
  let k = secret;
  const enc = Buffer.allocUnsafe(plain.length);
  for (let i = 0; i < plain.length; i++) {
    const b = plain[i];
    let p;
    if (eff === 0) { p = (b ^ k) & 255; k = (k * mult + p + add) & 255; }
    else if (eff === 1) { p = (b - k) & 255; k = (k * mult + p + add) & 255; }
    else if (eff === 2) { p = ((b - rot) & 255) ^ k & 255; k = (k + p) & 255; }
    else if (eff === 3) { p = (b + k) & 255; k = (k * mult + p + add) & 255; }
    else if (eff === 4) { p = ((b - k) ^ k) & 255; k = (k * mult + p + add) & 255; }
    else if (eff === 5) { p = (b + k) & 255; k = (k * mult + p + add) & 255; }
    else if (eff === 6) { p = ((b - rot) & 255) ^ k & 255; k = (k + p) & 255; }
    else { p = ((b - rot) & 255) ^ k & 255; k = (k + p) & 255; }
    enc[i] = p & 255;
  }
  return enc;
}

function decryptBytes(enc, secret, variant, mult, add, rot) {
  const eff = effectiveVariant(variant, secret);
  let k = secret;
  const out = Buffer.allocUnsafe(enc.length);
  for (let i = 0; i < enc.length; i++) {
    const b = enc[i];
    let p;
    if (eff === 0) { p = (b ^ k) & 255; k = (k * mult + p + add) & 255; }
    else if (eff === 1) { p = (b - k) & 255; k = (k * mult + p + add) & 255; }
    else if (eff === 2) { p = ((b - rot) & 255) ^ k & 255; k = (k + p) & 255; }
    else if (eff === 3) { p = (b + k) & 255; k = (k * mult + p + add) & 255; }
    else if (eff === 4) { p = ((b - k) ^ k) & 255; k = (k * mult + p + add) & 255; }
    else if (eff === 5) { p = (b + k) & 255; k = (k * mult + p + add) & 255; }
    else if (eff === 6) { p = ((b - rot) & 255) ^ k & 255; k = (k + p) & 255; }
    else { p = ((b ^ k) + rot) & 255; k = (k + b) & 255; }
    out[i] = p & 255;
  }
  return out;
}

function bytesOf(str) {
  return Array.from(Buffer.from(String(str == null ? '' : str), 'utf8'));
}

function buildPool(entries, rng, forbidden) {
  // entries: [{ value: string }] in first-use order
  const variant = rng.randint(0, 7);
  const mult = rng.choice(MULTIPLIERS);
  const add = rng.choice(ADDENDS);
  const secret = rng.randint(0, 255);
  const rot = rng.randint(0, 255);

  // blob layout: [len(3 bytes) per entry] then all string data
  const lens = [];
  const datas = [];
  const utfFlags = [];
  for (const e of entries) {
    const bytes = bytesOf(e.value);
    const isUtf = bytes.some((b) => b >= 0x80);
    utfFlags.push(isUtf);
    for (const b of encodeLength(bytes.length, isUtf, POOL_LEN_BYTES)) lens.push(b);
    datas.push(bytes);
  }
  const plain = lens.slice();
  for (const d of datas) for (const b of d) plain.push(b);

  // Encryption (inverse of the Lua decoder, variant selected by the opcode key)
  const enc = encryptBytes(Buffer.from(plain), secret, variant, mult, add, rot);

  const names = {
    P: newName(rng, forbidden),
    T: newName(rng, forbidden),
    C: newName(rng, forbidden),
    Q: newName(rng, forbidden),
    D: newName(rng, forbidden),
    U: newName(rng, forbidden),
  };
  const meta = { count: entries.length, secret, variant, mult, add, rot, utfFlags, names };
  return { entries, enc, plain: Array.from(plain), b64: enc.toString('base64'), meta, names };
}

// Build a Lua table literal from a byte array. Chunked: one giant join of 1M+
// small strings was a measurable cost on large builds.
function buildByteTable(bytes) {
  const parts = [];
  let chunk = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    chunk += (b % 3 === 0) ? String(b) : '0x' + b.toString(16);
    chunk += ',';
    if (chunk.length > 8192) { parts.push(chunk); chunk = ''; }
  }
  if (chunk) parts.push(chunk);
  return parts.join('');
}

function emitPool(pool, opts = {}) {
  const { enc, meta, names } = pool;
  const { P, T, C, Q, D, U } = names;
  const rng = opts.rng || null;
  // the blob is base64 (a string constant costs no registers — a numeric table
  // with thousands of entries blows Luau's 255-register budget on big scripts).
  // The alphabet is shuffled per build: the fixed "A-Za-z0-9+/" table is a
  // signature on its own.
  const alphabet = shuffledAlphabet(rng);
  const b64 = encodeB64(Buffer.from(enc), alphabet);
  const needUtf = meta.utfFlags.some(Boolean);
  // runtime checksum over the decrypted blob -> anti-tamper (blended with the secret)
  const checksum = checksumBytes(pool.plain);
  const secretName = opts.secretName || null;
  const secretValue = opts.secretValue || 0;
  const base = secretName ? (checksum + secretValue) : checksum;
  // the cipher variant is picked through a per-build opcode key derived from the
  // pool secret — a scanner cannot assume "variant 0/1/2/3/4/5/6/7"
  const opKey = `(((${T}[2]%8)+1))`;
  const opKey2 = `(((${T}[2]%8)+2))`;
  const opKey3 = `(((${T}[2]%8)+3))`;
  const opKey4 = `(((${T}[2]%8)+4))`;
  const opKey5 = `(((${T}[2]%8)+5))`;
  const opKey6 = `(((${T}[2]%8)+6))`;
  const opKey7 = `(((${T}[2]%8)+7))`;
  const opKey8 = `(((${T}[2]%8)+8))`;
  const B = newName(rng);
  const LUT = newName(rng);
  const B64 = newName(rng);
  const lines = [];
  lines.push(`local ${B}="${b64}"`);
  lines.push(`local ${LUT}={} do local s="${alphabet}" for i=0,63 do ${LUT}[string.byte(s,i+1)]=i end end`);
  lines.push(`local function ${B64}(s) local o={} local n=0 local i=1 local L=${LUT} local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end`);
  lines.push(`local ${P}=${B64}(${B})`);
  lines.push(`local ${T}={${meta.count},${meta.secret},${meta.variant},${meta.mult},${meta.add},${meta.rot}}`);
  lines.push(`local ${C}={}`);
  lines.push(`local ${Q}={}`);
  // decrypt whole blob once (Luau has NO bitwise operators — use bit32.band)
  lines.push(
    `do local k=${T}[2] local V=${T}[3] local M=${T}[4] local A=${T}[5] local R=${T}[6] local K1=${opKey} local K2=${opKey2} local K3=${opKey3} local K4=${opKey4} local K5=${opKey5} local K6=${opKey6} local K7=${opKey7} local K8=${opKey8} for j=1,#${P} do local b=${P}[j] local p if V==K1 then p=bit32.bxor(b,k); k=bit32.band(k*M+b+A,255);\nelseif V==K2 then p=bit32.band(b-k,255); k=bit32.band(k*M+p+A,255);\nelseif V==K3 then p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);\nelseif V==K4 then p=bit32.band(b+k,255); k=bit32.band(k*M+p+A,255);\nelseif V==K5 then p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k*M+p+A,255);\nelseif V==K6 then p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);\nelseif V==K7 then p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);\nelse p=bit32.band(bit32.bxor(b,k)+R,255); k=bit32.band(k+b,255);\nend\n${Q}[j]=p\nend\nend`
  );
  // anti-tamper + anti-hook + anti-debug + anti-tamper + anti-loop + anti-dump + anti-vm
  // All checks are fused into a single guard block inside the cipher loop so they
  // cannot be stripped independently. The enhanced guard fuses:
  //   - blob checksum (blended with secret)
  //   - native integrity (sources, upvalues, bytecode hashes)
  //   - cross-reference validation (pool, upvalues, constants)
  //   - opaque predicates
  //   - execution monitor (anti-infinite-loop)
  //   - anti-VM / anti-sandbox
  //   - anti-dump / anti-saveinstance
  //   - replay protection (nonce, timestamp, one-time execution)
  //   - self-modifying code detection
  //   - time-based consistency checks
  //   - anti-debug (sethook, debug.getinfo)
  // The expected checksum is blended with the secret, so removing the secret
  // line breaks the comparison as well.
  const trap = traps.buildTrap(opts, rng, secretName);
  const expectExpr = secretName ? `(${base}-${secretName})` : String(base);
  const enhancedGuard = enh.buildEnhancedGuard({
    ...opts,
    antiTamper: opts.antiTamper || opts.antiHook || opts.antiDebug,
    base: base,
    secretName: secretName,
    decryptedArrayName: Q,
  }, rng, secretName);
  const qVar = Q;
  const checksumCode = 'local sum = 0\nfor j = 1, #' + qVar + ' do\nlocal b = ' + qVar + '[j]\nsum = bit32.band(sum + b * 65599, 4294967295)\nsum = bit32.bxor(sum, bit32.rshift(sum, 13))\nsum = bit32.band(sum * 31 + 1, 4294967295)\nend';
  lines.push('do ' + checksumCode + ` if sum~=${expectExpr} then ${trap} end ` + enhancedGuard + ' end');
  if (needUtf) {
    lines.push(
      `local function ${U}(t,n) local o={} local i=1 while i<=n do local c=t[i] local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(t[i+1]-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(t[i+1]-128)*64+(t[i+2]-128) i=i+3 else cp=(c-240)*262144+(t[i+1]-128)*4096+(t[i+2]-128)*64+(t[i+3]-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end`
    );
  }
  lines.push(
    `local function ${D}(i) local c=${C}[i] if c~=nil then return c end local o=${T}[1]*3+1 for j=1,i-1 do local l1=${Q}[j*3-2] local l2=${Q}[j*3-1] local l3=${Q}[j*3] o=o+(l1+l2*256+(l3%128)*65536) end local l1=${Q}[i*3-2] local l2=${Q}[i*3-1] local l3=${Q}[i*3] local len=l1+l2*256+(l3%128)*65536 local t={} for j=1,len do t[j]=string.char(${Q}[o+j-1]) end local s if l3>=128 then s=${U}(t,len) else s=table.concat(t) end ${C}[i]=s return s end`
  );
  return { code: lines.join('\n') + '\n', names, checksum };
}

// Randomized trap shape — no fixed signature for a scanner to match.
function buildTrap(opts, rng, secretName) {
  return traps.buildTrap(opts, rng, secretName);
}

// Anti-dump / anti-hook probes.
// A runtime dumper (TSB & co.) instruments the script's natives. We verify the
// natives we depend on still behave like the originals — a *modifying* hook is
// caught immediately, and in strict mode even a read-only wrapper is.
function hookProbes(opts, rng, secretName) {
  const trap = buildTrap(opts, rng, secretName);
  const probes = [
    `if string.char(65)~="A" then ${trap} end`,
    `if table.concat({"a","b"})~="ab" then ${trap} end`,
    `if type(string.char)~="function" or type(table.concat)~="function" then ${trap} end`,
  ];
  if (opts.strictHooks) {
    // a Lua-level wrapper (a logger) has a source; the native one is "=[C]"
    probes.push(`if debug and debug.getinfo then local i=debug.getinfo(string.char) if i and i.source and i.source~="=[C]" then ${trap} end end`);
    probes.push(`if debug and debug.getinfo then local i=debug.getinfo(loadstring) if i and i.source and i.source~="=[C]" then ${trap} end end`);
  }
  return probes.join(' ');
}

// runtime checksum over the decrypted blob: the shared 32-bit digest
// (core/obfuscate/checksum.js) — mirrors the Lua code exactly.


// JS mirror of the decoder — used by the counter-engine (deobfuscator) to
// statically recover strings from a Leviathan build.
function decodePool(params, count) {
  const { enc, secret, variant, mult, add, rot } = params;
  const plain = decryptBytes(Buffer.from(enc), secret, variant, mult, add, rot);
  const out = [];
  let off = count * POOL_LEN_BYTES;
  for (let i = 0; i < count; i++) {
    const { len, utf } = decodeLength(plain, i * POOL_LEN_BYTES, POOL_LEN_BYTES);
    const bytes = Array.from(plain.slice(off, off + len));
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

// ---------------------------------------------------------------------------
// Program VM — the whole transformed program is encrypted into ONE blob and
// executed at runtime through loadstring. A static analyser sees nothing but
// the blob + the loader: no statements, no strings, no control flow.
//
// The blob is stored base64-encoded (1.33 chars/byte instead of ~6 for a Lua
// numeric table) — that keeps the file small and the build fast.
// ---------------------------------------------------------------------------
const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// The base64 alphabet is shuffled per build: "a long base64 string" is no
// longer a signature, because every build uses a different alphabet.
function shuffledAlphabet(rng) {
  const a = B64_ALPHABET.split('');
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng ? rng.randint(0, i) : i - 1;
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a.join('');
}

// Encode with the shuffled alphabet (the padding stays '=').
function encodeB64(buf, alphabet) {
  const std = buf.toString('base64');
  let out = '';
  for (let i = 0; i < std.length; i++) {
    const ch = std[i];
    if (ch === '=') { out += '='; continue; }
    const idx = B64_ALPHABET.indexOf(ch);
    out += alphabet[idx < 0 ? 0 : idx];
  }
  return out;
}

function buildProgramBlob(source, rng) {
  const secret = rng.randint(0, 255);
  const variant = rng.randint(0, 2);
  const mult = rng.choice(MULTIPLIERS);
  const add = rng.choice(ADDENDS);
  const rot = rng.randint(0, 255);
  const bytes = Buffer.from(String(source == null ? '' : source), 'utf8');
  const isUtf = [...bytes].some((b) => b >= 0x80);
  const plain = Buffer.allocUnsafe(bytes.length + PROG_LEN_BYTES);
  encodeLength(bytes.length, isUtf, PROG_LEN_BYTES).forEach((b, i) => { plain[i] = b; });
  bytes.copy(plain, PROG_LEN_BYTES);
  const enc = encryptBytes(plain, secret, variant, mult, add, rot);
  const alphabet = shuffledAlphabet(rng);
  return {
    enc,
    plain: Array.from(plain),
    b64: encodeB64(enc, alphabet),
    meta: { count: 1, secret, variant, mult, add, rot, utfFlags: [isUtf], alphabet },
  };
}

// Emit the loader: decode the base64 blob, decrypt it and run it.
function emitProgramLoader(blob, rng, opts = {}) {
  const B = newName(rng);
  const LUT = newName(rng);
  const B64 = newName(rng);
  const P = newName(rng);
  const T = newName(rng);
  const Q = newName(rng);
  const D = newName(rng);
  const U = newName(rng);
  const { meta } = blob;
  const needUtf = meta.utfFlags.some(Boolean);
  const checksum = checksumBytes(blob.plain);
  const secretName = opts.secretName || null;
  const secretValue = opts.secretValue || 0;
  const base = secretName ? (checksum + secretValue) : checksum;
  // per-build opcode key (the cipher variant is not a fixed 0/1/2 any more)
  const opKey = `(((${T}[2]%3)+1))`;
  const opKey2 = `(((${T}[2]%3)+2))`;
  const lines = [];
  lines.push(`local ${B}="${blob.b64}"`);
  lines.push(`local ${LUT}={} do local s="${meta.alphabet || B64_ALPHABET}" for i=0,63 do ${LUT}[string.byte(s,i+1)]=i end end`);
  lines.push(`local function ${B64}(s) local o={} local n=0 local i=1 local L=${LUT} local t=s:gsub("=+$","") local len=#t while i+3<=len do local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local d=L[string.byte(t,i+3)] local v=a*262144+b*4096+c*64+d o[n+1]=math.floor(v/65536)%256 o[n+2]=math.floor(v/256)%256 o[n+3]=v%256 n=n+3 i=i+4 end local rem=len-i+1 if rem==3 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local c=L[string.byte(t,i+2)] local v=a*4096+b*64+c o[n+1]=math.floor(v/1024)%256 o[n+2]=math.floor(v/4)%256 n=n+2 elseif rem==2 then local a=L[string.byte(t,i)] local b=L[string.byte(t,i+1)] local v=a*64+b o[n+1]=math.floor(v/16)%256 n=n+1 end return o end`);
  lines.push(`local ${P}=${B64}(${B})`);
  lines.push(`local ${T}={${meta.count},${meta.secret},${meta.variant},${meta.mult},${meta.add},${meta.rot}}`);
  lines.push(`local ${Q}={}`);
  // Capture globals as locals to survive renaming and ensure availability
  lines.push(`local C_STRING=string local C_TABLE=table local C_MATH=math local C_BIT32=bit32 local C_DEBUG=debug local C_OS=os`);
  if (needUtf) {
    lines.push(`local C_UTF8=utf8`);
  }
  lines.push(`do local k=${T}[2] local V=${T}[3] local M=${T}[4] local A=${T}[5] local R=${T}[6] local K1=${opKey} local K2=${opKey2} for j=1,#${P} do local b=${P}[j] local p if V==K1 then p=C_BIT32.bxor(b,k) k=C_BIT32.band(k*M+b+A,255) elseif V==K2 then p=C_BIT32.band(b-k,255) k=C_BIT32.band(k*M+p+A,255) else p=C_BIT32.band(C_BIT32.bxor(b,k)+R,255) k=C_BIT32.band(k+b,255) end ${Q}[j]=p end end`);
  // Enhanced guard for program loader (same protections as pool)
  const trap = traps.buildTrap(opts, rng, secretName);
  const expectExpr = secretName ? `(${base}-${secretName})` : String(base);
  const enhancedGuard = enh.buildEnhancedGuard({
    ...opts,
    antiTamper: opts.antiTamper || opts.antiHook || opts.antiDebug,
    base: base,
    secretName: secretName,
    decryptedArrayName: Q,
  }, rng, secretName);
  const qVar = Q;
  const checksumCode = 'local sum = 0\nfor j = 1, #' + qVar + ' do\nlocal b = ' + qVar + '[j]\nsum = bit32.band(sum + b * 65599, 4294967295)\nsum = bit32.bxor(sum, bit32.rshift(sum, 13))\nsum = bit32.band(sum * 31 + 1, 4294967295)\nend';
  lines.push('do ' + checksumCode + ` if sum~=${expectExpr} then ${trap} end ` + enhancedGuard + ' end');
  if (needUtf) {
    lines.push(
      `local function ${U}(t,n) local o={} local i=1 while i<=n do local c=t[i] local cp if c<128 then cp=c i=i+1 elseif c<224 then cp=(c-192)*64+(t[i+1]-128) i=i+2 elseif c<240 then cp=(c-224)*4096+(t[i+1]-128)*64+(t[i+2]-128) i=i+3 else cp=(c-240)*262144+(t[i+1]-128)*4096+(t[i+2]-128)*64+(t[i+3]-128) i=i+4 end o[#o+1]=utf8.char(cp) end return table.concat(o) end`
    );
  }
  lines.push(
    `local function ${D}(i) local o=${T}[1]*4+1 local l1=${Q}[1] local l2=${Q}[2] local l3=${Q}[3] local l4=${Q}[4] local len=l1+l2*256+l3*65536+(l4%128)*16777216 local t={} for j=1,len do t[j]=string.char(${Q}[o+j-1]) end local s if l4>=128 then s=${U}(t,len) else s=table.concat(t) end return s end`
  );
  lines.push(`do local src=${D}(1) local f,err=loadstring(src) if not f then error(err or "L") end f() end`);
  return { code: lines.join('\n') + '\n', names: { P, T, Q, D, U }, checksum };
}

module.exports = { buildPool, emitPool, decodePool, decodeString, buildProgramBlob, emitProgramLoader, effectiveVariant, encryptBytes, decryptBytes, encodeLength, decodeLength, POOL_LEN_BYTES, PROG_LEN_BYTES, MULTIPLIERS, ADDENDS };
