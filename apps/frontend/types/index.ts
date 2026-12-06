export interface User {
  id: string;
  username: string;
}

export interface Torrent {
  hash: string;
  name: string;
  size: number;
  progress: number;
  dlspeed: number;
  upspeed: number;
  num_seeds: number;
  num_leechs: number;
  ratio: number;
  eta: number;
  state: string;
  added_on: number;
  downloaded: number;
  uploaded: number;
}

export interface SystemStats {
  cpu: {
    cores: number;
    load1m: number;
    load5m: number;
    load15m: number;
  };
  memory: {
    totalBytes: number;
    usedBytes: number;
    freeBytes: number;
    usagePercent: number;
  };
  uptimeSeconds: number;
  transfer: {
    dl_info_speed: number;
    dl_info_data: number;
    up_info_speed: number;
    up_info_data: number;
    dht_nodes: number;
    connection_status: string;
  } | null;
}

export interface StorageStats {
  path: string;
  totalBytes: number;
  usedBytes: number;
  availableBytes: number;
  reservedBytes: number;
  usagePercent: number;
}

export interface AppSettings {
  id: number;
  maxActiveDownloads: number;
  maxActiveSeeds: number;
  maxGlobalConnections: number;
  defaultDownloadLimitKb: number;
  defaultUploadLimitKb: number;
  defaultRatioLimit: number;
  defaultSeedingTimeMins: number;
  reservedDiskMb: number;
}

