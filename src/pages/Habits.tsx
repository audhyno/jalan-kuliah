import { useState } from 'react';
import { Flame, Pencil, Plus, Trash2 } from 'lucide-react';
import { useData } from '../lib/store';
import type { Habit } from '../lib/types';
import { HABIT_EMOJIS } from '../lib/defaults';
import { DAY_SHORT, addDays, cn, lastNDays, startOfWeek, streakOf, today } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Button, Card, EmptyState, Field, Input, Modal, PageHeader } from '../components/ui';
import { DayGrid } from '../components/charts';

const SUGGESTIONS = [
  ['📚', 'Belajar 1 jam'],
  ['💧', 'Minum 8 gelas air'],
  ['🏃', 'Olahraga 20 menit'],
  ['😴', 'Tidur sebelum jam 11'],
  ['📝', 'Latihan 10 soal UTBK'],
  ['📵', 'Tanpa medsos sebelum belajar'],
  ['🙏', 'Ibadah tepat waktu'],
  ['📖', 'Baca 10 halaman buku'],
];

function HabitModal({ habit, onClose }: { habit: Partial<Habit> | null; onClose: () => void }) {
  const { add, update } = useData();
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('📚');
  const [last, setLast] = useState<Partial<Habit> | null>(null);
  if (habit !== last) {
    setLast(habit);
    setName(habit?.name ?? '');
    setEmoji(habit?.emoji ?? '📚');
  }
  if (!habit) return null;
  const save = (n = name, e = emoji) => {
    if (!n.trim()) return toast('Isi nama kebiasaan', 'error');
    if (habit.id) update('habits', habit.id, { name: n.trim(), emoji: e });
    else add('habits', { name: n.trim(), emoji: e, days: [], createdAt: Date.now() });
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={habit.id ? 'Edit kebiasaan' : 'Kebiasaan baru'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={() => save()}>Simpan</Button>
        </>
      }
    >
      <Field label="Nama kebiasaan">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="contoh: Latihan 10 soal UTBK" onKeyDown={(e) => e.key === 'Enter' && save()} />
      </Field>
      <div className="mt-4">
        <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Ikon</span>
        <div className="flex flex-wrap gap-1.5">
          {HABIT_EMOJIS.map((e) => (
            <button key={e} type="button" onClick={() => setEmoji(e)} className={cn('h-10 w-10 rounded-xl text-xl', emoji === e ? 'bg-indigo-100 ring-2 ring-indigo-500 dark:bg-indigo-500/20' : 'bg-slate-100 dark:bg-slate-800')}>
              {e}
            </button>
          ))}
        </div>
      </div>
      {!habit.id && (
        <div className="mt-5">
          <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Atau pilih ide cepat</span>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map(([e, n]) => (
              <button key={n} type="button" onClick={() => save(n, e)} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:border-indigo-400 dark:border-slate-700">
                {e} {n}
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function Habits() {
  const habits = useData((s) => s.habits);
  const { update, remove } = useData();
  const [editing, setEditing] = useState<Partial<Habit> | null>(null);
  const t = today();
  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(), i));
  const grid = lastNDays(91);
  const doneToday = habits.filter((h) => h.days.includes(t)).length;

  const toggle = (h: Habit, d: string) => {
    if (d > t) return;
    update('habits', h.id, { days: h.days.includes(d) ? h.days.filter((x) => x !== d) : [...h.days, d] });
  };

  return (
    <>
      <PageHeader
        title="Kebiasaan"
        icon={<Flame size={22} />}
        description="Bangun rutinitas kecil yang konsisten. Centang setiap hari dan jaga streak-nya!"
        actions={
          <Button onClick={() => setEditing({})}>
            <Plus size={16} /> Kebiasaan baru
          </Button>
        }
      />
      {habits.length === 0 ? (
        <EmptyState
          icon={<Flame size={26} />}
          title="Belum ada kebiasaan"
          description="Mulai dari 1–3 kebiasaan kecil, misalnya latihan 10 soal UTBK setiap hari atau tidur sebelum jam 11."
          action={
            <Button onClick={() => setEditing({})}>
              <Plus size={16} /> Tambah kebiasaan
            </Button>
          }
        />
      ) : (
        <>
          <Card className="mb-5 flex items-center gap-4">
            <div className="text-4xl">{doneToday === habits.length ? '🏆' : '💪'}</div>
            <div>
              <div className="font-bold">
                {doneToday}/{habits.length} kebiasaan hari ini
              </div>
              <div className="text-sm text-slate-500">{doneToday === habits.length ? 'Sempurna! Semua kebiasaan hari ini selesai.' : 'Ayo selesaikan sisanya hari ini.'}</div>
            </div>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            {habits.map((h) => {
              const set = new Set(h.days);
              const streak = streakOf(set);
              const last30 = lastNDays(30).filter((d) => set.has(d)).length;
              return (
                <Card key={h.id}>
                  <div className="flex items-start gap-3">
                    <span className="text-3xl">{h.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold">{h.name}</h3>
                      <div className="mt-0.5 flex gap-3 text-xs text-slate-500">
                        <span className="font-semibold text-orange-600 dark:text-orange-400">🔥 {streak} hari streak</span>
                        <span>{Math.round((last30 / 30) * 100)}% dalam 30 hari</span>
                      </div>
                    </div>
                    <button type="button" className="p-1.5 text-slate-400 hover:text-indigo-600" aria-label="Edit" onClick={() => setEditing(h)}>
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                      aria-label="Hapus"
                      onClick={async () => {
                        if (await confirmDialog({ title: `Hapus "${h.name}"?`, message: 'Riwayat centangnya juga akan hilang.', danger: true, confirmLabel: 'Hapus' })) remove('habits', h.id);
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <div className="mt-4 grid grid-cols-7 gap-1.5">
                    {week.map((d, i) => {
                      const done = set.has(d);
                      const future = d > t;
                      return (
                        <button
                          key={d}
                          type="button"
                          disabled={future}
                          onClick={() => toggle(h, d)}
                          aria-pressed={done}
                          aria-label={`${DAY_SHORT[i]} ${d}`}
                          className={cn(
                            'flex flex-col items-center rounded-xl py-2 text-xs font-semibold transition',
                            done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700',
                            future && 'opacity-40',
                            d === t && !done && 'ring-2 ring-indigo-400',
                          )}
                        >
                          {DAY_SHORT[i]}
                          <span className="mt-0.5 text-sm">{done ? '✓' : Number(d.slice(8))}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4">
                    <div className="mb-1.5 text-[11px] font-semibold text-slate-400">13 minggu terakhir</div>
                    <DayGrid days={grid} active={(d) => (set.has(d) ? 1 : 0)} size={11} />
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
      <HabitModal habit={editing} onClose={() => setEditing(null)} />
    </>
  );
}
