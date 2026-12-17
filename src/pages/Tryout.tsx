import { useEffect, useMemo, useState } from 'react';
import { Lightbulb, LineChart as LineIcon, Pencil, Plus, Target, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { useData } from '../lib/store';
import type { Subtest, Tryout as TTryout } from '../lib/types';
import { SUBTESTS } from '../lib/defaults';
import { sortedTryouts, subtestAverages, targetGoal, tryoutAverage, weakestSubtest } from '../lib/stats';
import { cn, formatNumber, formatShort, today, toNum } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Button, Card, CardTitle, EmptyState, Field, Input, Modal, PageHeader, Select, StatTile, Textarea } from '../components/ui';
import { BarList, LineChart } from '../components/charts';
import { useHashQuery } from '../components/common';

const TIPS: Record<Subtest, string> = {
  pu: 'Latih logika: silogisme, pola bilangan, dan analisis argumen. Kerjakan soal dengan timer biar terbiasa cepat.',
  ppu: 'Perbanyak membaca artikel populer dan latihan sinonim/antonim, makna kata, serta kalimat efektif.',
  pbm: 'Fokus ke ejaan (PUEBI), kalimat efektif, ide pokok paragraf, dan kepaduan teks.',
  pk: 'Kuatkan dasar aritmetika, aljabar, perbandingan, dan statistika sederhana. Hafalkan trik hitung cepat.',
  lbi: 'Biasakan membaca teks panjang lalu simpulkan ide pokok, tujuan penulis, dan hubungan antarparagraf.',
  lbe: 'Rutin baca artikel bahasa Inggris (berita, sains populer) dan latih skimming-scanning serta vocabulary in context.',
  pm: 'Latih soal cerita matematika kontekstual: grafik, tabel, peluang, dan geometri dalam kehidupan sehari-hari.',
};

function TryoutModal({ tryout, onClose }: { tryout: Partial<TTryout> | null; onClose: () => void }) {
  const { add, update } = useData();
  const [name, setName] = useState('');
  const [date, setDate] = useState(today());
  const [scores, setScores] = useState<Partial<Record<Subtest, string>>>({});
  const [notes, setNotes] = useState('');
  useEffect(() => {
    if (!tryout) return;
    setName(tryout.name ?? '');
    setDate(tryout.date ?? today());
    setNotes(tryout.notes ?? '');
    setScores(Object.fromEntries(SUBTESTS.map((s) => [s.key, tryout.scores?.[s.key]?.toString() ?? ''])));
  }, [tryout]);
  if (!tryout) return null;

  const parsed = Object.fromEntries(
    SUBTESTS.map((s) => [s.key, toNum(scores[s.key] ?? '')]).filter(([, v]) => v !== undefined),
  ) as Partial<Record<Subtest, number>>;
  const vals = Object.values(parsed) as number[];
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;

  const save = () => {
    if (!name.trim()) return toast('Isi nama tryout', 'error');
    if (!vals.length) return toast('Isi minimal satu skor subtes', 'error');
    if (vals.some((v) => v < 0 || v > 1000)) return toast('Skor harus di antara 0–1000', 'error');
    const data = { name: name.trim(), date, scores: parsed, notes: notes.trim() || undefined };
    if (tryout.id) update('tryouts', tryout.id, data);
    else add('tryouts', data);
    toast(tryout.id ? 'Skor diperbarui' : 'Skor tryout dicatat 📈');
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={tryout.id ? 'Edit skor tryout' : 'Catat skor tryout'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save}>Simpan</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
        <Field label="Nama tryout">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="contoh: TO Nasional #3, Tryout Sekolah" />
        </Field>
        <Field label="Tanggal">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      <p className="mt-5 mb-2 text-xs font-bold text-slate-500 uppercase">Skor per subtes (0–1000, kosongkan jika tidak ada)</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SUBTESTS.map((s) => (
          <Field key={s.key} label={s.short} hint={<span className="line-clamp-1">{s.name}</span>}>
            <Input type="number" inputMode="decimal" min={0} max={1000} value={scores[s.key] ?? ''} onChange={(e) => setScores((c) => ({ ...c, [s.key]: e.target.value }))} placeholder="–" />
          </Field>
        ))}
        <div className="flex flex-col justify-center rounded-xl bg-indigo-50 px-3 dark:bg-indigo-500/10">
          <span className="text-xs font-semibold text-slate-500">Rata-rata</span>
          <span className="text-2xl font-extrabold text-indigo-700 tabular-nums dark:text-indigo-300">{avg != null ? formatNumber(avg, 1) : '–'}</span>
        </div>
      </div>
      <Field label="Catatan evaluasi (opsional)" className="mt-4">
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Apa yang salah? Materi apa yang perlu diulang?" className="min-h-16" />
      </Field>
    </Modal>
  );
}

export default function Tryout() {
  const d = useData();
  const q = useHashQuery();
  const [editing, setEditing] = useState<Partial<TTryout> | null>(null);
  const [extra, setExtra] = useState<Subtest | ''>('');

  useEffect(() => {
    if (q.get('baru')) setEditing({});
  }, [q]);

  const list = useMemo(() => sortedTryouts(d.tryouts), [d.tryouts]);
  const avgs = list.map(tryoutAverage);
  const goal = targetGoal(d);
  const last = avgs.at(-1) ?? null;
  const prev = avgs.length > 1 ? avgs.at(-2)! : null;
  const best = avgs.filter((v): v is number => v != null).reduce((a, b) => Math.max(a, b), 0);
  const sub = subtestAverages(d.tryouts, 3);
  const weak = weakestSubtest(d.tryouts);

  const setTarget = (v?: number) => d.patch((x) => ({ profile: { ...x.profile, targetAvg: v } }));

  return (
    <>
      <PageHeader
        title="Skor Tryout"
        icon={<LineIcon size={22} />}
        description="Catat hasil tryout UTBK-SNBT untuk melihat perkembangan dan subtes mana yang perlu digenjot."
        actions={
          <Button onClick={() => setEditing({})}>
            <Plus size={16} /> Catat tryout
          </Button>
        }
      />

      {list.length === 0 ? (
        <EmptyState
          icon={<LineIcon size={26} />}
          title="Belum ada skor tryout"
          description="Setelah ikut tryout (sekolah, bimbel, atau online), masukkan skor per subtes di sini. Grafik perkembangan akan muncul otomatis."
          action={
            <Button onClick={() => setEditing({})}>
              <Plus size={16} /> Catat tryout pertama
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              label="Rata-rata terakhir"
              value={last != null ? formatNumber(last, 1) : '–'}
              sub={
                last != null && prev != null ? (
                  <span className={cn('flex items-center gap-1 font-semibold', last >= prev ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>
                    {last >= prev ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                    {last >= prev ? '+' : ''}
                    {formatNumber(last - prev, 1)} dari sebelumnya
                  </span>
                ) : (
                  list.at(-1)?.name
                )
              }
            />
            <StatTile label="Skor terbaik" value={formatNumber(best, 1)} sub={`dari ${list.length} tryout`} />
            <Card className="!p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                Target rata-rata <Target size={14} />
              </div>
              <Input
                type="number"
                className="mt-1.5 !h-10 !text-xl font-extrabold"
                placeholder="mis. 650"
                value={d.profile.targetAvg ?? ''}
                onChange={(e) => setTarget(toNum(e.target.value))}
              />
              <div className="mt-1 text-xs text-slate-500">{!d.profile.targetAvg && goal ? `Dari Target Kampus: ${goal}` : 'Ketik untuk ubah'}</div>
            </Card>
            <StatTile
              label="Jarak ke target"
              value={goal && last != null ? (last >= goal ? 'Tercapai 🎉' : `${formatNumber(goal - last, 1)}`) : '–'}
              sub={goal && last != null && last < goal ? 'poin lagi' : goal ? 'Pertahankan!' : 'Isi target dulu'}
            />
          </div>

          <Card>
            <CardTitle
              icon={<LineIcon size={18} />}
              title="Perkembangan skor"
              subtitle="Rata-rata semua subtes per tryout"
              action={
                <Select value={extra} onChange={(e) => setExtra(e.target.value as Subtest | '')} className="!h-8 w-auto max-w-56 text-xs">
                  <option value="">+ Bandingkan subtes</option>
                  {SUBTESTS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.short} — {s.name}
                    </option>
                  ))}
                </Select>
              }
            />
            <LineChart
              labels={list.map((t) => formatShort(t.date))}
              series={[
                { name: 'Rata-rata', color: 'var(--series-1)', values: avgs },
                ...(extra ? [{ name: SUBTESTS.find((s) => s.key === extra)!.name, color: 'var(--series-2)', values: list.map((t) => t.scores[extra] ?? null) }] : []),
              ]}
              reference={goal ? { label: 'Target', value: goal } : undefined}
              ariaLabel="Grafik perkembangan skor tryout"
            />
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardTitle title="Per subtes" subtitle={`Rata-rata ${Math.min(3, list.length)} tryout terakhir`} />
              <BarList
                rows={sub.map((s) => ({ key: s.key, label: s.short, value: s.value ?? 0, hint: s.name }))}
                max={1000}
                reference={goal ? { label: 'Target', value: goal } : undefined}
                format={(v) => (v ? formatNumber(v, 0) : '–')}
              />
              <p className="mt-3 text-[11px] text-slate-400">{SUBTESTS.map((s) => `${s.short} = ${s.name}`).join(' · ')}</p>
            </Card>
            <Card>
              <CardTitle icon={<Lightbulb size={18} />} title="Saran belajar" />
              {weak ? (
                <>
                  <p className="text-sm">
                    Subtes terendahmu saat ini adalah <b>{weak.name}</b> (rata-rata {formatNumber(weak.value, 1)}).
                  </p>
                  <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">{TIPS[weak.key]}</p>
                  <ul className="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                    <li>• Jadwalkan sesi fokus khusus {weak.name} minimal 3× seminggu.</li>
                    <li>• Buat flashcard untuk konsep/rumus yang sering lupa.</li>
                    <li>• Catat soal yang salah dan ulangi seminggu kemudian.</li>
                  </ul>
                </>
              ) : (
                <p className="text-sm text-slate-500">Isi skor per subtes untuk dapat saran.</p>
              )}
            </Card>
          </div>

          <Card className="!p-0 overflow-hidden">
            <div className="px-5 pt-4 pb-2">
              <CardTitle title="Semua tryout" subtitle="Tabel lengkap skor per subtes" />
            </div>
            <div className="thin-scroll overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-slate-50 text-left text-xs text-slate-500 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-4 py-2">Tryout</th>
                    {SUBTESTS.map((s) => (
                      <th key={s.key} className="px-2 py-2 text-right" title={s.name}>
                        {s.short}
                      </th>
                    ))}
                    <th className="px-2 py-2 text-right">Rata²</th>
                    <th className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {[...list].reverse().map((t) => {
                    const a = tryoutAverage(t);
                    return (
                      <tr key={t.id} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-4 py-2.5">
                          <div className="font-semibold">{t.name}</div>
                          <div className="text-xs text-slate-500">{formatShort(t.date)}</div>
                        </td>
                        {SUBTESTS.map((s) => (
                          <td key={s.key} className={cn('px-2 py-2.5 text-right', weak?.key === s.key && 'font-semibold')}>
                            {t.scores[s.key] != null ? formatNumber(t.scores[s.key]!, 0) : '–'}
                          </td>
                        ))}
                        <td className="px-2 py-2.5 text-right font-bold">{a != null ? formatNumber(a, 1) : '–'}</td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <button type="button" className="p-1.5 text-slate-400 hover:text-indigo-600" aria-label="Edit" onClick={() => setEditing(t)}>
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="p-1.5 text-slate-400 hover:text-rose-600"
                            aria-label="Hapus"
                            onClick={async () => {
                              if (await confirmDialog({ title: `Hapus "${t.name}"?`, danger: true, confirmLabel: 'Hapus' })) d.remove('tryouts', t.id);
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
      <TryoutModal tryout={editing} onClose={() => setEditing(null)} />
    </>
  );
}
