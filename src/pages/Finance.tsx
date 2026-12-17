import { useEffect, useMemo, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, ChevronLeft, ChevronRight, PiggyBank, Plus, Trash2, Wallet } from 'lucide-react';
import { useData } from '../lib/store';
import type { SavingGoal, Txn } from '../lib/types';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../lib/defaults';
import { MONTH_NAMES, cn, daysFromToday, formatDateLong, formatRupiah, formatShort, today, toNum } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Button, Card, CardTitle, EmptyState, Field, Input, Modal, PageHeader, Progress, Segmented, Select, StatTile } from '../components/ui';
import { BarList, ColumnChart } from '../components/charts';
import { useHashQuery } from '../components/common';

const parseAmount = (v: string) => toNum(v.replace(/[.\s]/g, '').replace(/^Rp/i, ''));

function TxnModal({ open, onClose, initialType = 'out' }: { open: boolean; onClose: () => void; initialType?: 'in' | 'out' }) {
  const add = useData((s) => s.add);
  const [type, setType] = useState<'in' | 'out'>(initialType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(today());
  useEffect(() => {
    if (open) {
      setType(initialType);
      setCategory(initialType === 'in' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
      setAmount('');
      setNote('');
      setDate(today());
    }
  }, [open, initialType]);
  const cats = type === 'in' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const save = () => {
    const a = parseAmount(amount);
    if (!a || a <= 0) return toast('Isi jumlah uang', 'error');
    add('txns', { type, amount: a, category, note: note.trim() || undefined, date });
    toast(type === 'in' ? 'Pemasukan dicatat 💰' : 'Pengeluaran dicatat');
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Catat transaksi"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save}>Simpan</Button>
        </>
      }
    >
      <Segmented
        className="mb-4 w-full"
        value={type}
        onChange={(v) => {
          setType(v);
          setCategory(v === 'in' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
        }}
        options={[
          { value: 'out', label: 'Pengeluaran' },
          { value: 'in', label: 'Pemasukan' },
        ]}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Jumlah (Rp)" className="col-span-2">
          <Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="contoh: 15000" className="!h-12 !text-lg font-bold" onKeyDown={(e) => e.key === 'Enter' && save()} />
        </Field>
        <div className="col-span-2 -mt-1 flex flex-wrap gap-1.5">
          {[5000, 10000, 20000, 50000, 100000].map((v) => (
            <button key={v} type="button" onClick={() => setAmount(String(v))} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-indigo-100 dark:bg-slate-800 dark:text-slate-300">
              {formatRupiah(v)}
            </button>
          ))}
        </div>
        <Field label="Kategori">
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            {cats.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Tanggal">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Catatan (opsional)" className="col-span-2">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="contoh: makan siang kantin" />
        </Field>
      </div>
    </Modal>
  );
}

function GoalModal({ goal, onClose }: { goal: Partial<SavingGoal> | null; onClose: () => void }) {
  const { add, update } = useData();
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState('');
  useEffect(() => {
    setName(goal?.name ?? '');
    setTarget(goal?.target?.toString() ?? '');
    setDeadline(goal?.deadline ?? '');
  }, [goal]);
  if (!goal) return null;
  const save = () => {
    const t = parseAmount(target);
    if (!name.trim() || !t) return toast('Isi nama dan target tabungan', 'error');
    if (goal.id) update('goals', goal.id, { name: name.trim(), target: t, deadline: deadline || undefined });
    else add('goals', { name: name.trim(), target: t, saved: 0, deadline: deadline || undefined });
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={goal.id ? 'Edit target tabungan' : 'Target tabungan baru'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save}>Simpan</Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Untuk apa?">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="contoh: Biaya UTBK, Laptop kuliah" />
        </Field>
        <Field label="Target (Rp)">
          <Input inputMode="numeric" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="contoh: 3000000" />
        </Field>
        <Field label="Tenggat (opsional)">
          <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}

function DepositModal({ goal, onClose }: { goal: SavingGoal | null; onClose: () => void }) {
  const update = useData((s) => s.update);
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<'in' | 'out'>('in');
  useEffect(() => {
    setAmount('');
    setMode('in');
  }, [goal]);
  if (!goal) return null;
  const save = () => {
    const v = parseAmount(amount);
    if (!v || v <= 0) return toast('Isi jumlah uang', 'error');
    update('goals', goal.id, { saved: Math.max(0, goal.saved + (mode === 'in' ? v : -v)) });
    toast(mode === 'in' ? `${formatRupiah(v)} ditabung 🐷` : `${formatRupiah(v)} diambil dari tabungan`);
    onClose();
  };
  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      title={goal.name}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save}>Simpan</Button>
        </>
      }
    >
      <Segmented
        className="mb-3 w-full"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'in', label: 'Setor' },
          { value: 'out', label: 'Ambil' },
        ]}
      />
      <Field label="Jumlah (Rp)">
        <Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="contoh: 50000" className="!h-12 !text-lg font-bold" onKeyDown={(e) => e.key === 'Enter' && save()} />
      </Field>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {[10000, 25000, 50000, 100000].map((v) => (
          <button key={v} type="button" onClick={() => setAmount(String(v))} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-indigo-100 dark:bg-slate-800 dark:text-slate-300">
            {formatRupiah(v)}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-500">
        Terkumpul {formatRupiah(goal.saved)} dari {formatRupiah(goal.target)}
      </p>
    </Modal>
  );
}

export default function Finance() {
  const d = useData();
  const q = useHashQuery();
  const [modal, setModal] = useState<null | 'in' | 'out'>(null);
  const [goalEdit, setGoalEdit] = useState<Partial<SavingGoal> | null>(null);
  const [depositGoal, setDepositGoal] = useState<SavingGoal | null>(null);
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [budgetInput, setBudgetInput] = useState(d.settings.monthlyBudget ? String(d.settings.monthlyBudget) : '');

  useEffect(() => {
    if (q.get('baru')) setModal('out');
  }, [q]);

  const [y, m] = month.split('-').map(Number);
  const shift = (delta: number) => {
    const dt = new Date(y, m - 1 + delta, 1);
    setMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  const txns = useMemo(() => d.txns.filter((x) => x.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date)), [d.txns, month]);
  const income = txns.filter((x) => x.type === 'in').reduce((a, b) => a + b.amount, 0);
  const expense = txns.filter((x) => x.type === 'out').reduce((a, b) => a + b.amount, 0);
  const balanceAll = d.txns.reduce((a, b) => a + (b.type === 'in' ? b.amount : -b.amount), 0);
  const budget = d.settings.monthlyBudget;

  const byCat = useMemo(() => {
    const map = new Map<string, number>();
    txns.filter((x) => x.type === 'out').forEach((x) => map.set(x.category, (map.get(x.category) ?? 0) + x.amount));
    return [...map.entries()].map(([k, v]) => ({ key: k, label: k, value: v, hint: `${Math.round((v / Math.max(1, expense)) * 100)}% pengeluaran` })).sort((a, b) => b.value - a.value);
  }, [txns, expense]);

  const daysInMonth = new Date(y, m, 0).getDate();
  const daily = Array.from({ length: daysInMonth }, (_, i) => {
    const ds = `${month}-${String(i + 1).padStart(2, '0')}`;
    return { label: String(i + 1), value: txns.filter((x) => x.type === 'out' && x.date === ds).reduce((a, b) => a + b.amount, 0), detail: formatShort(ds) };
  });
  const todayIdx = today().startsWith(month) ? Number(today().slice(8)) - 1 : undefined;

  const grouped = useMemo(() => {
    const map = new Map<string, Txn[]>();
    txns.forEach((x) => map.set(x.date, [...(map.get(x.date) ?? []), x]));
    return [...map.entries()];
  }, [txns]);

  const saveBudget = () => {
    const v = parseAmount(budgetInput) ?? 0;
    d.patch((x) => ({ settings: { ...x.settings, monthlyBudget: v } }));
    toast('Anggaran bulanan disimpan');
  };


  const shortRp = (v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}jt` : v >= 1000 ? `${Math.round(v / 1000)}rb` : String(v));

  return (
    <>
      <PageHeader
        title="Keuangan"
        icon={<Wallet size={22} />}
        description="Catat uang saku & pengeluaran, atur anggaran bulanan, dan nabung untuk kebutuhan kuliah."
        actions={
          <>
            <Button variant="secondary" onClick={() => setModal('in')}>
              <ArrowDownCircle size={16} /> Pemasukan
            </Button>
            <Button onClick={() => setModal('out')}>
              <ArrowUpCircle size={16} /> Pengeluaran
            </Button>
          </>
        }
      />

      <div className="mb-4 flex items-center gap-2">
        <button type="button" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => shift(-1)} aria-label="Bulan sebelumnya">
          <ChevronLeft size={18} />
        </button>
        <span className="min-w-36 text-center font-bold">
          {MONTH_NAMES[m - 1]} {y}
        </span>
        <button type="button" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => shift(1)} aria-label="Bulan berikutnya">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Pemasukan" value={formatRupiah(income)} accent="#10b981" icon={<ArrowDownCircle size={16} />} />
        <StatTile label="Pengeluaran" value={formatRupiah(expense)} accent="#f43f5e" icon={<ArrowUpCircle size={16} />} />
        <StatTile label="Selisih bulan ini" value={formatRupiah(income - expense)} sub={`Saldo total: ${formatRupiah(balanceAll)}`} />
        <Card className="!p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Anggaran bulanan</div>
          <div className="mt-1.5 flex gap-1.5">
            <Input inputMode="numeric" value={budgetInput} onChange={(e) => setBudgetInput(e.target.value)} placeholder="mis. 500000" className="!h-9" onKeyDown={(e) => e.key === 'Enter' && saveBudget()} />
            <Button size="sm" className="!h-9" onClick={saveBudget}>
              OK
            </Button>
          </div>
          {budget > 0 && (
            <>
              <Progress className="mt-2" value={(expense / budget) * 100} color={expense > budget ? '#e11d48' : undefined} />
              <div className={cn('mt-1 text-xs', expense > budget ? 'font-semibold text-rose-600' : 'text-slate-500')}>
                {expense > budget ? `Lewat ${formatRupiah(expense - budget)}!` : `Sisa ${formatRupiah(budget - expense)}`}
              </div>
            </>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <Card>
            <CardTitle title="Pengeluaran harian" subtitle={`${MONTH_NAMES[m - 1]} ${y}`} />
            <ColumnChart
              data={daily}
              highlightIndex={todayIdx}
              format={(v) => shortRp(v)}
              reference={budget ? { label: 'Rata-rata aman/hari', value: Math.round(budget / daysInMonth) } : undefined}
              ariaLabel="Pengeluaran per hari"
            />
          </Card>
          <Card className="!p-0 overflow-hidden">
            <div className="px-5 pt-4">
              <CardTitle title="Riwayat transaksi" />
            </div>
            {grouped.length === 0 ? (
              <div className="px-5 pb-5">
                <EmptyState icon={<Wallet size={24} />} title="Belum ada transaksi bulan ini" description="Catat uang saku dan pengeluaranmu supaya tahu uangmu habis ke mana." />
              </div>
            ) : (
              grouped.map(([date, list]) => (
                <div key={date}>
                  <div className="bg-slate-50 px-5 py-1.5 text-xs font-bold text-slate-500 dark:bg-slate-800/50">{formatDateLong(date)}</div>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {list.map((x) => (
                      <li key={x.id} className="flex items-center gap-3 px-5 py-2.5">
                        <span className={cn('rounded-lg p-1.5', x.type === 'in' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400')}>
                          {x.type === 'in' ? <ArrowDownCircle size={16} /> : <ArrowUpCircle size={16} />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold">{x.category}</div>
                          {x.note && <div className="truncate text-xs text-slate-500">{x.note}</div>}
                        </div>
                        <span className={cn('text-sm font-bold tabular-nums', x.type === 'in' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100')}>
                          {x.type === 'in' ? '+' : '−'}
                          {formatRupiah(x.amount)}
                        </span>
                        <button
                          type="button"
                          className="p-1 text-slate-300 hover:text-rose-600 dark:text-slate-600"
                          aria-label="Hapus transaksi"
                          onClick={() => {
                            d.remove('txns', x.id);
                            toast('Transaksi dihapus', 'info', { label: 'Urungkan', onClick: () => d.add('txns', x) });
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardTitle title="Pengeluaran per kategori" />
            {byCat.length ? <BarList rows={byCat} format={(v) => shortRp(v)} color="var(--series-2)" /> : <p className="text-sm text-slate-500">Belum ada pengeluaran.</p>}
          </Card>
          <Card>
            <CardTitle
              icon={<PiggyBank size={18} />}
              title="Target tabungan"
              action={
                <Button size="sm" variant="soft" onClick={() => setGoalEdit({})}>
                  <Plus size={14} /> Baru
                </Button>
              }
            />
            {d.goals.length === 0 ? (
              <p className="text-sm text-slate-500">Nabung untuk biaya UTBK, laptop kuliah, atau biaya kos pertama.</p>
            ) : (
              <ul className="space-y-4">
                {d.goals.map((g) => {
                  const pct = (g.saved / g.target) * 100;
                  const left = g.deadline ? daysFromToday(g.deadline) : null;
                  return (
                    <li key={g.id}>
                      <div className="flex items-baseline justify-between gap-2">
                        <button type="button" className="truncate text-left text-sm font-bold" onClick={() => setGoalEdit(g)}>
                          {g.name}
                        </button>
                        <span className="shrink-0 text-xs font-semibold text-slate-500">{Math.min(100, Math.round(pct))}%</span>
                      </div>
                      <Progress className="my-1.5" value={pct} color={pct >= 100 ? '#10b981' : undefined} />
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="tabular-nums">
                          {formatRupiah(g.saved)} / {formatRupiah(g.target)}
                          {left != null && left >= 0 && g.saved < g.target && ` · ${formatRupiah(Math.ceil((g.target - g.saved) / Math.max(1, Math.ceil(left / 7))))}/minggu`}
                        </span>
                        <span className="flex gap-1">
                          <button type="button" className="font-semibold text-indigo-600 dark:text-indigo-400" onClick={() => setDepositGoal(g)}>
                            + Setor
                          </button>
                          <button
                            type="button"
                            className="p-0.5 text-slate-300 hover:text-rose-600 dark:text-slate-600"
                            aria-label="Hapus target"
                            onClick={async () => {
                              if (await confirmDialog({ title: `Hapus target "${g.name}"?`, danger: true, confirmLabel: 'Hapus' })) d.remove('goals', g.id);
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
      <TxnModal open={modal !== null} initialType={modal ?? 'out'} onClose={() => setModal(null)} />
      <GoalModal goal={goalEdit} onClose={() => setGoalEdit(null)} />
      <DepositModal goal={depositGoal} onClose={() => setDepositGoal(null)} />
    </>
  );
}
