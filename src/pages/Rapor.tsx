import { useState } from 'react';
import { FileSpreadsheet, Info, Plus, RotateCcw, Star, Trash2 } from 'lucide-react';
import { useData } from '../lib/store';
import { makeRaporSubjects } from '../lib/defaults';
import { avg, cn, formatNumber, toNum } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Button, Card, CardTitle, Input, PageHeader, StatTile } from '../components/ui';
import { LineChart } from '../components/charts';

const SEMS = [0, 1, 2, 3, 4];

export default function Rapor() {
  const subjects = useData((s) => s.raporSubjects);
  const { update, remove, add, patch } = useData();
  const [newName, setNewName] = useState('');

  const filled = (g: (number | null)[]) => g.filter((v): v is number => typeof v === 'number');
  const subjAvg = (g: (number | null)[]) => (filled(g).length ? avg(filled(g)) : null);
  const allVals = subjects.flatMap((s) => filled(s.grades));
  const overall = allVals.length ? avg(allVals) : null;
  const semAvg = SEMS.map((i) => {
    const v = subjects.map((s) => s.grades[i]).filter((x): x is number => typeof x === 'number');
    return v.length ? avg(v) : null;
  });
  const pendukung = subjects.filter((s) => s.pendukung);
  const pendVals = pendukung.flatMap((s) => filled(s.grades));
  const pendAvg = pendVals.length ? avg(pendVals) : null;
  const ranked = subjects.map((s) => ({ s, a: subjAvg(s.grades) })).filter((x) => x.a != null) as { s: (typeof subjects)[number]; a: number }[];
  ranked.sort((a, b) => b.a - a.a);
  const completeness = subjects.length ? Math.round((allVals.length / (subjects.length * 5)) * 100) : 0;

  const setGrade = (id: string, i: number, v: string) => {
    const s = subjects.find((x) => x.id === id)!;
    const n = toNum(v);
    if (n !== undefined && (n < 0 || n > 100)) return toast('Nilai harus 0–100', 'error');
    const grades = [...s.grades];
    grades[i] = n ?? null;
    update('raporSubjects', id, { grades });
  };

  const addSubject = () => {
    if (!newName.trim()) return;
    add('raporSubjects', { name: newName.trim(), grades: [null, null, null, null, null], pendukung: false });
    setNewName('');
  };

  return (
    <>
      <PageHeader
        title="Rapor SNBP"
        icon={<FileSpreadsheet size={22} />}
        description="Masukkan nilai rapor semester 1–5 untuk melihat rata-rata keseluruhan, per semester, dan mapel pendukung prodi."
        actions={
          <Button
            variant="secondary"
            onClick={async () => {
              if (await confirmDialog({ title: 'Reset daftar mapel?', message: 'Semua nilai yang sudah diisi akan terhapus dan diganti daftar mapel standar.', danger: true, confirmLabel: 'Reset' })) {
                patch(() => ({ raporSubjects: makeRaporSubjects() }));
              }
            }}
          >
            <RotateCcw size={16} /> Reset
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Rata-rata keseluruhan" value={overall != null ? formatNumber(overall, 2) : '–'} sub={`${completeness}% nilai terisi`} />
        <StatTile label="Rata-rata mapel pendukung" value={pendAvg != null ? formatNumber(pendAvg, 2) : '–'} sub={pendukung.length ? pendukung.map((p) => p.name).join(', ') : 'Tandai ⭐ di tabel'} />
        <StatTile label="Mapel tertinggi" value={ranked[0] ? formatNumber(ranked[0].a, 1) : '–'} sub={ranked[0]?.s.name} />
        <StatTile label="Mapel terendah" value={ranked.length > 1 ? formatNumber(ranked.at(-1)!.a, 1) : '–'} sub={ranked.length > 1 ? ranked.at(-1)!.s.name : undefined} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <Card className="!p-0 overflow-hidden">
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-800/50">
                <tr>
                  <th className="w-8 px-2 py-2.5" title="Mapel pendukung">
                    ⭐
                  </th>
                  <th className="px-2 py-2.5 text-left">Mata pelajaran</th>
                  {SEMS.map((i) => (
                    <th key={i} className="px-1 py-2.5 text-center">
                      Sem {i + 1}
                    </th>
                  ))}
                  <th className="px-2 py-2.5 text-right">Rata²</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {subjects.map((s) => {
                  const a = subjAvg(s.grades);
                  return (
                    <tr key={s.id} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="px-2 text-center">
                        <button
                          type="button"
                          onClick={() => update('raporSubjects', s.id, { pendukung: !s.pendukung })}
                          aria-label={s.pendukung ? 'Hapus dari mapel pendukung' : 'Jadikan mapel pendukung'}
                          className={cn('p-1', s.pendukung ? 'text-amber-500' : 'text-slate-300 hover:text-amber-400 dark:text-slate-600')}
                        >
                          <Star size={16} fill={s.pendukung ? 'currentColor' : 'none'} />
                        </button>
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          value={s.name}
                          onChange={(e) => update('raporSubjects', s.id, { name: e.target.value })}
                          className="w-full min-w-28 rounded-lg bg-transparent px-1 py-1 font-semibold outline-none focus:bg-slate-50 dark:focus:bg-slate-800"
                        />
                      </td>
                      {SEMS.map((i) => (
                        <td key={i} className="px-1 py-1.5">
                          <Input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            max={100}
                            value={s.grades[i] ?? ''}
                            onChange={(e) => setGrade(s.id, i, e.target.value)}
                            className="!h-9 w-16 !px-1 text-center tabular-nums"
                            aria-label={`${s.name} semester ${i + 1}`}
                          />
                        </td>
                      ))}
                      <td className="px-2 text-right font-bold tabular-nums">{a != null ? formatNumber(a, 1) : '–'}</td>
                      <td className="pr-2">
                        <button type="button" className="p-1 text-slate-300 hover:text-rose-600 dark:text-slate-600" aria-label={`Hapus ${s.name}`} onClick={() => remove('raporSubjects', s.id)}>
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                <tr className="border-t border-slate-200 bg-slate-50 font-bold dark:border-slate-700 dark:bg-slate-800/50">
                  <td />
                  <td className="px-2 py-2.5">Rata-rata semester</td>
                  {semAvg.map((v, i) => (
                    <td key={i} className="px-1 text-center tabular-nums">
                      {v != null ? formatNumber(v, 1) : '–'}
                    </td>
                  ))}
                  <td className="px-2 text-right text-indigo-700 tabular-nums dark:text-indigo-300">{overall != null ? formatNumber(overall, 2) : '–'}</td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
          <div className="flex gap-2 border-t border-slate-100 p-3 dark:border-slate-800">
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addSubject()} placeholder="Tambah mata pelajaran…" />
            <Button variant="secondary" onClick={addSubject}>
              <Plus size={16} /> Tambah
            </Button>
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardTitle title="Tren per semester" subtitle="Nilai yang stabil atau naik terlihat lebih baik" />
            {semAvg.some((v) => v != null) ? (
              <LineChart labels={SEMS.map((i) => `Sem ${i + 1}`)} series={[{ name: 'Rata-rata', color: 'var(--series-1)', values: semAvg }]} height={200} ariaLabel="Tren rata-rata nilai rapor per semester" />
            ) : (
              <p className="text-sm text-slate-500">Isi nilai untuk melihat grafik.</p>
            )}
          </Card>
          <Card className="!bg-sky-50 !border-sky-200 dark:!bg-sky-500/10 dark:!border-sky-500/30">
            <CardTitle icon={<Info size={18} />} title="Tentang SNBP" />
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <li>• SNBP menilai rapor semester 1–5, ditambah prestasi/portofolio sesuai ketentuan prodi.</li>
              <li>• Tandai ⭐ <b>mapel pendukung</b> prodi pilihanmu untuk melihat rata-ratanya terpisah.</li>
              <li>• Pastikan nilai di sini sama dengan yang diinput sekolah di PDSS (pengisian 4 Jan – 1 Feb 2027).</li>
              <li>
                • Aturan bobot & syarat lengkap selalu cek di{' '}
                <a href="https://snpmb.id" target="_blank" rel="noreferrer" className="font-semibold text-indigo-600 underline dark:text-indigo-400">
                  snpmb.id
                </a>
                .
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
