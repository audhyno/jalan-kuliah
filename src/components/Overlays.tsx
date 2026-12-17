import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { CheckCircle2, CornerDownLeft, FileText, Info, Moon, Play, Plus, Search, Sun, XCircle, CheckSquare, Layers } from 'lucide-react';
import { dismissToast, useUI } from '../lib/ui';
import { ROUTES } from '../routes';
import { navigate } from '../lib/router';
import { useData } from '../lib/store';
import { useTimer } from '../lib/timer';
import { resolveConflict, useSync } from '../lib/sync';
import { cn, formatTime } from '../lib/utils';
import { Button, Kbd, Modal } from './ui';

export function Toasts() {
  const toasts = useUI((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="anim-pop pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl dark:bg-white dark:text-slate-900"
        >
          {t.tone === 'success' ? (
            <CheckCircle2 size={18} className="shrink-0 text-emerald-400 dark:text-emerald-600" />
          ) : t.tone === 'error' ? (
            <XCircle size={18} className="shrink-0 text-rose-400 dark:text-rose-600" />
          ) : (
            <Info size={18} className="shrink-0 text-sky-400 dark:text-sky-600" />
          )}
          <span className="flex-1">{t.message}</span>
          {t.action && (
            <button
              type="button"
              className="font-bold text-indigo-300 hover:underline dark:text-indigo-600"
              onClick={() => {
                t.action!.onClick();
                dismissToast(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function ConfirmHost() {
  const c = useUI((s) => s.confirm);
  if (!c) return null;
  return (
    <Modal
      open
      size="sm"
      onClose={() => c.resolve(false)}
      title={c.title}
      footer={
        <>
          <Button variant="secondary" onClick={() => c.resolve(false)}>
            Batal
          </Button>
          <Button variant={c.danger ? 'danger' : 'primary'} onClick={() => c.resolve(true)} autoFocus>
            {c.confirmLabel ?? 'Ya, lanjut'}
          </Button>
        </>
      }
    >
      {c.message && <p className="text-sm text-slate-600 dark:text-slate-300">{c.message}</p>}
    </Modal>
  );
}

export function ConflictDialog() {
  const { status, conflict } = useSync();
  const localAt = useData((s) => s.updatedAt);
  if (status !== 'conflict' || !conflict) return null;
  return (
    <Modal
      open
      onClose={() => {}}
      title="Data berbeda di perangkat lain"
      footer={
        <>
          <Button variant="secondary" onClick={() => void resolveConflict('local')}>
            Pakai data perangkat ini
          </Button>
          <Button onClick={() => void resolveConflict('remote')}>Pakai data cloud</Button>
        </>
      }
    >
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Data kamu berubah di perangkat ini <b>dan</b> di perangkat lain sejak sinkronisasi terakhir. Pilih data mana yang mau dipakai. Data yang tidak dipilih akan
        ditimpa.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
          <div className="text-xs text-slate-500">Perangkat ini</div>
          <div className="font-bold">{new Date(localAt).toLocaleString('id-ID')}</div>
        </div>
        <div className="rounded-xl bg-indigo-50 p-3 dark:bg-indigo-500/15">
          <div className="text-xs text-slate-500">Cloud</div>
          <div className="font-bold">{new Date(conflict.updatedAt).toLocaleString('id-ID')}</div>
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">Tips: kalau ragu, unduh backup dulu dari menu Pengaturan.</p>
    </Modal>
  );
}

interface PaletteItem {
  id: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  run: () => void;
  keywords?: string;
}

export function CommandPalette() {
  const { paletteOpen, setPalette } = useUI();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette(!useUI.getState().paletteOpen);
      } else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) {
        e.preventDefault();
        setPalette(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setPalette]);

  return paletteOpen ? <PaletteDialog onClose={() => setPalette(false)} /> : null;
}

function PaletteDialog({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const tasks = useData((s) => s.tasks);
  const notes = useData((s) => s.notes);
  const decks = useData((s) => s.decks);
  const theme = useData((s) => s.settings.theme);
  const patch = useData((s) => s.patch);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (path: string) => () => navigate(path);
    const actions: PaletteItem[] = [
      { id: 'a-task', label: 'Tambah tugas baru', icon: <Plus size={16} />, run: go('tugas?baru=1'), keywords: 'todo pr' },
      {
        id: 'a-focus',
        label: 'Mulai sesi fokus',
        icon: <Play size={16} />,
        run: () => {
          const t = useTimer.getState();
          if (t.mode !== 'focus') t.setMode('focus');
          useTimer.getState().start();
          navigate('fokus');
        },
        keywords: 'pomodoro timer belajar',
      },
      { id: 'a-tryout', label: 'Catat skor tryout', icon: <Plus size={16} />, run: go('tryout?baru=1'), keywords: 'utbk nilai' },
      { id: 'a-note', label: 'Tulis catatan baru', icon: <Plus size={16} />, run: go('catatan?baru=1') },
      { id: 'a-txn', label: 'Catat pengeluaran/pemasukan', icon: <Plus size={16} />, run: go('keuangan?baru=1'), keywords: 'uang jajan' },
      { id: 'a-study', label: 'Belajar flashcard', icon: <Layers size={16} />, run: go('flashcard'), keywords: 'hafalan kartu' },
      {
        id: 'a-theme',
        label: theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap',
        icon: theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />,
        run: () => patch((d) => ({ settings: { ...d.settings, theme: theme === 'dark' ? 'light' : 'dark' } })),
        keywords: 'tema dark light',
      },
    ];
    const pages: PaletteItem[] = ROUTES.map((r) => {
      const Icon = r.icon;
      return { id: `p-${r.id}`, label: r.label, hint: r.description, icon: <Icon size={16} />, run: go(r.id), keywords: r.description };
    });
    const found: PaletteItem[] = [
      ...tasks.filter((t) => !t.done).map((t) => ({ id: `t-${t.id}`, label: t.title, hint: 'Tugas', icon: <CheckSquare size={16} />, run: go(`tugas?id=${t.id}`) })),
      ...notes.map((n) => ({ id: `n-${n.id}`, label: n.title || 'Tanpa judul', hint: `Catatan · ${formatTime(n.updatedAt)}`, icon: <FileText size={16} />, run: go(`catatan?id=${n.id}`), keywords: n.content.slice(0, 200) })),
      ...decks.map((d) => ({ id: `d-${d.id}`, label: d.name, hint: 'Dek flashcard', icon: <Layers size={16} />, run: go(`flashcard?dek=${d.id}`) })),
    ];
    const needle = q.trim().toLowerCase();
    if (!needle) return [...actions, ...pages];
    const match = (it: PaletteItem) => `${it.label} ${it.hint ?? ''} ${it.keywords ?? ''}`.toLowerCase().includes(needle);
    return [...actions, ...pages, ...found].filter(match).slice(0, 30);
  }, [q, tasks, notes, decks, theme, patch]);

  const run = (it: PaletteItem) => {
    onClose();
    it.run();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[10vh]" role="dialog" aria-modal="true" aria-label="Pencarian cepat">
      <div className="anim-fade absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="anim-pop relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 dark:border-slate-800">
          <Search size={18} className="text-slate-400" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSel((s) => Math.min(items.length - 1, s + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSel((s) => Math.max(0, s - 1));
              } else if (e.key === 'Enter' && items[sel]) {
                run(items[sel]);
              } else if (e.key === 'Escape') onClose();
            }}
            placeholder="Cari halaman, tugas, catatan, atau perintah…"
            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400"
          />
          <Kbd>Esc</Kbd>
        </div>
        <ul className="thin-scroll max-h-[55vh] overflow-y-auto p-2">
          {items.length === 0 && <li className="px-3 py-8 text-center text-sm text-slate-500">Tidak ada hasil untuk “{q}”</li>}
          {items.map((it, i) => (
            <li key={it.id}>
              <button
                type="button"
                onMouseEnter={() => setSel(i)}
                onClick={() => run(it)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm',
                  i === sel ? 'bg-indigo-50 text-indigo-900 dark:bg-indigo-500/15 dark:text-indigo-100' : 'text-slate-700 dark:text-slate-300',
                )}
              >
                <span className="text-slate-400">{it.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{it.label}</span>
                  {it.hint && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{it.hint}</span>}
                </span>
                {i === sel && <CornerDownLeft size={14} className="text-slate-400" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
