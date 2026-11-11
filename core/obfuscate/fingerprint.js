'use strict';
// Structural fingerprints for Leviathan builds.
//
// The builds no longer carry a brand comment, a fixed error string or a fixed
// opcode table name — every one of those was a signature. So the fingerprint
// is *structural*: the shape of the interpreter, the cipher and the image.
//
// The same helpers are used by the detector and by the recovery engine, so the
// two always agree on what a build looks like.

// The 64 characters a base64 alphabet is made of (in any order).
const B64_SET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// A 64-char string literal that is a permutation of the base64 alphabet.
// The obfuscator shuffles the alphabet per build, so this is how the decoder
// finds which alphabet the blob was written with.
function findB64Alphabet(src) {
  const re = /"([A-Za-z0-9+/]{64})"/g;
  let m;
  while ((m = re.exec(src))) {
    const s = m[1];
    const seen = new Set(s);
    if (seen.size === 64) return s;
  }
  return null;
}

// Decode a base64 string with a custom alphabet.
function decodeB64(str, alphabet) {
  const a = alphabet || B64_SET;
  const lut = {};
  for (let i = 0; i < 64; i++) lut[a[i]] = i;
  const t = String(str || '').replace(/=+$/, '');
  const out = [];
  let i = 0;
  for (; i + 3 < t.length; i += 4) {
    const v = lut[t[i]] * 262144 + lut[t[i + 1]] * 4096 + lut[t[i + 2]] * 64 + lut[t[i + 3]];
    out.push((v >> 16) & 255, (v >> 8) & 255, v & 255);
  }
  const rem = t.length - i;
  if (rem === 3) {
    const v = lut[t[i]] * 4096 + lut[t[i + 1]] * 64 + lut[t[i + 2]];
    out.push((v >> 10) & 255, (v >> 2) & 255);
  } else if (rem === 2) {
    const v = lut[t[i]] * 64 + lut[t[i + 1]];
    out.push((v >> 4) & 255);
  }
  return Buffer.from(out);
}

// The bytecode-VM build: ONE statement that wraps an interpreter in an IIFE,
// the encrypted image inside it as a table of base64 chunks, and a rolling
// cipher.
//
//   local <name>=(function()
//   local <chunks> = { "…", "…" }
//   … bit32.bxor …
//   end)()
//   <name>()
//
// The build carries no opcode table and no standard names any more (the
// interpreter's locals are renamed per build, and every library call goes
// through a captured local), so the fingerprint is the *shape*: an IIFE + a
// cipher + an image + the vararg packer + the dispatch ladder.
//
// The markers must not depend on a literal library name — the runtime reads
// each global exactly once (at the top, into a local) and never spells it
// again, so `bit32.bxor` appears as a field access, not as `bit32.bxor`.
function isBytecodeVm(src) {
  const s = String(src || '');
  if (!/\(function\(\)/.test(s)) return false;
  // a program-VM build *calls* loadstring — that is a different (weaker) tier
  if (/loadstring\s*\(/.test(s)) return false;
  // the encrypted image: a table of long base64 chunks
  if (!/"[A-Za-z0-9+/=]{200,}"/.test(s)) return false;
  // the interpreter's vararg packer — the ('#', ...) count idiom
  if (!/\(\s*'#'\s*,/.test(s)) return false;
  // the rolling cipher — a xor/band pair on the image bytes. The runtime
  // reads the library once and calls the captured local, so the cipher shows
  // up as a field access, not as `bit32.bxor(...)`.
  if (!/\.b(xor|and)\b/.test(s)) return false;
  // the dispatch chain: a long comparison ladder over one operand. The VM
  // has ~60 branches; a pooled string decoder has two or three.
  const ladder = s.match(/(?:if|elseif)\s+[A-Za-z_]\w*\s*==\s*\d+\s+then/g) || [];
  if (ladder.length < 12) return false;
  return true;
}

// The program-VM build: the whole program is encrypted into one blob and run
// through loadstring. There is no static surface to recover.
function isProgramVm(src) {
  const s = String(src || '');
  if (!/loadstring\s*\(/.test(s)) return false;
  if (/local\s+[A-Za-z_]\w*\s*=\s*"[A-Za-z0-9+/=]{200,}"/.test(s)) return true;
  if (/local\s+[A-Za-z_]\w*\s*=\s*\{[\d,\sxa-fA-F]{200,}\}/.test(s)) return true;
  return false;
}

// The transform tier: a pooled string VM (base64 blob + 6-entry parameter
// table + a one-argument decoder) with the rolling cipher.
function isPooledStringVm(src) {
  const s = String(src || '');
  if (isProgramVm(s)) return false; // the program-VM tier uses the same cipher shape
  if (isBytecodeVm(s)) return false; // the bytecode tier has its own shape
  const hasDecoder = /local\s+function\s+[A-Za-z_]\w*\s*\(\s*i\s*\)/.test(s);
  const hasBxor = /bit32\.bxor/.test(s);
  const hasParams = /local\s+[A-Za-z_]\w*\s*=\s*\{\d+,\d+,\d+,\d+,\d+,\d+\}/.test(s);
  const hasBlob = /local\s+[A-Za-z_]\w*\s*=\s*"[A-Za-z0-9+/=]{40,}"/.test(s);
  const hasOldPool = /local\s+[A-Za-z_]\w*\s*=\s*\{[\s\S]{0,4000}?\d[\s\S]{0,40}?\}/.test(s);
  return hasDecoder && hasBxor && hasParams && (hasBlob || hasOldPool);
}

// The secret anchor: two locals with large random numbers, emitted at the top
// of every protected transform build. A script without strings has no pool and
// no cipher — the anchor is then the only structural marker.
//
// The anchor's syntax is randomised per build (decimal, hex literal or a
// no-op arithmetic expression), so the marker accepts every form.
const ANCHOR_VALUE = '(?:0[xX][0-9a-fA-F]+|\\d{6,9}(?:\\+\\d+|-\\d+|\\*\\d+|\\/\\/\\d+)?)';
function hasSecretAnchor(src) {
  const re = new RegExp(
    'local\\s+[A-Za-z_]\\w*\\s*=\\s*' + ANCHOR_VALUE + '\\s*;\\s*' +
    'local\\s+[A-Za-z_]\\w*\\s*=\\s*' + ANCHOR_VALUE + '\\s*;'
  );
  return re.test(String(src || ''));
}

// Any Leviathan build (old banner or new headerless).
function isLeviathan(src) {
  const s = String(src || '');
  if (/-- This file was generated by/.test(s)) return true;
  return isBytecodeVm(s) || isProgramVm(s) || isPooledStringVm(s) || hasSecretAnchor(s);
}

module.exports = { B64_SET, findB64Alphabet, decodeB64, isBytecodeVm, isProgramVm, isPooledStringVm, hasSecretAnchor, isLeviathan };
