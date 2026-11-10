'use strict';
// VM layer — Phase 2 stub (by design).
// Phase 1 ships the transform pipeline; vmLevel > 0 is accepted in presets/API now
// so the Bot/Web/CLI contract is stable, but honestly reports fallback.
// No marker comment is emitted: a `-- vm:...` line is a free fingerprint for every
// deobfuscator, so the level is reported through stats/API only.
// When the bytecode VM lands, this module becomes the real emitter:
//   compile AST -> proto tree -> opcode shuffle -> encrypted consts -> Levititas runtime.

function applyVmLayer(code, rng, opts) {
  const level = Math.max(0, Math.min(5, Number(opts.vmLevel) || 0));
  if (level === 0) return { code, note: null, vm: 'none' };
  return {
    code,
    note: 'vmLevel ' + level + ' accepted (API ready) — Phase 1 builds with transforms; full bytecode VM is Phase 2. Output is transform output (no fake VM, no marker comment).',
    vm: 'transforms-fallback',
  };
}

module.exports = { applyVmLayer };
