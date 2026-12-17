import type { DateStr } from './types';

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
    : Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
export const avg = (arr: number[]) => (arr.length ? sum(arr) / arr.length : 0);

// ---------- Tanggal ----------

const pad = (n: number) => String(n).padStart(2, '0');

export const toDateStr = (d: Date): DateStr => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const today = (): DateStr => toDateStr(new Date());

export const parseDate = (s: DateStr) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export const addDays = (s: DateStr, n: number): DateStr => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
};

/** Selisih hari kalender dari a ke b (b - a) */
export const daysBetween = (a: DateStr, b: DateStr) =>
  Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);

export const daysFromToday = (s: DateStr) => daysBetween(today(), s);

const fmtCache = new Map<string, Intl.DateTimeFormat>();
const fmt = (opts: Intl.DateTimeFormatOptions) => {
  const key = JSON.stringify(opts);
  let f = fmtCache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat('id-ID', opts);
    fmtCache.set(key, f);
  }
  return f;
};

export const formatDate = (s: DateStr, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  fmt(opts).format(parseDate(s));

export const formatDateLong = (s: DateStr) => formatDate(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const formatShort = (s: DateStr) => formatDate(s, { day: 'numeric', month: 'short' });

export const formatTime = (ms: number) => fmt({ hour: '2-digit', minute: '2-digit' }).format(new Date(ms));

export const relativeDay = (s: DateStr) => {
  const d = daysFromToday(s);
  if (d === 0) return 'Hari ini';
  if (d === 1) return 'Besok';
  if (d === -1) return 'Kemarin';
  if (d > 1) return `${d} hari lagi`;
  return `${-d} hari lalu`;
};

/** 1 = Senin ... 7 = Minggu */
export const isoDay = (d: Date = new Date()) => ((d.getDay() + 6) % 7) + 1;

export const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
export const DAY_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
export const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export const startOfWeek = (s: DateStr = today()) => addDays(s, -(isoDay(parseDate(s)) - 1));

export const lastNDays = (n: number, end: DateStr = today()) =>
  Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));

/** Hitung streak: berapa hari berturut-turut sampai hari ini (atau kemarin) yang ada di set */
export const streakOf = (days: Set<DateStr>) => {
  let cur = today();
  if (!days.has(cur)) cur = addDays(cur, -1);
  let n = 0;
  while (days.has(cur)) {
    n++;
    cur = addDays(cur, -1);
  }
  return n;
};

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
};

// ---------- Angka ----------

export const formatNumber = (n: number, digits = 0) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(n);

export const formatRupiah = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

export const formatMinutes = (min: number) => {
  const m = Math.round(min);
  if (m < 60) return `${m} mnt`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} j ${r} m` : `${h} jam`;
};

export const toNum = (v: string): number | undefined => {
  const n = Number(String(v).replace(',', '.'));
  return v.trim() === '' || !Number.isFinite(n) ? undefined : n;
};

// ---------- File ----------

export const downloadFile = (name: string, content: string, type = 'application/json') => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const readFileText = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result ?? ''));
    r.onerror = () => reject(r.error);
    r.readAsText(file);
  });
