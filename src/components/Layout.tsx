import { useEffect, useState, type ReactNode } from 'react';
import { Cloud, CloudOff, LayoutGrid, Loader2, Search, TriangleAlert, X } from 'lucide-react';
import { MOBILE_TABS, ROUTE_GROUPS, ROUTES, ROUTE_MAP } from '../routes';
import { navigate } from '../lib/router';
import { useUI } from '../lib/ui';
import { formatClock, MODE_LABEL, secondsLeft, useTimer } from '../lib/timer';
import { useSync, syncNow } from '../lib/sync';
import { useData } from '../lib/store';
import { cn } from '../lib/utils';
import { MadeBy } from './common';
import { Kbd } from './ui';

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <a href="#/beranda" className="flex items-center gap-2.5" aria-label="Jalan Kuliah — Beranda">
      <img src="/favicon.svg" alt="" className="h-9 w-9 rounded-xl shadow-sm" />
      {!compact && (
        <span className="leading-tight">
          <span className="block text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white">Jalan Kuliah</span>
          <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Teman menuju kampus</span>
        </span>
      )}
    </a>
  );
}

function useNow(active: boolean) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => set((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [active]);
}

export function MiniTimer({ className }: { className?: string }) {
  const t = useTimer();
  useNow(t.status === 'running');
  if (t.status === 'idle') return null;
  const isFocus = t.mode === 'focus';
  return (
    <button
      type="button"
      onClick={() => navigate('fokus')}
      className={cn(
        'flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold tabular-nums transition-colors',
        isFocus ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-emerald-600 text-white hover:bg-emerald-700',
        t.status === 'paused' && 'opacity-70',
        className,
      )}
      title={`${MODE_LABEL[t.mode]} — buka timer`}
    >
      <span className={cn('h-2 w-2 rounded-full bg-white', t.status === 'running' && 'animate-pulse')} />
      {formatClock(secondsLeft(t))}
      {t.status === 'paused' && <span className="font-semibold opacity-80">jeda</span>}
    </button>
  );
}

export function SyncBadge({ withLabel }: { withLabel?: boolean }) {
  const { status, error } = useSync();
  if (status === 'off') return null;
  const map = {
    idle: { icon: <Cloud size={16} />, label: 'Tersinkron', cls: 'text-emerald-600 dark:text-emerald-400' },
    syncing: { icon: <Loader2 size={16} className="animate-spin" />, label: 'Menyinkronkan…', cls: 'text-indigo-600 dark:text-indigo-400' },
    error: { icon: <TriangleAlert size={16} />, label: 'Gagal sinkron', cls: 'text-rose-600 dark:text-rose-400' },
    conflict: { icon: <TriangleAlert size={16} />, label: 'Perlu dicek', cls: 'text-amber-600 dark:text-amber-400' },
    offline: { icon: <CloudOff size={16} />, label: 'Offline', cls: 'text-slate-500' },
  } as const;
  const m = map[status as keyof typeof map];
  return (
    <button
      type="button"
      onClick={() => (status === 'error' || status === 'offline' ? void syncNow() : navigate('pengaturan'))}
      className={cn('flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800', m.cls)}
      title={error ? `${m.label}: ${error}` : m.label}
      aria-label={m.label}
    >
      {m.icon}
      {withLabel && <span>{m.label}</span>}
    </button>
  );
}

function NavLink({ id, active, onClick }: { id: string; active: boolean; onClick?: () => void }) {
  const r = ROUTE_MAP.get(id)!;
  const Icon = r.icon;
  return (
    <a
      href={`#/${r.id}`}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center gap-3 rounded-xl px-3 py-[7px] text-sm font-semibold transition-colors',
        active
          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100',
      )}
    >
      <Icon size={18} strokeWidth={active ? 2.4 : 2} />
      {r.label}
    </a>
  );
}

function Sidebar({ route }: { route: string }) {
  const setPalette = useUI((s) => s.setPalette);
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white/80 backdrop-blur lg:flex dark:border-slate-800 dark:bg-slate-900/60">
      <div className="px-5 pt-5 pb-3">
        <Logo />
      </div>
      <div className="px-3 pb-2">
        <button
          type="button"
          onClick={() => setPalette(true)}
          className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400"
        >
          <Search size={16} />
          <span className="flex-1 text-left">Cari / perintah…</span>
          <Kbd>Ctrl K</Kbd>
        </button>
      </div>
      <nav className="thin-scroll flex-1 space-y-3 overflow-y-auto px-3 py-1">
        {ROUTE_GROUPS.map((g) => (
          <div key={g}>
            {g !== 'Utama' && <div className="mb-1 px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase dark:text-slate-500">{g}</div>}
            <div className="space-y-0.5">
              {ROUTES.filter((r) => r.group === g).map((r) => (
                <NavLink key={r.id} id={r.id} active={route === r.id} />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 px-4 py-3 dark:border-slate-800">
        <MiniTimer />
        <SyncBadge withLabel />
      </div>
    </aside>
  );
}

function MenuSheet({ route }: { route: string }) {
  const { menuOpen, setMenu } = useUI();
  const name = useData((s) => s.profile.name);
  useEffect(() => {
    setMenu(false);
  }, [route, setMenu]);
  if (!menuOpen) return null;
  return (
    <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="anim-fade absolute inset-0 bg-slate-950/50" onClick={() => setMenu(false)} />
      <div className="anim-pop absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-white px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] dark:bg-slate-900">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="mb-3 flex items-center justify-between">
          <div className="text-sm font-bold text-slate-500 dark:text-slate-400">{name ? `Hai, ${name} 👋` : 'Semua menu'}</div>
          <button type="button" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setMenu(false)} aria-label="Tutup menu">
            <X size={20} />
          </button>
        </div>
        {ROUTE_GROUPS.map((g) => (
          <div key={g} className="mb-4">
            <div className="mb-2 px-1 text-[11px] font-bold tracking-wider text-slate-400 uppercase">{g}</div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {ROUTES.filter((r) => r.group === g).map((r) => {
                const Icon = r.icon;
                return (
                  <a
                    key={r.id}
                    href={`#/${r.id}`}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-center text-xs font-semibold',
                      route === r.id
                        ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-300',
                    )}
                  >
                    <Icon size={22} />
                    {r.short ?? r.label}
                  </a>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BottomNav({ route }: { route: string }) {
  const setMenu = useUI((s) => s.setMenu);
  const inTabs = MOBILE_TABS.includes(route);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {MOBILE_TABS.map((id) => {
          const r = ROUTE_MAP.get(id)!;
          const Icon = r.icon;
          const active = route === id;
          return (
            <a
              key={id}
              href={`#/${id}`}
              className={cn('flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold', active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400')}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={22} strokeWidth={active ? 2.4 : 2} />
              {r.short ?? r.label}
            </a>
          );
        })}
        <button
          type="button"
          onClick={() => setMenu(true)}
          className={cn('flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold', !inTabs ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400')}
        >
          <LayoutGrid size={22} />
          Menu
        </button>
      </div>
    </nav>
  );
}

function MobileTopBar() {
  const setPalette = useUI((s) => s.setPalette);
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-200/70 bg-slate-50/85 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-lg lg:hidden dark:border-slate-800/70 dark:bg-slate-950/85">
      <div className="flex h-14 items-center">
        <Logo />
      </div>
      <div className="flex items-center gap-1">
        <MiniTimer />
        <SyncBadge />
        <button type="button" onClick={() => setPalette(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" aria-label="Cari">
          <Search size={20} />
        </button>
      </div>
    </header>
  );
}

export function Layout({ route, children }: { route: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <Sidebar route={route} />
      <MobileTopBar />
      <main className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-10 lg:pl-64">
        <div key={route} className="anim-page mx-auto max-w-6xl px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8">
          {children}
        </div>
        <MadeBy className="px-4 pt-10" />
      </main>
      <BottomNav route={route} />
      <MenuSheet route={route} />
    </div>
  );
}
