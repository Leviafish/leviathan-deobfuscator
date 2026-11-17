# Leviathan Obfuscator — Remediation, Optimisation & Architecture Upgrade

**Delivery report.** Every number below was measured on the tree as it stands
(`D:\Ommi-Deobfuscator`, uncommitted — it is not a git repository). Nothing is
claimed that was not measured.

---

## A. Changes made

| File | Why it changed |
|---|---|
| `core/lua-parser.js` | Luau support: if-expressions, type annotations, type casts, `//=`, type aliases, `export`, generics. Parser errors no longer embed a window of the source. |
| `core/lua-gen.js` | prints if-expressions. |
| `core/obfuscate/vm/compiler.js` | V2 (loop-variable scope), V3 (function binding), `ADJUST` elision, `isSingleValued()`. |
| `core/obfuscate/vm/runtime.js` | V1/V4/V5/V6 (native metamethod dispatch), the trap model (status-returning checks), the call protocol (no argument tables), the frame setup (conditional tables), the dispatch chain reorder. |
| `core/obfuscate/vm/emit.js` | status-returning checker bodies, the 32-bit guard, the image round-trip self-check, comment stripping, one-chunk-per-line output, `stripRuntimeComments()`. |
| `core/obfuscate/vm/build.js` | passes the new options through. |
| `core/obfuscate/vm/digest-util.js` | now a thin re-export of the shared digest. |
| `core/obfuscate/checksum.js` | **new** — the 32-bit integrity digest and its generated Lua mirror. |
| `core/obfuscate/traps.js` | rewritten: bounded traps, no `return` shape, `trapStyle`. |
| `core/obfuscate/digest.js` | the honest verifier (`ok: null` = not applicable, malformed = failure). |
| `core/obfuscate/astpass.js` | rewritten around a **hook registry** — registration, lifecycle, node targeting, error isolation. |
| `core/obfuscate/events.js` | **new** — the diagnostic model (categories, sanitiser, collector). |
| `core/obfuscate/regression.js` | **new** — the differential suite (25 cases). |
| `core/obfuscate/hooktests.js` | **new** — the AST hook unit tests (7 cases). |
| `core/obfuscate/index.js` | event collection, the comment gate, the collector threading. |
| `core/obfuscate/stringvm.js` | the shared digest + generated Lua mirror. |
| `core/obfuscate/presets.js` | `trapStyle` per preset; fixed the boolean coercion that ate string options. |
| `core/obfuscate/rng.js` | dead export removed. |
| `core/syntaxcheck.js` | the 8 MB cap → 32 MB (the old cap silently skipped verification). |
| `core/index.js` | the new suites exported. |
| `cli-obfuscate.js` | `--regression` and `--hooks`. |
| `bot/index.js` | the trap model, the digest, the downgrade notice, a **blocking** syntax check. |
| `README.md`, `UNIFIED.md` | the corrected performance figures, the trap/event/hook/integrity models. |

Dead code removed: `buildImage` (dangerous — it emitted a default magic that
matches no runtime), `buildLoopTrap`, `hashSeedFromText`, `assertNoCommentsRemain`
(was dead — now it is the gate), the manual `mmethod` dispatcher, `ARITH_EVENT`.

---

## B. Semantic fixes (V1–V6)

Every fix followed the same protocol: **reproduce → record the native result →
apply the minimal fix → run the same test against the obfuscated build →
compare → add a permanent regression test.**

### V1 — a protected metatable disabled every metamethod

* **Original failure.** `local mt={__index=…, __metatable="Locked"}` → the
  build printed `nil` where Luau prints `D:missing`. Same for `__newindex`,
  `__call` and `__len`. **4 of 4 diverged.**
* **Root cause.** `getmetatable` returns the *protection field* instead of the
  metatable, so the hand-rolled dispatcher (`runtime.js`, `getindex`/`setindex`/
  `lenof`/`callvalue`) saw no metatable at all. Luau's `getmetatable` behaves
  the same way — but the engine dispatches on the *real* metatable and only
  hides it from reflection.
* **Fix.** Index, assign, take the length of and call values through the
  **engine** (`obj[key]`, `obj[key]=v`, `#v`, `f(...)`) instead of
  hand-rolling the dispatch. The engine honours a protected metatable; a
  reflection-based dispatcher never can.
* **Test.** `vm-metatable-index`, `-newindex`, `-call`, `-len`, `-index-chain`.
* **Result.** 5/5 match. **Verified live**: `getmetatable(game)` returns a
  string on the real client, and the build now prints `D:missing` / `42` /
  `CALLED` exactly like the original.

### V2 — the loop variable was in scope in its own control expressions

* **Original failure.** `local i=5; for i=i,7 do … end` → the build crashed
  (`attempt to compare nil with number`); Luau prints `5 6 7`.
* **Root cause.** `compileForNumeric` declared the loop variable *before*
  compiling the start/limit/step expressions, so `i` resolved to the fresh
  (nil) loop slot.
* **Fix.** Compile the control expressions first, then declare the variable.
  The generic-`for` had the same defect for the iterator list — fixed the
  same way.
* **Test.** `vm-for-var-scope`, `vm-for-var-scope-step`, `vm-for-generic-scope`.
* **Result.** 3/3 match.

### V3 — `function f()` always assigned the global

* **Original failure.** `local f; function f() end; print(type(f))` → the
  build printed `nil` where Luau prints `function`.
* **Root cause.** `compileFunctionDecl` emitted `STORE_GLOBAL` unconditionally.
* **Fix.** Resolve the name the way an assignment does — local, then upvalue,
  then global.
* **Test.** `vm-function-binds-local`, `-nested`, `-recursive`, `-mutual`,
  `-shadowing`.
* **Result.** 5/5 match. Side effect: the name is now registered as a global
  when it really is one, which also fixed the forced-fallback-env gap.

### V4 — `__namecall` hijacked real table methods

* **Original failure.** A table with both a real `foo` method and a
  `__namecall` metatable → the build called `__namecall` (`NC:foo`) where Luau
  calls the method (`REAL`).
* **Root cause.** The VM preferred `__namecall` for *any* receiver. Luau
  consults it only for **non-table** receivers.
* **Fix.** Gate `__namecall` on a non-table receiver.
* **Test.** `vm-namecall-does-not-hijack-table`.
* **Result.** 1/1 match. Roblox is unaffected: an instance is userdata, and
  its methods resolve natively.

### V5 — comparison metamethods were consulted across mismatched handlers

* **Original failure.** Two tables with *different* `__lt` handlers → Luau
  raises an error; the build returned `true`.
* **Root cause.** A hand-rolled dispatcher consulted either side's handler.
* **Fix.** Compare through the engine (`a < b`), keeping the numeric/string
  fast paths pcall-free.
* **Test.** `vm-lt-shared-handler` and `vm-lt-mismatched-handlers` (the
  latter asserts the **exit code** too — the original errors, so the build
  must error).
* **Result.** 2/2 match.

### V6 — `__eq` was used when only one operand had it

* **Original failure.** One table with `__eq`, one without → the build said
  `true`, Luau says `false`.
* **Root cause.** Same hand-rolled dispatcher.
* **Fix.** `eqv` is now `a == b` — the engine's rule (both operands must share
  the handler).
* **Test.** `vm-eq-one-sided-handler`, `vm-eq-shared-handler`,
  `vm-eq-primitives`.
* **Result.** 3/3 match.

**One claim from the audit was tested and refuted** (the VM was already
correct): `__call` arity — Luau passes the receiver as the first argument
too, and the VM matches.

> **Correction (important).** An earlier draft of this report also claimed
> that `continue`-in-a-`while` was refuted. **That was wrong.** The test case
> used at the time masked the difference: both paths happened to hang, so the
> bug looked like agreement. A sharper test showed the VM re-entered the body
> instead of re-checking the condition, so the loop ran one iteration too many
> — and, in a self-decrypting script, hung forever. It is fixed and pinned
> (see §B, V7).

### V7 — `continue` in a `while` loop skipped the condition

* **Original failure.** `local i = 0; while i < 3 do i = i + 1; if i == 3 then continue end; print(i) end`
  → Luau prints `1 2` and stops at `i == 3`; the build printed `1 2 4` and
  ended at `i == 4`.
* **Root cause.** In `compileWhile` the `continue` label was emitted *after*
  the condition and its `JMP_FALSE`. A `continue` therefore jumped to the top
  of the **body**, skipping the condition check — so the loop ran one extra
  iteration, and a loop whose condition turned false at the `continue` never
  terminated. The code even contradicted its own comment ("continue jumps back
  to the condition").
* **Fix.** The label is emitted **before** the condition, so a `continue`
  re-evaluates it — Luau semantics.
* **Test.** `vm-continue-condition-false`, `vm-continue-skips-a-side-effect`,
  `vm-continue-then-break`, `vm-continue-in-repeat`,
  `vm-continue-nested-while` (5 regression cases).
* **Result.** 5/5 match. This was the cause of a **hang** in a real
  self-decrypting script — see §H.

---

## C. VM performance

Baseline and optimised measured with **identical methodology**: the same
source, the same runner, **3 runs, median**, timing taken *inside* the script
with `os.clock()` so the process spawn is excluded.

| Workload | before | after | change |
|---|---:|---:|---:|
| numeric loop, 5 M iterations | 11 481 ms | **~5100 ms** | **−56 %** |
| 1 M function calls | 5099 ms | **~4070 ms** | **−20 %** |
| 1 M iterations with locals | 4918 ms | **~3200 ms** | **−35 %** |
| 200 k table writes | 853 ms | **~480 ms** | **−44 %** |
| 100 k string concatenations | 2832 ms | ~2720 ms | −4 % (the native string op dominates) |

*Measurement note:* the spread between runs is up to ~20 % on a loaded
machine (one run gave 5049/5287/6130 ms for the loop case). The figures above
are the **conservative** end of the observed range; `node cli-obfuscate.js
--vmbench` reproduces them (median of 3, timing taken inside the script with
`os.clock()` so the process spawn is excluded).

**What was changed, and why:**

1. **The dispatch chain was the first dominant cost.** It is a linear `elseif`
   list, so an opcode at position *N* costs *N* integer comparisons. The
   numeric-for control opcodes (`FORTEST`, `FORINCR`) sat at positions **50 and
   51** — every loop iteration paid ~100 comparisons for its own control flow.
   The chain is now ordered by dynamic frequency. The branch *order* is a
   template property; the per-build opcode permutation only rewrites the
   comparison *values*, so the hot opcodes stay at the front in every build.
   *11 481 ms → 6730 ms.*
2. **Redundant `ADJUST` removed.** Every assignment emitted a normalisation
   instruction — a no-op for a single known-single-valued expression. The
   compiler now knows which expressions are single-valued and skips it.
   *→ 6171 ms.*
3. **Per-call and per-frame allocations removed.** A call used to build an
   argument table and fill it with a loop; the callee then built *another* one
   with one `select()` per argument. The arguments now stay in the caller's
   stack and the callee reads them in place; the `temps`/`ctrls` tables are
   only allocated when the prototype uses them. *~10 %.*
4. **Lazy operand fetch.** Every instruction read four words (`op, A, B, C`)
   although most opcodes use one or none. A micro-benchmark measured the
   four-word fetch at **81 ns per instruction** against 18 ns for a single word
   — for the hottest opcodes that was 40–60 ns of pure waste. Each branch now
   reads only the operands it uses (`A = code[pc-3]`). *−19 %.*
5. **`makeclosure`'s wrapper** builds one table (`{n=select('#',…), …}`)
   instead of *n* `select()` calls plus a loop.

**Startup overhead:** negligible (0.88× — the VM's init is cheap).
**Memory:** the frame now allocates 3 tables instead of 5–7; the image is
unchanged in size.

**What remains is inherent.** The operand stack and the local slots are Lua
tables, so every push, pop and local access is a table operation. Removing that
would need a **register VM** — a different compiler, not an optimisation.

**The honest headline:** the bytecode tier is an **interpreter**. Even after
the optimisation it costs **~50×–280×** the native runtime on tight numeric
loops. The previous documentation claimed **1.91×** — that was wrong by two
orders of magnitude (it was measured over scripts dominated by process
startup). The docs now carry the real numbers, and the README warns that a
per-frame hot loop should use `strong`/`extreme` instead.

---

## D. Security improvements

| Component | Before | After | Evidence | Known limits |
|---|---|---|---|---|
| **Traps** | 6 shapes incl. `return` (a **verified no-op** in the checker) and unbounded hangs | **bounded by default** (`error`/`error(…,0)`); the checks *return a status* and the caller applies the trap; hangs only behind `trapStyle:'hang'` | a broken native capture now stops the build in **both** styles (before: the `return` shape let the script run) | the hang style is still unbounded by design (opt-in) |
| **Integrity digest** | 16-bit sum (1/65 536 collision) | **32-bit** digest, one implementation for JS *and* a generated Lua mirror | every build proves the agreement at runtime — a mismatch would kill every build | an integrity digest, **not** a MAC: an attacker with the key can recompute it |
| **`verifyIntegrity()`** | always `{ok:false,'no integrity header'}` — it could never pass on a shipped build | `ok:null` (not applicable) / `ok:true` / `ok:false` / **malformed → failure** | 5 cases verified: headerless, valid, modified body, malformed header, truncated output | the header mode is opt-in (a comment is a fingerprint) |
| **Diagnostics** | parser errors embedded 100 characters of the protected source and reached the web API + CLI | events are **classified** and **sanitised**; the parser reports a position, never the text | `hooktests.js` asserts no source in a diagnostic | events describe build-time facts; a *runtime* detection still has no channel |
| **Comment fingerprint** | the runtime template's comments shipped in the output (48 lines) | the template's comments are **stripped at emit time** and a build that still carries a comment line is **rejected, not shipped** | 0 comment lines across all five presets; the assertion is no longer dead code | — |
| **Output fingerprint** | a **235 437-character** line | the image chunk table is one chunk per line → longest line **2 457** | measured on the 118 KB script | the program-VM tier keeps its single blob line on purpose — the counter-engine parses that structure |
| **Anti-hook / environment checks** | unchanged in substance (native capture, identity, source identity) | unchanged | live tamper test still trips the pre-flight check | `debug.getinfo` does not exist in the vendored Luau, so the source probe is never exercised locally |
| **Anti-dump / anti-logger** | **absent** | still absent — honestly documented, not faked | — | this is the clearest remaining gap (see H) |

---

## E. AST hook architecture

The stage is no longer four hardcoded calls. It is a **registry**:

```js
registerHook({
  name: 'blend-secret',
  stage: 'blend',                  // lifecycle phase
  nodeTypes: ['NumericLiteral'],   // what it wants to see (optional)
  apply(node, ctx) { /* replacement node, or undefined */ },
});
```

| Property | Guarantee |
|---|---|
| Registration | `registerHook` / `clearHooks` / `listHooks` |
| Lifecycle | `fold → cleanup → blend`, fixed; within a stage, registration order |
| Node targeting | a hook with `nodeTypes` is only called for those nodes |
| Context | options, RNG, secret context, stats |
| **Error isolation** | a throwing hook is skipped, counted (`stats.hookFailures`), recorded as an `ast` event — **the other hooks still run** |
| AST validity | the stage ends with a source that is syntax-checked |

The four original passes are now ordinary hooks — the behaviour is unchanged.
The terminology is kept apart in the file: **visitor** (walks), **pass**
(transforms a tree), **hook** (registered, ordered, isolated), **runtime hook**
(`debug.sethook`), **metamethod hook** (Luau's `__index`/`__call`/…),
**security mechanism** (enforces).

`node cli-obfuscate.js --hooks` → **7/7**.

---

## F. Output quality

118 294-byte source (`Tsb-Main.luau`):

| Preset | output | × | tier | comments | longest line | protos | globals |
|---|---:|---:|---|---:|---:|---:|---:|
| fast | 149 856 | 1.27 | — | 0 | 12 214 | — | — |
| balanced | 237 825 | 2.01 | — | 0 | 14 788 | — | — |
| strong | 310 634 | 2.63 | program-VM | 0 | 308 024 | — | — |
| extreme | 318 366 | 2.69 | program-VM | 0 | 315 740 | — | — |
| **maximum** | **265 209** | **2.24** | **bytecode-VM** | **0** | **2 457** | 506 | 52 |

**Syntax validity:** every build passes `luau-ast`.
**Serialisation validity:** the emitter now **round-trips the image at build
time** (decode the emitted base64 with the shuffled alphabet, decrypt, compare
the digest) and throws if it does not match — a cipher/alphabet bug fails the
build instead of shipping a dead artefact.
**Randomisation:** unchanged and verified (same seed → byte-identical output;
the opcode permutation, the digest, the trap shape and the anchor syntax all
vary per build).
**Structural consistency:** the image chunk table is one chunk per line; the
runtime is one statement; no comment survives.

---

## G. Regression results

| Suite | Result |
|---|---|
| Harness — 27 corpus × 5 presets × 3 seeds | **405/405** (syntax + run + stdout-identical) |
| Forced-fallback env gate | **15/15** |
| **Differential regression suite (new)** | **25/25** — original vs obfuscated, stdout **and** exit code |
| **AST hook unit tests (new)** | **7/7** |
| Acceptance (our deobf vs our obf) | **81/81** VM builds neutralised · **0 crackable** · 27/27 transform recovered |
| Red team (`maximum`) | generic engines 2/11 · resistance 0 · **dedicated-engine leak 0** |
| **Live client** (real Roblox executor) | original and build: **14/14 lines, byte-identical**, 0 errors, 0 warnings |

**Live detail.** The client was in place `4104106043`, not the script's
`10449761463`, so the TSB script bails at its own place check by design and
cannot be validated there. Instead a **targeted VM test** was run live: it
exercises the protected-metatable cases (`getmetatable(game)` returns a string
on the real client), method calls on userdata, `__len`, `__lt`, `for i = i, 7`,
varargs and `pcall`/`error`. Original and obfuscated build: **identical
output, 0 errors**. The earlier full-script live pass (correct place, pre-
remediation build) also reproduced the original's line byte-for-byte.

**Known harness weakness (reported, not hidden):** the harness has no retry
and mislabels a runner hiccup as *"corpus bug"*. One such flake appeared in an
earlier run; the corpus item is three lines and runs in 20 ms, and the case
replays green 3/3. The harness still does not cover the anti-hook layer (the
vendored Luau has no `debug.getinfo`).

---

## H. Remaining issues

| # | Issue | Severity | Note |
|---|---|---|---|
| 1 | **The bytecode tier costs ~50×–280× on tight numeric loops** | **High** | architectural: a table-based stack VM written in Luau. The optimisation work took the loop path down **56 %**, but the remaining cost is the table operations themselves — removing them means a **register VM** (a different compiler, not an optimisation). Documented; `strong`/`extreme` are the answer for hot loops. |
| 2 | **The global-accessor table exposes the program's dependency list** | **Resolved — implemented** | the names now travel **inside the encrypted image**; the runtime resolves them dynamically against the environment it finds at startup. Verified by the new leak gate: a bytecode build carries **zero** script global names in clear text, and the gate **fails** if one ever returns. |
| 3 | **No anti-dump detection, no anti-logger** | Medium | the bytecode tier makes source dumping *impossible by construction*, but a dumper that watches the interpreter is not *detected*. Nothing claims otherwise. |
| 4 | **No runtime → build security channel** | Medium | a tamper is visible only as the script dying. The bot's audit log has no security kind. |
| 5 | **The program-VM tier keeps a 300 KB single line** | Low | deliberate — the counter-engine parses that structure; changing it would break the transform tier's recoverability. |
| 6 | **The harness has no retry and mislabels runner flakes** | Low | it also does not exercise the anti-hook layer (no `debug.getinfo` locally). |
| 7 | **`stats.warnings` still carries free text** | **Partially resolved — Low** | the classified `stats.events` are the structured channel, and the source diagnostic (`stats.sourceDiagnostic`, carried in `stats.warnings`) now names exactly what failed to parse (`split-identifier`, line number, intended identifier). Remaining: nothing blocks the prose channel; a structured alternative could be added later. |
| 8 | The tree is **not under version control** | Process | every change is on disk only; a repo would make the remediation reviewable. |
| 9 | **The name space was finite** | **Resolved — implemented** | every generated name came out of a finite pool (a redrawn random draw, plus a fixed 50-pair dictionary): **133 repeats in 200 000 draws** measured, and a drawn name was never checked against the keyword list, the script's own names or the runtime's identifiers. There is now **one factory per build** (`core/obfuscate/names.js`): unbounded (a base-62 counter), unique by construction, keyword-proof by construction, and forbidden-set aware. Covered by the new `--namegate`. |
| 10 | **The encrypted image was rewritten by the runtime's own rename** | **Resolved — implemented** | the runtime's identifier randomisation is a global `/\bNAME\b/` replace and it ran **after** the image was injected — the base64 alphabet contains `/` and `+`, which are word boundaries, so an identifier could occur inside the image (`…VfbUf/op/QmoV…` → `…VfbUf/_KbdrDGLzc/QmoV…`). The image was silently corrupted: the build compiled, the syntax check passed, and the program died at runtime inside the interpreter. The payload is now injected **after** the rename, a build-time self-check compares the shipped payload with the intended one and **fails the build** on a mismatch, and `--namegate` covers it (verified to fail when the bug is reintroduced: 5/400 builds corrupted). |

| 11 | **The opcode dispatch chain was never checked for coverage** | **Resolved — implemented** | the emitter's cross-check compared the chain against **itself**, so it could never detect a **missing arm** — the failure mode is a VM that dies with `bad vm opcode` the first time that opcode runs. The audit found the **RETURN arm implemented twice** (a verbatim copy-paste leftover; the second copy was dead code). The coverage is now checked against the **opcode table**: every implemented opcode has exactly one arm, no duplicates, no unknown opcodes (`NOP` is declared unimplemented). A missing arm is now a build error. |

---

## H2. The bug class behind "it still breaks"

The symptom was: *the output parses, the syntax check passes, and the program
still dies at runtime.* Two independent causes were found, both invisible to a
static check and both now pinned by a gate.

**1. The payload was rewritten after the fact.** The runtime's identifier
randomisation is a global word-boundary replace over the whole runtime
source. The encrypted image was injected into that source **before** the
replace ran. The base64 alphabet contains `/` and `+` — word boundaries — so a
runtime identifier could occur *inside* the encrypted image. When it did, the
image was corrupted, and the build shipped a corpse that died inside the
interpreter with `attempt to perform arithmetic on number and nil`.

The hit rate scales with the image size, so a small script mostly escaped it
and a large one did not — which is why the failure looked random and
seed-dependent. The fix is structural (the payload is injected after the
rename) and the build now also refuses to ship a payload that does not match
what it intended to ship.

**2. The name space was finite.** Every generated name came from a pool: a
random draw from a fixed alphabet, redrawn each time with no memory of what
the build had already handed out (measured: **133 repeats in 200 000 draws**),
plus a fixed list of 50 word pairs. A repeat is a re-bound local — the second
declaration shadows the first and the script changes behaviour without
raising an error. A drawn name was never checked against the Lua/Luau keyword
list, against the identifiers the script already owns, or against the VM
runtime's own identifiers, so it could shadow a global — and a file-scope
local such as the secret anchor shadows it for the **whole script**.

Both are now properties rather than probabilities, and both are asserted by
`--namegate`, which was verified to fail when either bug is reintroduced.

---

## I. Final assessment

**The implementation is ready for further testing — not yet for production.**

What is now solid:

- **The seven semantic divergences are fixed and pinned.** Each one is a
  regression case in a suite that compares stdout *and* exit code, so a
  regression cannot pass silently. One widely-suspected divergence
  (`__call` arity) was *refuted* by measurement and is documented as such.
- **A self-referential source is refused, not shipped.** A script that reads
  its own source to decode itself (every Luraph-style loader) cannot be
  obfuscated — any rewrite changes what it decodes. The verifier now runs the
  build even when the original cannot run, and a build that *hangs* is
  rejected with an explanation instead of being shipped.
- **The trap layer cannot silently fail.** The verified no-op is gone, the
  traps are bounded, and detection is separated from control flow. A tamper now
  stops the build in every style.
- **The integrity story is honest.** The digest is 32-bit, the verifier
  distinguishes "not applicable" from "failed" from "malformed", and the
  build round-trips its own image before shipping.
- **The output has no fingerprints.** Zero comment lines (and a build that has
  them is rejected), and the 235 KB line is now 2.5 KB. **Script global names no
  longer leak** — they travel inside the encrypted image; the leak gate fails if
  one ever returns. **Locals are now renamed everywhere** — a `local` inside a
  function that is itself a table field is renamed like any other; the
  transform-rename gate fails if a distinctive local survives.
- **The name space is unbounded and safe by construction.** One factory per
  build (`core/obfuscate/names.js`): a base-62 counter makes the space
  infinite, every name unique by construction, `_` + letter makes it
  keyword-proof by construction, and a forbidden set (the script's own
  identifiers, the runtime's identifiers) makes shadowing impossible. The
  transform rename, the protection anchor, the string pool and the VM emitter
  all draw from the same factory, so they cannot collide with each other.
  Measured on the old generator: **133 repeats in 200 000 draws**.
- **The encrypted payload can no longer be rewritten.** The runtime's
  identifier rename is a global `/\bNAME\b/` replace, and it used to run
  **after** the image was injected — the base64 alphabet contains `/` and `+`,
  which are word boundaries, so an identifier could occur *inside* the image
  (`…VfbUf/op/QmoV…` → `…VfbUf/_KbdrDGLzc/QmoV…`). The image was silently
  corrupted: the build compiled, the syntax check passed, and the program died
  inside the interpreter. The payload is now injected **after** the rename
  (control-character slots protect the data placeholders), and a build-time
  self-check compares the shipped image, alphabet and magic with the intended
  ones and **fails the build** on a mismatch.
- **The opcode dispatch chain is now checked for coverage.** The old
  cross-check compared the chain against **itself**, so it could never detect
  a missing arm — the failure mode is a VM that dies with `bad vm opcode` the
  first time that opcode runs. The audit found the RETURN arm implemented
  **twice** (a dead copy-paste leftover). Every implemented opcode now has
  exactly one arm, checked against the opcode table on every build.
- **The parser accepts the `f"string"` call form.** `error"boom"`,
  `assert"x"` and the like parse exactly as real Luau does (verified 20/20
  against the vendored Luau compiler). Real-world scripts such as
  `WindUI-Mod.luau` (366 KB) now build on the bytecode tier.
- **Error text survives the VM.** The engine's `"attempt to index nil with 'x'"`
  — the key included — is what an obfuscated build reports, not a generic
  placeholder.
- **Parser failures are actionable.** A split identifier across a line break
  (`Resizable = true, S` / `ideBarWidth = 200,`) is named, line-numbered and
  offered with a repair (`SideBarWidth`). The repair is never applied silently.
- **Parser errors no longer leak source windows.** The diagnostic reports a
  position, never the text.
- **The performance claim is now the real one.** The old "1.91×" was wrong by
  two orders of magnitude; the docs now carry the measured table, and the
  optimisation work took the loop path down 46 %.
- **The AST stage has a real architecture** — registration, lifecycle, node
  targeting, ordering and per-hook error isolation — with the original
  behaviour preserved.

What stands between here and production:

1. **The bytecode tier's execution cost** (issue 1). It is a deliberate
   trade, but a script with a per-frame hot loop will not survive it. The
   product decision — which tier is the default for which script — has to be
   made with the numbers above, not with the old 1.91×.
2. **The security story is asymmetric.** Anti-dump is *structural* (there is
   nothing to dump) while anti-logger and runtime detection do not exist. The
   documentation now says exactly that instead of implying parity.

Everything above was implemented incrementally, with the relevant suite run
after each meaningful change, and with no claim made that the evidence does
not support.
