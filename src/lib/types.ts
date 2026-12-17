export type ID = string;
/** Tanggal lokal format YYYY-MM-DD */
export type DateStr = string;

export type Grade = '10' | '11' | '12' | 'alumni';
export type ThemeMode = 'system' | 'light' | 'dark';
export type Priority = 'low' | 'med' | 'high';

export interface Profile {
  name: string;
  school: string;
  grade: Grade;
  targetYear: number;
  onboarded: boolean;
  /** Event agenda yang ditampilkan sebagai hitung mundur utama di beranda */
  countdownEventId?: ID;
  /** Target rata-rata skor UTBK */
  targetAvg?: number;
}

export interface PomodoroSettings {
  focus: number;
  short: number;
  long: number;
  longEvery: number;
  autoStartBreak: boolean;
  autoStartFocus: boolean;
  sound: boolean;
  notify: boolean;
}

export type IpkScale = 'ab' | 'plusminus';

export interface Settings {
  theme: ThemeMode;
  pomodoro: PomodoroSettings;
  /** Target menit fokus per hari */
  dailyGoal: number;
  monthlyBudget: number;
  ipkScale: IpkScale;
}

export interface Subject {
  id: ID;
  name: string;
  color: string;
}

export interface SubTask {
  id: ID;
  text: string;
  done: boolean;
}

export interface Task {
  id: ID;
  title: string;
  notes?: string;
  due?: DateStr;
  priority: Priority;
  subjectId?: ID;
  done: boolean;
  doneAt?: number;
  createdAt: number;
  subtasks?: SubTask[];
}

export interface FocusSession {
  id: ID;
  /** waktu mulai (ms) */
  start: number;
  minutes: number;
  subjectId?: ID;
  note?: string;
  kind: 'pomodoro' | 'manual';
}

export interface ScheduleItem {
  id: ID;
  /** 1 = Senin ... 7 = Minggu */
  day: number;
  start: string;
  end: string;
  title: string;
  subjectId?: ID;
  place?: string;
}

export interface Deck {
  id: ID;
  name: string;
  description?: string;
  createdAt: number;
}

export interface Card {
  id: ID;
  deckId: ID;
  front: string;
  back: string;
  due: DateStr;
  interval: number;
  ease: number;
  reps: number;
  lapses: number;
  createdAt: number;
}

export interface Note {
  id: ID;
  title: string;
  content: string;
  subjectId?: ID;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
}

export type Subtest = 'pu' | 'ppu' | 'pbm' | 'pk' | 'lbi' | 'lbe' | 'pm';

export interface Tryout {
  id: ID;
  name: string;
  date: DateStr;
  scores: Partial<Record<Subtest, number>>;
  notes?: string;
}

export type Jalur = 'SNBP' | 'SNBT' | 'Mandiri' | 'Lainnya';

export interface Target {
  id: ID;
  university: string;
  major: string;
  jalur: Jalur;
  targetScore?: number;
  capacity?: number;
  applicants?: number;
  notes?: string;
  link?: string;
  order: number;
}

export interface RaporSubject {
  id: ID;
  name: string;
  /** Nilai semester 1–5 */
  grades: (number | null)[];
  pendukung: boolean;
}

export type EventCategory = 'snbp' | 'snbt' | 'mandiri' | 'sekolah' | 'beasiswa' | 'lainnya';

export interface AgendaEvent {
  id: ID;
  title: string;
  date: DateStr;
  endDate?: DateStr;
  category: EventCategory;
  notes?: string;
  link?: string;
  preset?: boolean;
}

export interface ChecklistItem {
  id: ID;
  group: string;
  text: string;
  done: boolean;
}

export interface Habit {
  id: ID;
  name: string;
  emoji: string;
  days: DateStr[];
  createdAt: number;
}

export interface Txn {
  id: ID;
  type: 'in' | 'out';
  amount: number;
  category: string;
  note?: string;
  date: DateStr;
}

export interface SavingGoal {
  id: ID;
  name: string;
  target: number;
  saved: number;
  deadline?: DateStr;
}

export interface Course {
  id: ID;
  name: string;
  sks: number;
  grade: string;
  semester: number;
}

export interface AppData {
  version: 1;
  updatedAt: number;
  profile: Profile;
  settings: Settings;
  subjects: Subject[];
  tasks: Task[];
  sessions: FocusSession[];
  schedule: ScheduleItem[];
  decks: Deck[];
  cards: Card[];
  notes: Note[];
  tryouts: Tryout[];
  targets: Target[];
  raporSubjects: RaporSubject[];
  events: AgendaEvent[];
  checklist: ChecklistItem[];
  habits: Habit[];
  txns: Txn[];
  goals: SavingGoal[];
  courses: Course[];
}

export type CollectionKey = {
  [K in keyof AppData]: AppData[K] extends Array<{ id: ID }> ? K : never;
}[keyof AppData];

export type ItemOf<K extends CollectionKey> = AppData[K] extends Array<infer T> ? T : never;
