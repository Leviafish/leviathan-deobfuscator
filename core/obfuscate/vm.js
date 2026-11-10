'use strict';
// VM layer — the program VM lives in stringvm.js (buildProgramBlob / emitProgramLoader).
// This module only reports the level: index.js decides whether to wrap the program
// into the VM. No marker comment is ever emitted (a `-- vm:...` line is a free
// fingerprint for every scanner).

function vmPlan(opts) {
  const level = Math.max(0, Math.min(5, Number(opts.vmLevel) || 0));
  if (level === 0) return { level: 0, note: null, vm: 'none' };
  return {
    level,
    note: 'vmLevel ' + level + ' — the program is encrypted into a single blob and executed through loadstring (static recovery needs execution).',
    vm: 'program-vm',
  };
}

module.exports = { vmPlan };
