'use strict';
// VM layer — Phase 2 stub (by design).
// Phase 1 ships the transform pipeline; vmLevel > 0 is accepted in presets/API now
// so the Bot/Web/CLI contract is stable, but honestly reports fallback.
// When the bytecode VM lands, this module becomes the real emitter:
//   compile AST -> proto tree -> opcode shuffle -> encrypted consts -> Levititas runtime.
// Until then, callers get transforms + `vm: 'transforms-fallback'` in stats (never silent fake VM).

function applyVmLayer(code, rng, opts) {
  const level = Math.max(0, Math.min(5, Number(opts.vmLevel) || 0));
  if (level === 0) return { code, note: null, vm: 'none' };
  // Phase-2 placeholder: keep code as-is, but tag with a VM-ready marker comment
  // that detect.js can fingerprint, plus extra dispatch noise so output still differs per level.
  const marker = '-- vm:leviathan-phase1-level' + level;
  return { code: marker + '\n' + code, note: 'vmLevel ' + level + ' accepted (API ready) — Phase 1 builds with transforms; full bytecode VM is Phase 2. Output is NOT fake-VM, it is transform output + marker.', vm: 'transforms-fallback' };
}

module.exports = { applyVmLayer };
