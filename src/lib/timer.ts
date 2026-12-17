import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useData } from './store';
import { playChime } from './sound';

export type TimerMode = 'focus' | 'short' | 'long';
export type TimerStatus = 'idle' | 'running' | 'paused';

export const MODE_LABEL: Record<TimerMode, string> = {
  focus: 'Fokus',
  short: 'Istirahat Pendek',
  long: 'Istirahat Panjang',
};

interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  /** total detik untuk putaran ini */
  duration: number;
  /** detik tersisa (dipakai saat idle/paused) */
  remaining: number;
  endAt: number | null;
  startedAt: number | null;
  completedFocus: number;
  subjectId?: string;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  skip: () => void;
  finishEarly: () => number;
  setMode: (m: TimerMode) => void;
  setSubject: (id?: string) => void;
  tick: () => void;
  syncDuration: () => void;
}

const minutesFor = (mode: TimerMode) => {
  const p = useData.getState().settings.pomodoro;
  return mode === 'focus' ? p.focus : mode === 'short' ? p.short : p.long;
};

export const secondsLeft = (s: Pick<TimerState, 'status' | 'endAt' | 'remaining'>) =>
  s.status === 'running' && s.endAt ? Math.max(0, Math.ceil((s.endAt - Date.now()) / 1000)) : s.remaining;

const notify = (title: string, body: string) => {
  const { pomodoro } = useData.getState().settings;
  if (pomodoro.sound) playChime();
  if (pomodoro.notify && 'Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, { body, icon: '/pwa-192.png', tag: 'jalan-kuliah-timer' });
    } catch {
      navigator.serviceWorker?.ready.then((reg) => reg.showNotification(title, { body, icon: '/pwa-192.png' })).catch(() => {});
    }
  }
};

export const requestNotifyPermission = () => {
  if ('Notification' in window && Notification.permission === 'default') {
    void Notification.requestPermission();
  }
};

export const useTimer = create<TimerState>()(
  persist(
    (set, get) => ({
      mode: 'focus',
      status: 'idle',
      duration: 25 * 60,
      remaining: 25 * 60,
      endAt: null,
      startedAt: null,
      completedFocus: 0,
      subjectId: undefined,

      start: () => {
        requestNotifyPermission();
        const s = get();
        const remaining = s.status === 'idle' ? minutesFor(s.mode) * 60 : s.remaining;
        set({
          status: 'running',
          duration: s.status === 'idle' ? remaining : s.duration,
          endAt: Date.now() + remaining * 1000,
          startedAt: s.startedAt ?? Date.now(),
        });
      },
      pause: () => {
        const s = get();
        if (s.status !== 'running') return;
        set({ status: 'paused', remaining: secondsLeft(s), endAt: null });
      },
      resume: () => {
        const s = get();
        if (s.status !== 'paused') return;
        set({ status: 'running', endAt: Date.now() + s.remaining * 1000 });
      },
      reset: () => {
        const secs = minutesFor(get().mode) * 60;
        set({ status: 'idle', remaining: secs, duration: secs, endAt: null, startedAt: null });
      },
      skip: () => {
        const s = get();
        const next: TimerMode = s.mode === 'focus' ? 'short' : 'focus';
        const secs = minutesFor(next) * 60;
        set({ mode: next, status: 'idle', remaining: secs, duration: secs, endAt: null, startedAt: null });
      },
      /** Akhiri sesi fokus sekarang dan catat menit yang sudah berjalan. Mengembalikan menit yang dicatat. */
      finishEarly: () => {
        const s = get();
        if (s.mode !== 'focus' || s.status === 'idle') return 0;
        const elapsed = s.duration - secondsLeft(s);
        const minutes = Math.floor(elapsed / 60);
        if (minutes >= 1) {
          useData.getState().add('sessions', {
            start: s.startedAt ?? Date.now() - elapsed * 1000,
            minutes,
            subjectId: s.subjectId,
            kind: 'pomodoro',
          });
        }
        const secs = minutesFor('short') * 60;
        set({ mode: 'short', status: 'idle', remaining: secs, duration: secs, endAt: null, startedAt: null });
        return minutes;
      },
      setMode: (m) => {
        const secs = minutesFor(m) * 60;
        set({ mode: m, status: 'idle', remaining: secs, duration: secs, endAt: null, startedAt: null });
      },
      setSubject: (id) => set({ subjectId: id }),
      tick: () => {
        const s = get();
        if (s.status !== 'running' || !s.endAt || Date.now() < s.endAt) return;
        const p = useData.getState().settings.pomodoro;
        let next: TimerMode;
        let autoStart: boolean;
        let completedFocus = s.completedFocus;
        if (s.mode === 'focus') {
          useData.getState().add('sessions', {
            start: s.startedAt ?? s.endAt - s.duration * 1000,
            minutes: Math.round(s.duration / 60),
            subjectId: s.subjectId,
            kind: 'pomodoro',
          });
          completedFocus += 1;
          next = completedFocus % Math.max(1, p.longEvery) === 0 ? 'long' : 'short';
          autoStart = p.autoStartBreak;
          notify('Sesi fokus selesai! 🎉', `Kerja bagus. Waktunya ${next === 'long' ? 'istirahat panjang' : 'istirahat sebentar'}.`);
        } else {
          next = 'focus';
          autoStart = p.autoStartFocus;
          notify('Istirahat selesai', 'Yuk lanjut fokus lagi 💪');
        }
        const secs = minutesFor(next) * 60;
        set({
          mode: next,
          completedFocus,
          duration: secs,
          remaining: secs,
          status: autoStart ? 'running' : 'idle',
          endAt: autoStart ? Date.now() + secs * 1000 : null,
          startedAt: autoStart ? Date.now() : null,
        });
      },
      /** Panggil setelah pengaturan durasi berubah agar timer idle ikut berubah */
      syncDuration: () => {
        const s = get();
        if (s.status !== 'idle') return;
        const secs = minutesFor(s.mode) * 60;
        set({ remaining: secs, duration: secs });
      },
    }),
    {
      name: 'jalan-kuliah:timer',
      partialize: (s) => ({
        mode: s.mode,
        status: s.status,
        duration: s.duration,
        remaining: s.remaining,
        endAt: s.endAt,
        startedAt: s.startedAt,
        completedFocus: s.completedFocus,
        subjectId: s.subjectId,
      }),
    },
  ),
);

export const formatClock = (secs: number) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};
