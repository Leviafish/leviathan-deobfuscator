'use strict';
// Verified obfuscation — the async wrapper around obfuscate().
//
// The bytecode VM tier interprets the program instead of handing a source
// string to loadstring, so there is no source text at runtime for a dumper to
// capture. That also means a bug in the VM would break the user's script, so
// the build is verified before it is handed out:
//
//   1. run the original under the vendored Luau
//   2. run the obfuscated build under the vendored Luau
//   3. the stdout must match -> ship the build
//   4. mismatch -> rebuild with the loadstring tier (safe fallback)
//
// When the original cannot run under plain Luau (a Roblox-only script) there
// is nothing to compare against: the build is shipped unverified and the
// caller is told (stats.vmVerified === false).

const { obfuscate } = require('./index');
const { runLuau, normalizeOutput, findLuau } = require('./runner');

async function obfuscateVerified(source, opts = {}) {
  const built = obfuscate(source, opts);
  if (!built.ok) return built;
  if (built.stats.vm !== 'bytecode-vm') return built;

  if (!findLuau()) {
    built.stats.vmVerified = false;
    built.stats.vmVerifyNote = 'luau runner not available — the bytecode build was not verified';
    return built;
  }

  const timeout = Math.max(5000, Math.min(60000, Number(opts.verifyTimeoutMs) || 20000));
  const original = await runLuau(source, timeout);
  if (!original.ok) {
    // the script needs a Roblox environment — we cannot compare the output
    built.stats.vmVerified = false;
    built.stats.vmVerifyNote = 'the source does not run under plain luau (roblox-only script) — the bytecode build was not verified';
    return built;
  }
  const vmRun = await runLuau(built.output, timeout);
  const same = vmRun.ok && normalizeOutput(vmRun.stdout) === normalizeOutput(original.stdout);
  if (same) {
    built.stats.vmVerified = true;
    built.stats.vmVerifyNote = 'bytecode build verified: identical stdout';
    return built;
  }
  // fall back to the loadstring tier so the user always gets a working script
  const fallback = obfuscate(source, { ...opts, bytecodeVM: false });
  if (!fallback.ok) return fallback;
  fallback.stats.vm = 'program-vm';
  fallback.stats.vmFallback = true;
  fallback.stats.vmVerifyNote = 'bytecode build failed verification — shipped the loadstring tier instead';
  return fallback;
}

module.exports = { obfuscateVerified };
