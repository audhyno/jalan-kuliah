import { useEffect, useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, CloudRain, Headphones, History, Pause, Play, Plus, RotateCcw, Settings2, SkipForward, Timer, Trash2, Volume2, Waves } from 'lucide-react';
import { useData, useSubjectMap } from '../lib/store';
import { formatClock, MODE_LABEL, secondsLeft, useTimer, type TimerMode } from '../lib/timer';
import { NOISE_LABELS, useAmbient, type NoiseType } from '../lib/sound';
import { minutesByDay, sessionDay, studyStreak, todayMinutes } from '../lib/stats';
import { DAY_SHORT, cn, formatDate, formatDateLong, formatMinutes, formatShort, formatTime, isoDay, lastNDays, parseDate, today, toNum } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Button, Card, CardTitle, EmptyState, Field, Input, Modal, PageHeader, Progress, Segmented, StatTile, Textarea, Toggle } from '../components/ui';
import { BarList, ColumnChart } from '../components/charts';
import { SubjectSelect, SubjectTag } from '../components/common';

const RING = 2 * Math.PI * 120;

function TimerRing() {
  const t = useTimer();
  const [, force] = useState(0);
  useEffect(() => {
    if (t.status !== 'running') return;
    const id = setInterval(() => force((n) => n + 1), 250);
    return () => clearInterval(id);
  }, [t.status]);
  const left = secondsLeft(t);
  const progress = t.duration ? 1 - left / t.duration : 0;
  const color = t.mode === 'focus' ? '#6366f1' : '#10b981';
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[300px]">
      <svg viewBox="0 0 260 260" className="h-full w-full -rotate-90">
        <circle cx="130" cy="130" r="120" fill="none" strokeWidth="10" className="stroke-slate-100 dark:stroke-slate-800" />
        <circle
          cx="130"
          cy="130"
          r="120"
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={RING}
          strokeDashoffset={RING * (1 - progress)}
          style={{ transition: 'stroke-dashoffset 0.3s linear' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-sm font-semibold" style={{ color }}>
          {MODE_LABEL[t.mode]}
        </span>
        <span className="text-6xl font-extrabold tracking-tight tabular-nums sm:text-7xl">{formatClock(left)}</span>
        <span className="mt-1 text-xs text-slate-500">{t.status === 'paused' ? 'Dijeda' : t.status === 'running' ? 'Berjalan…' : 'Siap'}</span>
      </div>
    </div>
  );
}

function AmbientPanel() {
  const { playing, play, stop, volume, setVolume } = useAmbient();
  const icons: Record<NoiseType, React.ReactNode> = {
    white: <Waves size={16} />,
    pink: <Waves size={16} />,
    brown: <Waves size={16} />,
    rain: <CloudRain size={16} />,
  };
  return (
    <Card>
      <CardTitle icon={<Headphones size={18} />} title="Suara fokus" subtitle="Suara latar untuk menutupi bising sekitar" />
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(NOISE_LABELS) as NoiseType[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => (playing === k ? stop() : play(k))}
            className={cn(
              'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition',
              playing === k ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 hover:border-indigo-300 dark:border-slate-700',
            )}
          >
            {icons[k]}
            {NOISE_LABELS[k]}
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Volume2 size={16} className="text-slate-400" />
        <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full accent-indigo-600" aria-label="Volume" />
      </div>
    </Card>
  );
}

function TimerSettings() {
  const p = useData((s) => s.settings.pomodoro);
  const patch = useData((s) => s.patch);
  const set = (k: keyof typeof p, v: number | boolean) => {
    patch((d) => ({ settings: { ...d.settings, pomodoro: { ...d.settings.pomodoro, [k]: v } } }));
    setTimeout(() => useTimer.getState().syncDuration(), 0);
  };
  const num = (k: 'focus' | 'short' | 'long' | 'longEvery', label: string, max: number) => (
    <Field label={label}>
      <Input type="number" min={1} max={max} value={p[k]} onChange={(e) => set(k, Math.max(1, Math.min(max, toNum(e.target.value) ?? 1)))} />
    </Field>
  );
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {num('focus', 'Fokus (menit)', 180)}
        {num('short', 'Istirahat pendek', 60)}
        {num('long', 'Istirahat panjang', 90)}
        {num('longEvery', 'Panjang tiap … sesi', 12)}
      </div>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        <Toggle label="Otomatis mulai istirahat" checked={p.autoStartBreak} onChange={(v) => set('autoStartBreak', v)} />
        <Toggle label="Otomatis mulai fokus setelah istirahat" checked={p.autoStartFocus} onChange={(v) => set('autoStartFocus', v)} />
        <Toggle label="Bunyi lonceng saat selesai" checked={p.sound} onChange={(v) => set('sound', v)} />
        <Toggle label="Notifikasi browser" description="Muncul walau tab sedang tidak dibuka" checked={p.notify} onChange={(v) => set('notify', v)} />
      </div>
    </div>
  );
}

function ManualLogModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const add = useData((s) => s.add);
  const [date, setDate] = useState(today());
  const [minutes, setMinutes] = useState('60');
  const [subjectId, setSubjectId] = useState<string>();
  const [note, setNote] = useState('');
  const save = () => {
    const m = toNum(minutes);
    if (!m || m <= 0) return toast('Isi jumlah menit dulu', 'error');
    const start = parseDate(date);
    start.setHours(new Date().getHours(), new Date().getMinutes());
    add('sessions', { start: start.getTime(), minutes: Math.round(m), subjectId, note: note.trim() || undefined, kind: 'manual' });
    toast(`${formatMinutes(m)} belajar dicatat 👍`);
    setNote('');
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Catat waktu belajar manual"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save}>Simpan</Button>
        </>
      }
    >
      <p className="mb-4 text-sm text-slate-500">Misalnya belajar di bimbel, sekolah, atau lupa nyalain timer.</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tanggal">
          <Input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Durasi (menit)">
          <Input type="number" min={1} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        </Field>
        <Field label="Mapel" className="col-span-2">
          <SubjectSelect value={subjectId} onChange={setSubjectId} />
        </Field>
        <Field label="Catatan (opsional)" className="col-span-2">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="contoh: latihan soal PK bab peluang" className="min-h-16" />
        </Field>
      </div>
    </Modal>
  );
}

function StatsTab() {
  const sessions = useData((s) => s.sessions);
  const goal = useData((s) => s.settings.dailyGoal);
  const subjects = useSubjectMap();
  const [range, setRange] = useState<'7' | '30' | '90'>('7');
  const days = lastNDays(Number(range));
  const byDay = minutesByDay(sessions);
  const inRange = sessions.filter((s) => sessionDay(s) >= days[0]);
  const total = inRange.reduce((a, b) => a + b.minutes, 0);
  const activeDays = days.filter((d) => (byDay.get(d) ?? 0) > 0).length;
  const best = days.reduce((a, d) => ((byDay.get(d) ?? 0) > (byDay.get(a) ?? 0) ? d : a), days[0]);
  const [table, setTable] = useState(false);

  const data = days.map((d) => ({
    label: range === '7' ? DAY_SHORT[isoDay(parseDate(d)) - 1] : formatDate(d, { day: 'numeric' }),
    value: byDay.get(d) ?? 0,
    detail: formatDate(d, { weekday: 'short', day: 'numeric', month: 'short' }),
  }));

  const bySubject = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of inRange) m.set(s.subjectId ?? '', (m.get(s.subjectId ?? '') ?? 0) + s.minutes);
    return [...m.entries()]
      .map(([id, v]) => ({ key: id || 'none', label: subjects.get(id)?.name ?? 'Tanpa mapel', value: v, hint: `${Math.round((v / Math.max(1, total)) * 100)}% dari total` }))
      .sort((a, b) => b.value - a.value);
  }, [inRange, subjects, total]);

  return (
    <div className="space-y-5">
      <Segmented
        value={range}
        onChange={setRange}
        options={[
          { value: '7', label: '7 hari' },
          { value: '30', label: '30 hari' },
          { value: '90', label: '90 hari' },
        ]}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Total fokus" value={formatMinutes(total)} />
        <StatTile label="Rata-rata / hari" value={formatMinutes(total / days.length)} />
        <StatTile label="Hari aktif" value={`${activeDays}/${days.length}`} />
        <StatTile label="Streak saat ini" value={`${studyStreak(sessions)} hari`} sub={byDay.get(best) ? `Terbaik: ${formatShort(best)}` : undefined} />
      </div>
      <Card>
        <CardTitle
          icon={<BarChart3 size={18} />}
          title="Menit fokus per hari"
          action={
            <Button size="sm" variant="ghost" onClick={() => setTable(!table)}>
              {table ? 'Lihat grafik' : 'Lihat tabel'}
            </Button>
          }
        />
        {table ? (
          <div className="thin-scroll max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-slate-500">
                <tr>
                  <th className="py-1.5">Tanggal</th>
                  <th className="py-1.5 text-right">Menit</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {[...data].reverse().map((d) => (
                  <tr key={d.detail} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="py-1.5">{d.detail}</td>
                    <td className="py-1.5 text-right font-semibold">{d.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <ColumnChart data={data} highlightIndex={data.length - 1} reference={{ label: 'Target', value: goal }} format={(v) => `${Math.round(v)}m`} ariaLabel="Menit fokus per hari" height={220} />
        )}
      </Card>
      <Card>
        <CardTitle title="Per mapel" subtitle="Mapel mana yang paling banyak kamu pelajari" />
        {bySubject.length ? <BarList rows={bySubject} format={(v) => formatMinutes(v)} /> : <p className="text-sm text-slate-500">Belum ada data di rentang ini.</p>}
      </Card>
    </div>
  );
}

function HistoryTab() {
  const sessions = useData((s) => s.sessions);
  const remove = useData((s) => s.remove);
  const add = useData((s) => s.add);
  const groups = useMemo(() => {
    const m = new Map<string, typeof sessions>();
    [...sessions].sort((a, b) => b.start - a.start).forEach((s) => {
      const d = sessionDay(s);
      m.set(d, [...(m.get(d) ?? []), s]);
    });
    return [...m.entries()].slice(0, 60);
  }, [sessions]);
  if (!sessions.length) return <EmptyState icon={<History size={26} />} title="Belum ada riwayat" description="Sesi fokus yang selesai akan tercatat otomatis di sini." />;
  return (
    <div className="space-y-4">
      {groups.map(([day, list]) => (
        <Card key={day} className="!p-0">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-sm dark:border-slate-800">
            <span className="font-bold">{formatDateLong(day)}</span>
            <span className="font-semibold text-slate-500">{formatMinutes(list.reduce((a, b) => a + b.minutes, 0))}</span>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className="w-12 text-xs text-slate-500 tabular-nums">{formatTime(s.start)}</span>
                <span className="text-sm font-semibold">{formatMinutes(s.minutes)}</span>
                <SubjectTag id={s.subjectId} />
                {s.kind === 'manual' && <span className="text-[11px] text-slate-400">manual</span>}
                <span className="min-w-0 flex-1 truncate text-xs text-slate-500">{s.note}</span>
                <button
                  type="button"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                  aria-label="Hapus sesi"
                  onClick={() => {
                    remove('sessions', s.id);
                    toast('Sesi dihapus', 'info', { label: 'Urungkan', onClick: () => add('sessions', s) });
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}

export default function Focus() {
  const t = useTimer();
  const sessions = useData((s) => s.sessions);
  const goal = useData((s) => s.settings.dailyGoal);
  const longEvery = useData((s) => s.settings.pomodoro.longEvery);
  const [tab, setTab] = useState<'timer' | 'stats' | 'history'>('timer');
  const [manual, setManual] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const focusToday = todayMinutes(sessions);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (tab !== 'timer' || ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        const s = useTimer.getState();
        if (s.status === 'running') s.pause();
        else if (s.status === 'paused') s.resume();
        else s.start();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab]);

  const finish = async () => {
    const ok = await confirmDialog({ title: 'Akhiri sesi sekarang?', message: 'Menit yang sudah berjalan akan dicatat sebagai waktu belajar.', confirmLabel: 'Akhiri & catat' });
    if (!ok) return;
    const m = useTimer.getState().finishEarly();
    toast(m ? `${m} menit fokus dicatat 👍` : 'Sesi kurang dari 1 menit, tidak dicatat', m ? 'success' : 'info');
  };

  return (
    <>
      <PageHeader
        title="Timer Fokus"
        icon={<Timer size={22} />}
        description="Teknik Pomodoro: fokus penuh 25 menit, lalu istirahat sebentar. Waktu fokus otomatis tercatat."
        actions={
          <Button variant="secondary" onClick={() => setManual(true)}>
            <Plus size={16} /> Catat manual
          </Button>
        }
      />
      <Segmented
        className="mb-5"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'timer', label: 'Timer' },
          { value: 'stats', label: 'Statistik' },
          { value: 'history', label: 'Riwayat' },
        ]}
      />

      {tab === 'timer' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <Card className="flex flex-col items-center gap-5 !py-8">
            <Segmented<TimerMode>
              size="sm"
              value={t.mode}
              onChange={(m) => t.setMode(m)}
              options={[
                { value: 'focus', label: 'Fokus' },
                { value: 'short', label: 'Istirahat' },
                { value: 'long', label: 'Istirahat Panjang' },
              ]}
            />
            <TimerRing />
            <div className="flex items-center gap-1.5" aria-label={`Sesi ke-${(t.completedFocus % longEvery) + 1} dari ${longEvery}`}>
              {Array.from({ length: longEvery }, (_, i) => (
                <span key={i} className={cn('h-2 w-6 rounded-full', i < t.completedFocus % longEvery ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700')} />
              ))}
            </div>
            <div className="w-full max-w-xs">
              <SubjectSelect value={t.subjectId} onChange={(id) => t.setSubject(id)} emptyLabel="Pilih mapel (opsional)" />
            </div>
            <div className="flex items-center gap-3">
              <Button variant="secondary" size="lg" className="!px-3" onClick={() => t.reset()} aria-label="Reset" title="Reset">
                <RotateCcw size={20} />
              </Button>
              {t.status === 'running' ? (
                <Button size="lg" className="w-40" onClick={() => t.pause()}>
                  <Pause size={20} /> Jeda
                </Button>
              ) : t.status === 'paused' ? (
                <Button size="lg" className="w-40" onClick={() => t.resume()}>
                  <Play size={20} /> Lanjut
                </Button>
              ) : (
                <Button size="lg" className="w-40" onClick={() => t.start()}>
                  <Play size={20} /> Mulai
                </Button>
              )}
              <Button variant="secondary" size="lg" className="!px-3" onClick={() => t.skip()} aria-label="Lewati" title="Lewati">
                <SkipForward size={20} />
              </Button>
            </div>
            {t.mode === 'focus' && t.status !== 'idle' && (
              <Button variant="ghost" size="sm" onClick={finish}>
                <CheckCircle2 size={14} /> Selesai lebih awal & catat
              </Button>
            )}
            <p className="text-xs text-slate-400">
              Tekan <b>Spasi</b> untuk mulai/jeda
            </p>
          </Card>

          <div className="space-y-5">
            <Card>
              <CardTitle title="Progres hari ini" />
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold">{formatMinutes(focusToday)}</span>
                <span className="text-sm text-slate-500">dari {formatMinutes(goal)}</span>
              </div>
              <Progress value={(focusToday / Math.max(1, goal)) * 100} />
              <p className="mt-2 text-xs text-slate-500">{focusToday >= goal ? 'Target hari ini tercapai! 🎉' : `${formatMinutes(goal - focusToday)} lagi menuju target`}</p>
            </Card>
            <AmbientPanel />
            <Card>
              <button type="button" className="flex w-full items-center justify-between font-bold" onClick={() => setShowSettings(!showSettings)}>
                <span className="flex items-center gap-2">
                  <Settings2 size={18} className="text-indigo-600 dark:text-indigo-400" /> Pengaturan timer
                </span>
                <span className="text-xs font-semibold text-slate-500">{showSettings ? 'Tutup' : 'Buka'}</span>
              </button>
              {showSettings && (
                <div className="mt-4">
                  <TimerSettings />
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
      {tab === 'stats' && <StatsTab />}
      {tab === 'history' && <HistoryTab />}
      <ManualLogModal open={manual} onClose={() => setManual(false)} />
    </>
  );
}
