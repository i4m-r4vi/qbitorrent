'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  Cpu,
  HardDrive,
  MemoryStick,
  Download,
  UploadCloud,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch, formatBytes, formatSpeed } from '@/lib/api';
import { useTorrentSocket } from '@/hooks/use-torrent-socket';
import type { StorageStats, SystemStats, Torrent } from '@/types';

export default function DashboardPage() {
  useTorrentSocket();
  const { data: torrentsData } = useQuery({
    queryKey: ['torrents'],
    queryFn: () => apiFetch<{ torrents: Torrent[] }>('/api/torrents'),
    refetchInterval: 5000,
  });

  const { data: stats } = useQuery({
    queryKey: ['system-stats'],
    queryFn: () => apiFetch<SystemStats>('/api/system/stats'),
    refetchInterval: 5000,
  });

  const { data: storage } = useQuery({
    queryKey: ['system-storage'],
    queryFn: () => apiFetch<StorageStats>('/api/system/storage'),
    refetchInterval: 10000,
  });

  const torrents = torrentsData?.torrents ?? [];
  const downloading = torrents.filter((t) =>
    ['downloading', 'metaDL', 'stalledDL'].includes(t.state)
  ).length;
  const seeding = torrents.filter((t) =>
    ['uploading', 'stalledUP', 'forcedUP'].includes(t.state)
  ).length;
  const completed = torrents.filter((t) => t.progress >= 1).length;

  const cards = [
    {
      label: 'Total Torrents',
      value: String(torrents.length),
      icon: Download,
      color: 'text-zinc-200',
    },
    {
      label: 'Active Downloads',
      value: String(downloading),
      icon: ArrowDown,
      color: 'text-sky-400',
    },
    {
      label: 'Active Seeding',
      value: String(seeding),
      icon: UploadCloud,
      color: 'text-emerald-400',
    },
    {
      label: 'Completed',
      value: String(completed),
      icon: CheckCircle2,
      color: 'text-violet-400',
    },
    {
      label: 'Download Speed',
      value: formatSpeed(stats?.transfer?.dl_info_speed ?? 0),
      icon: ArrowDown,
      color: 'text-sky-400',
    },
    {
      label: 'Upload Speed',
      value: formatSpeed(stats?.transfer?.up_info_speed ?? 0),
      icon: ArrowUp,
      color: 'text-emerald-400',
    },
    {
      label: 'Available Disk',
      value: storage ? formatBytes(storage.availableBytes) : '—',
      icon: HardDrive,
      color: 'text-amber-400',
    },
    {
      label: 'RAM Usage',
      value: stats ? `${stats.memory.usagePercent}%` : '—',
      icon: MemoryStick,
      color: 'text-rose-400',
    },
    {
      label: 'CPU Load (1m)',
      value: stats ? `${stats.cpu.load1m.toFixed(2)} (${stats.cpu.cores}c)` : '—',
      icon: Cpu,
      color: 'text-indigo-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-zinc-400">
          Real-time overview of your cloud torrent engine and server resources.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-zinc-400">{card.label}</p>
                <p className="text-2xl font-semibold mt-1">{card.value}</p>
              </div>
              <Icon className={`w-6 h-6 ${card.color}`} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
