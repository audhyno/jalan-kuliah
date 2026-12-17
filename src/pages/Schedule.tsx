import { useEffect, useState } from 'react';
import { CalendarDays, MapPin, Plus, Trash2 } from 'lucide-react';
import { useData, useSubjectMap } from '../lib/store';
import type { ScheduleItem } from '../lib/types';
import { DAY_NAMES, DAY_SHORT, cn, isoDay } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Button, Card, EmptyState, Field, Input, Modal, PageHeader, Segmented } from '../components/ui';
import { SubjectSelect } from '../components/common';

const nowHM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

function ItemModal({ item, onClose }: { item: Partial<ScheduleItem> | null; onClose: () => void }) {
  const { update, remove } = useData();
  const subjects = useSubjectMap();
  const [form, setForm] = useState<Partial<ScheduleItem>>({});
  const [days, setDays] = useState<number[]>([]);
  useEffect(() => {
    setForm(item ?? {});
    setDays(item?.day ? [item.day] : []);
  }, [item]);
  if (!item) return null;
  const isNew = !item.id;
  const set = <K extends keyof ScheduleItem>(k: K, v: ScheduleItem[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = () => {
    const title = form.title?.trim() || (form.subjectId ? subjects.get(form.subjectId)?.name : '');
    if (!title) return toast('Isi nama kegiatan atau pilih mapel', 'error');
    if (!form.start || !form.end) return toast('Isi jam mulai dan selesai', 'error');
    if (form.end <= form.start) return toast('Jam selesai harus setelah jam mulai', 'error');
    if (!days.length) return toast('Pilih minimal satu hari', 'error');
    const base = { title, start: form.start, end: form.end, subjectId: form.subjectId, place: form.place?.trim() || undefined };
    if (isNew) {
      useData.getState().addMany('schedule', days.map((day) => ({ ...base, day })));
    } else {
      update('schedule', item.id!, { ...base, day: days[0] });
      if (days.length > 1) useData.getState().addMany('schedule', days.slice(1).map((day) => ({ ...base, day })));
    }
    toast('Jadwal disimpan');
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'Tambah jadwal' : 'Edit jadwal'}
      footer={
        <>
          {!isNew && (
            <Button
              variant="ghost"
              className="mr-auto !text-rose-600"
              onClick={async () => {
                if (await confirmDialog({ title: 'Hapus jadwal ini?', danger: true, confirmLabel: 'Hapus' })) {
                  remove('schedule', item.id!);
                  onClose();
                }
              }}
            >
              <Trash2 size={16} /> Hapus
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save}>Simpan</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Mapel">
          <SubjectSelect value={form.subjectId} onChange={(id) => set('subjectId', id)} emptyLabel="Lainnya (isi nama di bawah)" />
        </Field>
        <Field label="Nama kegiatan" hint="Kosongkan untuk memakai nama mapel">
          <Input value={form.title ?? ''} onChange={(e) => set('title', e.target.value)} placeholder="contoh: Bimbel UTBK, Ekskul Basket" />
        </Field>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Hari {isNew && '(bisa pilih lebih dari satu)'}</span>
          <div className="flex flex-wrap gap-1.5">
            {DAY_SHORT.map((d, i) => {
              const v = i + 1;
              const on = days.includes(v);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays((cur) => (on ? cur.filter((x) => x !== v) : [...cur, v].sort()))}
                  className={cn('h-9 w-12 rounded-lg text-sm font-semibold', on ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Mulai">
            <Input type="time" value={form.start ?? ''} onChange={(e) => set('start', e.target.value)} />
          </Field>
          <Field label="Selesai">
            <Input type="time" value={form.end ?? ''} onChange={(e) => set('end', e.target.value)} />
          </Field>
        </div>
        <Field label="Tempat (opsional)">
          <Input value={form.place ?? ''} onChange={(e) => set('place', e.target.value)} placeholder="contoh: Lab Fisika, Zoom" />
        </Field>
      </div>
    </Modal>
  );
}

function ItemCard({ s, onClick, now }: { s: ScheduleItem; onClick: () => void; now: boolean }) {
  const subjects = useSubjectMap();
  const color = subjects.get(s.subjectId ?? '')?.color ?? '#94a3b8';
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('w-full rounded-xl border-l-4 bg-slate-50 px-3 py-2 text-left transition hover:bg-slate-100 dark:bg-slate-800/50 dark:hover:bg-slate-800', now && 'ring-2 ring-indigo-500')}
      style={{ borderLeftColor: color }}
    >
      <div className="text-xs font-semibold text-slate-500 tabular-nums">
        {s.start}–{s.end} {now && <span className="ml-1 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] text-white">Sekarang</span>}
      </div>
      <div className="text-sm leading-snug font-bold">{s.title}</div>
      {s.place && (
        <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
          <MapPin size={11} /> {s.place}
        </div>
      )}
    </button>
  );
}

export default function Schedule() {
  const schedule = useData((s) => s.schedule);
  const [editing, setEditing] = useState<Partial<ScheduleItem> | null>(null);
  const [day, setDay] = useState(String(isoDay()));
  const today = isoDay();
  const hm = nowHM();
  const byDay = (d: number) => schedule.filter((s) => s.day === d).sort((a, b) => a.start.localeCompare(b.start));
  const isNow = (s: ScheduleItem) => s.day === today && s.start <= hm && hm < s.end;

  return (
    <>
      <PageHeader
        title="Jadwal Pelajaran"
        icon={<CalendarDays size={22} />}
        description="Susun jadwal sekolah, bimbel, dan belajar mandiri per minggu. Jadwal hari ini muncul di beranda."
        actions={
          <Button onClick={() => setEditing({ day: Number(day), start: '07:00', end: '08:30' })}>
            <Plus size={16} /> Tambah jadwal
          </Button>
        }
      />
      {schedule.length === 0 ? (
        <EmptyState
          icon={<CalendarDays size={26} />}
          title="Jadwal masih kosong"
          description="Masukkan jadwal pelajaran sekolah dan jadwal belajar mandirimu. Bisa sekaligus pilih beberapa hari."
          action={
            <Button onClick={() => setEditing({ day: today, start: '07:00', end: '08:30' })}>
              <Plus size={16} /> Tambah jadwal pertama
            </Button>
          }
        />
      ) : (
        <>
          {/* Mobile: per hari */}
          <div className="lg:hidden">
            <Segmented
              size="sm"
              className="mb-4 w-full"
              value={day}
              onChange={setDay}
              options={DAY_SHORT.map((d, i) => ({ value: String(i + 1), label: <span className={cn(i + 1 === today && 'text-indigo-600 dark:text-indigo-400')}>{d}</span> }))}
            />
            <Card>
              <h3 className="mb-3 font-bold">{DAY_NAMES[Number(day) - 1]}</h3>
              <div className="space-y-2">
                {byDay(Number(day)).map((s) => (
                  <ItemCard key={s.id} s={s} now={isNow(s)} onClick={() => setEditing(s)} />
                ))}
                {byDay(Number(day)).length === 0 && <p className="py-4 text-center text-sm text-slate-500">Tidak ada jadwal.</p>}
              </div>
            </Card>
          </div>
          {/* Desktop: grid mingguan */}
          <div className="hidden grid-cols-7 gap-3 lg:grid">
            {DAY_NAMES.map((name, i) => (
              <div key={name} className={cn('min-h-48 rounded-2xl border p-2.5', i + 1 === today ? 'border-indigo-300 bg-indigo-50/50 dark:border-indigo-500/40 dark:bg-indigo-500/5' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900')}>
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className={cn('text-sm font-bold', i + 1 === today && 'text-indigo-700 dark:text-indigo-300')}>{name}</span>
                  <button type="button" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800" aria-label={`Tambah jadwal ${name}`} onClick={() => setEditing({ day: i + 1, start: '07:00', end: '08:30' })}>
                    <Plus size={14} />
                  </button>
                </div>
                <div className="space-y-2">
                  {byDay(i + 1).map((s) => (
                    <ItemCard key={s.id} s={s} now={isNow(s)} onClick={() => setEditing(s)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      <ItemModal item={editing} onClose={() => setEditing(null)} />
    </>
  );
}
