import { useState } from 'react';
import { ListChecks, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useData } from '../lib/store';
import { makePresetChecklist } from '../lib/defaults';
import { cn } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Button, Card, Checkbox, Input, PageHeader, Progress } from '../components/ui';

function AddItem({ group }: { group: string }) {
  const add = useData((s) => s.add);
  const [text, setText] = useState('');
  const submit = () => {
    if (!text.trim()) return;
    add('checklist', { group, text: text.trim(), done: false });
    setText('');
  };
  return (
    <div className="flex gap-2 px-4 pt-1 pb-3">
      <Input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="Tambah item…" className="!h-9" />
      <Button size="sm" variant="secondary" className="!h-9" onClick={submit} aria-label={`Tambah item ke ${group}`}>
        <Plus size={14} />
      </Button>
    </div>
  );
}

export default function Checklist() {
  const items = useData((s) => s.checklist);
  const { update, remove, add, patch } = useData();
  const [newGroup, setNewGroup] = useState('');
  const groups = [...new Set(items.map((i) => i.group))];
  const done = items.filter((i) => i.done).length;

  return (
    <>
      <PageHeader
        title="Checklist Kuliah"
        icon={<ListChecks size={22} />}
        description="Daftar persiapan dari akun SNPMB, dokumen, biaya & beasiswa, sampai bekal jadi anak kos. Bisa diubah sesukamu."
        actions={
          <Button
            variant="secondary"
            onClick={async () => {
              if (await confirmDialog({ title: 'Kembalikan checklist bawaan?', message: 'Checklist kamu sekarang akan diganti dengan daftar bawaan (semua centang hilang).', danger: true, confirmLabel: 'Kembalikan' })) {
                patch(() => ({ checklist: makePresetChecklist() }));
                toast('Checklist bawaan dikembalikan');
              }
            }}
          >
            <RotateCcw size={16} /> Bawaan
          </Button>
        }
      />
      <Card className="mb-5">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="font-bold">Progres persiapan</span>
          <span className="text-sm font-semibold text-slate-500 tabular-nums">
            {done}/{items.length} ({items.length ? Math.round((done / items.length) * 100) : 0}%)
          </span>
        </div>
        <Progress value={items.length ? (done / items.length) * 100 : 0} className="h-3" />
      </Card>
      <div className="columns-1 gap-5 md:columns-2 [&>*]:mb-5 [&>*]:break-inside-avoid">
        {groups.map((g) => {
          const list = items.filter((i) => i.group === g);
          const d = list.filter((i) => i.done).length;
          return (
            <Card key={g} className="!p-0 overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
                <h3 className="font-bold">{g}</h3>
                <span className={cn('text-xs font-bold tabular-nums', d === list.length ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500')}>
                  {d}/{list.length} {d === list.length && list.length > 0 && '✓'}
                </span>
              </div>
              <div className="px-4 pb-2">
                <Progress value={list.length ? (d / list.length) * 100 : 0} className="h-1.5" />
              </div>
              <ul>
                {list.map((i) => (
                  <li key={i.id} className="group flex items-start gap-3 px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <Checkbox className="mt-0.5" checked={i.done} onChange={(v) => update('checklist', i.id, { done: v })} label={i.text} />
                    <span className={cn('flex-1 text-sm', i.done && 'text-slate-400 line-through')} onClick={() => update('checklist', i.id, { done: !i.done })}>
                      {i.text}
                    </span>
                    <button type="button" className="p-0.5 text-slate-300 opacity-100 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100 dark:text-slate-600" aria-label="Hapus item" onClick={() => remove('checklist', i.id)}>
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
              <AddItem group={g} />
            </Card>
          );
        })}
        <Card>
          <h3 className="mb-2 font-bold">Grup baru</h3>
          <div className="flex gap-2">
            <Input value={newGroup} onChange={(e) => setNewGroup(e.target.value)} placeholder="contoh: Persiapan Ospek" />
            <Button
              onClick={() => {
                if (!newGroup.trim()) return;
                add('checklist', { group: newGroup.trim(), text: 'Item pertama', done: false });
                setNewGroup('');
              }}
            >
              <Plus size={16} />
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
}
