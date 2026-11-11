'use strict';
// Traps — the failure mode of a tampered build.
//
// A trap is what the user sees when the integrity check fails, the pool was
// patched or a hook was detected. Every build picks one shape at random so no
// fixed signature can be written for it.
//
// The infinite-loop shapes are the harshest: the script does not error out, it
// simply never finishes (a hard hang the user cannot diagnose).

const KINDS = [
  'error',        // error("<secret>")
  'loop',         // while true do end
  'silent',       // return
  'slowloop',     // for _ = 1, 1e9 do end   (hangs, burns a core)
  'opaque',       // local _t = 0 while _t == 0 do end
  'error0',       // error("<secret>", 0)  (no position info)
];

// Weights: the infinite-loop family is the most common — a hang is harder to
// diagnose than an error, so a tamperer cannot tell what tripped it.
const WEIGHTS = [1, 3, 1, 2, 2, 1];

function pickKind(rng) {
  if (!rng) return 'error';
  const total = WEIGHTS.reduce((a, b) => a + b, 0);
  let r = rng.randint(0, total - 1);
  for (let i = 0; i < KINDS.length; i++) {
    r -= WEIGHTS[i];
    if (r < 0) return KINDS[i];
  }
  return 'error';
}

// The trap expression (a statement) — used inside guard blocks.
function trapSource(kind, secretName) {
  const secret = secretName || 'L';
  switch (kind) {
    case 'loop': return 'while true do end';
    case 'silent': return 'return';
    case 'slowloop': return 'for _ = 1, 1000000000 do end';
    case 'opaque': return 'local _t = 0 while _t == 0 do end';
    case 'error0': return 'error("' + secret + '", 0)';
    default: return 'error("' + secret + '")';
  }
}

function buildTrap(opts, rng, secretName) {
  return trapSource(pickKind(rng), secretName);
}

// Same trap, but as a *jump* into an endless loop — used where `return` is not
// valid (inside an expression).
function buildLoopTrap(rng) {
  return 'while true do end';
}

module.exports = { KINDS, WEIGHTS, pickKind, trapSource, buildTrap, buildLoopTrap };
