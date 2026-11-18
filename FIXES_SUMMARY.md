# Bytecode VM Maximum Preset - Fixes Summary

## Problem
The Bytecode VM (maximum preset) was failing checksum verification at runtime when enhanced guards (antiHook, antiDebug, antiTamper, strictHooks) were enabled. The error was `_BYqJ5R7e1` (trap name) indicating a checksum mismatch or guard failure.

## Root Causes Identified & Fixed

### 1. Duplicate Variable Declarations (Syntax Errors)
**Files:** `protections_enhanced.js`, `vm/emit.js`
- Removed duplicate `CTAB_INSERT`, `CTAB_REMOVE`, `CTAB_UNPACK` declarations in `protections_enhanced.js`
- Removed duplicate `DB` declaration in `protections_enhanced.js`
- Fixed syntax error: `OS_CLOCK` and `OS_TIME` used `.` instead of `;`
- Renamed duplicate `globals` variable to `vmGlobals` in `emit.js`
- Removed duplicate keys in `vmGlobals` object (`type`, `getmetatable`, `setmetatable`, `debug`, `utf8`)

### 2. Non-existent Captured Locals in Strict Hooks Probe
**File:** `vm/protections_vm.js`
- The `heldNames` array in `buildEnhancedGuard` and `buildEnhancedPreBody` included `C_DEBUG_GETINFO`, `C_DEBUG_GETHOOK`, `C_DEBUG_GETUPVALUE` which don't exist as captured locals in the runtime template
- **Fix:** Changed to use `C_DEBUG.getinfo`, `C_DEBUG.gethook`, `C_DEBUG.getupvalue` (method access on captured `C_DEBUG`)

### 3. Fallback Environment Missing Debug Functions
**File:** `vm/protections_vm.js`
- The test environment (`vmForceFallbackEnv: true`) uses plain Luau which lacks `debug.getinfo`, `debug.gethook`, `debug.getupvalue`, `debug.sethook`
- **Fix:** Wrapped strict hooks source probe and debug hook probe in `!isFallback` checks in both `buildEnhancedGuard` and `buildEnhancedPreBody`

### 4. Checksum Verification Logic Bug (No Secret Anchor)
**File:** `vm/emit.js`
- When no secret anchor (`secretName` is null), the guard compared `sum` against `checksum ^ effectiveSecret` instead of just `checksum`
- **Fix:** Separated logic for with/without secret anchor:
  - With secret: `base = checksum ^ effectiveSecret`, `expected = base ^ secretValue`, `guardLhs = (sum ^ __CIPHER[1]) ^ secretName`
  - Without secret: `base = checksum`, `expected = checksum`, `guardLhs = sum`

### 5. Cipher Variant Mismatch (Critical)
**Files:** `stringvm.js` (JS), `vm/runtime.js` (Lua)
- JS `effectiveVariant()` uses encryption secret to determine cipher variant
- Runtime `decryptimg()` used prologue anchor to determine variant
- These algorithms were completely different, causing decryption to produce wrong bytes (but still runnable)
- **Fix:** Updated runtime `decryptimg()` to compute `eff` using the same algorithm as JS:
  ```lua
  local secret = __CIPHER[1]
  local variant = __CIPHER[2]
  local k1 = (secret % 3) + 1
  local k2 = (secret % 3) + 2
  if variant == k1 then eff = 0
  elseif variant == k2 then eff = 1
  else eff = 2 end
  ```

## Test Results
All tests pass with maximum preset + all enhanced guards:
- ✅ Baseline (no enhanced guards)
- ✅ antiHook only
- ✅ antiDebug only  
- ✅ antiTamper only
- ✅ All combined (antiHook + antiDebug + antiTamper + strictHooks + vmHarden)
- ✅ Complex script with recursion, loops, upvalues, nested functions

## Files Modified
1. `core/obfuscate/protections_enhanced.js` - Duplicate declarations, syntax fixes
2. `core/obfuscate/vm/protections_vm.js` - Strict hooks probe fixes, fallback handling
3. `core/obfuscate/vm/emit.js` - Duplicate globals, checksum logic fix
4. `core/obfuscate/vm/runtime.js` - Cipher variant computation fix