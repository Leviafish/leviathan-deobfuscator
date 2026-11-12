'use strict';
// Presets — mirrors leviathan.py presets: fast / balanced / strong / extreme / maximum
// VM fields reserved for phase 2 (vmLevel > 0 currently falls back to transforms + note).

const PRESETS = {
  fast: {
    label: 'fast',
    rename: true, nameStyle: 'random', stringEncryption: true, numericEncryption: false,
    constantFolding: false, constantMutation: false, stringPooling: false, lazyDecode: false,
    deadCode: false, opaquePredicates: false, junkLevel: 0, wrapDepth: 1, armorLevel: 0,
    controlFlowFlatten: false, antiBeautify: false, antiTamper: false, typeArmor: false,
    integrityHeader: false, brandHeader: false,
    ast: false, astSecretHook: false, antiHook: false, antiDebug: false, protectionLevel: 0,
    blendPerScope: 0, blendExtraRate: 0, splitStrings: false,
    vmLevel: 0, bytecodeVM: false, strictHooks: false, vmHarden: false, vmForceFallbackEnv: false, trapStyle: 'bounded', outputFormat: 'compact',
  },
  balanced: {
    label: 'balanced',
    rename: true, nameStyle: 'random', stringEncryption: true, numericEncryption: true,
    constantFolding: true, constantMutation: true, stringPooling: true, lazyDecode: true,
    deadCode: true, opaquePredicates: true, junkLevel: 2, wrapDepth: 2, armorLevel: 1,
    controlFlowFlatten: false, antiBeautify: true, antiTamper: false, typeArmor: false,
    integrityHeader: false, brandHeader: false,
    ast: true, astSecretHook: true, antiHook: true, antiDebug: false, protectionLevel: 1,
    blendPerScope: 1, blendExtraRate: 0.25, splitStrings: true,
    vmLevel: 0, bytecodeVM: false, strictHooks: false, vmHarden: false, vmForceFallbackEnv: false, trapStyle: 'bounded', outputFormat: 'compact',
  },
  strong: {
    label: 'strong',
    rename: true, nameStyle: 'random', stringEncryption: true, numericEncryption: true,
    constantFolding: true, constantMutation: true, stringPooling: true, lazyDecode: true,
    deadCode: true, opaquePredicates: true, junkLevel: 3, wrapDepth: 2, armorLevel: 2,
    controlFlowFlatten: true, antiBeautify: true, antiTamper: true, typeArmor: false,
    integrityHeader: false, brandHeader: false,
    ast: true, astSecretHook: true, antiHook: true, antiDebug: true, protectionLevel: 1,
    blendPerScope: 2, blendExtraRate: 0.45, splitStrings: true,
    vmLevel: 1, bytecodeVM: false, strictHooks: false, vmHarden: false, vmForceFallbackEnv: false, trapStyle: 'bounded', outputFormat: 'compact', // vmLevel 1 = encrypted program blob
  },
  extreme: {
    label: 'extreme',
    rename: true, nameStyle: 'random', stringEncryption: true, numericEncryption: true,
    constantFolding: true, constantMutation: true, stringPooling: true, lazyDecode: true,
    deadCode: true, opaquePredicates: true, junkLevel: 4, wrapDepth: 3, armorLevel: 2,
    controlFlowFlatten: true, antiBeautify: true, antiTamper: true, typeArmor: false,
    integrityHeader: false, brandHeader: false,
    ast: true, astSecretHook: true, antiHook: true, antiDebug: true, protectionLevel: 2,
    blendPerScope: 3, blendExtraRate: 0.6, splitStrings: true,
    vmLevel: 2, bytecodeVM: false, strictHooks: false, vmHarden: false, vmForceFallbackEnv: false, trapStyle: 'bounded', outputFormat: 'compact',
  },
  maximum: {
    label: 'maximum',
    rename: true, nameStyle: 'random', stringEncryption: true, numericEncryption: true,
    constantFolding: true, constantMutation: true, stringPooling: true, lazyDecode: true,
    deadCode: true, opaquePredicates: true, junkLevel: 5, wrapDepth: 3, armorLevel: 3,
    controlFlowFlatten: true, antiBeautify: true, antiTamper: true, typeArmor: false,
    integrityHeader: false, brandHeader: false,
    ast: true, astSecretHook: true, antiHook: true, antiDebug: true, protectionLevel: 2,
    blendPerScope: 3, blendExtraRate: 0.7, splitStrings: true,
    // bytecode VM: no source text at runtime. vmHarden turns on the native
    // capture + the runtime checker, strictHooks adds the source-identity
    // probe (a native reports "=[C]", a Lua-level wrapper does not).
    vmLevel: 3, bytecodeVM: true, strictHooks: true, vmHarden: true, vmForceFallbackEnv: false, trapStyle: 'bounded', vmJunk: 5, outputFormat: 'compact',
  },
};

function resolvePreset(name, overrides) {
  const key = String(name || 'balanced').toLowerCase();
  const base = PRESETS[key] ? { ...PRESETS[key] } : { ...PRESETS.balanced, label: key };
  if (overrides && typeof overrides === 'object') {
    for (const [k, v] of Object.entries(overrides)) {
      if (v !== undefined && v !== null && k !== 'preset') base[k] = v;
    }
  }
  // clamp numeric guards
  base.junkLevel = Math.max(0, Math.min(6, Number(base.junkLevel) || 0));
  base.wrapDepth = Math.max(1, Math.min(3, Number(base.wrapDepth) || 1));
  base.armorLevel = Math.max(0, Math.min(3, Number(base.armorLevel) || 0));
  base.vmLevel = Math.max(0, Math.min(5, Number(base.vmLevel) || 0));
  base.vmJunk = Math.max(0, Math.min(5, Number(base.vmJunk) || 0));
  base.protectionLevel = base.protectionLevel === undefined ? 0 : Math.max(0, Math.min(2, Number(base.protectionLevel) || 0));
  // keep booleans strict (resolvePreset overrides may pass strings from CLI/web)
  // NOTE: only actual boolean flags belong here — a string option (like
  // trapStyle) would be coerced to false by the `'true'/'1'` test.
  for (const k of ['rename', 'stringEncryption', 'numericEncryption', 'constantFolding', 'deadCode', 'opaquePredicates', 'controlFlowFlatten', 'antiBeautify', 'antiTamper', 'typeArmor', 'integrityHeader', 'ast', 'astSecretHook', 'antiHook', 'antiDebug', 'bytecodeVM', 'strictHooks', 'vmHarden', 'vmForceFallbackEnv', 'brandHeader']) {
    if (typeof base[k] === 'string') base[k] = base[k] === 'true' || base[k] === '1';
  }
  return base;
}

module.exports = { PRESETS, resolvePreset };
