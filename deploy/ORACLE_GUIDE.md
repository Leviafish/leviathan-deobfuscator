# 🌩️ Oracle Cloud — complete beginner walkthrough (free 24/7 bot hosting)

Goal: your Leviathan bot running 24/7 on Oracle's free computer, PC closed.

---

## PART 1 — Create the account (10 min)

1. Open **https://www.oracle.com/cloud/free/**
2. Click **"Start for free"**
3. Fill the form:
   - **Country**: pick your real country (decides your "home region" — cannot change later!)
   - **Email**: use a real one, you'll verify it
   - **Card**: they ask for a credit/debit card ONLY to prove you're human. The Always-Free resources are never charged. Use a card that supports online verification (some virtual cards fail).
4. Verify email → verify phone → wait ~15 min for the account to activate

> 💡 Free-forever includes: **4 ARM cores + 24 GB RAM total** (Ampere A1, split however you like) + 2 tiny AMD VMs + 200 GB disk. That's stronger than most paid bot hosts.

---

## PART 2 — Create the VM (5 min)

1. Log in → **cloud.oracle.com**
2. If it asks "Select a region" — leave your home region
3. Top-left ☰ menu → **Compute** → **Instances** → blue **Create Instance** button
4. Fill it exactly like this:
   - **Name**: `leviathan-bot`
   - **Image**: click "Edit" → **Canonical Ubuntu 22.04** (keep "Always Free eligible" badge visible)
   - **Shape**: click "Edit" → **Ampere** tab → **VM.Standard.A1.Flex** → set **2 OCPU** + **12 GB memory** (still free)
   - **SSH keys**: pick **"Generate a key pair"** → click **"Save Private Key"** (downloads a `.key` file — DO NOT LOSE IT, this is your password)
   - Networking: leave defaults (public IP assigned)
   - Boot volume: 50 GB is fine (200 GB free total)
5. Click **Create** → wait ~2 min until the instance state turns **RUNNING**
6. Copy the **Public IP address** shown on the instance page (looks like `132.145.63.10`)

> ⚠️ "Out of capacity" error? Oracle's free ARM machines are popular. Try again at night, or lower to 1 OCPU, or use the AMD **VM.Standard.E2.1.Micro** shape (always free too, weaker).

---

## PART 3 — Connect from Windows (2 min)

Windows 10/11 has SSH built in. Open **PowerShell**:

```powershell
# the .key file you downloaded — fix its location, e.g. Downloads
$key = "$env:USERPROFILE\Downloads\ssh-key-2026-10-18.key"
icacls $key /inheritance:r /grant:r "$env:USERNAME:R"
ssh -i $key ubuntu@132.145.63.10
# first time: type "yes"
```

You're now typing commands on YOUR cloud computer. 🎉

---

## PART 4 — Upload the bot + run it (5 min)

From **PowerShell on your PC** (not inside the SSH session):

```powershell
scp -i $key -r "D:\Main Scripts\Roblox exploit AI\deobfuscator-bot" ubuntu@132.145.63.10:~/leviathan
```

(2-3 min — the vendor binaries are big.)

Then back **inside the SSH session**:

```bash
cd ~/leviathan
bash deploy/setup-linux.sh
```

That script installs Node 20 + Python3 + pm2, runs `npm install`, makes the bundled Linux binaries executable, and starts **bot + web with auto-restart**.

Edit your secrets on the server:

```bash
nano .env
# paste your DISCORD_TOKEN, set ADMIN_KEY, put your Discord ID in OWNER_IDS
# save: Ctrl+O, Enter, exit: Ctrl+X
pm2 restart all
```

Discord: bot should show **Online** within ~10 seconds. `/help` to test.

---

## PART 5 — Make the website public (optional, 3 min)

Oracle blocks ports by default. To open the web studio:

1. Oracle website → your instance page → click the **Subnet** link → **Security List** → **Add Ingress Rules**
2. Add rule:
   - Source CIDR: `0.0.0.0/0`
   - IP Protocol: **TCP**
   - Destination Port Range: **3000**
3. Save. Your website is now: `http://132.145.63.10:3000`

> 🔒 Anyone can use your deobfuscator then. Keep ADMIN_KEY secret; consider a different port or keep it closed and use SSH tunneling instead: `ssh -i $key -L 3000:localhost:3000 ubuntu@IP` → then localhost:3000 on your PC.

---

## PART 6 — Daily commands cheat sheet

All inside the SSH session:

```bash
pm2 status          # what's running (online = good)
pm2 logs leviathan-bot   # live bot logs (Ctrl+C to exit log view)
pm2 restart all     # after editing .env or uploading new code
pm2 stop all        # stop everything
pm2 startup         # already done by setup — makes it survive reboots
htop                # CPU/RAM usage (q to exit)
df -h               # disk space
```

**Update the bot later:** upload changed files with `scp` again, then `pm2 restart all`.

**Backups before touching engines (on your PC):**
```
node backup.js create
node backup.js list
node backup.js restore <name>
```

---

## PART 7 — Common problems

| Problem | Fix |
|---|---|
| `Permission denied (publickey)` | wrong `-i` key path, or key permissions — rerun the `icacls` line |
| `ssh: connect timed out` | instance stopped, wrong IP, or your network blocks port 22 (try phone hotspot) |
| Out of capacity | retry later / smaller shape / AMD micro |
| Bot online then offline | `pm2 logs leviathan-bot` — usually invalid token or the .env wasn't edited |
| Discord commands don't appear | wait 1 min, restart Discord (Ctrl+R) — commands sync globally |
| Website unreachable | security list rule missing (Part 5) or firewall: `sudo ufw allow 3000` (if ufw is active) |
| Luraph jobs slow | that's normal on 1 OCPU — bump the instance to 4 OCPU, still free |

---

## What all this costs

**$0.00 / month forever** — as long as you stay on "Always Free" shapes (A1.Flex ARM + E2.1.Micro AMD) and 200 GB storage. Oracle may email you about "upgrade notifications" — ignore unless you add paid services.
