import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import {
  BookOpen, Calculator, CalendarClock, CalendarDays, CheckSquare, FileSpreadsheet, Flame, GraduationCap,
  Home, Layers, LineChart, ListChecks, NotebookPen, Settings, Timer, Wallet, type LucideIcon,
} from 'lucide-react';

export interface RouteDef {
  id: string;
  label: string;
  short?: string;
  icon: LucideIcon;
  group: string;
  description: string;
  component: LazyExoticComponent<ComponentType>;
}

export const ROUTES: RouteDef[] = [
  { id: 'beranda', label: 'Beranda', icon: Home, group: 'Utama', description: 'Ringkasan harianmu', component: lazy(() => import('./pages/Dashboard')) },
  { id: 'fokus', label: 'Timer Fokus', short: 'Fokus', icon: Timer, group: 'Belajar', description: 'Pomodoro, suara fokus & statistik belajar', component: lazy(() => import('./pages/Focus')) },
  { id: 'tugas', label: 'Tugas', icon: CheckSquare, group: 'Belajar', description: 'To-do list dengan deadline & prioritas', component: lazy(() => import('./pages/Tasks')) },
  { id: 'jadwal', label: 'Jadwal Pelajaran', short: 'Jadwal', icon: CalendarDays, group: 'Belajar', description: 'Jadwal sekolah & belajar mingguan', component: lazy(() => import('./pages/Schedule')) },
  { id: 'flashcard', label: 'Flashcard', icon: Layers, group: 'Belajar', description: 'Kartu hafalan dengan pengulangan berjarak', component: lazy(() => import('./pages/Flashcards')) },
  { id: 'catatan', label: 'Catatan', icon: NotebookPen, group: 'Belajar', description: 'Catatan materi & ringkasan', component: lazy(() => import('./pages/Notes')) },
  { id: 'tryout', label: 'Skor Tryout', short: 'Tryout', icon: LineChart, group: 'Menuju Kampus', description: 'Pantau perkembangan skor UTBK per subtes', component: lazy(() => import('./pages/Tryout')) },
  { id: 'target', label: 'Target Kampus', icon: GraduationCap, group: 'Menuju Kampus', description: 'Daftar PTN & prodi incaran', component: lazy(() => import('./pages/Targets')) },
  { id: 'rapor', label: 'Rapor SNBP', icon: FileSpreadsheet, group: 'Menuju Kampus', description: 'Hitung rata-rata nilai rapor semester 1–5', component: lazy(() => import('./pages/Rapor')) },
  { id: 'agenda', label: 'Agenda & SNPMB', short: 'Agenda', icon: CalendarClock, group: 'Menuju Kampus', description: 'Kalender & hitung mundur tanggal penting', component: lazy(() => import('./pages/Agenda')) },
  { id: 'checklist', label: 'Checklist Kuliah', icon: ListChecks, group: 'Menuju Kampus', description: 'Persiapan dokumen, biaya & anak kos', component: lazy(() => import('./pages/Checklist')) },
  { id: 'panduan', label: 'Panduan', icon: BookOpen, group: 'Menuju Kampus', description: 'Jalur masuk PTN, UTBK & tips belajar', component: lazy(() => import('./pages/Guide')) },
  { id: 'kebiasaan', label: 'Kebiasaan', icon: Flame, group: 'Kehidupan', description: 'Habit tracker harian & streak', component: lazy(() => import('./pages/Habits')) },
  { id: 'keuangan', label: 'Keuangan', icon: Wallet, group: 'Kehidupan', description: 'Uang saku, pengeluaran & tabungan', component: lazy(() => import('./pages/Finance')) },
  { id: 'ipk', label: 'Kalkulator IPK', short: 'IPK', icon: Calculator, group: 'Kehidupan', description: 'Hitung IPS & IPK saat kuliah nanti', component: lazy(() => import('./pages/Ipk')) },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings, group: 'Lainnya', description: 'Profil, tema, sinkronisasi cloud & backup', component: lazy(() => import('./pages/Settings')) },
];

export const ROUTE_MAP = new Map(ROUTES.map((r) => [r.id, r]));

export const ROUTE_GROUPS = [...new Set(ROUTES.map((r) => r.group))];

export const MOBILE_TABS = ['beranda', 'fokus', 'tugas', 'tryout'];
