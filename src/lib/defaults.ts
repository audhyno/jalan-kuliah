import type { AgendaEvent, AppData, ChecklistItem, EventCategory, Jalur, RaporSubject, Subject, Subtest } from './types';
import { uid } from './utils';

export const SUBJECT_COLORS = [
  '#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6',
  '#14b8a6', '#f97316', '#84cc16', '#ec4899', '#06b6d4', '#64748b',
];

export const SUBJECT_PRESETS = [
  'Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'Fisika', 'Kimia', 'Biologi',
  'Ekonomi', 'Sosiologi', 'Geografi', 'Sejarah', 'Informatika', 'PPKn', 'Persiapan UTBK',
];

export const DEFAULT_SUBJECTS = ['Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'Fisika', 'Kimia', 'Biologi', 'Persiapan UTBK'];

export const makeSubjects = (names: string[]): Subject[] =>
  names.map((name, i) => ({ id: uid(), name, color: SUBJECT_COLORS[i % SUBJECT_COLORS.length] }));

export const SUBTESTS: { key: Subtest; short: string; name: string; group: 'TPS' | 'Literasi' }[] = [
  { key: 'pu', short: 'PU', name: 'Penalaran Umum', group: 'TPS' },
  { key: 'ppu', short: 'PPU', name: 'Pengetahuan & Pemahaman Umum', group: 'TPS' },
  { key: 'pbm', short: 'PBM', name: 'Pemahaman Bacaan & Menulis', group: 'TPS' },
  { key: 'pk', short: 'PK', name: 'Pengetahuan Kuantitatif', group: 'TPS' },
  { key: 'lbi', short: 'LBI', name: 'Literasi Bahasa Indonesia', group: 'Literasi' },
  { key: 'lbe', short: 'LBE', name: 'Literasi Bahasa Inggris', group: 'Literasi' },
  { key: 'pm', short: 'PM', name: 'Penalaran Matematika', group: 'Literasi' },
];

export const JALUR: Jalur[] = ['SNBP', 'SNBT', 'Mandiri', 'Lainnya'];

export const EVENT_CATEGORIES: Record<EventCategory, { label: string; color: string }> = {
  snbp: { label: 'SNBP', color: '#10b981' },
  snbt: { label: 'UTBK-SNBT', color: '#6366f1' },
  mandiri: { label: 'Mandiri', color: '#f59e0b' },
  sekolah: { label: 'Sekolah', color: '#0ea5e9' },
  beasiswa: { label: 'Beasiswa', color: '#ec4899' },
  lainnya: { label: 'Lainnya', color: '#64748b' },
};

const SNPMB_SOURCE = 'https://snpmb.id/jadwal-penting';

/** Jadwal resmi SNPMB 2027 dari snpmb.id/jadwal-penting (dirilis 15 Des 2026). */
const SNPMB_2027: Omit<AgendaEvent, 'id'>[] = [
  { title: 'Pengumuman Kuota Sekolah SNBP', date: '2026-12-29', category: 'snbp' },
  { title: 'Masa Sanggah Kuota Sekolah', date: '2026-12-29', endDate: '2027-01-15', category: 'snbp' },
  { title: 'Registrasi Akun SNPMB Sekolah', date: '2027-01-04', endDate: '2027-01-22', category: 'snbp' },
  { title: 'Pengisian PDSS oleh Sekolah', date: '2027-01-04', endDate: '2027-02-01', category: 'snbp' },
  { title: 'Registrasi Akun SNPMB Siswa (untuk SNBP)', date: '2027-01-13', endDate: '2027-02-16', category: 'snbp' },
  { title: 'Pendaftaran SNBP', date: '2027-02-02', endDate: '2027-02-16', category: 'snbp' },
  { title: 'Unduh Kartu Peserta SNBP', date: '2027-02-02', endDate: '2027-04-30', category: 'snbp' },
  { title: 'Pengumuman Hasil SNBP', date: '2027-03-30', category: 'snbp' },
  { title: 'Registrasi Akun SNPMB Siswa (untuk SNBT)', date: '2027-01-13', endDate: '2027-04-05', category: 'snbt' },
  { title: 'Pendaftaran UTBK-SNBT', date: '2027-03-29', endDate: '2027-04-05', category: 'snbt' },
  { title: 'Pembayaran Biaya UTBK', date: '2027-03-29', endDate: '2027-04-06', category: 'snbt' },
  { title: 'Unduh Kartu Peserta UTBK-SNBT', date: '2027-04-11', endDate: '2027-04-14', category: 'snbt' },
  { title: 'Pelaksanaan UTBK-SNBT', date: '2027-04-20', endDate: '2027-04-29', category: 'snbt' },
  { title: 'Sanggah Keikutsertaan UTBK', date: '2027-05-07', endDate: '2027-05-11', category: 'snbt' },
  { title: 'Pengumuman Hasil SNBT', date: '2027-06-01', category: 'snbt' },
  { title: 'Unduh Sertifikat UTBK', date: '2027-06-01', endDate: '2027-07-23', category: 'snbt' },
];

export const makePresetEvents = (): AgendaEvent[] =>
  SNPMB_2027.map((e) => ({
    ...e,
    id: uid(),
    preset: true,
    link: SNPMB_SOURCE,
    notes: 'Jadwal resmi SNPMB 2027 (semua tahapan berakhir pukul 15.00 WIB). Selalu cek ulang di snpmb.id.',
  }));

const CHECKLIST_PRESET: Record<string, string[]> = {
  'Akun & Pendaftaran': [
    'Cek NISN dan data diri di sekolah sudah benar',
    'Pastikan punya email aktif yang bisa diakses',
    'Buat akun SNPMB siswa (13 Jan – 16 Feb 2027 untuk SNBP, s.d. 5 Apr 2027 untuk SNBT)',
    'Simpan email & password akun SNPMB di tempat aman',
    'Cek apakah kamu termasuk siswa eligible SNBP di sekolah',
    'Tentukan pilihan prodi & PTN (cek daya tampung dan peminat tahun lalu)',
    'Daftar UTBK-SNBT dan bayar biayanya (29 Mar – 6 Apr 2027)',
    'Unduh kartu peserta UTBK (11–14 Apr 2027)',
    'Survei lokasi tes UTBK sebelum hari H',
  ],
  Dokumen: [
    'Scan Kartu Pelajar/KTP dan Kartu Keluarga',
    'Scan akta kelahiran',
    'Scan rapor semester 1–5',
    'Pas foto terbaru sesuai ketentuan',
    'Kumpulkan sertifikat prestasi/lomba untuk portofolio',
    'Ijazah / Surat Keterangan Lulus (setelah lulus)',
    'Dokumen pendukung KIP Kuliah (jika mendaftar)',
  ],
  'Biaya & Beasiswa': [
    'Cari tahu kisaran UKT prodi incaran',
    'Cek syarat dan jadwal KIP Kuliah',
    'Cari beasiswa lain (pemda, yayasan, perusahaan)',
    'Diskusikan rencana biaya kuliah dengan orang tua',
    'Siapkan tabungan untuk daftar ulang & kebutuhan awal kuliah',
  ],
  'Belajar & Mental': [
    'Ikut tryout UTBK minimal 2x sebulan',
    'Analisis subtes terlemah setiap selesai tryout',
    'Jaga jam tidur dan olahraga rutin',
    'Siapkan rencana cadangan (Mandiri / PTS / sekolah kedinasan)',
  ],
  'Persiapan Anak Kos': [
    'Riset lokasi dan harga kos di sekitar kampus',
    'Bikin anggaran bulanan (pakai fitur Keuangan)',
    'Belajar masak sederhana dan mengatur uang',
    'Siapkan perlengkapan: laptop, alat tulis, perlengkapan mandi, obat pribadi',
    'Simpan daftar kontak darurat',
  ],
  'Skill Dasar Kuliah': [
    'Lancar pakai Docs/Word, Sheets/Excel, dan Slides/PowerPoint',
    'Bisa menulis email formal ke dosen',
    'Tahu cara cari referensi ilmiah (Google Scholar) dan sitasi',
    'Terbiasa mengatur waktu dengan to-do list dan timer fokus',
  ],
};

export const makePresetChecklist = (): ChecklistItem[] =>
  Object.entries(CHECKLIST_PRESET).flatMap(([group, items]) =>
    items.map((text) => ({ id: uid(), group, text, done: false })),
  );

export const RAPOR_PRESET = [
  'Pendidikan Agama', 'PPKn', 'Bahasa Indonesia', 'Matematika', 'Bahasa Inggris',
  'Sejarah', 'Seni Budaya', 'PJOK', 'Informatika', 'Fisika', 'Kimia', 'Biologi',
];

export const makeRaporSubjects = (names: string[] = RAPOR_PRESET): RaporSubject[] =>
  names.map((name) => ({ id: uid(), name, grades: [null, null, null, null, null], pendukung: false }));

export const EXPENSE_CATEGORIES = [
  'Makan & Minum', 'Transportasi', 'Pulsa & Internet', 'Buku & Alat Tulis', 'Bimbel & Tryout',
  'Hiburan', 'Kos & Tagihan', 'Kesehatan', 'Lainnya',
];
export const INCOME_CATEGORIES = ['Uang Saku', 'Hadiah', 'Kerja / Freelance', 'Beasiswa', 'Lainnya'];

export const IPK_SCALES: Record<'ab' | 'plusminus', { label: string; grades: Record<string, number> }> = {
  ab: { label: 'A, AB, B, BC, C, D, E', grades: { A: 4, AB: 3.5, B: 3, BC: 2.5, C: 2, D: 1, E: 0 } },
  plusminus: {
    label: 'A, A-, B+, B, B-, C+, C, D, E',
    grades: { A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7, 'C+': 2.3, C: 2, D: 1, E: 0 },
  },
};

export const HABIT_EMOJIS = ['📚', '💧', '🏃', '😴', '🧘', '📝', '🙏', '🍎', '📵', '🧠', '✍️', '🎯'];

export const QUOTES = [
  'Sedikit demi sedikit, lama-lama jadi bukit. Satu sesi fokus hari ini tetap dihitung.',
  'Kampus impian nggak dikejar dalam semalam, tapi dicicil tiap hari.',
  'Nilai tryout hari ini bukan vonis, cuma peta buat tahu harus belajar apa.',
  'Capek boleh, berhenti jangan. Istirahat dulu, lalu lanjut lagi.',
  'Bandingkan dirimu dengan kamu yang kemarin, bukan dengan orang lain.',
  'Disiplin itu memilih apa yang kamu mau nanti, bukan yang kamu mau sekarang.',
  'Soal yang salah hari ini adalah soal yang benar saat UTBK nanti.',
  'Mulai aja dulu 25 menit. Motivasi sering datang setelah mulai, bukan sebelumnya.',
  'Konsisten mengalahkan intens. Rutin 1 jam sehari lebih kuat dari 7 jam sekali seminggu.',
  'Kamu nggak harus hebat untuk memulai, tapi kamu harus memulai untuk jadi hebat.',
  'Tidur cukup itu bagian dari strategi belajar, bukan buang-buang waktu.',
  'Yang penting bukan seberapa cepat, tapi kamu tetap jalan.',
  'Fokus ke hal yang bisa kamu kendalikan: usaha, waktu belajar, dan doa.',
  'Rencana cadangan bukan tanda menyerah, tapi tanda kamu siap.',
  'Setiap kartu hafalan yang kamu ulang hari ini bikin ingatanmu makin awet.',
  'Hari yang buruk bukan berarti hidup yang buruk. Besok coba lagi.',
];

export const createDefaultData = (): AppData => ({
  version: 1,
  updatedAt: 0,
  profile: {
    name: '',
    school: '',
    grade: '12',
    targetYear: 2027,
    onboarded: false,
  },
  settings: {
    theme: 'system',
    pomodoro: {
      focus: 25,
      short: 5,
      long: 15,
      longEvery: 4,
      autoStartBreak: true,
      autoStartFocus: false,
      sound: true,
      notify: true,
    },
    dailyGoal: 120,
    monthlyBudget: 0,
    ipkScale: 'ab',
  },
  subjects: makeSubjects(DEFAULT_SUBJECTS),
  tasks: [],
  sessions: [],
  schedule: [],
  decks: [],
  cards: [],
  notes: [],
  tryouts: [],
  targets: [],
  raporSubjects: makeRaporSubjects(),
  events: makePresetEvents(),
  checklist: makePresetChecklist(),
  habits: [],
  txns: [],
  goals: [],
  courses: [],
});

/** Lengkapi data (dari backup/cloud/versi lama) dengan field default yang hilang. */
export const normalizeData = (raw: unknown): AppData => {
  const base = createDefaultData();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<AppData>;
  const arr = <T,>(v: unknown, fallback: T[]): T[] => (Array.isArray(v) ? (v as T[]) : fallback);
  return {
    ...base,
    updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : 0,
    profile: { ...base.profile, ...(r.profile ?? {}) },
    settings: {
      ...base.settings,
      ...(r.settings ?? {}),
      pomodoro: { ...base.settings.pomodoro, ...(r.settings?.pomodoro ?? {}) },
    },
    subjects: arr(r.subjects, base.subjects),
    tasks: arr(r.tasks, []),
    sessions: arr(r.sessions, []),
    schedule: arr(r.schedule, []),
    decks: arr(r.decks, []),
    cards: arr(r.cards, []),
    notes: arr(r.notes, []),
    tryouts: arr(r.tryouts, []),
    targets: arr(r.targets, []),
    raporSubjects: arr(r.raporSubjects, base.raporSubjects),
    events: arr(r.events, base.events),
    checklist: arr(r.checklist, base.checklist),
    habits: arr(r.habits, []),
    txns: arr(r.txns, []),
    goals: arr(r.goals, []),
    courses: arr(r.courses, []),
  };
};
