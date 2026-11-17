<div align="center">
  <img src="bot/assets/leviathan-icon-128.png" width="128" height="128" alt="Leviathan">
  <br><br>
</div>

# Leviathan — Deobfuscator + Obfuscator (ONE bot)

One Discord bot + one web studio + CLI, all JS (`core/`), Lua/Luau in/out:
`/deobfuscate` un-does protections · `/obfuscate` protects clean code. No second obfuscator bot, no Python server — single `.env`, single `DISCORD_TOKEN`.

> **The icon is generated, not a blob:** `node bot/assets/make-icon.js` rebuilds the SVG and the PNGs from one geometry, so they can never drift. `BOT_SET_AVATAR=1` applies it as the Discord avatar (opt-in).

**Two versions, both already synced:**

| Version | Path | What |
|---|---|---|
| **1 — Discord bot (the single bot)** | `bot/index.js` (or `start-bot.bat`) | Slash commands + auto file processing — **both directions**: `/deobfuscate` *and* `/obf` |
| **2 — Web studio** | `web/server.js` (or `start-web.bat`) | Animated pro frontend + API (deobf jobs + `POST /api/obfuscate` / `POST /api/obf`) + admin panel |

## Control center (`/panel`)

The panel is the bot's front door — everything is reachable from it, nothing needs a command name:

| Row | Buttons |
|---|---|
| 1 | **Deobfuscate** · **Obfuscate** · **Detect** · **Beautify** · **Correct** (each opens a modal: URL + engine/preset + output name) |
| 2 | **Engines** · **Status** · **History** · **Commands** · **Help** |
| 3 | **Audit** (owner) · **Refresh** · **Invite** |
| 4 | Info select: **Protection layers** · **Engine bay** · **Live status** · **Engine guide** |

The web studio got the same treatment: a **Deobfuscate ⇄ Obfuscate** mode switch next to the existing engine chips. The obfuscate side has **no protection picker** — one path, always the strongest tier.

## Supported protections (all engines bundled — nothing external needed)

| Engine | Protection | Level |
|---|---|---|
| `luraph` | Luraph v15 / v14 | Full devirtualization (CFG + SSA lift) · fast trace mode |
| `prometheus` | Prometheus | Full AST pipeline (fold / strings / lift / rename) |
| `f77` | 77fuscator | LZW+base36 peel → XOR → bytecode lift → Lua decompile |
| `luaobfuscator` | luaobfuscator.com (chaotic good/evil) | VM reconstruction |
| `moonsec` | MoonSec V3 | **Full devirtualization** (bundled `moon.exe` → bytecode → Lua decompile) · extraction fallback on Linux |
| `moonveil` | Moonveil | Static strings + luau structured decompile (trace flow via Discord bot) |
| `tsb` | TSB / buffer-VM family | Cracks the `lxm` XOR decoder statically, dumps decoded blobs + string pool |
| `clyde` | Clyde Protection | Static lift: CFG + symbolic execution + register lifting + resugar |
| `ironveil` | Ironveil v1 | Salt extraction → XOR + LZW unpack → opcode lift → clean Lua |
| `goofyscator` | Goofyfuscator v10 | Polymorphic VM devirtualization (handler discovery + data-flow) |
| `luast` | LUAST v1.0.1 (incl. level-3) | Dispatcher reconstruction + static payload decoding |
| `vxeze` | Vxeze Studio protected loader | Base85 → byte transform → container parse → per-instruction word decode → full 83-opcode lift (register/upvalue/closure-aware) · opt-in live payload pull, verified against the embedded manifest digest |
| `generic` | PSU / gsub / Luarmor loaders | Unwrap + restructure + string/endpoint dumps |

**Loader unwrapping** — if the input is a downloader/loader (like Purium-style `local URL = "..."` + `game:HttpGet`), the pipeline extracts the embedded link, **fetches the real source server-side** (executor-style `Roblox/WinInet` UA rotation defeats CDN gating, e.g. Luarmor), and runs the pipeline on the actual script. `noUnwrap` option disables it.

`auto` mode fingerprints the protection and routes to the right engine — wrong engines refuse the input and the pipeline falls through to the next candidate.

## Quick start (easiest)

```
double-click  start.bat
```

The setup wizard: installs dependencies (first time), validates your `.env`, generates an `ADMIN_KEY` if missing, checks every engine binary, then starts the bot / web studio (or both).

## Put the bot in your Discord server (one time)

1. Open https://discord.com/developers/applications → click **your application**
2. Left sidebar → **Bot** → if you haven't yet: press **Reset Token** → copy it into `.env` as `DISCORD_TOKEN`
3. Same page, scroll to **Privileged Gateway Intents** → enable **MESSAGE CONTENT INTENT** (lets the bot read `.lua` attachments in chat)
4. Left sidebar → **Installation** (or OAuth2 → URL Generator):
   - scopes: `bot` + `applications.commands`
   - bot permissions: `Send Messages`, `Attach Files`, `Embed Links`, `Read Message History`
5. Copy the generated install link → open it → pick your server → done
6. `start.bat` (or `start-bot.bat`) → in Discord type `/deobfuscate` or just send a `.lua` file

## `.env` — what every line means

| Variable | Plain meaning | Can I leave it? |
|---|---|---|
| `DISCORD_TOKEN` | The bot's password. From the Discord Developer Portal → Bot → Reset Token. Without it the bot can't log in. | needed for bot mode |
| `OWNER_IDS` | Your Discord user ID(s), comma-separated. Owners bypass the queue + cooldown. (Discord → Settings → Advanced → Developer Mode ON → right-click your name → Copy ID) | optional |
| `ADMIN_KEY` | The password for the website admin panel (`/admin`). Generated automatically by setup if empty. | web mode only |
| `WEB_PORT` | Which door the website opens on. `3000` = http://localhost:3000. Change only if something else already uses 3000. | default 3000 |
| `COOLDOWN_MS` | Anti-spam: each user must wait this long between jobs. `15000` = 15 seconds. Owners skip it. | default 15000 |
| `MAX_INPUT_BYTES` | Biggest script accepted per job. `8388608` = 8 MB. | default 8 MB |
| `PYTHON_BIN` | Path to Python **only if** auto-detection fails (Luraph/Moonveil backends). Leave empty = auto. | leave empty |

**Web studio:**
1. Run `start-web.bat` (or `node web/server.js`)
2. Open http://localhost:3000 · admin panel at http://localhost:3000/admin

## Bot protection (anti-abuse + integrity)

| Guard | What it stops |
|---|---|
| **Atomic claims** (`bot/guard.js` `withLock`) | the classic double-counter bug: two `/daily` (or `/work`, `/beg`, `/crime`, `/rob`) clicks at the same time can no longer both pass the cooldown check and both pay out. The check + the grant now happen inside one lock. |
| **Approval lock** | double-clicking an approve/dismiss button cannot apply the punishment twice. |
| **Job quotas** | per-user 15/hour + 60/day for deobfuscate/obfuscate (owners exempt), per-IP 40/hour + 120/day on the web API — nobody can burn the whole worker pool. |
| **Audit trail** | every job, moderation action, economy claim, quota rejection and rate-limit event is written to `data/audit.log` (JSONL, auto-rotated at 4 MB). Owner-only `/audit` command shows the last entries. |
| **Private results** | the obfuscated script (and every deobfuscated result) is **ephemeral** — only the requester sees it, nothing lands in a public channel. |

## Commands (Discord)

**Deobfuscation**
- `/deobfuscate` `file:` or `url:` — auto-detect + run · `name:` custom output name · `fast:` trace-only (outputs are always **files**, never laggy code blocks)
- `/detect` `file:`/`url:` — which obfuscator is this? (signature report + confidence)
- `/getsource` `url:` `then_deobfuscate:` — fetch source from a link: raw.github / pastebin / gist / hastebin auto-unwrap, HTML Lua extraction, embedded loadstring follow. Third-party protection pages that embed the source get copied whole.
- `/engines` · `/status` · `/help`
- Sending any `.lua/.luau/.txt` attachment in chat triggers auto mode (deobfuscate)

**Obfuscation (same bot — protect clean code)**
- `/obf` `file:` or `url:` — **the only obfuscation command**: strongest tier (`maximum` = bytecode VM), random seed, verified build, the result is **private** (ephemeral). `name:` optional
- `maximum` = **bytecode VM**: the program is *compiled ahead of time* to bytecode and interpreted by an embedded Luau VM — **no source text exists at runtime**, so a runtime dumper (TSB & co.) that hooks `loadstring` captures nothing. Every build is verified (original vs obfuscated stdout under Luau) and falls back to the loadstring tier if it ever mismatches
- **Anti-dumper hardening** (`maximum`): **native capture** (the interpreter reads every library function *once*, into a local — a hook installed afterwards observes nothing), **anchor-keyed cipher** (the image key is mixed with the secret anchor, so stripping the anchor decrypts the image to noise), **runtime checker** (the captured natives are re-verified before *and* after your code runs) and **source identity** (`debug.getinfo` proves the natives are still the engine's own, `=[C]`)
- **Everything is randomised per build**: the dispatch numbers (permuted, and **no opcode table ships** — the chain is the only place they exist), every interpreter local (`stack`, `slots`, `pc`, `sp`, the opcode variable, the decoder helpers), the error strings, the image magic, the base64 alphabet, the function order, the constant pools, the anchor's syntax — plus junk protos and junk constants for volume. Two builds of the same script share **zero** lines of the interpreter, and the output expands to **×2.8** while still being the fastest tier to build
- `strong`/`extreme` = **program VM**: the whole program is encrypted into one blob and executed through `loadstring` — a static analyser sees nothing, and even our own deobfuscator cannot rebuild a working script (`--acceptance`)
- Plus: pooled string VM (long strings split into parts), secret blending (strip the secret → the script breaks), opcode-keyed cipher, **32-bit runtime integrity digest**, anti-hook/anti-debug + behavioural hook probes, randomized traps, richer junk code
- Output carries **no fingerprint comments at all** — no brand line, no integrity header, no loader banner. The bytecode tier is **one ordinary statement** whose first line is **encrypted image data**: the interpreter, the cipher parameters and the secret anchor live inside a single function, and the anchor itself is buried next to the checksum guard with a randomised syntax — there is nothing at the top of the file to fingerprint. A build that still carries a comment line is **rejected, not shipped**
- **Traps are bounded and always fire**: the checks report a status and the caller applies the trap, so a detection can never be swallowed by a checker (the old `return` trap was a verified no-op). The default family raises a deterministic error; the hang shapes are an explicit opt-in (`trapStyle: 'hang'`)
- Verified by the correctness harness (405/405: syntax + Luau-run + stdout-identical), the **differential regression suite** (49/49 — original vs obfuscated, stdout *and* exit code, including `continue`-in-`while`, engine error text, and parenthesis-free calls), the AST hook unit tests (7/7) and the acceptance gate (81/81 VM builds neutralised — 0 crackable by our own deobfuscator). **The script's global vocabulary never appears in clear text** — it travels inside the encrypted image, verified by a dedicated leak gate (15/15).
- **The name space is unbounded and the payload cannot be corrupted.** Every generated name comes from **one factory per build** (`core/obfuscate/names.js`): a base-62 counter makes the space infinite and every name unique by construction, a `_` + letter prefix makes it keyword-proof by construction, and a forbidden set (the script's own identifiers, the VM runtime's identifiers) makes it impossible to shadow anything. The encrypted image is injected **after** the runtime's identifier rename — a global `/\bNAME\b/` replace used to run over the base64 payload and corrupt it (`/op/` inside the image), which produced builds that compiled, passed the syntax check, and then died inside the interpreter. A build-time self-check now compares the shipped payload with the intended one and **fails the build** on a mismatch. Verified by `--namegate` (11/11), which was checked to **fail** when the bug is reintroduced.
- **Performance note**: the bytecode tier is an *interpreter*. It costs **~50×–280×** the native runtime on tight numeric loops (measured, median of 3, `node cli-obfuscate.js --vmbench`) and barely anything on string/IO-bound code. If your script has a per-frame hot loop, use `strong`/`extreme` instead — see `UNIFIED.md` for the full measurement table
- Round-trip: `/obfuscate` → `/detect` (self-check reads `leviathan`) → `/deobfuscate engine: leviathan` (transform tier) → `/duel` to race engines

**Moderation (approval-based)**
- `/modsetup` — admin channel + mod role. Automod flags rude words → bot posts **Mute / Kick / Dismiss** buttons in the admin channel — **it never punishes until an admin confirms** (falls back to DMing the server owner)
- `/ban /kick /mute /unmute /unban /warn /warnings /clearwarnings /clear /slowmode /lock /unlock`
- `/clear` deletes up to **200** messages (fetch → filter pinned/older-than-14-days → batched bulk delete, so it never silently fails)
- `/automod /badword /modreport /pending`
- If the bot lacks a permission it routes the request to the approval channel instead of failing

**Economy & games**
- `/balance /daily /work /beg /crime /rob /pay /deposit /withdraw /shop /buy /inventory`
- `/gamble /coinflip /dice /slots /roulette /lottery /blackjack /highlow`

**Fun & utility**
- `/8ball /rps /ship /rate /joke /trivia /say /reverse /ping /serverinfo /userinfo /avatar /poll /remind /uptime /stats`

## Backups

```
node backup.js create      # snapshot core/bot/web before changes
node backup.js list
node backup.js restore <name>
```

## 24/7 hosting

- **Render.com (free, no card):** `deploy/RENDER.md` - website + API + admin panel only (`START_BOT=0`). Keep-alive ping keeps it awake.
- **Discord bot hosting:** free bot panel (bot-hosting.net etc.), your PC, or a Render Background Worker - see `deploy/RENDER.md` Part 4.
- **Everything on one box:** `deploy/ORACLE_GUIDE.md` (free Oracle Cloud, website + bot together) or `deploy/DEPLOY.md`

## Config (`.env`)

| Var | Default | Meaning |
|---|---|---|
| `DISCORD_TOKEN` | — | bot token (bot version only) |
| `OWNER_IDS` | — | comma-separated Discord IDs: bypass queue + cooldown |
| `ADMIN_KEY` | — | web admin panel key |
| `WEB_PORT` | `3000` | web port |
| `COOLDOWN_MS` | `15000` | per-user Discord cooldown |
| `MAX_INPUT_BYTES` | `8388608` | default input cap (8 MB) |
| `PYTHON_BIN` | auto | python path override (Luraph/Moonveil backends) |

## Performance & stability built in

- In-process engines (Prometheus, LuaObfuscator) run in **worker threads** — pathological inputs get hard-terminated, the host survives
- Heavy engines (Luraph, Moonveil) go through a serialized **job queue**; fast engines run up to CPU-count in parallel
- Every subprocess: hard timeout + kill + temp-workspace wipe (even on crash)
- Python children run with `PYTHONNOUSERSITE=1` — broken user site-packages can never poison the pipeline
- Linear-time detection (no regex backtracking on 4 MB one-liners)
- Web: SSE live progress with polling fallback, rate-safe size caps, admin panel with API keys (extra size limits) and job history
- **Obfuscator register budget**: Luau allows 200 locals per chunk and every call keeps live locals alive — the obfuscator measures the pressure and scales the protection down instead of producing a script that no longer compiles
- **Long scripts**: 4 KB → 352 KB verified end-to-end (identical stdout), program-length prefix is 4 bytes, the string pool is base64 (a numeric table would blow the register budget)

## Layout

```
core/            unified engine (detect, queue, adapters, worker isolation)
vendor/          bundled engines: luraph (node+python+luau), prometheus, luaobfuscator,
                 f77 (self-contained exe), moonveil (python+luau), moonsec (lua5.1 + decom)
bot/             version 1 — Discord
web/             version 2 — website (public frontend + admin)
samples/         test fixtures
data/            persisted admin keys + job metadata
```
