import type { Card } from './types';
import { addDays, today } from './utils';

/** Penilaian saat mengulang kartu */
export type Rating = 0 | 1 | 2 | 3; // 0 Lupa, 1 Sulit, 2 Bisa, 3 Mudah

export const RATING_LABEL: Record<Rating, string> = { 0: 'Lupa', 1: 'Sulit', 2: 'Bisa', 3: 'Mudah' };

/** Algoritma pengulangan berjarak (varian SM-2 yang disederhanakan) */
export function review(card: Card, rating: Rating): Partial<Card> {
  let { ease, interval, reps, lapses } = card;
  if (rating === 0) {
    lapses += 1;
    reps = 0;
    interval = 0;
    ease = Math.max(1.3, ease - 0.2);
  } else {
    reps += 1;
    if (reps === 1) interval = rating === 3 ? 3 : 1;
    else if (reps === 2) interval = rating === 1 ? 3 : rating === 2 ? 4 : 6;
    else interval = Math.round(interval * (rating === 1 ? 1.2 : rating === 2 ? ease : ease * 1.3));
    if (rating === 1) ease = Math.max(1.3, ease - 0.15);
    if (rating === 3) ease = ease + 0.15;
    interval = Math.max(1, Math.min(interval, 365));
  }
  return { ease, interval, reps, lapses, due: addDays(today(), interval) };
}

/** Perkiraan interval berikutnya untuk ditampilkan di tombol */
export const previewInterval = (card: Card, rating: Rating) => {
  const r = review(card, rating);
  const d = r.interval ?? 0;
  return d === 0 ? '<1 hr' : d < 30 ? `${d} hr` : d < 365 ? `${Math.round(d / 30)} bln` : '1 thn';
};

export const newCardFields = () => ({ due: today(), interval: 0, ease: 2.5, reps: 0, lapses: 0, createdAt: Date.now() });

export const isDue = (c: Card) => c.due <= today();
