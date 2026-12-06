'use client';

import { Suspense, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { API_URL } from '@/lib/api';

function PlayerContent() {
  const params = useSearchParams();
  const id = params.get('id') || '';
  const name = params.get('name') || 'Video Player';
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !id) return;

    const storageKey = `tc_playback_${id}`;
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const t = parseFloat(saved);
      if (!Number.isNaN(t) && t > 0) {
        video.currentTime = t;
      }
    }

    const onTimeUpdate = () => {
      localStorage.setItem(storageKey, String(video.currentTime));
    };

    video.addEventListener('timeupdate', onTimeUpdate);
    return () => video.removeEventListener('timeupdate', onTimeUpdate);
  }, [id]);

  if (!id) {
    return (
      <div className="text-sm text-zinc-400">
        No video selected.{' '}
        <Link href="/files" className="text-emerald-400 underline">
          Go to File Manager
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link
          href="/files"
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs hover:bg-zinc-800"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>
        <h1 className="text-lg font-semibold truncate">{name}</h1>
      </div>

      <div className="rounded-xl overflow-hidden border border-zinc-800 bg-black">
        <video
          ref={videoRef}
          controls
          preload="metadata"
          className="w-full max-h-[75vh]"
          src={`${API_URL}/api/files/${encodeURIComponent(id)}/stream`}
        />
      </div>
    </div>
  );
}

export default function PlayerPage() {
  return (
    <Suspense fallback={<div className="text-sm text-zinc-400">Loading player...</div>}>
      <PlayerContent />
    </Suspense>
  );
}

