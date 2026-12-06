# Torrent Cloud

A lightweight, self-hosted, Seedr-inspired cloud torrent management application built for low-resource Ubuntu 24.04 servers (1 GB RAM, 10 GB storage).

## Architecture

```
Next.js Frontend (App Router, Tailwind, shadcn/ui, TanStack Query, Socket.IO Client)
       │
       │ HTTPS / REST API / Socket.IO (via Nginx reverse proxy)
       ▼
Node.js + Express + TypeScript Backend (Auth, Rate Limiting, Streaming, Socket.IO)
       │
       │ Localhost-only HTTP (127.0.0.1:8080)
       ▼
qBittorrent-nox (Torrent Engine)
       │
       ▼
Ubuntu File Storage (/var/lib/torrent-cloud/downloads)
```

## Monorepo Structure

- `apps/backend` — Express + TypeScript REST API, Socket.IO server, Prisma (SQLite), qBittorrent Web API client
- `apps/frontend` — Next.js App Router dashboard, file manager, and HTML5 video player
- `infrastructure/` — Nginx configs, systemd unit files, and Ubuntu setup scripts
- `docs/` — Architecture and deployment documentation

## Development Phases

- [x] Phase 1: Project setup and architecture
- [ ] Phase 2: qBittorrent installation and configuration
- [ ] Phase 3: Node.js backend and qBittorrent API integration
- [ ] Phase 4: Authentication and database
- [ ] Phase 5: Torrent management APIs
- [ ] Phase 6: Next.js frontend dashboard
- [ ] Phase 7: Socket.IO real-time progress
- [ ] Phase 8: File manager and video streaming
- [ ] Phase 9: Nginx, SSL and production deployment
- [ ] Phase 10: Security testing, resource optimization and documentation

