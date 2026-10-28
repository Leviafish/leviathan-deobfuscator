#!/usr/bin/env bash
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "run as root: sudo bash deploy/oracle-setup.sh"
  exit 1
fi

APP_DIR=/opt/omni

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl git ufw rsync

if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
echo "node $(node -v)"

if ! swapon --show | grep -q /swapfile; then
  fallocate -l 4G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

mkdir -p "$APP_DIR"
rsync -a --exclude .env --exclude node_modules --exclude .git ./ "$APP_DIR/"
if [ -f .env ]; then
  cp .env "$APP_DIR/.env"
  chmod 600 "$APP_DIR/.env"
fi

cd "$APP_DIR"
npm install --omit=dev

ufw allow OpenSSH
ufw allow 3000/tcp
ufw --force enable

cp "$APP_DIR/deploy/omni-bot.service" /etc/systemd/system/omni-bot.service
systemctl daemon-reload
systemctl enable --now omni-bot
sleep 2
systemctl status omni-bot --no-pager || true
echo "logs    : journalctl -u omni-bot -f"
echo "status  : http://<server-ip>:3000/api/stats"
