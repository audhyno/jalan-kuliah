import { useMemo } from 'react';
import {
  ArrowRight, CalendarClock, CheckSquare, Clock, Flame, GraduationCap, Layers, LineChart as LineIcon, Play, Plus, Quote, Target, Timer,
} from 'lucide-react';
import { useData, useSubjectMap } from '../lib/store';
import { navigate } from '../lib/router';
import { useTimer } from '../lib/timer';
import { EVENT_CATEGORIES, QUOTES } from '../lib/defaults';
import { dueCardCount, latestTryout, minutesByDay, studyStreak, targetGoal, todayMinutes, tryoutAverage, weakestSubtest } from '../lib/stats';
import { DAY_SHORT, cn, daysFromToday, formatDateLong, formatMinutes, formatNumber, formatShort, greeting, isoDay, lastNDays, parseDate, relativeDay, today } from '../lib/utils';
import { Button, Card, CardTitle, Checkbox, Dot, Progress, StatTile } from '../components/ui';
import { ColumnChart } from '../components/charts';
import { SubjectTag } from '../components/common';

export default function Dashboard() {
  const d = useData();
  const subjects = useSubjectMap();
  const t = today();

  const focusToday = todayMinutes(d.sessions);
  const streak = studyStreak(d.sessions);
  const due = dueCardCount(d);
  const openTasks = d.tasks.filter((x) => !x.done);
  const overdue = openTasks.filter((x) => x.due && x.due < t).length;
  const dueToday = openTasks.filter((x) => x.due === t).length;

  const quote = QUOTES[Math.floor(parseDate(t).getTime() / 86_400_000) % QUOTES.length];

  const countdown = useMemo(() => {
    const pinned = d.events.find((e) => e.id === d.profile.countdownEventId);
    if (pinned) return pinned;
    return [...d.events].filter((e) => e.date >= t).sort((a, b) => {
      const pa = /pelaksanaan utbk/i.test(a.title) ? 0 : 1;
      const pb = /pelaksanaan utbk/i.test(b.title) ? 0 : 1;
      return pa - pb || a.date.localeCompare(b.date);
    })[0];
  }, [d.events, d.profile.countdownEventId, t]);

  const upcomingEvents = useMemo(
    () =>
      [...d.events]
        .filter((e) => (e.endDate ?? e.date) >= t)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 4),
    [d.events, t],
  );

  const todaySchedule = d.schedule.filter((s) => s.day === isoDay()).sort((a, b) => a.start.localeCompare(b.start));

  const upcomingTasks = [...openTasks]
    .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999') || (a.priority === 'high' ? -1 : 1))
    .slice(0, 5);

  const week = lastNDays(7);
  const byDay = minutesByDay(d.sessions);
  const weekData = week.map((day) => ({ label: DAY_SHORT[isoDay(parseDate(day)) - 1], value: byDay.get(day) ?? 0, detail: formatShort(day) }));

  const last = latestTryout(d.tryouts);
  const lastAvg = last ? tryoutAverage(last) : null;
  const goal = targetGoal(d);
  const weak = weakestSubtest(d.tryouts);

  const timer = useTimer();
  const startFocus = () => {
    if (timer.mode !== 'focus') timer.setMode('focus');
    useTimer.getState().start();
    navigate('fokus');
  };

  const countdownDays = countdown ? daysFromToday(countdown.date) : 0;

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 p-5 text-white shadow-lg shadow-indigo-600/20 sm:p-7">
        <div className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="relative grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="text-sm font-medium text-indigo-100">{formatDateLong(t)}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {greeting()}
              {d.profile.name ? `, ${d.profile.name}` : ''}! 👋
            </h1>
            <p className="mt-3 flex max-w-xl gap-2 text-sm text-indigo-50/90">
              <Quote size={16} className="mt-0.5 shrink-0 opacity-70" />
              <span>{quote}</span>
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={startFocus} className="!bg-white !text-indigo-700 hover:!bg-indigo-50">
                <Play size={16} /> {timer.status === 'idle' ? 'Mulai Fokus' : 'Lihat Timer'}
              </Button>
              <Button variant="ghost" className="!bg-white/15 !text-white hover:!bg-white/25" onClick={() => navigate('tugas?baru=1')}>
                <Plus size={16} /> Tugas
              </Button>
              <Button variant="ghost" className="!bg-white/15 !text-white hover:!bg-white/25" onClick={() => navigate('tryout?baru=1')}>
                <Plus size={16} /> Skor Tryout
              </Button>
            </div>
          </div>
          {countdown && (
            <button
              type="button"
              onClick={() => navigate('agenda')}
              className="rounded-2xl bg-white/15 p-4 text-left backdrop-blur transition hover:bg-white/20 md:min-w-56"
            >
              <div className="text-xs font-semibold tracking-wide text-indigo-100 uppercase">Hitung mundur</div>
              <div className="mt-1 text-4xl font-extrabold tabular-nums">
                {countdownDays > 0 ? countdownDays : countdownDays === 0 ? 'Hari ini' : '✓'}
                {countdownDays > 0 && <span className="ml-1 text-base font-bold">hari</span>}
              </div>
              <div className="mt-1 line-clamp-2 text-sm font-semibold">{countdown.title}</div>
              <div className="text-xs text-indigo-100">{formatShort(countdown.date)}</div>
            </button>
          )}
        </div>
      </div>

      {/* Statistik */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Fokus hari ini"
          value={formatMinutes(focusToday)}
          icon={<Timer size={16} />}
          sub={
            <div className="space-y-1">
              <Progress value={(focusToday / Math.max(1, d.settings.dailyGoal)) * 100} />
              <span>Target {formatMinutes(d.settings.dailyGoal)}</span>
            </div>
          }
        />
        <StatTile label="Streak belajar" value={`${streak} hari`} icon={<Flame size={16} />} accent="#f97316" sub={streak ? 'Pertahankan! 🔥' : 'Mulai satu sesi hari ini'} />
        <StatTile
          label="Tugas aktif"
          value={openTasks.length}
          icon={<CheckSquare size={16} />}
          accent="#10b981"
          sub={overdue ? <span className="font-semibold text-rose-600 dark:text-rose-400">{overdue} terlambat</span> : `${dueToday} deadline hari ini`}
        />
        <StatTile label="Kartu perlu diulang" value={due} icon={<Layers size={16} />} accent="#8b5cf6" sub={due ? <a href="#/flashcard" className="font-semibold text-indigo-600 dark:text-indigo-400">Ulang sekarang →</a> : 'Semua beres 👍'} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Kolom kiri */}
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardTitle
              icon={<CheckSquare size={18} />}
              title="Tugas terdekat"
              action={
                <Button variant="ghost" size="sm" onClick={() => navigate('tugas')}>
                  Semua <ArrowRight size={14} />
                </Button>
              }
            />
            {upcomingTasks.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">Belum ada tugas. Santai dulu atau tambah tugas baru ✨</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {upcomingTasks.map((task) => (
                  <li key={task.id} className="flex items-center gap-3 py-2.5">
                    <Checkbox checked={task.done} onChange={(v) => d.update('tasks', task.id, { done: v, doneAt: v ? Date.now() : undefined })} label={task.title} />
                    <a href={`#/tugas?id=${task.id}`} className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{task.title}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-2">
                        <SubjectTag id={task.subjectId} />
                        {task.due && (
                          <span className={cn('text-xs', task.due < t ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-slate-500')}>{relativeDay(task.due)}</span>
                        )}
                      </span>
                    </a>
                    {task.priority === 'high' && <span className="text-xs font-bold text-rose-500">!</span>}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardTitle
              icon={<Timer size={18} />}
              title="Waktu fokus 7 hari terakhir"
              subtitle={`Total ${formatMinutes(weekData.reduce((a, b) => a + b.value, 0))}`}
              action={
                <Button variant="ghost" size="sm" onClick={() => navigate('fokus')}>
                  Statistik <ArrowRight size={14} />
                </Button>
              }
            />
            <ColumnChart
              data={weekData}
              highlightIndex={6}
              reference={{ label: 'Target', value: d.settings.dailyGoal }}
              format={(v) => `${Math.round(v)}m`}
              ariaLabel="Menit fokus per hari selama 7 hari terakhir"
            />
          </Card>

          <Card>
            <CardTitle
              icon={<LineIcon size={18} />}
              title="Skor tryout terakhir"
              action={
                <Button variant="ghost" size="sm" onClick={() => navigate('tryout')}>
                  Detail <ArrowRight size={14} />
                </Button>
              }
            />
            {last && lastAvg != null ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <div className="text-xs text-slate-500">{last.name}</div>
                  <div className="text-3xl font-extrabold tabular-nums">{formatNumber(lastAvg, 1)}</div>
                  <div className="text-xs text-slate-500">rata-rata · {formatShort(last.date)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Target</div>
                  <div className="text-3xl font-extrabold tabular-nums">{goal ? formatNumber(goal) : '–'}</div>
                  <div className={cn('text-xs font-semibold', goal && lastAvg >= goal ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500')}>
                    {goal ? (lastAvg >= goal ? 'Sudah tercapai 🎉' : `Kurang ${formatNumber(goal - lastAvg, 1)} poin`) : 'Atur di Target Kampus'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Perlu digenjot</div>
                  <div className="text-lg leading-tight font-bold">{weak?.name ?? '–'}</div>
                  {weak && <div className="text-xs text-slate-500">rata-rata {formatNumber(weak.value, 1)}</div>}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 py-2">
                <p className="text-sm text-slate-500">Belum ada skor tryout. Catat hasil tryout pertamamu untuk lihat perkembangan.</p>
                <Button size="sm" variant="soft" onClick={() => navigate('tryout?baru=1')}>
                  <Plus size={14} /> Catat tryout
                </Button>
              </div>
            )}
          </Card>
        </div>

        {/* Kolom kanan */}
        <div className="space-y-5">
          <Card>
            <CardTitle icon={<Clock size={18} />} title="Jadwal hari ini" action={<a href="#/jadwal" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Atur</a>} />
            {todaySchedule.length === 0 ? (
              <p className="text-sm text-slate-500">Tidak ada jadwal untuk hari ini.</p>
            ) : (
              <ul className="space-y-2">
                {todaySchedule.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                    <Dot color={subjects.get(s.subjectId ?? '')?.color ?? '#94a3b8'} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{s.title}</div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {s.start}–{s.end}
                        {s.place ? ` · ${s.place}` : ''}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardTitle icon={<CalendarClock size={18} />} title="Agenda terdekat" action={<a href="#/agenda" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Semua</a>} />
            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada agenda.</p>
            ) : (
              <ul className="space-y-3">
                {upcomingEvents.map((e) => {
                  const ongoing = e.date <= t && (e.endDate ?? e.date) >= t;
                  return (
                    <li key={e.id} className="flex gap-3">
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: EVENT_CATEGORIES[e.category].color }} />
                      <div className="min-w-0">
                        <div className="text-sm leading-snug font-semibold">{e.title}</div>
                        <div className="text-xs text-slate-500">
                          {formatShort(e.date)}
                          {e.endDate ? ` – ${formatShort(e.endDate)}` : ''} ·{' '}
                          <span className={cn(ongoing && 'font-semibold text-emerald-600 dark:text-emerald-400')}>{ongoing ? 'Sedang berlangsung' : relativeDay(e.date)}</span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card>
            <CardTitle icon={<Flame size={18} />} title="Kebiasaan hari ini" action={<a href="#/kebiasaan" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Kelola</a>} />
            {d.habits.length === 0 ? (
              <p className="text-sm text-slate-500">
                Bangun kebiasaan baik: minum air, olahraga, baca buku. <a href="#/kebiasaan" className="font-semibold text-indigo-600 dark:text-indigo-400">Tambah kebiasaan</a>
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {d.habits.map((h) => {
                  const done = h.days.includes(t);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => d.update('habits', h.id, { days: done ? h.days.filter((x) => x !== t) : [...h.days, t] })}
                      className={cn(
                        'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition',
                        done
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-slate-200 text-slate-600 hover:border-emerald-400 dark:border-slate-700 dark:text-slate-300',
                      )}
                    >
                      <span>{h.emoji}</span>
                      {h.name}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          <Card>
            <CardTitle icon={<GraduationCap size={18} />} title="Kampus incaran" action={<a href="#/target" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Kelola</a>} />
            {d.targets.length === 0 ? (
              <p className="text-sm text-slate-500">
                Tulis PTN & prodi impianmu biar makin semangat. <a href="#/target" className="font-semibold text-indigo-600 dark:text-indigo-400">Tambah target</a>
              </p>
            ) : (
              <ol className="space-y-2">
                {[...d.targets]
                  .sort((a, b) => a.order - b.order)
                  .slice(0, 3)
                  .map((x, i) => (
                    <li key={x.id} className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{x.major}</div>
                        <div className="truncate text-xs text-slate-500">{x.university}</div>
                      </div>
                      {x.targetScore && (
                        <span className="ml-auto flex items-center gap-1 text-xs font-semibold text-slate-500">
                          <Target size={12} />
                          {x.targetScore}
                        </span>
                      )}
                    </li>
                  ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
