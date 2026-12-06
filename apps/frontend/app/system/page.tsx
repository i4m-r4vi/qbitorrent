'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch, formatBytes } from '@/lib/api';
import type { StorageStats, SystemStats } from '@/types';

export default function SystemPage() {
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">System Monitoring</h1>
        <p className="text-sm text-zinc-400">
          Server CPU, memory, and disk health for your Ubuntu VPS.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2">
          <h2 className="font-medium text-sm text-zinc-300">Memory (RAM)</h2>
          <p className="text-2xl font-semibold">
            {stats ? `${stats.memory.usagePercent}%` : '—'}
          </p>
          <p className="text-xs text-zinc-400">
            {stats
              ? `${formatBytes(stats.memory.usedBytes)} used of ${formatBytes(
                  stats.memory.totalBytes
                )}`
              : 'Loading...'}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2">
          <h2 className="font-medium text-sm text-zinc-300">Disk Storage</h2>
          <p className="text-2xl font-semibold">
            {storage ? `${storage.usagePercent}%` : '—'}
          </p>
          <p className="text-xs text-zinc-400">
            {storage
              ? `${formatBytes(storage.availableBytes)} available (${formatBytes(
                  storage.reservedBytes
                )} reserved)`
              : 'Loading...'}
          </p>
        </div>
      </div>
    </div>
  );
}

