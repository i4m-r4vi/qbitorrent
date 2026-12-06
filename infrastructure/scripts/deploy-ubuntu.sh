#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# Phase 9: Ubuntu 24.04 Production Setup (UFW, 1GB Swap, Nginx, Certbot, systemd)
# Run as root: sudo bash infrastructure/scripts/deploy-ubuntu.sh
# =============================================================================

DOMAIN="torrent.ravishankarsportfolio.xyz"

if [[ $EUID -ne 0 ]]; then
  echo "Error: Run as root (sudo)."
  exit 1
fi

echo "[1/5] Configuring 1 GB swap file (safety net for 1 GB RAM VPS)..."
if ! swapon --show | grep -q '/swapfile'; then
  fallocate -l 1G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "[2/5] Configuring UFW firewall (only 22, 80, 443 allowed)..."
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "[3/5] Installing Nginx and Certbot..."
apt-get update -y
apt-get install -y nginx certbot python3-certbot-nginx

echo "[4/5] Obtaining Let's Encrypt SSL certificate for $DOMAIN..."
certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email || true

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cp "$SCRIPT_DIR/../nginx/$DOMAIN.conf" "/etc/nginx/sites-available/$DOMAIN.conf"
ln -sf "/etc/nginx/sites-available/$DOMAIN.conf" "/etc/nginx/sites-enabled/$DOMAIN.conf"
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

echo "[5/5] Installing systemd services for backend and frontend..."
cp "$SCRIPT_DIR/../systemd/torrent-cloud-backend.service" /etc/systemd/system/
cp "$SCRIPT_DIR/../systemd/torrent-cloud-frontend.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable torrent-cloud-backend torrent-cloud-frontend
systemctl restart torrent-cloud-backend torrent-cloud-frontend

echo "Deployment complete! Visit https://$DOMAIN"

