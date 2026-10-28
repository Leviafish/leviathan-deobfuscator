#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."

echo "==> installing node 20 (if missing)"
if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

echo "==> installing python3 + pm2"
sudo apt-get update -y
sudo apt-get install -y python3 python3-venv
sudo npm i -g pm2

echo "==> project dependencies"
npm install --no-audit --no-fund

echo "==> making bundled linux binaries executable"
chmod +x vendor/luraph/bin/luau vendor/luraph/bin/luau-ast 2>/dev/null || true
chmod +x vendor/moonsec/bin/lua5.1 2>/dev/null || true

echo "==> .env check"
if [ ! -f .env ]; then
  cp .env.example .env
  echo "    created .env — edit it (DISCORD_TOKEN, ADMIN_KEY), then re-run this script"
fi

echo "==> starting with pm2 (bot + web)"
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup | tail -1 || true

echo ""
echo "done. useful commands:"
echo "  pm2 status        - what is running"
echo "  pm2 logs omni-bot - bot logs"
echo "  pm2 restart all   - after editing .env"
echo ""
echo "note: f77 engine is windows-only and will skip cleanly on linux;"
echo "      every other engine works with the bundled linux binaries."
