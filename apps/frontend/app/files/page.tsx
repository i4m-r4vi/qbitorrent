'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Folder,
  File as FileIcon,
  Download,
  Play,
  Trash2,
  ArrowLeft,
  Copy,
} from 'lucide-react';
import { API_URL, apiFetch, formatBytes } from '@/lib/api';
import { useToast } from '@/components/providers';

interface FileItem {
  id: string;
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  modifiedAt: string | null;
  downloadToken?: string | null;
}

const VIDEO_EXTS = ['.mp4', '.webm', '.mkv', '.mov', '.avi'];

function isVideo(name: string): boolean {
  const lower = name.toLowerCase();
  return VIDEO_EXTS.some((ext) => lower.endsWith(ext));
}

export default function FilesPage() {
  const [currentPath, setCurrentPath] = useState('');
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['files', currentPath],
    queryFn: () =>
      apiFetch<{ path: string; items: FileItem[] }>(
        `/api/files?path=${encodeURIComponent(currentPath)}`
      ),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/files/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files', currentPath] });
      showToast('File deleted');
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    },
  });

  const items = data?.items ?? [];

  function goUp() {
    if (!currentPath) return;
    const parts = currentPath.split('/');
    parts.pop();
    setCurrentPath(parts.join('/'));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">File Manager</h1>
          <p className="text-sm text-zinc-400">
            /{currentPath || ''}
          </p>
        </div>

        {currentPath && (
          <button
            onClick={goUp}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium hover:bg-zinc-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Up
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="text-sm text-zinc-400">Loading files...</div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
          This folder is empty.
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 divide-y divide-zinc-800">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between px-4 py-3 hover:bg-zinc-800/40 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                {item.isDirectory ? (
                  <Folder className="w-5 h-5 text-amber-400 shrink-0" />
                ) : (
                  <FileIcon className="w-5 h-5 text-zinc-400 shrink-0" />
                )}
                {item.isDirectory ? (
                  <button
                    onClick={() => setCurrentPath(item.path)}
                    className="text-sm font-medium hover:text-emerald-400 truncate text-left"
                  >
                    {item.name}
                  </button>
                ) : (
                  <span className="text-sm truncate">{item.name}</span>
                )}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {!item.isDirectory && (
                  <span className="text-xs text-zinc-400">
                    {formatBytes(item.size)}
                  </span>
                )}

                {!item.isDirectory && isVideo(item.name) && (
                  <Link
                    href={`/player?id=${encodeURIComponent(item.id)}&name=${encodeURIComponent(
                      item.name
                    )}`}
                    title="Stream video"
                    className="p-2 rounded-lg bg-zinc-800 hover:bg-emerald-500/20 hover:text-emerald-400 transition-colors"
                  >
                    <Play className="w-4 h-4" />
                  </Link>
                )}

                {!item.isDirectory && (
                  <>
                    <button
                      onClick={() => {
                        const url = `${API_URL}/api/files/${item.id}/download${
                          item.downloadToken ? `?token=${encodeURIComponent(item.downloadToken)}` : ''
                        }`;
                        navigator.clipboard.writeText(url);
                        showToast('Download link copied to clipboard');
                      }}
                      title="Copy download link (for FDM)"
                      className="p-2 rounded-lg bg-zinc-800 hover:bg-violet-500/20 hover:text-violet-400 transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <a
                      href={`${API_URL}/api/files/${item.id}/download`}
                      title="Download"
                      className="p-2 rounded-lg bg-zinc-800 hover:bg-sky-500/20 hover:text-sky-400 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </>
                )}

                <button
                  onClick={() => {
                    if (confirm(`Delete "${item.name}"?`)) {
                      deleteMutation.mutate(item.id);
                    }
                  }}
                  title="Delete"
                  className="p-2 rounded-lg bg-zinc-800 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

