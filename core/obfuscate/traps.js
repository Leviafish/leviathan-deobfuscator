'use strict';
// Traps — the failure mode of a tampered build.
//
// A trap is what the user sees when the integrity check fails, the pool was
// patched or a hook was detected.
//
// DESIGN RULES (learned the hard way):
//
//   1. A trap must be BOUNDED. The old family included `while true do end`
//      and `for _ = 1, 1e9 do end`: a hung Roblox client that burns a core
//      and tells the user nothing. A hang is also indistinguishable from a
//      VM bug, so it cannot be diagnosed at all.
//
//   2. A trap must not be `return`. The guards live inside helper functions
//      (PRECHECK / POSTCHECK / loadimage), so a `return` trap only ended the
//      CHECKER — the protected script kept running. That was a silent
//      no-op: the tamper was detected and then ignored.
//
//   3. Detection and control flow are separate. The checks now RETURN a
//      status; the trap is applied at the call site, where it cannot be
//      swallowed. `trapSource` therefore only has to produce a statement
//      that is valid in any context.
//
// The default style is bounded (a deterministic error). The hanging shapes
// survive behind an explicit opt-in (`trapStyle: 'hang'`) for builds that
// want a harder-to-diagnose failure — but never `return`.

const BOUNDED_KINDS = [
  'error',        // error("<secret>")
  'error0',       // error("<secret>", 0)   (no position info)
  'errorl1',      // error("<secret>", 1)   (explicit level)
];

const HANG_KINDS = [
  'loop',         // while true do end
  'slowloop',     // for _ = 1, 1000000000 do end   (hangs, burns a core)
  'opaque',       // local _t = 0 while _t == 0 do end
];

// Weights: the bounded errors are the default because they are diagnosable.
// The hang family is only reachable through the explicit opt-in.
const BOUNDED_WEIGHTS = [3, 2, 1];
const HANG_WEIGHTS = [3, 2, 2];

function kindsFor(style) {
  return style === 'hang' ? HANG_KINDS : BOUNDED_KINDS;
}

function weightsFor(style) {
  return style === 'hang' ? HANG_WEIGHTS : BOUNDED_WEIGHTS;
}

function pickKind(rng, style) {
  const kinds = kindsFor(style);
  if (!rng) return kinds[0];
  const weights = weightsFor(style);
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng.randint(0, total - 1);
  for (let i = 0; i < kinds.length; i++) {
    r -= weights[i];
    if (r < 0) return kinds[i];
  }
  return kinds[0];
}

// The trap expression (a statement) — used inside guard blocks.
//
// Every shape raises. A `return` is deliberately NOT a shape: it cannot stop
// a script from a helper function, and at file scope it silently ends the
// chunk. The caller applies the trap, so the statement only has to abort the
// current execution.
function trapSource(kind, secretName, trapLocal) {
  const secret = secretName || 'L';
  // The opaque shape needs a local. It is a NAME, and a fixed name is a
  // fingerprint in every build — so the caller supplies a generated one.
  const t = trapLocal || '_t';
  switch (kind) {
    case 'loop': return 'while true do end';
    case 'slowloop': return 'for _ = 1, 1000000000 do end';
    case 'opaque': return 'local ' + t + ' = 0 while ' + t + ' == 0 do end';
    case 'error0': return 'error("' + secret + '", 0)';
    case 'errorl1': return 'error("' + secret + '", 1)';
    default: return 'error("' + secret + '")';
  }
}

function buildTrap(opts, rng, secretName) {
  const style = opts && opts.trapStyle ? opts.trapStyle : 'bounded';
  let trapLocal = null;
  if (rng) {
    try {
      const names = require('./names');
      trapLocal = names.factoryFor(rng).next('mixed');
    } catch { /* the factory is optional here */ }
  }
  return trapSource(pickKind(rng, style), secretName, trapLocal);
}

module.exports = {
  KINDS: BOUNDED_KINDS, WEIGHTS: BOUNDED_WEIGHTS,
  HANG_KINDS, HANG_WEIGHTS,
  kindsFor, weightsFor,
  pickKind, trapSource, buildTrap,
};
