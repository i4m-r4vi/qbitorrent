'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PlusCircle, Upload } from 'lucide-react';
import { apiFetch } from '@/lib/api';

export default function AddTorrentPage() {
  const router = useRouter();
  const [magnetsText, setMagnetsText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [sequential, setSequential] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (file) {
        const form = new FormData();
        form.append('torrent', file);
        form.append('sequentialDownload', String(sequential));
        await apiFetch('/api/torrents', { method: 'POST', body: form });
      } else {
        const magnets = magnetsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
        if (magnets.length === 0) {
          throw new Error('Paste at least one magnet link or select a .torrent file.');
        }
        await apiFetch('/api/torrents', {
          method: 'POST',
          body: JSON.stringify({ magnets, sequentialDownload: sequential }),
        });
      }
      router.push('/torrents');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add torrent');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add Torrent</h1>
        <p className="text-sm text-zinc-400">
          Paste one or more magnet links (one per line) or upload a .torrent file.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-5"
      >
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Magnet Links
          </label>
          <textarea
            rows={4}
            value={magnetsText}
            onChange={(e) => setMagnetsText(e.target.value)}
            placeholder="magnet:?xt=urn:btih:..."
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Or Upload .torrent File
          </label>
          <label className="flex items-center gap-3 rounded-lg border border-dashed border-zinc-700 bg-zinc-950 p-4 cursor-pointer hover:border-emerald-500 transition-colors">
            <Upload className="w-5 h-5 text-zinc-400" />
            <span className="text-sm text-zinc-300">
              {file ? file.name : 'Choose a .torrent file (max 10 MB)'}
            </span>
            <input
              type="file"
              accept=".torrent,application/x-bittorrent"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />
          </label>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={sequential}
            onChange={(e) => setSequential(e.target.checked)}
            className="rounded border-zinc-700 bg-zinc-950"
          />
          Sequential download (recommended for video streaming)
        </label>

        {error && (
          <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-medium px-5 py-2.5 text-sm transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          {submitting ? 'Adding...' : 'Add Torrent'}
        </button>
      </form>
    </div>
  );
}

