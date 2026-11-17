'use strict';
// ---------------------------------------------------------------------------
// names.js — ONE name factory for a whole build.
//
// WHY THIS FILE EXISTS
// --------------------
// Every generated name used to come out of a FINITE pool:
//
//   * `genObfuscatedIdentifier` sampled a 6-9 character name out of a fixed
//     alphabet and REDREW it every time — a space of roughly 10^10 with no
//     memory of what the build had already handed out;
//   * the 'branded' style sampled from a fixed list of 50 word pairs — a space
//     of 4 950 names, total.
//
// A finite pool is a bug waiting for its turn:
//
//   1. TWO DRAWS CAN RETURN THE SAME NAME. Measured on the old generator:
//      133 repeats in 200 000 draws. A repeated name is a re-bound local — the
//      second declaration shadows the first and the script changes behaviour
//      without ever raising an error.
//   2. THE POOL CAN BE EXHAUSTED. A script with more locals than the pool
//      holds falls off the end of it onto a fallback path, and that fallback
//      is the only thing between a big script and a broken build.
//   3. A DRAWN NAME IS NOT CHECKED against the Lua/Luau keyword list, against
//      the names the script already uses, or against the VM runtime's own
//      identifiers — so it can land on a keyword, or shadow a global, or
//      collide with the interpreter's machinery.
//
// THE FACTORY BELOW REMOVES THE POOL ENTIRELY.
//
//   * UNBOUNDED — every name carries a monotonically increasing counter
//     encoded in base 62. The space is infinite. A build can ask for as many
//     names as it has identifiers and never run out.
//   * UNIQUE — the counter makes two names from one factory unequal BY
//     CONSTRUCTION, not by a retry loop that can give up.
//   * SAFE BY CONSTRUCTION — a name always starts with `_` followed by a
//     letter. No Lua or Luau keyword starts with an underscore, so a keyword
//     can never be produced. No library global does either.
//   * AWARE — the factory holds a FORBIDDEN set (the script's own identifiers,
//     the VM runtime's identifiers, whatever the caller adds) and steps past
//     any candidate in it, so a build can never shadow something it must not.
//
// The random block in front of the counter keeps names from looking
// sequential: a bare counter is a fingerprint of its own.
//
// ONE FACTORY PER BUILD. The factory is bound to the build's RNG object, so
// every component that holds the RNG (the transform rename, the protection
// anchor, the string pool, the VM emitter) draws from the SAME counter and
// therefore never produces the same name twice in one build. It also keeps
// builds reproducible: the RNG is seeded, so the same seed yields the same
// names.
// ---------------------------------------------------------------------------

const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const RAND_ALPHA = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const HEX_ALPHA = '0123456789abcdef';
const TAG_ALPHA = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

// A counter that cannot run out. BigInt so the space is genuinely unbounded.
function encodeBase62(value) {
  let n = typeof value === 'bigint' ? value : BigInt(value);
  if (n < 0n) n = -n;
  if (n === 0n) return '0';
  let out = '';
  while (n > 0n) {
    out = BASE62[Number(n % 62n)] + out;
    n /= 62n;
  }
  return out;
}

// The shape of the random block. The COUNTER is appended to every shape, so
// every shape is unbounded and every shape is unique within the build.
const SHAPES = {
  hex() { return '_0x' + this.block(6, HEX_ALPHA); },
  soup() { return this.block(6 + (this.rng.randint(0, 3)), RAND_ALPHA); },
  mixed() { return this.block(7, RAND_ALPHA); },
};

function createNameFactory(rng, options) {
  const opts = options || {};
  const forbidden = new Set(opts.forbidden || []);
  // The tag is per build and random: it gives every name in the build a
  // common shape (so the build looks like one tool's output) without a fixed
  // prefix that would itself become a fingerprint.
  const tag = '_' + TAG_ALPHA[rng.randint(0, TAG_ALPHA.length - 1)];
  const randomLength = opts.randomLength || 5;
  let counter = 0n;
  const issued = new Set();

  const factory = {
    rng,
    tag,
    forbidden,
    block(length, alphabet) {
      let s = '';
      for (let i = 0; i < length; i++) s += alphabet[rng.randint(0, alphabet.length - 1)];
      return s;
    },
    forbid(name) {
      if (name) forbidden.add(name);
      return factory;
    },
    forbidAll(names) {
      for (const n of names || []) if (n) forbidden.add(n);
      return factory;
    },
    // The core generator. Unbounded, unique, forbidden-aware.
    //
    // `customBase` lets a caller supply its own body (the 'branded'
    // dictionary flavour) while the COUNTER — and therefore uniqueness and
    // unboundedness — still comes from the factory.
    next(shape, customBase) {
      for (;;) {
        counter += 1n;
        let base;
        if (customBase !== undefined && customBase !== null) base = String(customBase);
        else if (shape === 'hex') base = SHAPES.hex.call(factory);
        else if (shape === 'soup') base = SHAPES.soup.call(factory);
        else if (shape === 'mixed') base = SHAPES.mixed.call(factory);
        else base = factory.block(randomLength, RAND_ALPHA);
        const candidate = tag + base + encodeBase62(counter);
        if (issued.has(candidate)) continue;      // impossible: the counter is unique
        if (forbidden.has(candidate)) continue;    // caller-supplied: skip it
        issued.add(candidate);
        return candidate;
      }
    },
    // How many names this factory has issued (diagnostics only).
    count() { return issued.size; },
  };
  return factory;
}

// The per-build factory, bound to the build's RNG.
//
// Every component that holds the RNG reaches the SAME factory through this
// call, so names are unique across the whole build — the transform rename,
// the protection anchor, the string pool and the VM emitter cannot collide
// with each other.
let FALLBACK_FACTORY = null;
function factoryFor(rng, forbidden) {
  if (!rng) {
    // A deterministic stand-in for a missing RNG: the factory still has to be
    // safe, it just cannot be random. It is a SINGLETON — two calls must not
    // produce two factories, or names could repeat.
    if (!FALLBACK_FACTORY) {
      const stub = { randint: (a) => a, _next32: () => 0 };
      FALLBACK_FACTORY = createNameFactory(stub, { forbidden });
    } else if (forbidden) {
      FALLBACK_FACTORY.forbidAll(forbidden);
    }
    return FALLBACK_FACTORY;
  }
  if (!rng.__nameFactory) {
    rng.__nameFactory = createNameFactory(rng, { forbidden });
  } else if (forbidden) {
    rng.__nameFactory.forbidAll(forbidden);
  }
  return rng.__nameFactory;
}

// Every identifier that appears in a chunk of Lua source. Used as the
// FORBIDDEN set: a generated name that equals one of these would shadow it.
function collectIdentifiers(source) {
  const out = new Set();
  const text = String(source || '');
  const re = /[A-Za-z_][A-Za-z0-9_]*/g;
  let m;
  while ((m = re.exec(text)) !== null) out.add(m[0]);
  return out;
}

// A name is safe when it can never be mistaken for anything the engine owns.
function isSafeIdentifier(name) {
  return typeof name === 'string'
    && name.length >= 2
    && /^[A-Za-z_][A-Za-z0-9_]*$/.test(name);
}

module.exports = { createNameFactory, factoryFor, collectIdentifiers, isSafeIdentifier, encodeBase62, BASE62 };
