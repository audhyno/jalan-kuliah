import type { AppData, FocusSession, Subtest, Tryout } from './types';
import { SUBTESTS } from './defaults';
import { avg, streakOf, toDateStr, today } from './utils';

export const sessionDay = (s: FocusSession) => toDateStr(new Date(s.start));

export const minutesByDay = (sessions: FocusSession[]) => {
  const m = new Map<string, number>();
  for (const s of sessions) m.set(sessionDay(s), (m.get(sessionDay(s)) ?? 0) + s.minutes);
  return m;
};

export const todayMinutes = (sessions: FocusSession[]) => minutesByDay(sessions).get(today()) ?? 0;

export const studyStreak = (sessions: FocusSession[]) => streakOf(new Set(sessions.map(sessionDay)));

export const tryoutScores = (t: Tryout) => SUBTESTS.map((s) => t.scores[s.key]).filter((v): v is number => typeof v === 'number');

export const tryoutAverage = (t: Tryout) => {
  const v = tryoutScores(t);
  return v.length ? avg(v) : null;
};

export const sortedTryouts = (tryouts: Tryout[]) => [...tryouts].sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));

export const latestTryout = (tryouts: Tryout[]) => sortedTryouts(tryouts).at(-1);

/** Rata-rata per subtes dari N tryout terakhir */
export const subtestAverages = (tryouts: Tryout[], lastN = 3) => {
  const recent = sortedTryouts(tryouts).slice(-lastN);
  return SUBTESTS.map((s) => {
    const vals = recent.map((t) => t.scores[s.key]).filter((v): v is number => typeof v === 'number');
    return { ...s, value: vals.length ? avg(vals) : null };
  });
};

export const weakestSubtest = (tryouts: Tryout[]): { key: Subtest; name: string; value: number } | null => {
  const list = subtestAverages(tryouts).filter((s) => s.value != null) as { key: Subtest; name: string; value: number }[];
  if (!list.length) return null;
  return list.reduce((a, b) => (b.value < a.value ? b : a));
};

export const dueCardCount = (d: Pick<AppData, 'cards'>) => {
  const t = today();
  return d.cards.filter((c) => c.due <= t).length;
};

export const targetGoal = (d: Pick<AppData, 'profile' | 'targets'>) => {
  if (d.profile.targetAvg) return d.profile.targetAvg;
  const first = [...d.targets].sort((a, b) => a.order - b.order).find((t) => t.targetScore);
  return first?.targetScore;
};
