# ðŸŽ¨ Render.com â€” website hosting (website ONLY, no Discord bot)

The Render web service hosts **only the website + API + admin panel**.
The **Discord bot is NOT part of it** â€” see Part 4 for where to host the bot instead.

> Why: Render's free tier gives ~750 instance-hours per **month total**. One always-on service eats ~730h â€” two always-on services (website + bot) would blow through the cap mid-month and both go dark. So: website on Render, bot elsewhere.

---

## PART 1 â€” Push to GitHub (one time)

```powershell
cd "D:\Main Scripts\Roblox exploit AI\deobfuscator-bot"
git init
git add .
git commit -m "leviathan deobfuscator"
git branch -M main
git remote add origin https://github.com/YOURNAME/leviathan-deobf.git
git push -u origin main
```

`.gitignore` already excludes `.env`, `node_modules/`, `data/`, `backups/` â€” no secrets uploaded. Keep the repo **private**.

---

## PART 2 â€” Create the Render web service (3 min)

1. **https://dashboard.render.com** â†’ sign in **with GitHub**
2. **New + â†’ Web Service** â†’ pick your repo
3. Runtime auto-detects the **Dockerfile** (repo has it) â€” leave everything
4. Instance type: **Free**
5. Environment variables (only these):

   | ADMIN_KEY | any secret password for /admin |
   | DISCORD_TOKEN | your bot token |
   | OWNER_IDS | your Discord ID |  — runs the Discord bot inside this service | Value |
   |---|---|
   | `ADMIN_KEY` | any secret password for /admin |
   | `START_BOT` | `1` — runs the Discord bot inside this service |

6. **Create Web Service** â†’ build ~5-8 min â†’ status **Live**

Website: `https://leviathan-website.onrender.com` Â· Admin: `/admin`

---

## PART 3 â€” Keep it awake 24/7

Free services sleep after 15 min without traffic. Free fix:
**https://cron-job.org** â†’ create job â†’ URL `https://leviathan-website.onrender.com/api/stats` â†’ every 10 minutes. Done.

---

## PART 4 — The bot is ALREADY inside this service

With START_BOT=1 the Discord bot + website run together in the one free service: one deploy, the self-ping keeps BOTH alive 24/7, no second service needed.

If you ever outgrow it (512MB RAM, big Luraph jobs): a Render Background Worker (/mo, startup ot/index.js) or a free Pterodactyl panel for the bot.

## PART 5 â€” Updating

```
git add . && git commit -m "update" && git push
```
Render redeploys the website automatically. For Option A panels: re-upload the zip and restart.

## Problems

| Problem | Fix |
|---|---|
| Build fails | check Render Logs â€” usually a truncated upload; re-push |
| Site sleeps anyway | cron-job.org paused, or URL wrong (must be `/api/stats`) |
| Bot on panel offline | check panel console â€” usually invalid token or missing MESSAGE CONTENT intent |
