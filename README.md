# Leviathan — Deobfuscator + Obfuscator (ONE bot)

One Discord bot + one web studio + CLI, all JS (`core/`), Lua/Luau in/out:
`/deobfuscate` un-does protections · `/obfuscate` protects clean code. No second obfuscator bot, no Python server — single `.env`, single `DISCORD_TOKEN`.

**Two versions, both already synced:**

| Version | Path | What |
|---|---|---|
| **1 — Discord bot (the single bot)** | `bot/index.js` (or `start-bot.bat`) | Slash commands + auto file processing — **both directions**: `/deobfuscate` *and* `/obfuscate` |
| **2 — Web studio** | `web/server.js` (or `start-web.bat`) | Animated pro frontend + API (deobf jobs + `POST /api/obfuscate`) + admin panel |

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

## Commands (Discord)

**Deobfuscation**
- `/deobfuscate` `file:` or `url:` — auto-detect + run · `name:` custom output name · `fast:` trace-only (outputs are always **files**, never laggy code blocks)
- `/detect` `file:`/`url:` — which obfuscator is this? (signature report + confidence)
- `/getsource` `url:` `then_deobfuscate:` — fetch source from a link: raw.github / pastebin / gist / hastebin auto-unwrap, HTML Lua extraction, embedded loadstring follow. Third-party protection pages that embed the source get copied whole.
- `/engines` · `/status` · `/help`
- Sending any `.lua/.luau/.txt` attachment in chat triggers auto mode (deobfuscate)

**Obfuscation (same bot — protect clean code)**
- `/obfuscate` `file:` or `url:` — Leviathan (JS) protects a clean script · `preset:` fast/balanced/strong/extreme/maximum · `seed:` reproducible builds · `name:` custom output · returns `.obfuscated.lua`
- `strong`+ = **program VM**: the whole program is encrypted into one blob and executed through `loadstring` — a static analyser sees nothing, and even our own deobfuscator cannot rebuild a working script (`--acceptance`: 48/48 neutralised)
- Plus: pooled string VM, secret blending (strip the secret and the script breaks), runtime pool checksum, anti-hook/anti-debug
- Output carries no fingerprint comments — only the brand line
- Verified by the correctness harness (240/240: syntax + Luau-run + stdout-identical)
- Round-trip: `/obfuscate` → `/detect` (self-check reads `leviathan`) → `/deobfuscate engine: leviathan` (transform tier) → `/duel` to race engines

**Moderation (approval-based)**
- `/modsetup` — admin channel + mod role. Automod flags rude words → bot posts **Mute / Kick / Dismiss** buttons in the admin channel — **it never punishes until an admin confirms** (falls back to DMing the server owner)
- `/ban /kick /mute /unmute /unban /warn /warnings /clearwarnings /clear /slowmode /lock /unlock`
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
