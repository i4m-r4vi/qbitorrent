'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pause, Play, RefreshCw, Trash2 } from 'lucide-react';
import { apiFetch, formatBytes, formatEta, formatSpeed } from '@/lib/api';
import { useTorrentSocket } from '@/hooks/use-torrent-socket';
import { useToast } from '@/components/providers';
import type { Torrent } from '@/types';

export default function TorrentsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  useTorrentSocket();

  const { data, isLoading } = useQuery({
    queryKey: ['torrents'],
    queryFn: () => apiFetch<{ torrents: Torrent[] }>('/api/torrents'),
    refetchInterval: 3000,
  });

  const actionMutation = useMutation({
    mutationFn: ({ url, method }: { url: string; method: string; label?: string }) =>
      apiFetch<{ message?: string }>(url, { method }),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['torrents'] });
      showToast(vars.label || res?.message || 'Action completed');
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    },
  });

  const torrents = data?.torrents ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Torrents</h1>
        <p className="text-sm text-zinc-400">
          Manage active downloads, seeding torrents, and limits.
        </p>
      </div>

      {isLoading ? (
        <div className="text-sm text-zinc-400">Loading torrents...</div>
      ) : torrents.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
          No torrents yet. Go to Add Torrent to paste a magnet link or upload a .torrent file.
        </div>
      ) : (
        <div className="space-y-3">
          {torrents.map((t) => {
            const pct = Math.round(t.progress * 100);
            const isPaused =
              t.state.toLowerCase().includes('paused') ||
              t.state.toLowerCase().includes('stopped');
            return (
              <div
                key={t.hash}
                className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-medium text-sm">{t.name}</h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {formatBytes(t.size)} • {t.state} • Ratio {t.ratio.toFixed(2)} • Seeds{' '}
                      {t.num_seeds} • Peers {t.num_leechs} • ETA {formatEta(t.eta)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isPaused ? (
                      <button
                        onClick={() =>
                          actionMutation.mutate({
                            url: `/api/torrents/${t.hash}/resume`,
                            method: 'POST',
                          })
                        }
                        title="Resume"
                        className="p-2 rounded-lg bg-zinc-800 hover:bg-emerald-500/20 hover:text-emerald-400 transition-colors"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() =>
                          actionMutation.mutate({
                            url: `/api/torrents/${t.hash}/pause`,
                            method: 'POST',
                          })
                        }
                        title="Pause"
                        className="p-2 rounded-lg bg-zinc-800 hover:bg-amber-500/20 hover:text-amber-400 transition-colors"
                      >
                        <Pause className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      onClick={() =>
                        actionMutation.mutate({
                          url: `/api/torrents/${t.hash}/recheck`,
                          method: 'POST',
                        })
                      }
                      title="Recheck"
                      className="p-2 rounded-lg bg-zinc-800 hover:bg-sky-500/20 hover:text-sky-400 transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        if (confirm(`Delete "${t.name}" and its downloaded files?`)) {
                          actionMutation.mutate({
                            url: `/api/torrents/${t.hash}?deleteFiles=true`,
                            method: 'DELETE',
                          });
                        }
                      }}
                      title="Delete torrent and files"
                      className="p-2 rounded-lg bg-zinc-800 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-zinc-400">
                    <span>{pct}%</span>
                    <span>
                      ↓ {formatSpeed(t.dlspeed)} • ↑ {formatSpeed(t.upspeed)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

