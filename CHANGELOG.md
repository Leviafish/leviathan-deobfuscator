# Changelog

All notable changes to **Leviathan Obfuscator** (the unified obfuscator +
deobfuscator) are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project uses **semantic versioning**.

---

## [Unreleased] — the remediation release

> **TL;DR** — the bytecode-VM tier was hiding six semantic bugs, a trap that
> silently did nothing, an integrity verifier that could never pass, and a
> performance claim that was wrong by two orders of magnitude. All of it is
> fixed, measured and pinned by tests.

### Added — the bytecode-VM tier

The strongest tier now compiles the program **ahead of time** to bytecode and
interprets it with an embedded Luau VM. There is **no source text at runtime**,
so a dumper that hooks `loadstring` captures nothing.

- **encrypted image** — the bytecode is LEB128-encoded, encrypted with a
  per-build cipher and a **per-build shuffled base64 alphabet**
- **anchor-keyed cipher** — the image key is mixed with the secret anchor, so
  stripping the anchor decrypts the image to *noise* and the guard fires
- **opcode permutation** — no opcode table ever ships; the dispatch numbers are
  permuted per build
- **native capture** — every library function the interpreter needs is read
  *once*, at the top, into a local
- **runtime checker** — the captured natives are re-verified **before** the
  user code runs and **again after** it returns
- **source identity** — `debug.getinfo` proves the natives are still the
  engine's own (`=[C]`), not a Lua-level wrapper
- **one ordinary statement** — the whole build is `local X=(function() … end)()`,
  so there is nothing at the top of the file to fingerprint

### Added — testing

| Suite | Command | What it proves |
|---|---|---|
| Differential regression | `node cli-obfuscate.js --regression` | original vs obfuscated, **stdout and exit code** — 25 cases covering the semantic fixes, Luau-only syntax and "a clean run must not trip a trap" |
| AST hook unit tests | `node cli-obfuscate.js --hooks` | registration, lifecycle, node targeting, ordering, error isolation, AST validity — 7 cases |
| VM benchmark | `node cli-obfuscate.js --vmbench` | the bytecode-VM execution cost, median of 3 — a perf claim nobody can re-run is a rumour |
| Forced-fallback env gate | part of `--harness` | the global-accessor path (no script environment) is forced on, because plain Luau always resolves an environment and would otherwise never exercise it |

### Added — the AST hook architecture

The AST stage was four hardcoded calls in one function. That is not a hook
system: there was no registration point, no lifecycle, no node targeting and —
worst of all — **no error isolation**. One throwing pass aborted the whole
stage and the build silently fell back to the *unprotected* source.

It is now a registry:

```js
registerHook({
  name: 'blend-secret',
  stage: 'blend',                  // the lifecycle phase
  nodeTypes: ['NumericLiteral'],   // what it wants to see (optional)
  apply(node, ctx) { /* replacement node, or undefined */ },
});
```

- stages run in a fixed order (`fold → cleanup → blend`); within a stage, in
  registration order
- a hook that throws is **skipped, counted and recorded** — the other hooks
  still run and the build still gets protected
- the four original passes are ordinary hooks now; the behaviour is unchanged

### Added — the diagnostic model

Security events are **classified** rather than free text, and they never carry
protected data:

`environment` · `integrity` · `tamper` · `dump` · `logger` · `trap` · `vm` ·
`ast` · `serializer` · `decoder` · `parser` · `tier`

`stats.events` carries `{ category, code, detail }`. Logging is separate from
enforcement: an event *describes* something that happened; the protection
layers keep their own silent path.

### Added — the brand icon

The bot had no identity of its own — every embed borrowed the Discord avatar.
There is now a **generated** icon (not a binary blob):

- `bot/assets/make-icon.js` — the generator; `node bot/assets/make-icon.js`
- `leviathan-icon.png` (512), `-128.png`, `-64.png`, `.svg` (scalable)
- the same geometry produces the SVG and the PNG, so they cannot drift
- used as the web favicon (`web/public/`) and, **opt-in** via
  `BOT_SET_AVATAR=1`, as the bot's Discord avatar

### Fixed — six semantic divergences

Every fix was reproduced, compared against native Luau, and pinned by a
regression case. All six were found by differential testing, not by reading
code.

| | Symptom | Root cause | Fix |
|---|---|---|---|
| **V1** | a protected metatable (`__metatable = "..."`) **disabled every metamethod** — `__index`, `__newindex`, `__call`, `__len` (4 of 4 diverged) | `getmetatable` returns the *protection field*, so a hand-rolled dispatcher saw no metatable at all | dispatch through the **engine** — it honours a protected metatable; reflection never can |
| **V2** | `for i = i, 7` **crashed** (`attempt to compare nil with number`) | the loop variable was declared *before* its own control expressions | compile the control expressions first, then declare the variable (numeric **and** generic `for`) |
| **V3** | `function f()` **always wrote the global** — `local f; function f() end` left `f` nil | unconditional `STORE_GLOBAL` | resolve like an assignment: local → upvalue → global |
| **V4** | `__namecall` **hijacked real table methods** | consulted for every receiver | only for **non-table** receivers, like Luau |
| **V5** | comparison metamethods were consulted across **mismatched** handlers | hand-rolled dispatcher | compare through the engine |
| **V6** | `__eq` was used when **only one** operand had it | same | `eqv` is now `a == b` — the engine's rule |

Two widely-suspected divergences were tested — one **refuted**, one **not**:

- `__call` arity — **refuted**: Luau passes the receiver as the first
  argument too, and the VM matches. Documented so nobody "fixes" it.
- `continue`-in-a-`while` — **a real bug**, see below.

### Fixed — `continue` in a `while` loop skipped the condition

The `continue` label was emitted *after* the condition and its `JMP_FALSE`,
so a `continue` jumped to the top of the **body** instead of re-checking the
condition. The loop then ran one iteration too many — and a loop whose
condition turned false at the `continue` never terminated at all.

```lua
local i = 0
while i < 3 do
  i = i + 1
  if i == 3 then continue end
  print(i)
end
-- Luau:  1  2        (ends at i == 3)
-- before: 1  2  4     (one iteration too many)
```

This is what made a self-decrypting script **hang forever** in the build. The
label is now emitted before the condition, so a `continue` re-evaluates it —
Luau semantics. Pinned by five regression cases.

> An earlier draft of the release notes claimed this divergence was
> "refuted". It was not — the first test case masked it, because both paths
> happened to hang and that looked like agreement.

### Fixed — a self-referential source is refused, not shipped

A script that reads **its own source** to decode itself (every Luraph-style
loader) cannot be obfuscated: any rewrite of the file changes what it
decodes. The verifier now runs the build **even when the original cannot
run**, and a build that *hangs* is rejected with an explanation instead of
being shipped:

> the obfuscated build hangs (the source does not run) — this script reads its
> OWN source to decode itself, so obfuscating it breaks it. Ship it
> un-obfuscated, or obfuscate the payload inside it instead.

### Fixed — the trap layer could silently do nothing

The guards live inside helper functions (`PRECHECK` / `POSTCHECK` /
`loadimage`), so a `return` trap only ended the *checker* — **the protected
script carried on after a detected tamper.** That was a verified no-op.

- detection and control flow are now **separate**: the checks *return a
  status*, the caller applies the trap
- the default trap family is **bounded** (`error(<secret>)` / `error(<secret>, 0)`)
- the unbounded hang shapes survive only behind an explicit opt-in
  (`trapStyle: 'hang'`)
- a tampered build now **stops in every style** (verified)

### Fixed — integrity was theatre

- the runtime digest went from a **16-bit sum** (a 1-in-65 536 collision
  space) to a **32-bit digest**, generated for JS *and* for Lua from one
  source so the two can never drift
- `verifyIntegrity()` returned `{ ok:false, 'no integrity header' }` for
  **every shipped build**, because the header is opt-in. It now reports the
  truth: *not applicable* / *valid* / *failed* / **malformed → failure**
- the build **round-trips its own image** before shipping — a cipher or
  alphabet bug fails the build instead of shipping a dead artifact

### Fixed — the source never parsed

The parser could not read modern Luau, so the bytecode tier **silently fell
back** to the weaker transform tier on most real Roblox scripts — while the
bot still advertised "bytecode VM". Now supported: **if-expressions**, type
annotations, type casts, `//=`, type aliases, `export`, generics.

A malformed source is now **refused loudly** instead of being "repaired" into
something that computes a different answer.

### Fixed — the opcode dispatch chain was never checked for coverage

- the emitter's cross-check compared the runtime's dispatch chain **against
  itself** (the template, after the permutation), so it could only prove that
  the permutation was applied consistently — it could never notice that an
  **arm was missing**. A missing arm means the VM dies at runtime with
  `bad vm opcode` the first time that opcode is executed: a build that
  compiles, passes the syntax check, and then dies
- the audit found the **RETURN arm implemented twice** — a verbatim
  copy-paste leftover. The second copy was dead code (the first `op == 46`
  wins in an `if`/`elseif` chain)
- the coverage is now checked against the **opcode table**: every implemented
  opcode must have **exactly one** arm, no opcode may appear twice, and no
  arm may reference an unknown opcode. `NOP` is declared as deliberately
  unimplemented (the compiler never emits it)
- the check runs on every build, so a missing arm is now a **build error**,
  not a runtime death

### Fixed — the encrypted image was being rewritten by the runtime's own rename

**This was the "it compiles, the syntax is fine, and it still breaks" bug.**

- the runtime's identifier randomisation is a global `/\bNAME\b/` replace over
  the whole runtime source — and it ran **after** the encrypted image had been
  injected into that source
- the base64 alphabet contains `/` and `+`, which are **word boundaries** — so a
  runtime identifier can occur *inside* the image at a word boundary. Measured
  on a real build: the intended chunk was
  `…VfbUf/op/QmoV8Sbv…` and the shipped chunk was
  `…VfbUf/_KbdrDGLzc/QmoV8Sbv…`
- the image was therefore **silently corrupted**. The build compiles, the syntax
  check passes, and the program dies at runtime inside the interpreter
  (`attempt to perform arithmetic on number and nil` / `bad vm image`) —
  a broken build that no static check could see
- **the rate grows with the image size**: ~1 build in 2 000 for a small program,
  and far more for a large script (the base64 is what carries the chance)
- the fix is structural: **the payload is injected AFTER the rename**, so no
  rewrite can reach it. The rule is now *code placeholders inject before the
  rename, data placeholders inject after it*
- a **build-time self-check** was added as well: the emitted image, the base64
  alphabet and the image magic are compared with what was intended, and a
  mismatch **fails the build** instead of shipping a corpse
- the new **`--namegate`** covers it: 400 seeds with multi-chunk images, the
  payload compared byte for byte. The gate was verified to **fail** when the
  bug is reintroduced (5/400 builds corrupted)
- the gate also runs a **multi-seed runtime sweep** — 120 builds across 40
  seeds on three programs, each checked for the syntax check, the exit code
  and byte-identical stdout — so "no seed can emit a broken build" is
  asserted, not assumed

### Fixed — the name space was finite

- every generated name came out of a **finite pool**: a random draw from a
  fixed alphabet, redrawn every time with no memory of what the build had
  already handed out, plus a fixed list of 50 word pairs for the 'branded'
  style. Measured on the old generator: **133 repeats in 200 000 draws**
- a repeated name is a **re-bound local** — the second declaration shadows the
  first and the script changes behaviour without ever raising an error
- a drawn name was **never checked** against the Lua/Luau keyword list, against
  the names the script already owns, or against the VM runtime's identifiers —
  so it could land on a keyword, or shadow a global (a file-scope local such
  as the secret anchor shadows it for the **whole script**), or collide with
  the interpreter's machinery
- the generator is now **one factory per build** (`core/obfuscate/names.js`):
  - **unbounded** — every name carries a monotonically increasing counter
    encoded in base 62; the space is infinite, a build never runs out
  - **unique** — the counter makes two names unequal *by construction*, not by
    a retry loop that can give up
  - **safe by construction** — a name always starts with `_` + a letter, so it
    can never be a Lua or Luau keyword
  - **aware** — the factory holds a forbidden set (every identifier the script
    owns, the runtime's own identifiers) and steps past any candidate in it
  - the transform rename, the protection anchor, the string pool and the VM
    emitter all draw from the **same** factory, so they cannot collide with
    each other either
- the **`--namegate`** asserts the properties: 200 000 draws with no repeat, no
  keyword, no forbidden hit, no malformed identifier; two components of one
  build never collide; and the payload survives the emit

### Fixed — output fingerprints

- the runtime template's comments were **shipping in the output** (48 lines) —
  they are now stripped at emit time, and a build that still carries a comment
  line is **rejected, not shipped**
- the encrypted image was one **235 437-character line** — it is now one chunk
  per line (longest line **2 457**)
- the parser embedded a window of the protected source in its error messages,
  which reached the web API and the CLI — it now reports a position, never
  the text

### Fixed — source leaks

- **the global vocabulary of each script was in clear text** — every bytecode
  build shipped a plaintext accessor table (`["game"]=function() return game
  end`) that exposed the script's whole API surface (`game`, `getgenv`,
  `hookfunction`, `CFrame`, …). The names now travel **inside the encrypted
  image** and the runtime resolves them dynamically against the environment it
  finds at startup. Verified by the new leak gate: a bytecode build carries **zero**
  script global names in clear text, and the gate **fails** if one ever returns.
- **a `local` inside a function that was itself a table field was not renamed**
  by the transform tier (`{ Callback = function() local picked = nil end }`),
  so the local kept its original name. The rename guard was "brace depth > 0",
  which matched that shape — it now asks the precise question ("is this name in
  a table-key position and is the constructor a function body?"). Verified by a
  new transform-rename gate: every distinctive local is renamed in `fast` and
  `balanced`, and the gate **fails** when it is not.
- **a build that *hangs* is now refused.** A script that reads **its own source**
  to decode itself (every Luraph-style loader) cannot be obfuscated: any rewrite
  of the file changes what it decodes. The verifier now runs the build even when
  the original cannot run, and a build that *hangs* is rejected with an
  explanation instead of being shipped.

### Fixed — parser: the `f"string"` call form

- `error"boom"`, `assert"x"`, `print"hi"` — a call whose single argument is a
  string literal **without parentheses** — was rejected by the Luau parser.
  Luau accepts it; the parser's branch was dead code (it never fired because
  the trigger only matched punctuation tokens). The parser now accepts the
  string and table forms exactly as real Luau does, verified 20/20 against the
  vendored Luau compiler. This unblocked real-world scripts such as
  `WindUI-Mod.luau` (366 KB, line 38: `error"AddIcons: …"`).

### Fixed — error text fidelity

- the VM pre-empted the engine with a generic `"attempt to index a nil
  value"` whenever the indexed object was `nil`. The engine raises
  `"attempt to index nil with 'x'"` — the key included — and that is now what
  an obfuscated build reports. The VM's own pre-emptive check was removed, so
  scripts that read the error message see the same text they would under plain
  Luau.

### Fixed — actionable parser diagnostics

- a parse failure now carries a **source diagnostic**: the parser names the
  line where it gave up, and when the failure looks like an identifier split
  across a line break (`Resizable = true, S` / `ideBarWidth = 200,`), the
  diagnostic points at exactly that pair, names the intended identifier
  (`SideBarWidth`) and offers the repaired source. The repair is **never applied
  silently** — a build is only ever made from the source the user gave.

### Changed — VM performance

Measured with identical methodology (median of 3, timing taken *inside* the
script with `os.clock()` so the process spawn is excluded).

| Workload | before | after | change |
|---|---:|---:|---:|
| numeric loop, 5 M iterations | 11 481 ms | ~5100 ms | **−56 %** |
| 200 k table writes | 853 ms | ~480 ms | **−44 %** |
| 1 M iterations with locals | 4918 ms | ~3200 ms | **−35 %** |
| 1 M function calls | 5099 ms | ~4070 ms | **−20 %** |

What changed:

1. **the dispatch chain was reordered by opcode frequency** — the numeric-for
   control opcodes sat at positions 50 and 51 of a 63-branch chain, so every
   iteration paid ~100 comparisons for its own control flow
2. **the redundant `ADJUST` was removed** from single-value assignments
3. **the per-call and per-frame table allocations were removed** — the
   arguments now stay in the caller's stack
4. **the operand fetch is now lazy** — each branch reads only what it uses

> **Correction:** the previous documentation claimed the bytecode tier costs
> *1.91×* the native runtime. That was wrong by two orders of magnitude (it
> was measured over scripts dominated by process startup). The real figure is
> **~50×–280×** on tight numeric loops, and **~1.4×** on string-bound code.
> The docs now carry the measured table.

### Changed — the AST stage

See "the AST hook architecture" above — the behaviour is unchanged, the
architecture is not.

### Changed — the trap family

The hang shapes are opt-in. The default is a bounded, deterministic error.

### Removed

- `buildImage` — dead, and dangerous: it emitted a default magic that matches
  no runtime
- `buildLoopTrap`, `hashSeedFromText` — dead exports
- the manual `mmethod` metamethod dispatcher — replaced by the engine's own
- the silent `return` trap shape — a verified no-op

### Fixed — assorted

- `verifyIntegrity()` can no longer report a false failure
- the syntax check's 8 MB cap **silently skipped verification** of large
  outputs — raised to 32 MB, and the bot's syntax check is now **blocking**
  instead of advisory
- `resolvePreset` coerced *every* string option to a boolean (`'bounded'` →
  `false`); the string options are excluded from that coercion
- the harness reports a runner hiccup as *"corpus bug"* — it has no retry and
  no distinction between the two (reported, not yet fixed)

---

## Known limitations

- **A script that reads its own source cannot be obfuscated.** Luraph-style
  loaders extract their payload from the file's own bytes; any rewrite
  changes what they decode. The build is now *refused* (the verifier detects
  the hang) rather than shipped broken.
- **The bytecode tier costs ~50×–280× the native runtime on tight numeric
  loops.** It is an interpreter written in Luau: the operand stack and the
  local slots are Lua tables, so every push, pop and local access is a table
  operation. Removing that would need a **register VM** — a different
  compiler, not an optimisation. Scripts with a per-frame hot loop should use
  `strong`/`extreme` instead.
- **The global-accessor table exposes the program's dependency list** — the
  file contains entries like `["game"]=function() return game end`. The
  environment resolves 49 of 51 of a real script's globals by name, so the
  names *could* move into the encrypted image; that is the next fingerprint to
  remove.
- **Anti-dump is structural, not detected.** The bytecode tier makes source
  dumping impossible by construction; a dumper that *watches* the interpreter
  is not detected. There is no anti-logger.
- **No runtime → build security channel.** A tamper is visible only as the
  script dying; the bot's audit log has no security kind.
- **The harness has no retry** and does not exercise the anti-hook layer (the
  vendored Luau has no `debug.getinfo`).
- **The tree is not under version control.**
