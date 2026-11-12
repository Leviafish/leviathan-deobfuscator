'use strict';
// Digest — FNV-1a 32-bit + the integrity verifier.
//
// Two DIFFERENT things live here and must not be merged:
//
//   * ANTI-TAMPER  — "was the protected payload modified?"  That is the
//     runtime checksum inside the build (the 32-bit digest in
//     core/obfuscate/checksum.js, blended with the secret anchor). It is
//     ALWAYS present in a shipped build.
//
//   * INTEGRITY VERIFICATION — "does this artifact still match the metadata
//     it carries?"  That is what verifyIntegrity() does, and it needs
//     metadata to compare against.
//
// The previous implementation returned { ok:false, error:'no integrity
// header' } for every shipped build, because the `-- integrity:` header is
// opt-in and off in every preset. A verifier that always reports failure is
// worse than no verifier: it looks like a broken product. The verifier now
// reports the truth — what it checked, and what it could not check.

const { checksumBytes } = require('./checksum');

function fnv1a(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i) & 0xff;
    h = Math.imul(h, 16777619) >>> 0;
    // include high byte for non-ASCII safety
    const hi = (s.charCodeAt(i) >> 8) & 0xff;
    if (hi) { h ^= hi; h = Math.imul(h, 16777619) >>> 0; }
  }
  return h >>> 0;
}

function hashCode(code) {
  return fnv1a(code).toString(16).padStart(8, '0');
}

// Body = code without leading header/comment lines (-- ...) and without --!strict etc.
function extractBody(output) {
  const lines = String(output || '').split('\n');
  let i = 0;
  while (i < lines.length) {
    const s = lines[i].trim();
    if (s.startsWith('--')) { i++; continue; }
    if (s.startsWith('--!')) { i++; continue; }
    break;
  }
  return lines.slice(i).join('\n');
}

// Verify an artifact against the integrity metadata it carries.
//
// Returns one of:
//   { ok: true,  mode: 'header', expected, actual }   the header matched
//   { ok: false, mode: 'header', expected, actual }   the header did NOT match
//   { ok: false, mode: 'malformed', ... }             the metadata is broken
//   { ok: null,  mode: 'none', reason }                there is no metadata
//
// `ok: null` means "not applicable" — NOT "failed". A build without the
// opt-in header still verifies its own payload at runtime; this function
// simply has nothing to compare against. A header that is present but
// malformed IS a failure: broken metadata must not read as "no metadata".
function verifyIntegrity(output) {
  const text = String(output || '');
  const present = /--\s*integrity:/.test(text);
  const m = /-- integrity:([0-9a-f]{8})/.exec(text);
  if (!m) {
    if (present) {
      return {
        ok: false, mode: 'malformed', expected: null, actual: null,
        reason: 'the integrity metadata is present but malformed — refusing to treat it as absent',
      };
    }
    return {
      ok: null,
      mode: 'none',
      expected: null,
      actual: null,
      reason: 'no integrity header — the build is headerless by design and verifies its own payload at runtime',
    };
  }
  const expected = m[1].toLowerCase();
  const actual = hashCode(extractBody(output));
  return { ok: expected === actual, mode: 'header', expected, actual };
}

module.exports = { fnv1a, hashCode, extractBody, verifyIntegrity, checksumBytes };
