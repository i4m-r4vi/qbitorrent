# Phase 2: qBittorrent-nox Installation & Configuration

## Architecture
- `qbittorrent-nox` runs as a dedicated non-login system user (`qbittorrent`).
- Its Web UI is bound strictly to `127.0.0.1:8080` so only the local Node.js backend can reach it.
- Systemd enforces `MemoryMax=350M` and `ProtectSystem=strict` to keep memory usage safe on a 1 GB RAM VPS.
- Queueing is tuned to `MaxActiveDownloads=1`, `MaxActiveUploads=3`, and `MaxConnecs=30`.

## Installation on Ubuntu 24.04
```bash
sudo bash infrastructure/scripts/setup-qbittorrent.sh
```

## Important: Set a Strong WebUI Password
qBittorrent-nox 4.6+ generates a temporary password in `journalctl` on first start if none is set:
```bash
sudo journalctl -u qbittorrent-nox -n 30 --no-pager
```
Update the password via the API (or WebUI) and store it in `.env` as `QBITTORRENT_PASSWORD`.

## Testing Localhost-Only Access
1. Verify `qbittorrent-nox` is listening only on `127.0.0.1:8080`:
   ```bash
   ss -tulpn | grep 8080
   ```
2. Verify login via `curl`:
   ```bash
   curl -i -c /tmp/qb.cookies \
     --data-urlencode "username=admin" \
     --data-urlencode "password=YOUR_PASSWORD" \
     http://127.0.0.1:8080/api/v2/auth/login
   ```
3. Verify version endpoint:
   ```bash
   curl -b /tmp/qb.cookies http://127.0.0.1:8080/api/v2/app/version
   rm -f /tmp/qb.cookies
   ```

