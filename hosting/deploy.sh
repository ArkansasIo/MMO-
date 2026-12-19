#!/usr/bin/env bash
set -euo pipefail
# Aether Online: Lorencia Solo Classic — Linode deploy (run as root after rebuild)
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y nginx certbot python3-certbot-nginx sqlite3 ufw curl rsync
mkdir -p /var/www/aether-online /var/lib/aether-online
# Database (fresh)
sqlite3 /var/lib/aether-online/aether.db "CREATE TABLE IF NOT EXISTS accounts(id INTEGER PRIMARY KEY, username TEXT UNIQUE, created_at TEXT DEFAULT CURRENT_TIMESTAMP); CREATE TABLE IF NOT EXISTS characters(id INTEGER PRIMARY KEY, account_id INTEGER, realm TEXT, world INTEGER, name TEXT, race TEXT, class TEXT, level INTEGER DEFAULT 1);"
chown -R www-data:www-data /var/www/aether-online /var/lib/aether-online
ufw allow OpenSSH; ufw allow 'Nginx Full'; ufw --force enable
systemctl enable --now nginx
echo "Base ready. Copy game files to /var/www/aether-online, then configure nginx site + TLS for aethervaleonline.duckdns.org"
