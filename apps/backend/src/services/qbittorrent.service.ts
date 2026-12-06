import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export interface QBTorrent {
  hash: string;
  name: string;
  size: number;
  progress: number;
  dlspeed: number;
  upspeed: number;
  priority: number;
  num_seeds: number;
  num_leechs: number;
  ratio: number;
  eta: number;
  state: string;
  added_on: number;
  completion_on: number;
  save_path: string;
  content_path: string;
  dl_limit: number;
  up_limit: number;
  ratio_limit: number;
  seeding_time_limit: number;
  downloaded: number;
  uploaded: number;
}

export interface QBTorrentFile {
  index: number;
  name: string;
  size: number;
  progress: number;
  priority: number;
  is_seed: boolean;
}

export interface QBTransferInfo {
  dl_info_speed: number;
  dl_info_data: number;
  up_info_speed: number;
  up_info_data: number;
  dl_rate_limit: number;
  up_rate_limit: number;
  dht_nodes: number;
  connection_status: string;
}

export interface AddTorrentOptions {
  savepath?: string;
  paused?: boolean;
  dlLimit?: number;
  upLimit?: number;
  sequentialDownload?: boolean;
}

class QBittorrentService {
  private sidCookie: string | null = null;
  private loginPromise: Promise<void> | null = null;

  private async login(): Promise<void> {
    if (this.loginPromise) {
      return this.loginPromise;
    }

    this.loginPromise = (async () => {
      try {
        const body = new URLSearchParams({
          username: env.qbittorrentUsername,
          password: env.qbittorrentPassword,
        });

        const res = await fetch(`${env.qbittorrentUrl}/api/v2/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
        });

        if (!res.ok) {
          throw new AppError(502, `qBittorrent login failed with status ${res.status}`, 'QB_AUTH_FAILED');
        }

        const text = await res.text();
        if (text.trim() !== 'Ok.') {
          throw new AppError(502, 'qBittorrent rejected credentials', 'QB_INVALID_CREDENTIALS');
        }

        const setCookie = res.headers.get('set-cookie');
        const match = setCookie?.match(/SID=([^;]+)/);
        if (!match) {
          throw new AppError(502, 'qBittorrent did not return a SID cookie', 'QB_NO_COOKIE');
        }

        this.sidCookie = `SID=${match[1]}`;
      } finally {
        this.loginPromise = null;
      }
    })();

    return this.loginPromise;
  }

  private async request<T = string>(
    endpoint: string,
    init: RequestInit = {},
    retryOnAuth = true
  ): Promise<T> {
    if (!this.sidCookie) {
      await this.login();
    }

    const headers = new Headers(init.headers);
    if (this.sidCookie) {
      headers.set('Cookie', this.sidCookie);
    }

    let res: Response;
    try {
      res = await fetch(`${env.qbittorrentUrl}${endpoint}`, {
        ...init,
        headers,
      });
    } catch (err) {
      throw new AppError(503, 'qBittorrent service is unreachable', 'QB_UNREACHABLE');
    }

    if (res.status === 403 && retryOnAuth) {
      this.sidCookie = null;
      await this.login();
      return this.request<T>(endpoint, init, false);
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new AppError(
        res.status >= 500 ? 502 : res.status,
        `qBittorrent API error (${res.status}): ${errText || res.statusText}`,
        'QB_API_ERROR'
      );
    }

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return (await res.json()) as T;
    }

    return (await res.text()) as unknown as T;
  }

  async getVersion(): Promise<string> {
    return this.request<string>('/api/v2/app/version');
  }

  async getTransferInfo(): Promise<QBTransferInfo> {
    return this.request<QBTransferInfo>('/api/v2/transfer/info');
  }

  async getTorrents(filter?: string): Promise<QBTorrent[]> {
    const query = filter ? `?filter=${encodeURIComponent(filter)}` : '';
    return this.request<QBTorrent[]>(`/api/v2/torrents/info${query}`);
  }

  async getTorrent(hash: string): Promise<QBTorrent | null> {
    const list = await this.request<QBTorrent[]>(
      `/api/v2/torrents/info?hashes=${encodeURIComponent(hash)}`
    );
    return list[0] ?? null;
  }

  async getTorrentFiles(hash: string): Promise<QBTorrentFile[]> {
    return this.request<QBTorrentFile[]>(
      `/api/v2/torrents/files?hash=${encodeURIComponent(hash)}`
    );
  }

  async addMagnet(urls: string[], options: AddTorrentOptions = {}): Promise<void> {
    const form = new FormData();
    form.append('urls', urls.join('\n'));
    this.appendAddOptions(form, options);

    await this.request('/api/v2/torrents/add', {
      method: 'POST',
      body: form,
    });
  }

  async addTorrentFile(
    fileBuffer: Buffer,
    filename: string,
    options: AddTorrentOptions = {}
  ): Promise<void> {
    const form = new FormData();
    const blob = new Blob([new Uint8Array(fileBuffer)], { type: 'application/x-bittorrent' });
    form.append('torrents', blob, filename);
    this.appendAddOptions(form, options);

    await this.request('/api/v2/torrents/add', {
      method: 'POST',
      body: form,
    });
  }

  private appendAddOptions(form: FormData, options: AddTorrentOptions): void {
    form.append('savepath', options.savepath || env.downloadDir);
    if (options.paused !== undefined) form.append('paused', String(options.paused));
    if (options.dlLimit !== undefined) form.append('dlLimit', String(options.dlLimit));
    if (options.upLimit !== undefined) form.append('upLimit', String(options.upLimit));
    if (options.sequentialDownload !== undefined) {
      form.append('sequentialDownload', String(options.sequentialDownload));
    }
  }

  async pauseTorrents(hashes: string[]): Promise<void> {
    try {
      await this.postHashes('/api/v2/torrents/stop', hashes);
    } catch (err) {
      if (err instanceof AppError && err.statusCode === 404) {
        await this.postHashes('/api/v2/torrents/pause', hashes);
        return;
      }
      throw err;
    }
  }

  async resumeTorrents(hashes: string[]): Promise<void> {
    try {
      await this.postHashes('/api/v2/torrents/start', hashes);
    } catch (err) {
      if (err instanceof AppError && err.statusCode === 404) {
        await this.postHashes('/api/v2/torrents/resume', hashes);
        return;
      }
      throw err;
    }
  }

  async recheckTorrents(hashes: string[]): Promise<void> {
    await this.postHashes('/api/v2/torrents/recheck', hashes);
  }

  async deleteTorrents(hashes: string[], deleteFiles = false): Promise<void> {
    const body = new URLSearchParams({
      hashes: hashes.join('|'),
      deleteFiles: String(deleteFiles),
    });
    await this.request('/api/v2/torrents/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
  }

  async setDownloadLimit(hashes: string[], limitBytesPerSec: number): Promise<void> {
    const body = new URLSearchParams({
      hashes: hashes.join('|'),
      limit: String(limitBytesPerSec),
    });
    await this.request('/api/v2/torrents/setDownloadLimit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
  }

  async setUploadLimit(hashes: string[], limitBytesPerSec: number): Promise<void> {
    const body = new URLSearchParams({
      hashes: hashes.join('|'),
      limit: String(limitBytesPerSec),
    });
    await this.request('/api/v2/torrents/setUploadLimit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
  }

  async setShareLimits(
    hashes: string[],
    ratioLimit: number,
    seedingTimeLimitMinutes: number
  ): Promise<void> {
    const body = new URLSearchParams({
      hashes: hashes.join('|'),
      ratioLimit: String(ratioLimit),
      seedingTimeLimit: String(seedingTimeLimitMinutes),
      inactiveSeedingTimeLimit: '-1',
    });
    await this.request('/api/v2/torrents/setShareLimits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
  }

  async getPreferences(): Promise<Record<string, unknown>> {
    return this.request<Record<string, unknown>>('/api/v2/app/preferences');
  }

  async setPreferences(prefs: Record<string, unknown>): Promise<void> {
    const body = new URLSearchParams({ json: JSON.stringify(prefs) });
    await this.request('/api/v2/app/setPreferences', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
  }

  private async postHashes(endpoint: string, hashes: string[]): Promise<void> {
    const body = new URLSearchParams({ hashes: hashes.join('|') });
    await this.request(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
  }
}

export const qbittorrentService = new QBittorrentService();

