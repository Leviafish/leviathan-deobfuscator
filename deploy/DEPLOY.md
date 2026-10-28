# Run 24/7 for free (without keeping your PC awake)

Your PC must stay awake to run the bot — so the trick is running it on a **free computer in the cloud** instead. Best free options, in order:

---

## Option 1 — Oracle Cloud "Always Free" VPS (recommended, genuinely free forever)

Oracle gives away real VMs forever (not a trial): up to **4 ARM cores + 24 GB RAM** — more than enough for heavy Luraph devirtualization.

1. Go to https://www.oracle.com/cloud/free/ → **Start for free**
2. It asks for a card **only to verify you're human** (no charge on the always-free tier)
3. Pick a region close to you (check "Always Free" eligibility) → create a compute instance:
   - Image: **Ubuntu 22.04**
   - Shape: **Ampere A1** (set 2-4 OCPU + 12-24 GB — all within the free tier)
   - Download the SSH key it offers you
4. Connect: `ssh ubuntu@<the-public-IP>` (Windows: use PowerShell `ssh` or Termius)
5. Upload the project folder (or `git clone` if you push it to a private repo):
   ```bash
   scp -r "D:\Main Scripts\Roblox exploit AI\deobfuscator-bot" ubuntu@<IP>:~/leviathan
   ```
6. One command installs everything + keeps it alive:
   ```bash
   cd ~/leviathan && bash deploy/setup-linux.sh
   ```
   (pm2 auto-restarts on crash **and on server reboot**)
7. Edit `.env` (`DISCORD_TOKEN`, `ADMIN_KEY`), then `pm2 restart all`

Done. Close your PC — the bot stays online 24/7.

**Gotchas:**
- Popular regions run "out of free capacity" → retry at odd hours or pick another home region
- Open the web port if you want the website public: Oracle console → Instance → Subnet → Security List → add ingress rule TCP 3000

---

## Option 2 — Google Cloud e2-micro (also free forever, weaker)

https://cloud.google.com/free → always-free `e2-micro` (1 vCPU, 1 GB RAM, US regions). Same steps as above with `gcloud` or the web console. Fine for the Discord bot + light engines; big Luraph jobs will be slow.

---

## Option 3 — Free Discord bot panels (easiest, weakest)

Pterodactyl-panel hosts with free plans (e.g. **bot-hosting.net** and similar): sign up → create a "Node.js" server → upload the project zip → set startup file `bot/index.js`. No Linux skills needed.

Notes:
- RAM is small (512 MB–1 GB): fine for Discord + fast engines; heavy Luraph jobs may OOM
- These engines work on their Linux machines: luraph, prometheus, luaobfuscator, moonsec, moonveil, generic. `f77` is Windows-only and skips itself cleanly
- Some free panels ask you to press "renew" every few days

---

## What does NOT work free

- Vercel / Netlify / GitHub Pages — static/serverless only, can't run a persistent bot or Python children
- Render / Railway free tiers — the bot would sleep or it's a paid trial now

---

## Cheat sheet (once on the VPS)

```bash
pm2 status            # is it running?
pm2 logs leviathan-bot     # live bot logs
pm2 restart all       # after editing .env
pm2 stop leviathan-web     # stop just the website
```

Engine note on Linux: bundled Linux `luau`/`luau-ast`/`lua5.1` binaries ship in `vendor/` — `deploy/setup-linux.sh` makes them executable. Everything works except the Windows-only `f77` engine, which reports "requires Windows" instead of crashing.
