# Deployment, Security & Resource Optimization Guide

## 1. Production Deployment (`torrent.ravishankarsportfolio.xyz`)
1. Copy the built repository to `/opt/torrent-cloud` on your Ubuntu 24.04 server (build Next.js locally with `npm run build` before uploading to avoid exhausting 1 GB RAM).
2. Configure `.env` in `/opt/torrent-cloud/.env` with `NODE_ENV=production`, `COOKIE_SECURE=true`, strong `JWT_SECRET`, and `FRONTEND_URL=https://torrent.ravishankarsportfolio.xyz`.
3. Run `sudo bash infrastructure/scripts/setup-qbittorrent.sh`.
4. Run `sudo bash infrastructure/scripts/deploy-ubuntu.sh`.

## 2. Security Checklist
- **No public ports**: `qBittorrent-nox` (`127.0.0.1:8080`), Express (`127.0.0.1:4000`), and Next.js (`127.0.0.1:3000`) are all bound to localhost. Only Nginx (`80`/`443`) and SSH (`22`) are open in UFW.
- **Auth**: Single-user `bcryptjs` password hash in SQLite, HTTP-only `SameSite=Lax` JWT cookie, login rate limiting (10 req / 15 min), and API rate limiting (120 req / min).
- **Path Traversal**: All `/api/files/*` endpoints resolve paths against `DOWNLOAD_DIR` and reject any path escaping it.
- **SSRF / Upload**: Magnet links are validated (`magnet:?xt=urn:btih:...`), `.torrent` uploads are capped at 10 MB, and disk space is checked against `RESERVED_DISK_MB` (1024 MB).

## 3. Resource Optimization (1 GB RAM / 10 GB Disk)
- `qbittorrent-nox` capped at `MemoryMax=350M`, `MaxActiveDownloads=1`, `MaxActiveUploads=3`, `MaxConnecs=30`.
- `torrent-cloud-backend` and `torrent-cloud-frontend` each capped at `MemoryMax=250M`.
- 1 GB swap file configured as a safety net.
- Socket.IO polls qBittorrent only when at least 1 authenticated client is connected.
- Video streaming uses `fs.createReadStream({ start, end })` with HTTP `206 Partial Content` (zero full-file buffering).

