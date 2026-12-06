#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# Phase 2: qBittorrent-nox Installation & Low-Resource Configuration (Ubuntu 24.04)
# Run as root or with sudo: sudo bash setup-qbittorrent.sh
# =============================================================================

if [[ $EUID -ne 0 ]]; then
  echo "Error: Please run this script with sudo or as root."
  exit 1
fi

echo "[1/5] Installing qbittorrent-nox..."
apt-get update -y
apt-get install -y qbittorrent-nox

echo "[2/5] Creating dedicated qbittorrent system user..."
if ! id -u qbittorrent >/dev/null 2>&1; then
  useradd --system --home-dir /var/lib/qbittorrent --create-home --shell /usr/sbin/nologin qbittorrent
fi

echo "[3/5] Creating download and temp directories..."
mkdir -p /var/lib/torrent-cloud/downloads
mkdir -p /var/lib/torrent-cloud/tmp
mkdir -p /var/lib/qbittorrent/.config/qBittorrent

chown -R qbittorrent:qbittorrent /var/lib/qbittorrent
chown -R qbittorrent:qbittorrent /var/lib/torrent-cloud
chmod 750 /var/lib/torrent-cloud/downloads
chmod 750 /var/lib/torrent-cloud/tmp

echo "[4/5] Writing localhost-only, low-resource qBittorrent.conf..."
CONF_FILE="/var/lib/qbittorrent/.config/qBittorrent/qBittorrent.conf"

cat > "$CONF_FILE" <<'EOF'
[LegalNotice]
Accepted=true

[Preferences]
Connection\GlobalDLLimit=0
Connection\GlobalUPLimit=2048
Connection\MaxConnecs=30
Connection\MaxConnecsPerTorrent=15
Connection\MaxUploads=10
Connection\MaxUploadsPerTorrent=4
Downloads\SavePath=/var/lib/torrent-cloud/downloads/
Downloads\TempPath=/var/lib/torrent-cloud/tmp/
Downloads\TempPathEnabled=true
Queueing\MaxActiveDownloads=1
Queueing\MaxActiveTorrents=4
Queueing\MaxActiveUploads=3
Queueing\QueueingEnabled=true
WebUI\Address=127.0.0.1
WebUI\Port=8080
WebUI\LocalHostAuth=true
WebUI\AuthSubnetWhitelistEnabled=false
WebUI\CSRFProtection=false
WebUI\HostHeaderValidation=false
WebUI\Username=admin
EOF

chown qbittorrent:qbittorrent "$CONF_FILE"
chmod 600 "$CONF_FILE"

echo "[5/5] Installing and starting systemd service..."
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cp "$SCRIPT_DIR/../systemd/qbittorrent-nox.service" /etc/systemd/system/qbittorrent-nox.service
systemctl daemon-reload
systemctl enable qbittorrent-nox
systemctl restart qbittorrent-nox

echo "qBittorrent-nox setup complete. Checking status..."
systemctl --no-pager status qbittorrent-nox

