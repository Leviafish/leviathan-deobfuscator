'use strict';
// Digest — FNV-1a 32-bit + helpers for anti-tamper file integrity.
// Build-time only (Node). Runtime copy is inlined as Lua in protections.js.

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

function verifyIntegrity(output) {
  const m = /-- integrity:([0-9a-f]{8})/.exec(String(output || ''));
  if (!m) return { ok: false, expected: null, actual: null, error: 'no integrity header' };
  const expected = m[1].toLowerCase();
  const actual = hashCode(extractBody(output));
  return { ok: expected === actual, expected, actual };
}

module.exports = { fnv1a, hashCode, extractBody, verifyIntegrity };
