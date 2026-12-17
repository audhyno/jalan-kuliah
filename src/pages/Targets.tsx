import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, GraduationCap, Info, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useData } from '../lib/store';
import type { Jalur, Target } from '../lib/types';
import { JALUR } from '../lib/defaults';
import { latestTryout, tryoutAverage } from '../lib/stats';
import { cn, formatNumber, toNum } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Progress, Select, Textarea } from '../components/ui';

const JALUR_COLOR: Record<Jalur, string> = { SNBP: '#10b981', SNBT: '#6366f1', Mandiri: '#f59e0b', Lainnya: '#64748b' };

function TargetModal({ target, onClose }: { target: Partial<Target> | null; onClose: () => void }) {
  const { add, update } = useData();
  const count = useData((s) => s.targets.length);
  const [f, setF] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!target) return;
    setF({
      university: target.university ?? '',
      major: target.major ?? '',
      jalur: target.jalur ?? 'SNBT',
      targetScore: target.targetScore?.toString() ?? '',
      capacity: target.capacity?.toString() ?? '',
      applicants: target.applicants?.toString() ?? '',
      notes: target.notes ?? '',
      link: target.link ?? '',
    });
  }, [target]);
  if (!target) return null;
  const set = (k: string, v: string) => setF((x) => ({ ...x, [k]: v }));
  const save = () => {
    if (!f.university.trim() || !f.major.trim()) return toast('Isi nama kampus dan prodi', 'error');
    const link = f.link.trim();
    const data = {
      university: f.university.trim(),
      major: f.major.trim(),
      jalur: f.jalur as Jalur,
      targetScore: toNum(f.targetScore),
      capacity: toNum(f.capacity),
      applicants: toNum(f.applicants),
      notes: f.notes.trim() || undefined,
      link: link ? (/^https?:\/\//.test(link) ? link : `https://${link}`) : undefined,
    };
    if (target.id) update('targets', target.id, data);
    else add('targets', { ...data, order: count });
    toast('Target disimpan 🎯');
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={target.id ? 'Edit target' : 'Tambah kampus incaran'}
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
        <Field label="Perguruan tinggi" className="col-span-2">
          <Input value={f.university ?? ''} onChange={(e) => set('university', e.target.value)} placeholder="contoh: Universitas Indonesia" />
        </Field>
        <Field label="Program studi" className="col-span-2">
          <Input value={f.major ?? ''} onChange={(e) => set('major', e.target.value)} placeholder="contoh: Ilmu Komputer" />
        </Field>
        <Field label="Jalur">
          <Select value={f.jalur ?? ''} onChange={(e) => set('jalur', e.target.value)}>
            {JALUR.map((j) => (
              <option key={j}>{j}</option>
            ))}
          </Select>
        </Field>
        <Field label="Target skor UTBK" hint="Perkiraan, bukan data resmi">
          <Input type="number" value={f.targetScore ?? ''} onChange={(e) => set('targetScore', e.target.value)} placeholder="mis. 650" />
        </Field>
        <Field label="Daya tampung">
          <Input type="number" value={f.capacity ?? ''} onChange={(e) => set('capacity', e.target.value)} placeholder="mis. 60" />
        </Field>
        <Field label="Peminat tahun lalu">
          <Input type="number" value={f.applicants ?? ''} onChange={(e) => set('applicants', e.target.value)} placeholder="mis. 2400" />
        </Field>
        <Field label="Link info (opsional)" className="col-span-2">
          <Input value={f.link ?? ''} onChange={(e) => set('link', e.target.value)} placeholder="https://…" />
        </Field>
        <Field label="Catatan" className="col-span-2">
          <Textarea value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} placeholder="Alasan memilih, biaya UKT, prospek kerja, dll." className="min-h-16" />
        </Field>
      </div>
    </Modal>
  );
}

export default function Targets() {
  const targets = useData((s) => s.targets);
  const tryouts = useData((s) => s.tryouts);
  const { patch, remove } = useData();
  const [editing, setEditing] = useState<Partial<Target> | null>(null);
  const sorted = [...targets].sort((a, b) => a.order - b.order);
  const last = latestTryout(tryouts);
  const myScore = last ? tryoutAverage(last) : null;

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= sorted.length) return;
    const next = [...sorted];
    [next[i], next[j]] = [next[j], next[i]];
    const order = new Map(next.map((t, idx) => [t.id, idx]));
    patch((d) => ({ targets: d.targets.map((t) => ({ ...t, order: order.get(t.id) ?? t.order })) }));
  };

  return (
    <>
      <PageHeader
        title="Target Kampus"
        icon={<GraduationCap size={22} />}
        description="Daftar PTN & program studi incaran, urut dari pilihan utama. Bandingkan dengan skor tryout terakhirmu."
        actions={
          <Button onClick={() => setEditing({})}>
            <Plus size={16} /> Tambah target
          </Button>
        }
      />
      <div className="mb-5 flex gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
        <Info size={18} className="mt-0.5 shrink-0" />
        <p>
          Data daya tampung & peminat tiap prodi bisa dicek di laman resmi <a className="font-semibold underline" href="https://snpmb.id" target="_blank" rel="noreferrer">snpmb.id</a> dan situs PTN masing-masing. Target skor/"passing grade" di internet
          hanya perkiraan, bukan angka resmi. Gunakan sebagai motivasi, bukan patokan pasti.
        </p>
      </div>
      {sorted.length === 0 ? (
        <EmptyState
          icon={<GraduationCap size={26} />}
          title="Belum ada kampus incaran"
          description="Tulis pilihan kampus & prodi impianmu. Punya tujuan jelas bikin belajar lebih semangat!"
          action={
            <Button onClick={() => setEditing({})}>
              <Plus size={16} /> Tambah target pertama
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sorted.map((t, i) => {
            const ratio = t.capacity && t.applicants ? t.capacity / t.applicants : null;
            const gap = t.targetScore && myScore != null ? myScore - t.targetScore : null;
            return (
              <Card key={t.id} className="flex flex-col">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-lg font-extrabold text-white">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="leading-tight font-bold">{t.major}</h3>
                    <p className="text-sm text-slate-500">{t.university}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Badge color={JALUR_COLOR[t.jalur]}>{t.jalur}</Badge>
                      {t.link && (
                        <a href={t.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                          Info <ExternalLink size={11} />
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <button type="button" className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Naikkan">
                      <ArrowUp size={16} />
                    </button>
                    <button type="button" className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30" disabled={i === sorted.length - 1} onClick={() => move(i, 1)} aria-label="Turunkan">
                      <ArrowDown size={16} />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60">
                    <div className="text-[11px] text-slate-500">Target skor</div>
                    <div className="font-bold tabular-nums">{t.targetScore ?? '–'}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60">
                    <div className="text-[11px] text-slate-500">Daya tampung</div>
                    <div className="font-bold tabular-nums">{t.capacity ? formatNumber(t.capacity) : '–'}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60">
                    <div className="flex items-center justify-center gap-1 text-[11px] text-slate-500">
                      <Users size={10} /> Keketatan
                    </div>
                    <div className="font-bold tabular-nums">{ratio ? `${formatNumber(ratio * 100, 1)}%` : '–'}</div>
                  </div>
                </div>
                {ratio && <p className="mt-1.5 text-center text-[11px] text-slate-500">≈ 1 diterima dari {formatNumber(1 / ratio, 0)} pendaftar</p>}

                {t.targetScore && myScore != null && (
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-slate-500">Skor tryout terakhirmu: {formatNumber(myScore, 1)}</span>
                      <span className={cn('font-bold', gap! >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400')}>
                        {gap! >= 0 ? `+${formatNumber(gap!, 1)} ✓` : `${formatNumber(gap!, 1)}`}
                      </span>
                    </div>
                    <Progress value={(myScore / t.targetScore) * 100} />
                  </div>
                )}
                {t.notes && <p className="mt-3 text-sm whitespace-pre-wrap text-slate-600 dark:text-slate-400">{t.notes}</p>}
                <div className="mt-auto flex justify-end gap-1 pt-3">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(t)}>
                    <Pencil size={14} /> Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="!text-rose-600"
                    onClick={async () => {
                      if (await confirmDialog({ title: `Hapus ${t.major} – ${t.university}?`, danger: true, confirmLabel: 'Hapus' })) remove('targets', t.id);
                    }}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <TargetModal target={editing} onClose={() => setEditing(null)} />
    </>
  );
}
