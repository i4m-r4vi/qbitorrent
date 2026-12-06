'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { AppSettings } from '@/types';

export default function SettingsPage() {
  const { data } = useQuery({
    queryKey: ['settings'],
    queryFn: () => apiFetch<{ settings: AppSettings }>('/api/settings'),
  });

  const [form, setForm] = useState<Partial<AppSettings>>({});
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (data?.settings) {
      setForm(data.settings);
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: (payload: Partial<AppSettings>) =>
      apiFetch('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      setSavedMsg('Settings saved and synced to qBittorrent.');
      setTimeout(() => setSavedMsg(''), 3000);
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    mutation.mutate({
      maxActiveDownloads: Number(form.maxActiveDownloads),
      maxActiveSeeds: Number(form.maxActiveSeeds),
      maxGlobalConnections: Number(form.maxGlobalConnections),
      defaultDownloadLimitKb: Number(form.defaultDownloadLimitKb),
      defaultUploadLimitKb: Number(form.defaultUploadLimitKb),
      defaultRatioLimit: Number(form.defaultRatioLimit),
      defaultSeedingTimeMins: Number(form.defaultSeedingTimeMins),
      reservedDiskMb: Number(form.reservedDiskMb),
    });
  }

  const fields: Array<{ key: keyof AppSettings; label: string }> = [
    { key: 'maxActiveDownloads', label: 'Max Active Downloads' },
    { key: 'maxActiveSeeds', label: 'Max Simultaneous Seeds' },
    { key: 'maxGlobalConnections', label: 'Max Global Peer Connections' },
    { key: 'defaultDownloadLimitKb', label: 'Global Download Limit (KB/s, 0 = unlimited)' },
    { key: 'defaultUploadLimitKb', label: 'Global Upload Limit (KB/s, 0 = unlimited)' },
    { key: 'defaultRatioLimit', label: 'Default Seeding Ratio Limit' },
    { key: 'defaultSeedingTimeMins', label: 'Default Seeding Time Limit (minutes)' },
    { key: 'reservedDiskMb', label: 'Reserved Disk Space (MB)' },
  ];

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-zinc-400">
          Configure low-resource limits, automatic seeding policies, and disk protection.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                {f.label}
              </label>
              <input
                type="number"
                step={f.key === 'defaultRatioLimit' ? '0.1' : '1'}
                value={form[f.key] ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, [f.key]: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
          ))}
        </div>

        {savedMsg && <p className="text-xs text-emerald-400">{savedMsg}</p>}

        <button
          type="submit"
          disabled={mutation.isPending}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-medium px-5 py-2.5 text-sm transition-colors"
        >
          <Save className="w-4 h-4" />
          {mutation.isPending ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}

