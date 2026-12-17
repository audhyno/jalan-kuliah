import { useEffect, useMemo, useState } from 'react';
import { CheckSquare, Flag, ListTodo, Plus, Search, Trash2, X } from 'lucide-react';
import { useData } from '../lib/store';
import type { Priority, Task } from '../lib/types';
import { addDays, cn, formatDate, relativeDay, startOfWeek, today, uid } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Button, Card, Checkbox, EmptyState, Field, Input, Modal, PageHeader, Segmented, Select, Textarea } from '../components/ui';
import { SubjectSelect, SubjectTag, useHashQuery } from '../components/common';

const PRIORITY: Record<Priority, { label: string; cls: string }> = {
  high: { label: 'Tinggi', cls: 'text-rose-600 dark:text-rose-400' },
  med: { label: 'Sedang', cls: 'text-amber-600 dark:text-amber-400' },
  low: { label: 'Rendah', cls: 'text-slate-400' },
};

type Filter = 'aktif' | 'hari-ini' | 'terlambat' | 'selesai';

function TaskModal({ task, onClose }: { task: Partial<Task> | null; onClose: () => void }) {
  const { add, update, remove } = useData();
  const [form, setForm] = useState<Partial<Task>>({});
  const [newSub, setNewSub] = useState('');
  useEffect(() => {
    setForm(task ?? {});
    setNewSub('');
  }, [task]);
  if (!task) return null;
  const isNew = !task.id;
  const set = <K extends keyof Task>(k: K, v: Task[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = () => {
    const title = form.title?.trim();
    if (!title) return toast('Judul tugas wajib diisi', 'error');
    const data = {
      title,
      notes: form.notes?.trim() || undefined,
      due: form.due || undefined,
      priority: form.priority ?? 'med',
      subjectId: form.subjectId,
      subtasks: form.subtasks?.length ? form.subtasks : undefined,
    };
    if (isNew) {
      add('tasks', { ...data, done: false, createdAt: Date.now() });
      toast('Tugas ditambahkan');
    } else {
      update('tasks', task.id!, data);
      toast('Tugas disimpan');
    }
    onClose();
  };

  const addSub = () => {
    if (!newSub.trim()) return;
    set('subtasks', [...(form.subtasks ?? []), { id: uid(), text: newSub.trim(), done: false }]);
    setNewSub('');
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'Tugas baru' : 'Edit tugas'}
      footer={
        <>
          {!isNew && (
            <Button
              variant="ghost"
              className="mr-auto !text-rose-600"
              onClick={async () => {
                if (await confirmDialog({ title: 'Hapus tugas ini?', danger: true, confirmLabel: 'Hapus' })) {
                  remove('tasks', task.id!);
                  onClose();
                  toast('Tugas dihapus', 'info');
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
        <Field label="Judul">
          <Input value={form.title ?? ''} onChange={(e) => set('title', e.target.value)} placeholder="contoh: PR Matematika hal. 42" onKeyDown={(e) => e.key === 'Enter' && save()} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Deadline">
            <Input type="date" value={form.due ?? ''} onChange={(e) => set('due', e.target.value || undefined)} />
          </Field>
          <Field label="Prioritas">
            <Select value={form.priority ?? 'med'} onChange={(e) => set('priority', e.target.value as Priority)}>
              <option value="high">Tinggi</option>
              <option value="med">Sedang</option>
              <option value="low">Rendah</option>
            </Select>
          </Field>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['Hari ini', today()],
            ['Besok', addDays(today(), 1)],
            ['Minggu depan', addDays(today(), 7)],
          ].map(([l, v]) => (
            <button key={l} type="button" onClick={() => set('due', v)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-indigo-100 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-300">
              {l}
            </button>
          ))}
        </div>
        <Field label="Mapel">
          <SubjectSelect value={form.subjectId} onChange={(id) => set('subjectId', id)} />
        </Field>
        <Field label="Catatan">
          <Textarea value={form.notes ?? ''} onChange={(e) => set('notes', e.target.value)} placeholder="Detail tugas, link materi, dll." />
        </Field>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Sub-tugas</span>
          <ul className="mb-2 space-y-1.5">
            {(form.subtasks ?? []).map((s) => (
              <li key={s.id} className="flex items-center gap-2">
                <Checkbox checked={s.done} onChange={(v) => set('subtasks', form.subtasks!.map((x) => (x.id === s.id ? { ...x, done: v } : x)))} />
                <span className={cn('flex-1 text-sm', s.done && 'text-slate-400 line-through')}>{s.text}</span>
                <button type="button" aria-label="Hapus sub-tugas" className="p-1 text-slate-400 hover:text-rose-600" onClick={() => set('subtasks', form.subtasks!.filter((x) => x.id !== s.id))}>
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Input value={newSub} onChange={(e) => setNewSub(e.target.value)} placeholder="Tambah langkah…" onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSub())} />
            <Button variant="secondary" onClick={addSub} aria-label="Tambah sub-tugas">
              <Plus size={16} />
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function TaskRow({ task, onOpen }: { task: Task; onOpen: () => void }) {
  const update = useData((s) => s.update);
  const t = today();
  const subDone = task.subtasks?.filter((s) => s.done).length ?? 0;
  return (
    <li className="group flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40">
      <Checkbox
        className="mt-0.5"
        checked={task.done}
        label={task.title}
        onChange={(v) => {
          update('tasks', task.id, { done: v, doneAt: v ? Date.now() : undefined });
          if (v) toast('Mantap, tugas selesai! ✅', 'success', { label: 'Urungkan', onClick: () => update('tasks', task.id, { done: false, doneAt: undefined }) });
        }}
      />
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <div className={cn('text-sm font-semibold', task.done && 'text-slate-400 line-through')}>{task.title}</div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
          <SubjectTag id={task.subjectId} />
          {task.due && (
            <span className={cn(!task.done && task.due < t ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-slate-500')}>
              {formatDate(task.due, { day: 'numeric', month: 'short' })} · {relativeDay(task.due)}
            </span>
          )}
          {task.subtasks?.length ? (
            <span className="text-slate-500">
              ☑ {subDone}/{task.subtasks.length}
            </span>
          ) : null}
          {task.notes && <span className="max-w-[16rem] truncate text-slate-400">{task.notes}</span>}
        </div>
      </button>
      {!task.done && task.priority !== 'low' && <Flag size={14} className={cn('mt-1 shrink-0', PRIORITY[task.priority].cls)} aria-label={`Prioritas ${PRIORITY[task.priority].label}`} />}
    </li>
  );
}

export default function Tasks() {
  const tasks = useData((s) => s.tasks);
  const { add, removeWhere } = useData();
  const q = useHashQuery();
  const [filter, setFilter] = useState<Filter>('aktif');
  const [subject, setSubject] = useState<string>();
  const [search, setSearch] = useState('');
  const [quick, setQuick] = useState('');
  const [editing, setEditing] = useState<Partial<Task> | null>(null);

  useEffect(() => {
    if (q.get('baru')) setEditing({ priority: 'med' });
    const id = q.get('id');
    if (id) {
      const t = useData.getState().tasks.find((x) => x.id === id);
      if (t) setEditing(t);
    }
  }, [q]);

  const t = today();
  const visible = useMemo(() => {
    const s = search.trim().toLowerCase();
    return tasks.filter((x) => {
      if (subject && x.subjectId !== subject) return false;
      if (s && !`${x.title} ${x.notes ?? ''}`.toLowerCase().includes(s)) return false;
      if (filter === 'selesai') return x.done;
      if (x.done) return false;
      if (filter === 'hari-ini') return x.due === t;
      if (filter === 'terlambat') return !!x.due && x.due < t;
      return true;
    });
  }, [tasks, filter, subject, search, t]);

  const groups = useMemo(() => {
    if (filter === 'selesai') {
      return [{ key: 'done', label: 'Selesai', items: [...visible].sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0)) }];
    }
    const endWeek = addDays(startOfWeek(), 6);
    const buckets: { key: string; label: string; test: (x: Task) => boolean }[] = [
      { key: 'late', label: 'Terlambat', test: (x) => !!x.due && x.due < t },
      { key: 'today', label: 'Hari ini', test: (x) => x.due === t },
      { key: 'tomorrow', label: 'Besok', test: (x) => x.due === addDays(t, 1) },
      { key: 'week', label: 'Minggu ini', test: (x) => !!x.due && x.due > addDays(t, 1) && x.due <= endWeek },
      { key: 'later', label: 'Nanti', test: (x) => !!x.due && x.due > endWeek && x.due > addDays(t, 1) },
      { key: 'none', label: 'Tanpa deadline', test: (x) => !x.due },
    ];
    const prio = { high: 0, med: 1, low: 2 };
    return buckets
      .map((b) => ({
        key: b.key,
        label: b.label,
        items: visible.filter(b.test).sort((a, c) => (a.due ?? '').localeCompare(c.due ?? '') || prio[a.priority] - prio[c.priority]),
      }))
      .filter((g) => g.items.length);
  }, [visible, filter, t]);

  const counts = {
    aktif: tasks.filter((x) => !x.done).length,
    today: tasks.filter((x) => !x.done && x.due === t).length,
    late: tasks.filter((x) => !x.done && x.due && x.due < t).length,
    done: tasks.filter((x) => x.done).length,
  };

  const quickAdd = () => {
    const title = quick.trim();
    if (!title) return;
    add('tasks', { title, priority: 'med', done: false, createdAt: Date.now(), subjectId: subject, due: filter === 'hari-ini' ? t : undefined });
    setQuick('');
    toast('Tugas ditambahkan');
  };

  return (
    <>
      <PageHeader
        title="Tugas"
        icon={<CheckSquare size={22} />}
        description="Catat PR, tugas, dan target belajar. Urutkan berdasarkan deadline biar nggak ada yang kelewat."
        actions={
          <Button onClick={() => setEditing({ priority: 'med', subjectId: subject })}>
            <Plus size={16} /> Tugas baru
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'aktif', label: `Aktif ${counts.aktif ? `(${counts.aktif})` : ''}` },
            { value: 'hari-ini', label: `Hari ini ${counts.today ? `(${counts.today})` : ''}` },
            { value: 'terlambat', label: `Terlambat ${counts.late ? `(${counts.late})` : ''}` },
            { value: 'selesai', label: 'Selesai' },
          ]}
        />
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari tugas…" className="pl-9" />
          </div>
          <SubjectSelect value={subject} onChange={setSubject} emptyLabel="Semua mapel" className="max-w-[45%] lg:max-w-52" />
        </div>
      </div>

      {filter !== 'selesai' && (
        <div className="mb-4 flex gap-2">
          <Input value={quick} onChange={(e) => setQuick(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && quickAdd()} placeholder="Tambah cepat: ketik tugas lalu Enter…" className="h-11" />
          <Button onClick={quickAdd} className="h-11" aria-label="Tambah">
            <Plus size={18} />
          </Button>
        </div>
      )}

      {groups.length === 0 ? (
        <EmptyState
          icon={<ListTodo size={26} />}
          title={filter === 'selesai' ? 'Belum ada tugas selesai' : 'Tidak ada tugas di sini'}
          description={filter === 'aktif' ? 'Semua tugas beres! Tambah tugas baru kalau ada PR atau target belajar.' : undefined}
        />
      ) : (
        <div className="space-y-4">
          {groups.map((g) => (
            <Card key={g.key} className="!p-0 overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
                <span className={cn('text-sm font-bold', g.key === 'late' && 'text-rose-600 dark:text-rose-400')}>
                  {g.label} <span className="font-semibold text-slate-400">{g.items.length}</span>
                </span>
                {g.key === 'done' && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      if (await confirmDialog({ title: 'Hapus semua tugas yang sudah selesai?', danger: true, confirmLabel: 'Hapus semua' })) {
                        removeWhere('tasks', (x) => x.done);
                        toast('Tugas selesai dibersihkan', 'info');
                      }
                    }}
                  >
                    <Trash2 size={14} /> Bersihkan
                  </Button>
                )}
              </div>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {g.items.map((x) => (
                  <TaskRow key={x.id} task={x} onOpen={() => setEditing(x)} />
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
      <TaskModal task={editing} onClose={() => setEditing(null)} />
    </>
  );
}
