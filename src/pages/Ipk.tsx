import { useState } from 'react';
import { Calculator, Plus, Trash2 } from 'lucide-react';
import { useData } from '../lib/store';
import type { IpkScale } from '../lib/types';
import { IPK_SCALES } from '../lib/defaults';
import { formatNumber, toNum } from '../lib/utils';
import { Button, Card, CardTitle, EmptyState, Field, Input, PageHeader, Select, StatTile } from '../components/ui';
import { LineChart } from '../components/charts';

const predikat = (ipk: number) => (ipk > 3.5 ? 'Dengan Pujian (Cumlaude)*' : ipk > 3 ? 'Sangat Memuaskan' : ipk >= 2.76 ? 'Memuaskan' : 'Perlu ditingkatkan');

export default function Ipk() {
  const courses = useData((s) => s.courses);
  const scale = useData((s) => s.settings.ipkScale);
  const { add, update, remove, patch } = useData();
  const grades = IPK_SCALES[scale].grades;
  const [targetIpk, setTargetIpk] = useState('3.5');
  const [remainingSks, setRemainingSks] = useState('');

  const semesters = [...new Set(courses.map((c) => c.semester))].sort((a, b) => a - b);
  const point = (g: string) => grades[g] ?? 0;
  const calc = (list: typeof courses) => {
    const sks = list.reduce((a, b) => a + b.sks, 0);
    const mutu = list.reduce((a, b) => a + b.sks * point(b.grade), 0);
    return { sks, ipk: sks ? mutu / sks : 0, mutu };
  };
  const total = calc(courses);
  const ips = semesters.map((s) => calc(courses.filter((c) => c.semester === s)).ipk);

  const t = toNum(targetIpk);
  const r = toNum(remainingSks);
  const needed = t && r ? (t * (total.sks + r) - total.mutu) / r : null;

  const addCourse = (semester: number) => add('courses', { name: '', sks: 3, grade: Object.keys(grades)[0], semester });

  return (
    <>
      <PageHeader
        title="Kalkulator IPK"
        icon={<Calculator size={22} />}
        description="Simpan untuk nanti saat kuliah: hitung IPS per semester, IPK kumulatif, dan target nilai yang dibutuhkan."
        actions={
          <Select
            value={scale}
            onChange={(e) => patch((d) => ({ settings: { ...d.settings, ipkScale: e.target.value as IpkScale } }))}
            className="!w-auto"
            aria-label="Skala nilai"
          >
            {(Object.keys(IPK_SCALES) as IpkScale[]).map((k) => (
              <option key={k} value={k}>
                Skala {IPK_SCALES[k].label}
              </option>
            ))}
          </Select>
        }
      />

      {courses.length === 0 ? (
        <EmptyState
          icon={<Calculator size={26} />}
          title="Belum ada mata kuliah"
          description="Belum kuliah? Nggak apa-apa, fitur ini bisa dipakai nanti. Atau coba simulasi sekarang biar paham cara kerja SKS & IPK."
          action={
            <Button onClick={() => addCourse(1)}>
              <Plus size={16} /> Mulai semester 1
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="IPK" value={formatNumber(total.ipk, 2)} sub={predikat(total.ipk)} />
            <StatTile label="Total SKS" value={total.sks} />
            <StatTile label="IPS terakhir" value={ips.length ? formatNumber(ips.at(-1)!, 2) : '–'} sub={`Semester ${semesters.at(-1) ?? '-'}`} />
            <StatTile label="Jumlah semester" value={semesters.length} />
          </div>

          <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="space-y-4">
              {semesters.map((s, si) => {
                const list = courses.filter((c) => c.semester === s);
                const sem = calc(list);
                return (
                  <Card key={s} className="!p-0 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                      <span className="font-bold">Semester {s}</span>
                      <span className="text-sm text-slate-500">
                        {sem.sks} SKS · IPS <b className="text-slate-900 dark:text-white">{formatNumber(ips[si], 2)}</b>
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {list.map((c) => (
                        <div key={c.id} className="flex items-center gap-2 px-4 py-2">
                          <Input value={c.name} onChange={(e) => update('courses', c.id, { name: e.target.value })} placeholder="Nama mata kuliah" className="!h-9 flex-1" />
                          <Input
                            type="number"
                            min={1}
                            max={24}
                            value={c.sks}
                            onChange={(e) => update('courses', c.id, { sks: Math.max(0, toNum(e.target.value) ?? 0) })}
                            className="!h-9 w-16 text-center"
                            aria-label="SKS"
                          />
                          <Select value={c.grade} onChange={(e) => update('courses', c.id, { grade: e.target.value })} className="!h-9 w-20" aria-label="Nilai">
                            {Object.keys(grades).map((g) => (
                              <option key={g}>{g}</option>
                            ))}
                          </Select>
                          <button type="button" className="p-1 text-slate-300 hover:text-rose-600 dark:text-slate-600" aria-label="Hapus mata kuliah" onClick={() => remove('courses', c.id)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="px-4 py-2">
                      <Button variant="ghost" size="sm" onClick={() => addCourse(s)}>
                        <Plus size={14} /> Mata kuliah
                      </Button>
                    </div>
                  </Card>
                );
              })}
              <Button variant="secondary" onClick={() => addCourse((semesters.at(-1) ?? 0) + 1)}>
                <Plus size={16} /> Semester baru
              </Button>
            </div>

            <div className="space-y-5">
              {ips.length > 1 && (
                <Card>
                  <CardTitle title="Tren IPS" />
                  <LineChart labels={semesters.map((s) => `Smt ${s}`)} series={[{ name: 'IPS', color: 'var(--series-1)', values: ips }]} yMin={0} yMax={4} height={200} ariaLabel="Tren IPS per semester" />
                </Card>
              )}
              <Card>
                <CardTitle title="Simulasi target IPK" />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Target IPK">
                    <Input type="number" step="0.01" min={0} max={4} value={targetIpk} onChange={(e) => setTargetIpk(e.target.value)} />
                  </Field>
                  <Field label="SKS tersisa">
                    <Input type="number" min={1} value={remainingSks} onChange={(e) => setRemainingSks(e.target.value)} placeholder="mis. 100" />
                  </Field>
                </div>
                {needed != null && (
                  <p className="mt-3 rounded-xl bg-indigo-50 p-3 text-sm dark:bg-indigo-500/10">
                    {needed > 4 ? (
                      <>Target ini sudah tidak terkejar (butuh rata-rata {formatNumber(needed, 2)}). Coba target yang lebih realistis.</>
                    ) : needed <= 0 ? (
                      <>Target sudah aman! 🎉</>
                    ) : (
                      <>
                        Kamu butuh rata-rata IPS <b>{formatNumber(needed, 2)}</b> di sisa {r} SKS.
                      </>
                    )}
                  </p>
                )}
                <p className="mt-3 text-[11px] text-slate-400">*Predikat kelulusan umumnya: Memuaskan 2,76–3,00 · Sangat Memuaskan 3,01–3,50 · Pujian &gt; 3,50 (cek aturan kampusmu).</p>
              </Card>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
