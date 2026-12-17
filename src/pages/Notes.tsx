import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Eye, FileText, NotebookPen, Pencil, Pin, PinOff, Plus, Search, Trash2 } from 'lucide-react';
import { useData } from '../lib/store';
import { cn, formatDate, toDateStr } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Button, Card, EmptyState, Input, PageHeader, Textarea } from '../components/ui';
import { SubjectSelect, SubjectTag, useHashQuery } from '../components/common';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const inline = (s: string) =>
  s
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

/** Markdown sederhana → HTML (teks di-escape dulu, jadi aman) */
export function renderMarkdown(src: string) {
  const lines = esc(src).split('\n');
  let html = '';
  let list: 'ul' | 'ol' | null = null;
  const close = () => {
    if (list) html += `</${list}>`;
    list = null;
  };
  for (const line of lines) {
    let m;
    if ((m = line.match(/^(#{1,3})\s+(.*)/))) {
      close();
      html += `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`;
    } else if ((m = line.match(/^\s*[-*]\s+(.*)/))) {
      if (list !== 'ul') {
        close();
        html += '<ul>';
        list = 'ul';
      }
      html += `<li>${inline(m[1])}</li>`;
    } else if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) {
      if (list !== 'ol') {
        close();
        html += '<ol>';
        list = 'ol';
      }
      html += `<li>${inline(m[1])}</li>`;
    } else if ((m = line.match(/^&gt;\s?(.*)/))) {
      close();
      html += `<blockquote>${inline(m[1])}</blockquote>`;
    } else if (!line.trim()) {
      close();
      html += '<br/>';
    } else {
      close();
      html += `<p>${inline(line)}</p>`;
    }
  }
  close();
  return html;
}

function Editor({ id, onBack }: { id: string; onBack: () => void }) {
  const note = useData((s) => s.notes.find((n) => n.id === id));
  const { update, remove } = useData();
  const [preview, setPreview] = useState(false);
  if (!note) return null;
  const set = (p: Partial<typeof note>) => update('notes', id, { ...p, updatedAt: Date.now() });
  return (
    <Card className="flex min-h-[70dvh] flex-col">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" className="lg:hidden" onClick={onBack}>
          <ArrowLeft size={16} />
        </Button>
        <SubjectSelect value={note.subjectId} onChange={(sid) => set({ subjectId: sid })} className="!h-9 max-w-48 text-xs" />
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => setPreview(!preview)}>
            {preview ? <Pencil size={14} /> : <Eye size={14} />} {preview ? 'Edit' : 'Pratinjau'}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => set({ pinned: !note.pinned })} aria-label={note.pinned ? 'Lepas sematan' : 'Sematkan'}>
            {note.pinned ? <PinOff size={14} /> : <Pin size={14} />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="!text-rose-600"
            aria-label="Hapus catatan"
            onClick={async () => {
              if (await confirmDialog({ title: 'Hapus catatan ini?', danger: true, confirmLabel: 'Hapus' })) {
                remove('notes', id);
                onBack();
                toast('Catatan dihapus', 'info');
              }
            }}
          >
            <Trash2 size={14} />
          </Button>
        </div>
      </div>
      <input
        value={note.title}
        onChange={(e) => set({ title: e.target.value })}
        placeholder="Judul catatan"
        className="mb-2 w-full bg-transparent text-2xl font-extrabold outline-none placeholder:text-slate-300 dark:placeholder:text-slate-600"
      />
      {preview ? (
        <div className="prose-note flex-1 text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: renderMarkdown(note.content) || '<p class="text-slate-400">Kosong</p>' }} />
      ) : (
        <Textarea
          value={note.content}
          onChange={(e) => set({ content: e.target.value })}
          placeholder={'Tulis catatanmu di sini…\n\nTips format:\n# Judul besar\n- poin\n**tebal**, *miring*, `kode`\n> kutipan'}
          className="flex-1 resize-none !border-0 !bg-transparent !px-0 !ring-0 text-[15px]"
        />
      )}
      <div className="mt-2 text-right text-[11px] text-slate-400">Tersimpan otomatis · {new Date(note.updatedAt).toLocaleString('id-ID')}</div>
    </Card>
  );
}

export default function Notes() {
  const notes = useData((s) => s.notes);
  const add = useData((s) => s.add);
  const q = useHashQuery();
  const [active, setActive] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState<string>();

  const create = () => {
    const now = Date.now();
    const id = add('notes', { title: '', content: '', subjectId: subject, pinned: false, createdAt: now, updatedAt: now });
    setActive(id);
  };

  useEffect(() => {
    if (q.get('baru')) create();
    if (q.get('id')) setActive(q.get('id'));
  }, [q]);

  const list = useMemo(() => {
    const s = search.toLowerCase();
    return notes
      .filter((n) => (!subject || n.subjectId === subject) && (!s || `${n.title} ${n.content}`.toLowerCase().includes(s)))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  }, [notes, search, subject]);

  return (
    <>
      <PageHeader
        title="Catatan"
        icon={<NotebookPen size={22} />}
        description="Ringkasan materi, rumus, atau ide. Mendukung format sederhana (judul, poin, tebal)."
        actions={
          <Button onClick={create}>
            <Plus size={16} /> Catatan baru
          </Button>
        }
      />
      {notes.length === 0 ? (
        <EmptyState
          icon={<FileText size={26} />}
          title="Belum ada catatan"
          description="Tulis ringkasan materi supaya gampang dibaca ulang sebelum ujian."
          action={
            <Button onClick={create}>
              <Plus size={16} /> Tulis catatan pertama
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
          <div className={cn('space-y-3', active && 'hidden lg:block')}>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari catatan…" className="pl-9" />
            </div>
            <SubjectSelect value={subject} onChange={setSubject} emptyLabel="Semua mapel" />
            <div className="thin-scroll space-y-2 lg:max-h-[65dvh] lg:overflow-y-auto lg:pr-1">
              {list.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setActive(n.id)}
                  className={cn(
                    'w-full rounded-2xl border p-3 text-left transition',
                    active === n.id ? 'border-indigo-300 bg-indigo-50 dark:border-indigo-500/40 dark:bg-indigo-500/10' : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900',
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    {n.pinned && <Pin size={12} className="shrink-0 text-indigo-500" />}
                    <span className="truncate text-sm font-bold">{n.title || 'Tanpa judul'}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{n.content.replace(/[#*`>]/g, '') || 'Kosong'}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <SubjectTag id={n.subjectId} />
                    <span className="text-[11px] text-slate-400">{formatDate(toDateStr(new Date(n.updatedAt)), { day: 'numeric', month: 'short' })}</span>
                  </div>
                </button>
              ))}
              {list.length === 0 && <p className="py-6 text-center text-sm text-slate-500">Tidak ditemukan.</p>}
            </div>
          </div>
          <div className={cn(!active && 'hidden lg:block')}>
            {active && notes.some((n) => n.id === active) ? (
              <Editor id={active} onBack={() => setActive(null)} />
            ) : (
              <div className="flex h-full min-h-64 items-center justify-center rounded-2xl border border-dashed border-slate-300 text-sm text-slate-500 dark:border-slate-700">Pilih catatan di kiri atau buat yang baru.</div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
