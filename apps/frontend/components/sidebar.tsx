'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Download,
  PlusCircle,
  FolderOpen,
  Settings,
  Activity,
  LogOut,
  Cloud,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/torrents', label: 'Torrents', icon: Download },
  { href: '/add', label: 'Add Torrent', icon: PlusCircle },
  { href: '/files', label: 'File Manager', icon: FolderOpen },
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/system', label: 'System', icon: Activity },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === '/login';

  const { isSuccess, isError, isLoading } = useQuery({
    queryKey: ['auth-me'],
    queryFn: () => apiFetch('/api/auth/me'),
    enabled: !isLoginPage,
    retry: false,
  });

  useEffect(() => {
    if (!isLoginPage && isError) {
      router.replace('/login');
    }
  }, [isLoginPage, isError, router]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (isLoading || !isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-400 text-sm">
        Checking session...
      </div>
    );
  }

  async function handleLogout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/login');
    }
  }

  return (
    <div className="min-h-screen flex bg-zinc-950 text-zinc-100">
      <aside className="w-64 border-r border-zinc-800 bg-zinc-900/50 flex flex-col justify-between p-4 shrink-0">
        <div>
          <div className="flex items-center gap-2.5 px-3 py-2 mb-6">
            <Cloud className="w-6 h-6 text-emerald-400" />
            <span className="font-semibold text-lg tracking-tight">Torrent Cloud</span>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors w-full text-left"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </aside>

      <main className="flex-1 p-6 md:p-8 overflow-y-auto">{children}</main>
    </div>
  );
}

