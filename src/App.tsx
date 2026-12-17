import { Suspense, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useRoute } from './lib/router';
import { ROUTE_MAP } from './routes';
import { Layout } from './components/Layout';
import { CommandPalette, ConfirmHost, ConflictDialog, Toasts } from './components/Overlays';
import { Onboarding } from './components/Onboarding';
import { useData } from './lib/store';
import { formatClock, MODE_LABEL, secondsLeft, useTimer } from './lib/timer';
import { startAutoSync } from './lib/sync';
import NotFound from './pages/NotFound';

function useTheme() {
  const theme = useData((s) => s.settings.theme);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#020617' : '#4f46e5');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}

/** Menjalankan timer di latar belakang (di halaman mana pun) dan menampilkan sisa waktu di judul tab. */
function useTimerTicker(pageTitle: string) {
  useEffect(() => {
    const base = `${pageTitle} · Jalan Kuliah`;
    const loop = () => {
      useTimer.getState().tick();
      const t = useTimer.getState();
      document.title = t.status === 'running' ? `${formatClock(secondsLeft(t))} ${MODE_LABEL[t.mode]} · Jalan Kuliah` : base;
    };
    loop();
    const id = setInterval(loop, 1000);
    return () => clearInterval(id);
  }, [pageTitle]);
}

export default function App() {
  const route = useRoute();
  const def = ROUTE_MAP.get(route);
  useTheme();
  useTimerTicker(def?.label ?? 'Halaman tidak ditemukan');

  useEffect(() => startAutoSync(), []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route]);

  const Page = def?.component;

  return (
    <>
      <Layout route={route}>
        <Suspense
          fallback={
            <div className="flex h-64 items-center justify-center text-slate-400">
              <Loader2 className="animate-spin" />
            </div>
          }
        >
          {Page ? <Page /> : <NotFound />}
        </Suspense>
      </Layout>
      <CommandPalette />
      <ConfirmHost />
      <ConflictDialog />
      <Toasts />
      <Onboarding />
    </>
  );
}
