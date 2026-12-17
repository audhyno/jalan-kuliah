import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, ChevronLeft, ChevronRight, ExternalLink, Pencil, Pin, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useData } from '../lib/store';
import type { AgendaEvent, EventCategory } from '../lib/types';
import { EVENT_CATEGORIES, makePresetEvents } from '../lib/defaults';
import { DAY_SHORT, MONTH_NAMES, addDays, cn, daysFromToday, formatDate, formatDateLong, formatShort, isoDay, relativeDay, toDateStr, today } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Button, Card, EmptyState, Field, Input, Modal, PageHeader, Segmented, Select, Textarea } from '../components/ui';

function EventModal({ ev, onClose }: { ev: Partial<AgendaEvent> | null; onClose: () => void }) {
  const { add, update } = useData();
  const [f, setF] = useState<Partial<AgendaEvent>>({});
  useEffect(() => setF(ev ?? {}), [ev]);
  if (!ev) return null;
  const set = <K extends keyof AgendaEvent>(k: K, v: AgendaEvent[K]) => setF((x) => ({ ...x, [k]: v }));
  const save = () => {
    if (!f.title?.trim()) return toast('Isi nama agenda', 'error');
    if (!f.date) return toast('Isi tanggal', 'error');
    if (f.endDate && f.endDate < f.date) return toast('Tanggal selesai harus setelah tanggal mulai', 'error');
    const data = { title: f.title.trim(), date: f.date, endDate: f.endDate || undefined, category: f.category ?? 'lainnya', notes: f.notes?.trim() || undefined, link: f.link?.trim() || undefined };
    if (ev.id) update('events', ev.id, data);
    else add('events', data);
    toast('Agenda disimpan');
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={ev.id ? 'Edit agenda' : 'Agenda baru'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save}>Simpan</Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Nama agenda" className="col-span-2">
          <Input value={f.title ?? ''} onChange={(e) => set('title', e.target.value)} placeholder="contoh: Ujian Akhir Semester, Tryout Akbar" />
        </Field>
        <Field label="Mulai">
          <Input type="date" value={f.date ?? ''} onChange={(e) => set('date', e.target.value)} />
        </Field>
        <Field label="Selesai (opsional)">
          <Input type="date" value={f.endDate ?? ''} min={f.date} onChange={(e) => set('endDate', e.target.value || undefined)} />
        </Field>
        <Field label="Kategori" className="col-span-2">
          <Select value={f.category ?? 'lainnya'} onChange={(e) => set('category', e.target.value as EventCategory)}>
            {(Object.keys(EVENT_CATEGORIES) as EventCategory[]).map((k) => (
              <option key={k} value={k}>
                {EVENT_CATEGORIES[k].label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Link (opsional)" className="col-span-2">
          <Input value={f.link ?? ''} onChange={(e) => set('link', e.target.value)} placeholder="https://…" />
        </Field>
        <Field label="Catatan" className="col-span-2">
          <Textarea value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} className="min-h-16" />
        </Field>
      </div>
    </Modal>
  );
}

function EventRow({ e, pinned, onEdit }: { e: AgendaEvent; pinned: boolean; onEdit: () => void }) {
  const { remove, patch } = useData();
  const t = today();
  const ongoing = e.date <= t && (e.endDate ?? e.date) >= t;
  const past = (e.endDate ?? e.date) < t;
  const days = daysFromToday(e.date);
  return (
    <li className={cn('flex gap-3 px-4 py-3', past && 'opacity-60')}>
      <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-xl py-1.5 text-center" style={{ backgroundColor: `${EVENT_CATEGORIES[e.category].color}18` }}>
        <span className="text-[10px] font-bold uppercase" style={{ color: EVENT_CATEGORIES[e.category].color }}>
          {formatDate(e.date, { month: 'short' })}
        </span>
        <span className="text-xl leading-none font-extrabold">{formatDate(e.date, { day: 'numeric' })}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{e.title}</span>
          {pinned && <Pin size={12} className="text-indigo-500" />}
        </div>
        <div className="mt-0.5 text-xs text-slate-500">
          {EVENT_CATEGORIES[e.category].label} · {formatShort(e.date)}
          {e.endDate ? ` – ${formatShort(e.endDate)}` : ''} ·{' '}
          <span className={cn('font-semibold', ongoing ? 'text-emerald-600 dark:text-emerald-400' : !past && days <= 7 ? 'text-amber-600 dark:text-amber-400' : '')}>
            {ongoing ? `Sedang berlangsung${e.endDate ? ` (berakhir ${relativeDay(e.endDate).toLowerCase()})` : ''}` : relativeDay(e.date)}
          </span>
        </div>
        {e.notes && <p className="mt-1 text-xs text-slate-500">{e.notes}</p>}
        {e.link && (
          <a href={e.link} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            {e.link.replace(/^https?:\/\//, '').slice(0, 40)} <ExternalLink size={11} />
          </a>
        )}
      </div>
      <div className="flex shrink-0 items-start">
        <button
          type="button"
          className={cn('p-1.5', pinned ? 'text-indigo-600' : 'text-slate-400 hover:text-indigo-600')}
          aria-label="Jadikan hitung mundur utama"
          title="Jadikan hitung mundur utama"
          onClick={() => patch((d) => ({ profile: { ...d.profile, countdownEventId: pinned ? undefined : e.id } }))}
        >
          <Pin size={15} />
        </button>
        <button type="button" className="p-1.5 text-slate-400 hover:text-indigo-600" aria-label="Edit" onClick={onEdit}>
          <Pencil size={15} />
        </button>
        <button
          type="button"
          className="p-1.5 text-slate-400 hover:text-rose-600"
          aria-label="Hapus"
          onClick={async () => {
            if (await confirmDialog({ title: `Hapus "${e.title}"?`, danger: true, confirmLabel: 'Hapus' })) remove('events', e.id);
          }}
        >
          <Trash2 size={15} />
        </button>
      </div>
    </li>
  );
}

function MonthCalendar({ events, onPick, picked }: { events: AgendaEvent[]; onPick: (d: string) => void; picked: string }) {
  const tasks = useData((s) => s.tasks);
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const first = new Date(cursor.y, cursor.m, 1);
  const startStr = addDays(toDateStr(first), -(isoDay(first) - 1));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(startStr, i));
  const t = today();
  const go = (delta: number) => setCursor((c) => {
    const d = new Date(c.y, c.m + delta, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => go(-1)} aria-label="Bulan sebelumnya">
          <ChevronLeft size={18} />
        </button>
        <div className="font-bold">
          {MONTH_NAMES[cursor.m]} {cursor.y}
        </div>
        <button type="button" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => go(1)} aria-label="Bulan berikutnya">
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400">
        {DAY_SHORT.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d) => {
          const inMonth = Number(d.slice(5, 7)) - 1 === cursor.m;
          const evs = events.filter((e) => e.date <= d && (e.endDate ?? e.date) >= d);
          const dueTasks = tasks.filter((x) => !x.done && x.due === d).length;
          return (
            <button
              key={d}
              type="button"
              onClick={() => onPick(d)}
              className={cn(
                'flex min-h-14 flex-col items-center rounded-xl p-1 text-sm transition sm:min-h-20',
                !inMonth && 'opacity-35',
                picked === d ? 'bg-indigo-600 text-white' : d === t ? 'bg-indigo-50 font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'hover:bg-slate-100 dark:hover:bg-slate-800',
              )}
            >
              <span className="tabular-nums">{Number(d.slice(8))}</span>
              <span className="mt-1 flex flex-wrap justify-center gap-0.5">
                {evs.slice(0, 4).map((e) => (
                  <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: picked === d ? '#fff' : EVENT_CATEGORIES[e.category].color }} />
                ))}
                {dueTasks > 0 && <span className={cn('h-1.5 w-1.5 rotate-45', picked === d ? 'bg-white' : 'bg-rose-500')} />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
        {(Object.keys(EVENT_CATEGORIES) as EventCategory[]).map((k) => (
          <span key={k} className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: EVENT_CATEGORIES[k].color }} />
            {EVENT_CATEGORIES[k].label}
          </span>
        ))}
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rotate-45 bg-rose-500" /> Deadline tugas
        </span>
      </div>
    </Card>
  );
}

export default function Agenda() {
  const d = useData();
  const [editing, setEditing] = useState<Partial<AgendaEvent> | null>(null);
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [cat, setCat] = useState<EventCategory | 'all'>('all');
  const [showPast, setShowPast] = useState(false);
  const [picked, setPicked] = useState(today());
  const t = today();

  const events = useMemo(() => d.events.filter((e) => cat === 'all' || e.category === cat).sort((a, b) => a.date.localeCompare(b.date)), [d.events, cat]);
  const ongoing = events.filter((e) => e.date <= t && (e.endDate ?? e.date) >= t);
  const upcoming = events.filter((e) => e.date > t);
  const past = events.filter((e) => (e.endDate ?? e.date) < t).reverse();
  const pinnedId = d.profile.countdownEventId;
  const hero = d.events.find((e) => e.id === pinnedId) ?? upcoming.find((e) => /pelaksanaan utbk/i.test(e.title)) ?? upcoming[0];
  const hasPresets = d.events.some((e) => e.preset);

  const dayEvents = d.events.filter((e) => e.date <= picked && (e.endDate ?? e.date) >= picked);
  const dayTasks = d.tasks.filter((x) => x.due === picked);

  const Section = ({ title, list }: { title: string; list: AgendaEvent[] }) =>
    list.length ? (
      <Card className="!p-0 overflow-hidden">
        <div className="border-b border-slate-100 px-4 py-2.5 text-sm font-bold dark:border-slate-800">
          {title} <span className="text-slate-400">{list.length}</span>
        </div>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {list.map((e) => (
            <EventRow key={e.id} e={e} pinned={e.id === pinnedId} onEdit={() => setEditing(e)} />
          ))}
        </ul>
      </Card>
    ) : null;

  return (
    <>
      <PageHeader
        title="Agenda & SNPMB"
        icon={<CalendarClock size={22} />}
        description="Tanggal penting seleksi masuk PTN, ujian sekolah, dan beasiswa. Jadwal resmi SNPMB 2027 sudah dimasukkan (sumber: snpmb.id)."
        actions={
          <>
            {!hasPresets && (
              <Button
                variant="secondary"
                onClick={() => {
                  d.addMany('events', makePresetEvents());
                  toast('Jadwal SNPMB 2027 dipulihkan');
                }}
              >
                <RotateCcw size={16} /> Jadwal SNPMB 2027
              </Button>
            )}
            <Button onClick={() => setEditing({ date: view === 'calendar' ? picked : t, category: 'sekolah' })}>
              <Plus size={16} /> Agenda baru
            </Button>
          </>
        }
      />

      {hero && (
        <div className="mb-5 flex flex-wrap items-center gap-4 rounded-3xl bg-gradient-to-r from-indigo-600 to-violet-600 p-5 text-white">
          <div className="text-center">
            <div className="text-5xl font-extrabold tabular-nums">{Math.max(0, daysFromToday(hero.date))}</div>
            <div className="text-xs font-semibold text-indigo-100">hari lagi</div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold tracking-wide text-indigo-100 uppercase">{pinnedId ? 'Hitung mundur utama' : 'Agenda besar berikutnya'}</div>
            <div className="text-xl font-bold">{hero.title}</div>
            <div className="text-sm text-indigo-100">
              {formatDateLong(hero.date)}
              {hero.endDate ? ` – ${formatShort(hero.endDate)}` : ''}
            </div>
          </div>
          <p className="text-xs text-indigo-100">Klik ikon 📌 pada agenda untuk mengganti hitung mundur.</p>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: 'list', label: 'Daftar' },
            { value: 'calendar', label: 'Kalender' },
          ]}
        />
        <div className="thin-scroll flex gap-1.5 overflow-x-auto">
          {(['all', ...Object.keys(EVENT_CATEGORIES)] as (EventCategory | 'all')[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setCat(k)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1 text-xs font-semibold',
                cat === k ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300',
              )}
            >
              {k === 'all' ? 'Semua' : EVENT_CATEGORIES[k].label}
            </button>
          ))}
        </div>
      </div>

      {view === 'list' ? (
        events.length === 0 ? (
          <EmptyState icon={<CalendarClock size={26} />} title="Belum ada agenda" description="Tambahkan tanggal ujian, tryout, atau pendaftaran beasiswa." />
        ) : (
          <div className="space-y-4">
            <Section title="Sedang berlangsung" list={ongoing} />
            <Section title="Mendatang" list={upcoming} />
            {past.length > 0 && (
              <div>
                <Button variant="ghost" size="sm" onClick={() => setShowPast(!showPast)}>
                  {showPast ? 'Sembunyikan' : 'Tampilkan'} agenda yang sudah lewat ({past.length})
                </Button>
                {showPast && (
                  <div className="mt-2">
                    <Section title="Sudah lewat" list={past} />
                  </div>
                )}
              </div>
            )}
          </div>
        )
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <MonthCalendar events={events} picked={picked} onPick={setPicked} />
          <Card>
            <h3 className="mb-3 font-bold">{formatDateLong(picked)}</h3>
            {dayEvents.length === 0 && dayTasks.length === 0 ? (
              <p className="text-sm text-slate-500">Tidak ada agenda atau deadline.</p>
            ) : (
              <ul className="space-y-2.5">
                {dayEvents.map((e) => (
                  <li key={e.id} className="flex gap-2">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: EVENT_CATEGORIES[e.category].color }} />
                    <button type="button" className="text-left" onClick={() => setEditing(e)}>
                      <div className="text-sm font-semibold">{e.title}</div>
                      <div className="text-xs text-slate-500">{EVENT_CATEGORIES[e.category].label}</div>
                    </button>
                  </li>
                ))}
                {dayTasks.map((x) => (
                  <li key={x.id} className="flex gap-2">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rotate-45 bg-rose-500" />
                    <a href={`#/tugas?id=${x.id}`} className={cn('text-sm font-semibold', x.done && 'line-through opacity-60')}>
                      {x.title}
                      <span className="block text-xs font-normal text-slate-500">Deadline tugas</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <Button variant="soft" size="sm" className="mt-4" onClick={() => setEditing({ date: picked, category: 'sekolah' })}>
              <Plus size={14} /> Agenda di tanggal ini
            </Button>
          </Card>
        </div>
      )}
      <EventModal ev={editing} onClose={() => setEditing(null)} />
    </>
  );
}
