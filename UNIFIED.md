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
                + flatten (local-hoisting) + wrappers + armor
  stringvm.js  pooled string VM — one encrypted blob + runtime decoder
  presets.js   fast / balanced / strong / extreme / maximum
  astpass.js   AST secret-hook guards + fold/clean (best-effort, never breaks)
  protections.js anti-tamper / anti-hook / anti-debug Lua prologues
  digest.js    FNV file integrity (computed, never embedded unless asked)
  runner.js    luau.exe executor (vendor/luraph/bin)
  harness.js   correctness corpus + bench (syntax + run + stdout compare)
  redteam.js   runs the whole deobfuscator suite against a build, scores resistance
  vm.js        Phase 2 stub: vmLevel API now, bytecode VM later (never fake)
  selftest.js  obfuscate -> detect -> deobfuscate score loop
  index.js     obfuscate(source, opts) pipeline
core/leviathan-recover.js  AST recovery (unwrap shell, unflatten, drop protection/junk)
core/luastruct.js          Lua block scanner + junk stripper
core/engines/leviathan.js  counter-engine: decode pool, unflatten, beautify
core/detect.js             'leviathan' signature (pooled string VM shape)
cli-obfuscate.js           --verify / --harness / --bench / --redteam
samples/sample-clean.lua   clean input fixture
```

Python `D:\Main Scripts\Obfuscator\Leviathan Obfuscator` is now **reference/legacy** — do not extend it. New work lands in `core/obfuscate/`.

## Three tiers

| Tier | Presets | What the file contains | Our own deobfuscator |
|---|---|---|---|
| **Transform tier** | `fast`, `balanced` | visible statements + encrypted string pool | **recovers it** (the dedicated engine handles it) |
| **Program-VM tier** | `strong`, `extreme` | the *entire program* (secret + string pool + transformed code) encrypted into ONE blob (base64), executed through `loadstring` | **cannot recover it** — there is no static surface |
| **Bytecode-VM tier** | `maximum` | the program **compiled to bytecode** and encrypted; an embedded interpreter runs it — **no source text exists at runtime** | **cannot recover it**, and a runtime dumper cannot capture it either |

Program-VM tier layout:

```
local <secret> = N; local <salt> = M;        -- protection anchor (file scope)
local <blob> = "<base64 of the encrypted program>"
local <lut> = {}; do local s="<per-build alphabet>" ... end
local function <b64>(s) ... end               -- base64 decoder
local <P> = <b64>(<blob>)
local <params> = { 1, secret, variant, mult, add, rot }
do ... decrypt + checksum + anti-hook ... end
local function <D>(i) ... end                 -- slice the program out
do local src = <D>(1) local f = loadstring(src) if not f then <trap> end f() end
```

The base64 alphabet is **shuffled per build** — the fixed `A-Za-z0-9+/` table was a signature
on its own, and "there is a long base64 string in this file" is no longer a rule that works.

A static analyser sees a base64 blob and a loader — no statements, no strings, no control flow.
Only execution (a tracer/emulator) can see the program.

## The bytecode VM — why it exists (runtime dumpers)

A **runtime** dumper (TSB and friends) does not read the file: it instruments the running
script. With the program-VM tier the dumper simply hooks `loadstring` and captures the
argument — the *plaintext program* — which is exactly what the dump in the issue showed:

```
local v2 = loadstring(code)() -- Anti Tamper Detected Here
```

The bytecode tier removes that surface completely:

* the program is **compiled ahead of time** (`core/obfuscate/vm/compiler.js` → stack machine
  bytecode, `core/obfuscate/vm/serialize.js` → binary image)
* the image is **encrypted** with the same rolling cipher the string pool uses and shipped
  as base64
* the file embeds a **Luau interpreter** (`core/obfuscate/vm/runtime.js`) that executes the
  bytecode — `loadstring` is never called, so there is no source string to capture

What the dumper can still see is the script's *behaviour* (it hooks the natives the script
calls: `game:GetService("RunService")` etc.). That is inherent to a script that really calls
those natives — no obfuscation can hide a call that has to happen. What it can no longer do
is read, dump or replay the program.

Language coverage of the VM (everything the compiler does not understand falls back to the
loadstring tier automatically, so an unsupported construct can never break a script):

| Supported | Notes |
|---|---|
| locals, globals, tables, functions, closures, upvalues | closures share cells (Lua 5.4 per-iteration loop bindings included) |
| `if` / `while` / `repeat` / numeric `for` / generic `for` / `break` | |
| `goto` / `::label::` / `continue` | the label table is compiled into the image; a goto into a block that is not visible is rejected at build time. `continue` re-evaluates the loop condition in a `while` (Luau semantics), jumps to the increment in a numeric `for` and to the condition in a `repeat` |
| arithmetic, comparison, concat, length, `and`/`or` (short circuit) | metamethods `__index`, `__newindex`, `__call`, `__eq`, `__lt`, `__le`, `__concat`, `__len`, `__unm`, `__add`… and Luau's `__namecall` |
| string→number coercion (`"10" + 1`), bitwise `& | ~ << >>`, `//` | |
| multi-value returns, `select`, varargs, `...` forwarding | the last argument of a call expands to all results (Lua rule) |
| compound assignment (`x += 1`) | |
| `pcall` / `error` / `xpcall` | VM functions are real Lua functions, so `pcall` and `coroutine` work |

**Why the bytecode tier skips the source transforms.** The transform stage exists to make
*source* unreadable. In the bytecode tier the program is compiled to an encrypted image
instead — the structure, the strings and the constants are all inside the image anyway. So the
whole stage is skipped and the **volume it used to produce is recreated at the bytecode
level**: permuted protos, permuted constant pools, junk protos and junk constants. Same
expansion, none of the runtime cost (the junk is never executed), and the build stays the
fastest of all tiers.

| 120 KB script | transform tier (`extreme`) | **bytecode tier (`maximum`)** |
|---|---|---|
| build time | ~265 ms | **~220 ms** (was ~1070 ms before the skip) |
| output size | 272 KB (×2.3) | **332 KB (×2.8)** |
| source in the file | yes (obfuscated) | **none** |
| runtime overhead | ~1.1× | ~1.3–1.9× |

**Hardening layers (all per build, all different every time):**

| Layer | What it randomises |
|---|---|
| **Opcode permutation** | the interpreter's dispatch numbers — "op 43 = CALL" is a signature that never repeats |
| **Runtime identifier renaming** | `decode`, `exec`, `callvalue`, `makeclosure`, `getindex`… all get fresh random names, so the interpreter itself cannot be fingerprinted |
| **Runtime string randomisation** | the error messages ("bad vm image" → "corrupt vm payload #417") |
| **Image magic** | the 4-byte container header is random per build |
| **Base64 alphabet shuffle** | the blob is encoded with a per-build alphabet — "a long base64 string" is no longer a signature |
| **Proto permutation** | the function order inside the image is shuffled, the `CLOSURE` references remapped |
| **Constant-pool permutation** | the strings/numbers inside every proto are shuffled, the references remapped |
| **Junk protos + junk constants** | unreachable, plausible-looking functions and constants — pure noise for any analyser, zero runtime cost |
| **Varint image format** | the bytecode is LEB128-encoded, so the image is ~3.5× smaller than fixed 32-bit words |
| **Trap family** | `error(<secret>)`, `error(<secret>, 0)`, `while true do end`, `for _ = 1, 1e9 do end` (a slow hang), a disguised `local _t = 0 while _t == 0 do end`, or a silent `return` — the infinite-loop family is weighted highest (a hang tells a tamperer nothing) |

**Anti-dumper hardening** (`maximum`, the `vmHarden` flag). A runtime dumper does not need to
break the cipher — it only needs to *watch* the program. Three layers close that window:

| Layer | How it works | What the dumper sees |
|---|---|---|
| **Native capture** | every library function the interpreter depends on is read **once**, at the very top of the runtime, into a local (`C_CHAR`, `C_BXOR`, …). The interpreter never touches the library tables again | a hook installed after the build starts observes **nothing** — the decryption calls never reach it |
| **Anchor-keyed cipher** | the image key is mixed with the secret anchor (`key = cipherSecret ⊕ anchor`, `add = cipherAdd + ⌊anchor/256⌋`). The anchor is load-bearing for the **decryption**, not only for the checksum | without the anchor the image decrypts to **noise** — the checksum guard fires on garbage |
| **Runtime checker** | the captured references are compared against the live library tables **before** the user code runs and **again after** it returns. The post-flight set is the interpreter's own machinery only (`string.*`, `table.concat/unpack`, `bit32.*`) so a script that wraps `print` for its own reasons never trips it | a replaced native is a **tamper**: the trap fires |
| **Source identity** | `debug.getinfo(<native>, "S").source` must be `=[C]`. A Lua-level wrapper reports the chunk it came from | a read-only logger wrapper around `string.char` is caught even though it changes no behaviour |

The identity checks alone cannot see a hook that was installed *before* the build (the runtime
would capture the hook as its baseline) — that is exactly what the source-identity probe is
for, and why both ship together. Verified live: wrapping `tonumber` in the client made the
build die at the pre-flight check with its per-build random secret, and restoring the native
made it run again.

**Correctness safety net.** The bytecode tier is verified before it is handed out
(`core/obfuscate/verified.js`): the original and the obfuscated build are both run under the
vendored Luau and their stdout must match. On a mismatch the build is **rebuilt with the
loadstring tier** — the user always gets a script that works. When the source cannot run
under plain Luau (a Roblox-only script) the build is shipped unverified and the bot/CLI
report `vmVerified: false`.

**One obfuscation path.** The bot exposes a single `/obf` (auto: strongest tier, random seed,
verified). The old manual `/obfuscate` (which could pick a weaker preset) is gone — two ways to
obfuscate means two ways to accidentally ship a weak build. The web studio follows the same
rule: the obfuscate mode always uses the strongest tier.

**Bot:** `/obf` = auto (strongest preset + random seed, no options). `/obfuscate` = manual control.

**Acceptance gate** (`node cli-obfuscate.js --acceptance`): obfuscate → deobfuscate with our own
engine → the recovered script must **not** run. Current verdict: **all VM builds neutralised**,
transform tier fully recoverable (by design).

## Protection model (stealth by construction)

There is **no visible guard** in the output. The old `if secret ~= x then while true do end end` /
`CHECKER()` pair was a free signature — one regex deleted it.

| Layer | How it works | What an attacker sees |
|---|---|---|
| **Secret anchor** | one file-scope local (`local <name> = <value>`) | a random-looking local |
| **Constant blending** (the "AST secret hook") | the secret is woven into the code's own numeric literals: `42` becomes `<secret> - <k>` (value preserved) — 2–3 literals per scope + 45–70 % of the rest on `strong`+ | arithmetic that looks like ordinary obfuscation |
| **Pool index blending** | `D(1)` becomes `D(<salt> - <k>)` — the string pool is unusable without the secret | another subtraction |
| **Pool checksum** | the decoder verifies a **32-bit** digest of the decrypted blob; the expected value is blended with the secret (`(<base> - <secret>)`) | one comparison inside the cipher block |
| **Opcode-keyed cipher** | the cipher variant is not `0/1/2` any more — it is selected through a per-build key derived from the pool secret (`(secret%3)+1`) | no fixed variant signature |
| **String splitting** | long strings are cut into 2–6 parts and re-joined at the call site — the pool never holds a long contiguous run | `D(a)..D(b)..D(c)` |
| **Anti-hook** | inside the cipher block: `string.char` / `table.concat` / `bit32.bxor` identity + behavioural probes (`string.char(65)=="A"`, `table.concat({"a","b"})=="ab"`) + a `debug.sethook` probe | buried in the decrypt loop |
| **Strict hook probes** (opt-in, `strictHooks`) | additionally checks `debug.getinfo(<native>).source ~= "=[C]"` — catches a *read-only* logger wrapper around `string.char` / `loadstring`. Needs an environment that exposes `debug.getinfo`; where it is missing the probe is skipped (no false positives) | one `getinfo` call |
| **Randomized traps** | the failure mode is picked per build — **bounded** by default (`error(<secret>)`, `error(<secret>, 0)`), optionally a hang (`trapStyle: 'hang'`) | no fixed trap signature |

### The trap model (Phase 3 remediation)

Three rules now govern every trap:

1. **A trap is bounded.** The default family raises a deterministic error. The
   hang shapes survive behind an explicit opt-in (`trapStyle: 'hang'`), because
   a hung client that burns a core is indistinguishable from a VM bug and
   cannot be diagnosed.
2. **A trap is never `return`.** The guards live inside helper functions
   (`PRECHECK` / `POSTCHECK` / `loadimage`), so a `return` trap only ended the
   *checker* — the protected script carried on after a detected tamper. That
   was a silent no-op, and it was **verified**: a build with a deliberately
   broken native capture printed its output and carried on.
3. **Detection and control flow are separate.** The checks now *return a
   status* (`true` = clean, `false` = detected); the trap is applied by the
   caller, where it cannot be swallowed:

```lua
local function PRECHECK()
  if C_STRING.char ~= C_CHAR then return false end
  ...
  return true
end
...
if not PRECHECK() then <trap> end
```

The same shape applies to the image checksum: `loadimage()` returns `nil` for a
bad image and the caller traps.

Consequences:
- **Strip the secret line** → every blended constant is wrong → the script computes garbage (no guard to remove, nothing to patch back).
- **Strip the anchor in the bytecode tier** → the image decrypts to noise → the checksum guard fires on garbage.
- **Patch pool bytes** → the runtime checksum mismatches → the trap fires.
- **Hook the natives** → the identity check fires at load time; a Lua-level wrapper is caught by the source probe even when it lies about nothing.
- A deobfuscator can still *read* the file (it has the secret) — but it cannot strip the protection without breaking the script.

### The diagnostic model (Phase 6)

Security events are **classified**, not free text, and they never carry
protected data:

| Category | Meaning |
|---|---|
| `environment` | the execution environment was inspected or rejected |
| `integrity` | protected data did not match its metadata |
| `tamper` | the protected build was modified |
| `dump` | an extraction attempt was detected |
| `logger` | unauthorised observation was detected |
| `trap` | a trap was activated |
| `vm` | the VM failed to execute |
| `ast` | an AST transformation failed |
| `serializer` / `decoder` / `parser` | the build pipeline failed |
| `tier` | the build fell back to a weaker tier |

`stats.events` carries `{ category, code, detail }`; the detail is sanitised
(string literals are redacted, the length is capped) and **no event ever
contains source text, payload bytes or the secret anchor's value**. The parser
used to embed a 100-character window of the source in its error message — that
message reached the web API and the CLI through `stats.warnings`. It no longer
does: the parser reports the position, never the text.

Logging is separate from enforcement — an event describes something that
happened; the protection layers keep their own silent path.

## Output format (no fingerprints)

The emitted file has **no comment fingerprint at all** — the brand line is opt-in
(`brandHeader: true`) and off everywhere else:

```
local <blob>={...}      -- encrypted string pool
local <params>={...}    -- count, secret, variant, mult, add, rot
...
```

The bytecode-VM tier goes one step further: the whole build is **one ordinary
statement** — the interpreter, the encrypted image, the cipher parameters, the
base64 alphabet and the secret anchor all live *inside* a single function:

```
local <name>=(function()
local <chunks> = { "…", "…" }                  -- the encrypted program image
…                    the interpreter (every name randomised per build)
local <secret> = N; local <salt> = M;          -- the anchor, next to the guard
…
end)()
<name>()
```

The first thing a reader sees is **encrypted image data** — not a banner, not
a loader, not a number. The anchor is not at the top of the file either: it
sits inside the image loader, right next to the checksum guard that consumes
it, and its *syntax* is randomised per build (decimal, hex literal or a no-op
arithmetic expression — the value is always the same).

There is no loader at the top of the file, no "blob + decoder" shape, no header
comment and no file-scope locals — a scanner that only looks at the first lines
sees an ordinary Lua file.

The interpreter ships **no opcode table**: the dispatch numbers are permuted
per build and the chain itself is the only place they exist (the old mirror
table published the whole permutation, so it was removed). Every local in the
runtime — `stack`, `slots`, `pc`, `sp`, the opcode variable, the decoder
helpers — is renamed per build, and the error strings are reworded, so two
builds of the same script share **zero** lines of the interpreter.

- `-- This file was generated by <token>` — **not written** by default (it is a free "this is an obfuscated build" banner). Opt in with `brandHeader: true`.
- `-- integrity:<hash>` — **not written** by default (it is a free signature for every scanner). The digest is still computed and returned in `stats.integrity`; pass `integrityHeader: true` to embed it.
- `-- vm:leviathan-phase1-levelN` — **removed**. The VM level travels through the API only.
- `--!strict` / `--!native` / `--!optimize 2` + `type` armour — **off by default** (they change Luau semantics and give the file away). Enable with `typeArmor: true`.

Because the fingerprint is gone, the **deobfuscator** recognises our builds
structurally instead (`core/obfuscate/fingerprint.js`): the interpreter shape +
the cipher + the encrypted image for the bytecode tier, the pool + the parameter
table + the decoder for the transform tier, and the secret anchor for builds
without strings.

## String protection: pooled string VM

Inline per-string decryptors (`string.char` + `bit32.bxor` + `table.concat` chains) are the signature every deobfuscator hunts for. Leviathan instead emits **one encrypted blob** plus a decoder:

- every string literal goes into a single pool (UTF-8 safe, per-build cipher variant 0/1/2, per-build secret/mult/addend/rot)
- the blob is decrypted once at load, strings are sliced on demand and cached
- call sites become `D(1)`, `D(2)`, … — no literal ever appears in the output

Result (measured by `redteam.js`): **0 of 12 generic engines** recover a single string; only the dedicated counter-engine (`leviathan`) does.

## Use it

```bash
# CLI
node cli-obfuscate.js samples/sample-clean.lua --preset strong -o out.lua
node cli-obfuscate.js samples/sample-clean.lua --preset strong --seed 42 --selftest

# verify file integrity (only when integrityHeader is on)
node cli-obfuscate.js --verify out.obfuscated.lua

# correctness harness: corpus x presets x seeds, syntax + luau run + stdout compare
node cli-obfuscate.js --harness --presets fast,balanced,strong --seeds 42
node cli-obfuscate.js --bench --preset strong

# red team: run every deobfuscator engine against the build and score resistance
node cli-obfuscate.js --redteam samples/sample-clean.lua --preset strong

# Deobf (existing, now also detects + fully recovers Leviathan builds)
node cli.js out.lua --engine leviathan --out ./recovered

# Programmatic
const core = require('./core');
const r = core.obfuscate(src, { preset: 'strong', seed: 42, antiHook: true, antiTamper: true, astSecretHook: true }); // {ok, output, stats}
core.verifyIntegrity(r.output); // {ok, expected, actual}
await core.runHarness({ presets: ['fast', 'balanced', 'strong'], seeds: [42] });
await core.redTeam(src, { preset: 'strong' });
const rep = await core.selfTestObfuscation(src, { preset: 'strong', tryDeobf: true });
```

## Discord / Web — ONE bot, both directions

- Bot: `/obf file:` → auto mode (strongest preset + random seed, nothing else to set), result **private**. `/obfuscate file: preset: seed:` → manual. `/deobfuscate` offers the `leviathan` engine. Control-center panel: Deobfuscate · Obfuscate · Detect · Beautify · Correct · Engines · Status · History · Commands · Help · Audit (+ an info select for protection layers / engine bay / status / engine guide).
- Web: `POST /api/obfuscate` (file or `{source}`) · `POST /api/obf` (auto) · `GET /api/obfuscate/presets` · `?download=1` for file. The studio has a **Deobfuscate ⇄ Obfuscate** mode switch with a protection-level picker.

## Phases

- **Phase 1 (done)**: transforms pipeline — rename (hex/soup only — dictionary words leak strings), pooled string VM, numeric masking, junk + opaque predicates, control-flow flatten (local-hoisting, scope-safe), wrappers, anti-beautify, per-build randomised anchor (the header itself is opt-in and off).
- **Phase 1.5**: stealth protection — secret anchor + constant blending + pool index blending + runtime pool checksum + anti-hook/anti-debug (see *Protection model* above). No guard statements in the output.
- **Phase 2 (shipped, statement-level)**: the program VM — the whole program is encrypted into one blob and executed through `loadstring`. Static recovery needs execution, so even our own engine cannot rebuild it (`--acceptance` proves it).
- **Phase 3 (shipped, bytecode level)**: the bytecode VM — the program is compiled to stack-machine bytecode ahead of time and interpreted by an embedded VM (`core/obfuscate/vm/`). No source text exists at runtime, so runtime dumpers lose the `loadstring` capture as well. Build-time verification with an automatic fallback to the loadstring tier keeps correctness at 100 %.

## Deobfuscation side

The counter-engine (`core/leviathan-recover.js`) is AST-first and keeps improving with the
obfuscator:

| Stage | What it does |
|---|---|
| pool decode | the base64 pool is decoded statically (the JS mirror of the Lua decoder) and every call site is inlined as a literal. The alphabet is read from the file (it is shuffled per build) and the candidate blob is validated against the pool's own length table |
| blend resolution | the secret blending (`SECRET - masked`) is resolved back to a plain number — the secret is a file-scope constant, so the value is computed |
| constant folding | `"Hel" .. "lo"` → `"Hello"`, `40 - 8` → `32`, `bit32.band/bit32.bxor` patterns are evaluated — with Lua's arithmetic semantics (a string operand is coerced to a number, two strings are an error) |
| structure restore | wrappers unwrapped, dispatcher unflattened, junk/opaque blocks removed, dead arms dropped |
| detection | `/detect` tells the tiers apart: transform / program-VM / **bytecode-VM** (`0.99` confidence) — structurally, the builds carry no banner |

The bytecode-VM tier is deliberately *not* devirtualised — a full devirtualiser would defeat
the whole point of the tier (and the `--acceptance` gate proves our own engine cannot rebuild
a working script from it: **81/81 VM builds neutralised**).

Three real bugs used to break big files (short scripts were fine, which is why it looked like "99%"):

| Bug | Symptom | Fix |
|---|---|---|
| **Program length prefix was 16-bit** | every program over ~32 KB decoded truncated → the chunk was invalid → the trap fired | 4-byte length prefix (2 GB) — `PROG_LEN_BYTES` |
| **String pool was a numeric table** | a table with thousands of entries consumes Luau *registers* → "Out of registers" on big scripts | the pool blob is now **base64** (a string constant costs no registers) |
| **The trap hid the real error** | `loadstring` failing surfaced as a bare `L` | the loader now reports the compiler's own message (`error(err)`) |

Plus a **register/local budget guard**: Luau allows 200 locals per chunk and any *call* in a
statement keeps every live local alive. Scripts that are close to the limit now get the
protection scaled down instead of breaking:

- `stats.registerPressure` reports `{ topLevelLocals, headroom, action }`
- under pressure: no wrapper, no junk, no string pool, no numeric masking (calls removed)

Verified: 4 KB → 352 KB scripts, 40 → 250 top-level locals, all presets, all **MATCH** (identical stdout).

## Correctness + performance (measured, not claimed)

| Check | Result |
|---|---|
| Harness (27 pure-Lua corpus × 5 presets × 3 seeds) | **405/405 pass** — luau-ast syntax OK, obfuscated code runs, stdout identical to the original |
| Forced-fallback env gate | **15/15 pass** — the global-accessor path (no script environment) is forced on, because plain Luau always resolves an environment and would otherwise never exercise it |
| Long scripts | 4 KB → **352 KB** sources, all presets, all MATCH (identical stdout) |
| Local/register pressure | 40 → **250** top-level locals, all presets, all MATCH (the protection scales itself down instead of breaking the script) |
| **Build speed (120 KB script)** | bytecode tier **~220 ms** · fast ~300 ms · strong ~295 ms · extreme ~265 ms · balanced ~440 ms |
| **Output size (120 KB script)** | bytecode tier **332 KB (×2.8)** · program VM 272 KB (×2.3) · fast 174 KB (×1.45) |
| Runtime overhead | transform tiers avg **1.02–1.17×** · bytecode VM (`maximum`) is an **interpreter**: measured **~50×–280×** on tight numeric loops (see the table below). It is *not* 1.9× — the earlier figure was measured over scripts dominated by process startup and was wrong by two orders of magnitude. A loop of 5 M iterations costs ~50 ms natively and **~5.1 s** in the VM. |

### Bytecode-VM execution cost (measured, 3 runs, median)

The VM is an interpreter written in Luau: every VM instruction costs roughly one
hundred native instructions (fetch four words, dispatch, touch the stack). The
numbers below are the honest cost of that design, measured with `os.clock()`
inside the script so the process spawn is excluded.

| Workload | native | bytecode VM | ratio |
|---|---:|---:|---:|
| numeric loop, 5 M iterations | ~50 ms | ~5100 ms | ~95–122× |
| 1 M function calls | ~40 ms | ~4070 ms | ~98–121× |
| 1 M iterations with locals | ~12 ms | ~3200 ms | ~254–278× |
| 200 k table writes | ~7 ms | ~480 ms | ~52–69× |
| 100 k string concatenations | ~2.0 s | ~2.7 s | **1.4×** |

The spread between runs is up to ~20 % on a loaded machine; the figures are the
conservative end of the observed range. `node cli-obfuscate.js --vmbench`
reproduces them (median of 3, timing taken inside the script).

I/O-bound and string-bound code barely notices the VM (the native operation
dominates). Tight numeric loops pay the full interpreter cost. **If a script
has a per-frame hot loop, the bytecode tier is not a drop-in replacement** —
use `strong`/`extreme` (the program-VM tier) for those, or accept the frame
rate.

What the optimisation work changed (identical methodology, before → after):

| Change | Loop 5 M | Table 200 k | Locals 1 M | Calls 1 M |
|---|---:|---:|---:|---:|
| baseline | 11 481 ms | 853 ms | 4918 ms | 5099 ms |
| dispatch chain reordered by opcode frequency | 6730 ms | — | — | — |
| redundant `ADJUST` removed from single-value assignments | 6171 ms | 477 ms | 3757 ms | 5061 ms |
| per-call / per-frame table allocations removed | ~10 % | — | — | ~10 % |
| **lazy operand fetch** (read only the operands a branch uses) | **~5100 ms** | ~480 ms | **~3200 ms** | **~4070 ms** |
| **total** | **−56 %** | **−44 %** | **−35 %** | **−20 %** |

The dispatch chain was the first dominant cost: the numeric-for control opcodes
sat at positions 50 and 51 of a 63-branch linear chain, so **every loop
iteration paid ~100 integer comparisons for its own control flow**. The chain is
now ordered by dynamic frequency (the hottest opcode is the first comparison).
The branch ORDER is a template property — the per-build opcode permutation only
rewrites the comparison values — so the hot opcodes stay at the front in every
build.

The second dominant cost was the **instruction fetch**: every instruction read
four words (`op, A, B, C`) although most opcodes use one or none. A
micro-benchmark measured the four-word fetch at **81 ns per instruction**
against 18 ns for a single word. The operands are now read lazily — each
branch fetches only what it uses (`A = code[pc-3]`), which cut another ~19 %.

What remains is inherent to a table-based stack VM written in Luau: the operand
stack and the local slots are Lua tables, so every push, pop and local access
is a table operation. Removing that would need a register VM — a different
compiler, not an optimisation.
| Acceptance (our own deobf vs our own obf) | **81/81 VM builds neutralised** — the deobfuscated script does not run (27 of them are bytecode-VM builds) |
| Round-trip on the transform tier | **27/27** recovered code produces identical output |
| **Differential regression suite** | **25/25** — original vs obfuscated, comparing stdout **and** exit code: the V1–V6 semantic fixes, the Luau-only syntax, and "a clean run must not trip a trap" |
| **AST hook unit tests** | **7/7** — registration, lifecycle, node targeting, ordering, error isolation, AST validity, no source in diagnostics |
| Red team (22 engines vs a build) | **0/11 generic engines** recover any string; the dedicated engine recovers the transform tier only |
| Live client (place 10449761463, real 118 KB script) | obfuscated build: **no startup errors, no console problems**, one printed line — **byte-identical** to the original's; tampered build (wrapped `tonumber`): dies at the pre-flight check, prints nothing |
| Reproducibility | same `--seed` → byte-identical output (every random draw comes from the seeded stream — the string splitter included) |

## The integrity model

Two different things, deliberately kept apart:

| | Anti-tamper | Integrity verification |
|---|---|---|
| **Question** | was the protected payload modified? | does the artifact still match the metadata it carries? |
| **Where** | the runtime digest inside the build (`core/obfuscate/checksum.js`) — a **32-bit** integrity digest over the decrypted image, blended with the secret anchor | `core/obfuscate/digest.js` → `verifyIntegrity(output)` |
| **Always present?** | yes, in every shipped build | only when `integrityHeader: true` (off in every preset — a comment line is a fingerprint) |
| **Strength** | detects corruption and naive patching. **Not** a cryptographic MAC: an attacker who has the key and the anchor can recompute it | FNV-1a-32 over the body |

The digest is generated for the JS side **and** for the Lua side from one
source (`luaChecksum()`), so the two can never drift — and the build proves
the agreement at runtime: if they disagreed, every build would die at the
guard.

`verifyIntegrity()` now reports the truth instead of always failing:

| Input | Result |
|---|---|
| no integrity header | `{ ok: null, mode: 'none' }` — **not applicable**, not "failed" |
| valid header, matching body | `{ ok: true, mode: 'header' }` |
| valid header, modified body | `{ ok: false, mode: 'header' }` |
| **malformed** header | `{ ok: false, mode: 'malformed' }` — broken metadata must not read as absent |
| truncated output | `{ ok: false, mode: 'header' }` |

(The previous implementation returned `{ ok: false, error: 'no integrity
header' }` for **every** shipped build, because the header is opt-in and off
everywhere. A verifier that always reports failure is worse than none: it
looks like a broken product.)

## Known limits

- A pure-Lua cipher is always statically reversible by a *dedicated* engine — that is what `core/engines/leviathan.js` is. The goal is to defeat the generic/pattern engines and to make full recovery require Luau execution.
- The string cipher is byte-wise with a UTF-8 rebuild path (Luau `utf8.char`).
- `bit32` is required at runtime (standard on Roblox/Luau).
- The wrapper/flatten layers are recoverable by the dedicated engine — by design that is the cat-and-mouse game.
- The bytecode VM runs the program in a pure-Lua interpreter: it costs **68×–323×** the native runtime on tight numeric loops (measured — see the execution-cost table above), and it cannot `yield` across the interpreter boundary in every case. `extreme` (program VM) stays ~1.1× when speed matters more than the extra anti-dump layer.
- The bytecode VM needs `getfenv` (or an executor that provides it) to resolve globals without revealing their names. Without it the VM falls back to per-name accessors — the *names* of the globals become visible in the file (the logic stays hidden).

## The AST stage — hooks, passes and visitors

The AST stage used to be four hardcoded calls in one function. That is not a
hook system: there was no registration point, no lifecycle, no node targeting
and — worst of all — **no error isolation**. One throwing pass aborted the
whole stage and the build silently fell back to the *unprotected* source.

The stage now runs a **registry**:

```js
registerHook({
  name: 'blend-secret',
  stage: 'blend',                  // the lifecycle phase
  nodeTypes: ['NumericLiteral'],   // what it wants to see (optional)
  apply(node, ctx) { /* returns a replacement node, or undefined */ },
});
```

| Property | How it is guaranteed |
|---|---|
| **Registration** | `registerHook` / `clearHooks` / `listHooks` in `core/obfuscate/astpass.js` |
| **Lifecycle** | three stages — `fold → cleanup → blend` — run in that fixed order; within a stage, hooks run in registration order |
| **Node targeting** | a hook that declares `nodeTypes` is only called for those nodes |
| **Context** | `apply(node, ctx)` gets the options, the RNG, the secret context and the stats object |
| **Error isolation** | a hook that throws is skipped, counted (`stats.hookFailures`) and recorded as an `ast` event — **the other hooks still run** |
| **AST validity** | the stage ends with a generated source that is syntax-checked |

The four original passes (`fold-constants`, `remove-dead-code`,
`simplify-expressions`, `blend-secret`) are now ordinary hooks — the
behaviour is unchanged, but they are ordered, isolated and diagnosable.

The terms stay apart, and the file says so: an **AST visitor** walks
(`mapAst`), an **AST pass** transforms a whole tree, an **AST hook** is a
registered and isolated unit of work, a **runtime hook** runs during
execution (`debug.sethook`), a **metamethod hook** is Luau's own
`__index`/`__call`/`__namecall` language feature, and a **security mechanism**
enforces something.

`node cli-obfuscate.js --hooks` runs the registry's unit tests (7/7).

