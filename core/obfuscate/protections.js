'use strict';
// Protections — the secret anchor + runtime checks.
//
// Design (stealth by construction, no visible guard statements):
//   * ONE secret local at file scope: `local <secret> = <value>`
//   * the secret is *woven into* the user code (constant blending) — so the
//     script only produces correct results while the secret is intact.
//     Stripping the protection line changes every blended constant: the code
//     breaks instead of running cleanly. No `if secret ~= x` to delete.
//   * the anti-hook / anti-tamper checks live INSIDE the string-pool decrypt
//     block (obfuscated cipher logic), not in the user code.

const { genObfuscatedIdentifier } = require('./transforms');

function createContext(rng) {
  const seen = new Set();
  const fresh = () => {
    for (let i = 0; i < 50; i++) {
      const n = genObfuscatedIdentifier(rng);
      if (!seen.has(n)) { seen.add(n); return n; }
    }
    const n = genObfuscatedIdentifier(rng) + 'Z';
    seen.add(n); return n;
  };
  return {
    secretName: fresh(),
    secretValue: rng.randint(100000, 999999999),
    // secondary anchor used for pool indices (different value => no cross-talk)
    poolSaltName: fresh(),
    poolSaltValue: rng.randint(100000, 999999999),
    checkerName: fresh(),
    cacheChar: fresh(),
    cacheConcat: fresh(),
    cacheByte: fresh(),
    cacheXor: fresh(),
    cacheBand: fresh(),
    cacheType: fresh(),
    hookLevel: 1,
  };
}

// The only thing the prologue emits: the secret anchor (file scope, first line).
//
// The *syntax* of the anchor is randomised per build. The value never changes
// (the blends depend on it bit for bit), but the shape does: a scanner that
// greps for "two big decimal numbers at the top of the file" stops matching,
// because the same two numbers can also be hex literals or sit behind a
// no-op arithmetic expression.
const ANCHOR_FORMS = [
  (v) => String(v),
  (v) => '0x' + v.toString(16).toUpperCase(),
  (v) => v + '+0',
  (v) => v + '-0',
  (v) => v + '*1',
  (v) => v + '//1',
];

function anchorText(rng, value) {
  const form = ANCHOR_FORMS[rng.randint(0, ANCHOR_FORMS.length - 1)];
  return form(value);
}

function buildPrologue(rng, opts, ctx) {
  const level = Math.max(0, Math.min(2, Number(opts.protectionLevel) || (opts.antiTamper || opts.antiHook || opts.antiDebug ? 1 : 0)));
  if (level === 0) return { code: '', context: ctx, level };
  const secret = anchorText(rng, ctx.secretValue);
  const salt = anchorText(rng, ctx.poolSaltValue);
  const gap = rng.randint(0, 3) === 0 ? '' : ' ';
  const code = `local ${ctx.secretName} = ${secret};${gap}local ${ctx.poolSaltName} = ${salt};\n`;
  return { code, context: ctx, level };
}

module.exports = { createContext, buildPrologue };
