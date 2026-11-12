'use strict';
// Verified obfuscation — the async wrapper around obfuscate().
//
// The bytecode VM tier interprets the program instead of handing a source
// string to loadstring, so there is no source text at runtime for a dumper to
// capture. That also means a bug in the VM would break the user's script, so
// the build is verified before it is handed out:
//
//   0. the SOURCE must be valid Lua/Luau — a malformed source is refused
//      outright, never "repaired" into a different program
//   1. run the original under the vendored Luau
//   2. run the obfuscated build under the vendored Luau
//   3. the stdout must match -> ship the build
//   4. mismatch -> rebuild with the loadstring tier (safe fallback) and
//      verify THAT too; if it also mismatches, nothing is shipped
//
// When the original cannot run under plain Luau (a Roblox-only script) there
// is nothing to compare against: the build is shipped unverified and the
// caller is told (stats.vmVerified === false).

const { obfuscate } = require('./index');
const { runLuau, normalizeOutput, findLuau } = require('./runner');
const { syntaxCheck } = require('../syntaxcheck');

async function obfuscateVerified(source, opts = {}) {
  let built = obfuscate(source, opts);
  if (!built.ok) return built;

  // The bytecode tier can only cover what the parser understands. When it
  // cannot, the pipeline falls back to the program-VM tier — that is a real
  // downgrade and the caller has to be told, not left to guess.
  const downgraded = built.stats.vm !== 'bytecode-vm';
  if (downgraded) built.stats.vmDowngraded = true;

  const timeout = Math.max(5000, Math.min(60000, Number(opts.verifyTimeoutMs) || 20000));

  // 0. the source itself must parse. A malformed source (a name split over a
  //    line break, a missing `end`) is refused: the transform tier would
  //    happily rewrite it into something that *looks* like Lua but computes
  //    something else, and that is worse than an error message.
  let srcCheck = null;
  try { srcCheck = await syntaxCheck(source, timeout); } catch {}
  if (srcCheck && !srcCheck.ok) {
    return {
      ok: false,
      error: 'the source is not valid Lua/Luau — ' + String(srcCheck.error).slice(0, 200) +
        ' (fix the source first; obfuscation never repairs broken code)',
      stats: built.stats,
    };
  }

  if (!findLuau()) {
    built.stats.vmVerified = false;
    built.stats.vmVerifyNote = 'luau runner not available — the build was not verified';
    return built;
  }

  const original = await runLuau(source, timeout);

  // The BUILD is always run, even when the original cannot run here. A build
  // that HANGS while the original fails is the signature of a
  // self-referential (self-decrypting) source: the loader reads its own
  // source text, so ANY rewriting of the file changes what it decodes. That
  // must never be shipped — a hang in a Roblox thread is far worse than an
  // error, and the user gets no diagnosis at all.
  const builtRun = await runLuau(built.output, timeout);
  if (builtRun.timedOut) {
    return {
      ok: false,
      error: 'the obfuscated build hangs (the source does not run) — this script reads its OWN source to decode itself, so obfuscating it breaks it. Ship it un-obfuscated, or obfuscate the payload inside it instead.',
      stats: built.stats,
    };
  }

  if (!original.ok) {
    // the script needs a Roblox environment — we cannot compare the output
    built.stats.vmVerified = false;
    built.stats.vmVerifyNote = 'the source does not run under plain luau (roblox-only script) — the build was not verified';
    return built;
  }

  const vmRun = builtRun;
  const same = vmRun.ok && normalizeOutput(vmRun.stdout) === normalizeOutput(original.stdout);
  if (same) {
    built.stats.vmVerified = true;
    built.stats.vmVerifyNote = downgraded
      ? 'verified: identical stdout — the source uses a Luau feature the bytecode tier cannot read, so the program-VM tier was shipped'
      : 'bytecode build verified: identical stdout';
    return built;
  }

  if (downgraded) {
    // the fallback tier itself does not reproduce the original — ship nothing
    built.ok = false;
    built.error = 'the build does not reproduce the original output — refusing to ship it';
    built.stats.vmVerified = false;
    built.stats.vmVerifyNote = 'verification failed on the program-VM tier';
    return built;
  }

  // the bytecode build failed verification -> rebuild with the loadstring tier
  const fallback = obfuscate(source, { ...opts, bytecodeVM: false });
  if (!fallback.ok) return fallback;
  const fbRun = await runLuau(fallback.output, timeout);
  const fbSame = fbRun.ok && normalizeOutput(fbRun.stdout) === normalizeOutput(original.stdout);
  if (!fbSame) {
    fallback.ok = false;
    fallback.error = 'neither tier reproduces the original output — refusing to ship a broken build';
    fallback.stats.vmVerified = false;
    fallback.stats.vmVerifyNote = 'verification failed on both tiers';
    return fallback;
  }
  fallback.stats.vm = 'program-vm';
  fallback.stats.vmFallback = true;
  fallback.stats.vmVerified = true;
  fallback.stats.vmVerifyNote = 'bytecode build failed verification — shipped the loadstring tier instead (verified)';
  return fallback;
}

module.exports = { obfuscateVerified };
