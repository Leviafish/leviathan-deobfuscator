# Leviathan — Unified (JS Obfuscator + Deobfuscator)

**One repo, one engine, Node.js only.** Lua/Luau is the *input/output* language; JS is the *implementation* language.

- Obfuscator (Python, 2 months stalled) → **ported to JS**: `core/obfuscate/`
- Deobfuscator bot (`D:\Ommi-Deobfuscator`, really Leviathan Deobfuscator) → kept as the shell
- Both modes share `core/index.js`, job queues, `detect.js`, bot, web, and CLI.

## Layout

```
core/obfuscate/
  rng.js       seeded RNG (deterministic builds per --seed)
  brand.js     per-build header token (port of brand.py)
  lexer.js     tokenize/collectDeclaredLocals (port of leviathan_lexer.py)
  transforms.js rename + string encryption + number masking + junk/opaque
                + flatten (local-hoisting) + wrappers + armor (port of leviathan_stable.py Phase 1)
  presets.js   fast / balanced / strong / extreme / maximum
  astpass.js   AST secret-hook guards + fold/clean (best-effort, never breaks)
  protections.js anti-tamper / anti-hook / anti-debug Lua prologues
  digest.js    FNV file integrity (`-- integrity:`) + verifyIntegrity()
  runner.js    luau.exe executor (vendor/luraph/bin)
  harness.js   correctness corpus + bench (syntax + run + stdout compare)
  vm.js        Phase 2 stub: vmLevel API now, bytecode VM later (never fake)
  selftest.js  obfuscate -> detect -> deobfuscate score loop
  index.js     obfuscate(source, opts) pipeline
core/engines/leviathan.js   deobf engine: strips armor, decodes rolling strings, unmasks numbers
core/detect.js              'leviathan' signature added
cli-obfuscate.js            node cli-obfuscate.js <file.lua> --preset strong -o out.lua
                           --verify / --harness / --bench live here too
samples/sample-clean.lua    clean input fixture
```

Python `D:\Main Scripts\Obfuscator\Leviathan Obfuscator` is now **reference/legacy** — do not extend it. New work lands in `core/obfuscate/`.

## Use it

```bash
# CLI
node cli-obfuscate.js samples/sample-clean.lua --preset strong -o out.lua
node cli-obfuscate.js samples/sample-clean.lua --preset strong --seed 42 --selftest

# verify file integrity (anti-tamper digest)
node cli-obfuscate.js --verify out.obfuscated.lua

# correctness harness: corpus x presets x seeds, syntax + luau run + stdout compare
node cli-obfuscate.js --harness --presets fast,balanced,strong --seeds 42
node cli-obfuscate.js --bench --preset strong

# Deobf (existing, now also detects Leviathan)
node cli.js out.lua --engine leviathan --out ./recovered

# Programmatic
const core = require('./core');
const r = core.obfuscate(src, { preset: 'strong', seed: 42, antiHook: true, antiTamper: true, astSecretHook: true }); // {ok, output, stats}
core.verifyIntegrity(r.output); // {ok, expected, actual}
await core.runHarness({ presets: ['fast', 'balanced', 'strong'], seeds: [42] });
const rep = await core.selfTestObfuscation(src, { preset: 'strong', tryDeobf: true });
```

## Discord / Web — ONE bot, both directions

- Bot: `/obfuscate file: preset: seed:` → returns `.lua` attachment. `/deobfuscate` now offers `leviathan` engine. Control-center panel has both **Deobfuscate** and **Obfuscate** buttons (modals included).
- Web: `POST /api/obfuscate` (file or `{source}`) · `GET /api/obfuscate/presets` · `?download=1` for file.

## Phases

- **Phase 1 (done)**: transforms pipeline — rename (friendly/hex/soup), rolling-XOR string encryption, numeric masking, junk + opaque predicates, control-flow flatten (local-hoisting, scope-safe), wrappers, type armor, anti-beautify, integrity check, per-build header. All 5 presets syntax-check clean against `luau-ast`.
- **Phase 1.5 (this pass)**: AST secret-hook guards (every user function verifies the build secret + hook checks on entry), anti-tamper FNV file digest (`-- integrity:`, verified offline + via `core.verifyIntegrity`), anti-hook/anti-debug runtime checks (cached globals, `debug.sethook`, executor-hook globals — all `pcall`/nil-safe, trap = `while true do end`), per-build reserved-name registry (checker can never be shadowed). **Harness verdict: 112/112 cases** (16 pure-Lua corpus × 5 presets × seeds) syntax + Luau-run + stdout-identical, runtime overhead avg **1.03×** (worst 1.28×), obfuscate avg **1.3–5.8 ms/file**.
- **Phase 2 (next)**: bytecode VM. `core/obfuscate/vm.js` is the seam: `vmLevel` is already accepted end-to-end (CLI/Web/Bot/presets). When Phase 2 lands, it compiles the AST to a proto tree and emits the Levititas runtime instead of the transforms marker. No API changes needed.
- **Self-hardening loop** (built-in): `selftest.js` runs obfuscate → detect → leviathan deobf and scores resistance. Tune presets/junk until the deobf engine stops recovering strings/numbers.

## Known limits (v1)

- String cipher is byte-wise (Latin-1 safe; UTF-8 > U+00FF strings are left unencrypted, not corrupted).
- Wrapper/flatten layers survive the Phase 1 static deobf (partial recovery by design — that *is* the resistance). Full VM devirtualization is Phase 2.
- `bit32` required at runtime (standard on Roblox/Luau).
