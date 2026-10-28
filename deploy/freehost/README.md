# Free-Forever Hosting Kit (no Oracle, no credit card)

Signup asks for almost nothing — this is the anti-Oracle kit.

## Winner: HeavenCloud — 512 MB RAM free, 24/7, no card

| Spec | Value |
|---|---|
| RAM | 512 MB (plenty for discord.js + core) |
| Disk | 712 MB NVMe |
| Sleep | none — 24/7 (renew with 1 click every 7 days) |
| Card | NOT required |
| Signup | Discord account + their Discord server commands |
| Panel | Pterodactyl (control.heavencloud.in) |
| Regions | Miami / Houston / Falkenstein |

### Steps

1. Join their Discord (`discord.gg/getvps` per their docs) and run `!user new`, then `!server create` — or register straight at `control.heavencloud.in`.
2. Pick the **free Discord bot** server (Node.js egg).
3. Build the upload zip on your PC:
   ```
   node deploy\freehost\pack.js
   ```
   → `deploy/freehost/leviathan-deploy.zip` (bot + core + package.json, no secrets inside).
4. Upload the zip in the Pterodactyl panel (Files → Upload), then unzip it into the server root.
5. In the panel console run:
   ```
   npm install --omit=dev
   ```
6. Add environment variables (panel → Startup/Variables or a `.env` file uploaded to the root):
   - `DISCORD_TOKEN` = your bot token
   - `OWNER_IDS` = your Discord user id
   - optional: `NVIDIA_API_KEY` (AI commands), `COOLDOWN_MS`, `JOB_TIMEOUT_MS`
7. Set the startup file to `bot/index.js` (Node.js eggs have a "Bot js file" variable) and start.
8. Every 7 days press **Renew** in the panel — that's the whole maintenance routine.

## Plan B — if HeavenCloud says no free slots

The `!server create` error almost always means the free pool is full. Free slots recycle — retry later or watch their Discord for slot drops. Meanwhile, the same `leviathan-deploy.zip` works on these (all no-card, minimal signup):

### B1. Daki — 512 MB RAM free, no card
- `daki.cc` → Free bot hosting → deploy (dashboard is simple, no Pterodactyl knowledge needed)
- Catch: extend runtime through their ads/boost system (free-forever trade)
- Same zip: upload, `npm install --omit=dev`, start `bot/index.js`

### B2. HidenCloud — up to 3 GB RAM free, weekly renew
- `hidencloud.com/service/free-discord-hosting` → order the free Discord bot plan
- Weekly renewal from the dashboard (one click), 2 vCPU / 15 GB disk
- Same zip: upload, `npm install --omit=dev`, start `bot/index.js`

### B3. Wispbyte / fps.ms — free, no card
- `wispbyte.com/free-discord-bot-hosting` · `fps.ms/free-discord-bot-hosting`
- Same zip, same three steps (upload → npm install → start `bot/index.js`)

### B4. Discloud — 100 MB RAM free, Discord-account signup only

Ultra-minimal signup (just your Discord account), but 100 MB RAM is tight — the bot runs, heavy deobf jobs may OOM. Prefer the options above when available.

1. `discloud.config` is already included in the zip (`pack.js` puts it at the zip root).
2. Build: `node deploy\freehost\pack.js`
3. Upload at `discloud.com` (dashboard → Apps → Upload) or through the Discloud Discord bot.
4. Dependencies install from `package.json` automatically.
5. Set env vars in the Discloud panel (Variables): `DISCORD_TOKEN`, `OWNER_IDS`, etc.

## Important notes

- **luau.exe is Windows-only.** `vendor/luraph/bin/luau.exe` is not packed. On Linux hosts the Phosphor engine and the Luau syntax checker gracefully fall back:
  - phosphor engine → skipped in the cascade, all other engines work
  - `/correct` → uses the built-in heuristic checker (still finds/fixes unbalanced blocks, brackets, strings, smart quotes)
  - Everything else works 100% on Linux.
- **Never** put `DISCORD_TOKEN` inside the zip or in git — paste it into the host's env/variables UI only.
- No keep-alive needed on either host (no sleep mode). The built-in Render keepalive only activates if `RENDER_EXTERNAL_URL`/`KEEP_ALIVE_URL` is set — leave them unset here.
- The status server only starts if `PORT` is set — leave it unset on bot-only hosts.

## Rebuild the zip after changes

```
node deploy\freehost\pack.js
```

Add `--with-node-modules` if the host has no npm access (bigger zip, zero console steps).
