import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpenCheck, Brain, FileUp, Layers, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useData } from '../lib/store';
import type { Card as FCard, Deck } from '../lib/types';
import { isDue, newCardFields, previewInterval, RATING_LABEL, review, type Rating } from '../lib/srs';
import { cn, formatShort, today } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Button, Card, EmptyState, Field, Input, Kbd, Modal, PageHeader, Progress, Textarea } from '../components/ui';
import { useHashQuery } from '../components/common';

function DeckModal({ deck, onClose }: { deck: Partial<Deck> | null; onClose: () => void }) {
  const { add, update } = useData();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  useEffect(() => {
    setName(deck?.name ?? '');
    setDesc(deck?.description ?? '');
  }, [deck]);
  if (!deck) return null;
  const save = () => {
    if (!name.trim()) return toast('Nama dek wajib diisi', 'error');
    if (deck.id) update('decks', deck.id, { name: name.trim(), description: desc.trim() || undefined });
    else add('decks', { name: name.trim(), description: desc.trim() || undefined, createdAt: Date.now() });
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={deck.id ? 'Edit dek' : 'Dek baru'}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save}>Simpan</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Nama dek">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="contoh: Vocabulary TOEFL, Rumus Fisika" onKeyDown={(e) => e.key === 'Enter' && save()} />
        </Field>
        <Field label="Deskripsi (opsional)">
          <Input value={desc} onChange={(e) => setDesc(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}

function ImportModal({ deckId, open, onClose }: { deckId: string; open: boolean; onClose: () => void }) {
  const addMany = useData((s) => s.addMany);
  const [text, setText] = useState('');
  const parsed = useMemo(
    () =>
      text
        .split('\n')
        .map((l) => l.split(/\t| \| |\|| ; | - | = /))
        .filter((p) => p.length >= 2 && p[0].trim() && p.slice(1).join(' ').trim())
        .map((p) => ({ front: p[0].trim(), back: p.slice(1).join(' ').trim() })),
    [text],
  );
  const save = () => {
    if (!parsed.length) return toast('Tidak ada baris yang valid', 'error');
    addMany('cards', parsed.map((p) => ({ ...p, deckId, ...newCardFields() })));
    toast(`${parsed.length} kartu ditambahkan`);
    setText('');
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Impor banyak kartu"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save} disabled={!parsed.length}>
            Tambah {parsed.length || ''} kartu
          </Button>
        </>
      }
    >
      <p className="mb-3 text-sm text-slate-500">
        Satu kartu per baris. Pisahkan sisi depan dan belakang dengan <Kbd>|</Kbd>, <Kbd>Tab</Kbd>, atau <Kbd> = </Kbd>. Bisa copy-paste dari Excel/Google Sheets (2 kolom).
      </p>
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="min-h-56 font-mono text-xs"
        placeholder={'abundant | melimpah\nfotosintesis | proses tumbuhan membuat makanan dengan bantuan cahaya\nRumus luas lingkaran | π × r²'}
      />
      {parsed.length > 0 && <p className="mt-2 text-xs font-semibold text-emerald-600">{parsed.length} kartu terdeteksi</p>}
    </Modal>
  );
}

function CardModal({ card, onClose }: { card: Partial<FCard> | null; onClose: () => void }) {
  const { add, update } = useData();
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  useEffect(() => {
    setFront(card?.front ?? '');
    setBack(card?.back ?? '');
  }, [card]);
  if (!card) return null;
  const save = (again: boolean) => {
    if (!front.trim() || !back.trim()) return toast('Isi kedua sisi kartu', 'error');
    if (card.id) update('cards', card.id, { front: front.trim(), back: back.trim() });
    else add('cards', { deckId: card.deckId!, front: front.trim(), back: back.trim(), ...newCardFields() });
    if (again && !card.id) {
      setFront('');
      setBack('');
      toast('Kartu ditambahkan');
    } else onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={card.id ? 'Edit kartu' : 'Kartu baru'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          {!card.id && (
            <Button variant="soft" onClick={() => save(true)}>
              Simpan & tambah lagi
            </Button>
          )}
          <Button onClick={() => save(false)}>Simpan</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Depan (pertanyaan)">
          <Textarea value={front} onChange={(e) => setFront(e.target.value)} placeholder="contoh: Apa itu mitokondria?" className="min-h-20" />
        </Field>
        <Field label="Belakang (jawaban)">
          <Textarea value={back} onChange={(e) => setBack(e.target.value)} placeholder="contoh: Organel penghasil energi (ATP) sel" className="min-h-20" />
        </Field>
      </div>
    </Modal>
  );
}

function Study({ deckId, cram, onExit }: { deckId: string | null; cram: boolean; onExit: () => void }) {
  const cards = useData((s) => s.cards);
  const decks = useData((s) => s.decks);
  const update = useData((s) => s.update);
  const [queue] = useState(() => {
    const pool = cards.filter((c) => (!deckId || c.deckId === deckId) && (cram || isDue(c)));
    return [...pool].sort(() => Math.random() - 0.5).map((c) => c.id);
  });
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tally, setTally] = useState<Record<Rating, number>>({ 0: 0, 1: 0, 2: 0, 3: 0 });
  const [again, setAgain] = useState<string[]>([]);
  const order = [...queue, ...again];
  const current = cards.find((c) => c.id === order[idx]);
  const done = idx >= order.length;

  const rate = (r: Rating) => {
    if (!current || !flipped) return;
    if (!cram) update('cards', current.id, review(current, r));
    setTally((t) => ({ ...t, [r]: t[r] + 1 }));
    if (r === 0) setAgain((a) => [...a, current.id]);
    setFlipped(false);
    setIdx((i) => i + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (['1', '2', '3', '4'].includes(e.key)) rate((Number(e.key) - 1) as Rating);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const deckName = deckId ? decks.find((d) => d.id === deckId)?.name : 'Semua dek';

  if (done) {
    const total = Object.values(tally).reduce((a, b) => a + b, 0);
    return (
      <Card className="mx-auto max-w-lg py-10 text-center">
        <div className="text-5xl">🎉</div>
        <h2 className="mt-3 text-xl font-extrabold">Sesi selesai!</h2>
        <p className="mt-1 text-sm text-slate-500">{total ? `Kamu mengulang ${total} kartu.` : 'Tidak ada kartu untuk diulang sekarang.'}</p>
        {total > 0 && (
          <div className="mt-5 grid grid-cols-4 gap-2 text-sm">
            {([0, 1, 2, 3] as Rating[]).map((r) => (
              <div key={r} className="rounded-xl bg-slate-100 p-2 dark:bg-slate-800">
                <div className="text-lg font-bold">{tally[r]}</div>
                <div className="text-xs text-slate-500">{RATING_LABEL[r]}</div>
              </div>
            ))}
          </div>
        )}
        <Button className="mt-6" onClick={onExit}>
          Kembali
        </Button>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onExit}>
          <ArrowLeft size={16} /> Keluar
        </Button>
        <div className="flex-1">
          <div className="mb-1 flex justify-between text-xs text-slate-500">
            <span>
              {deckName}
              {cram && ' · latihan bebas'}
            </span>
            <span className="tabular-nums">
              {idx + 1}/{order.length}
            </span>
          </div>
          <Progress value={(idx / order.length) * 100} />
        </div>
      </div>
      {current && (
        <button type="button" className={cn('flip-card block h-72 w-full sm:h-80', flipped && 'flipped')} onClick={() => setFlipped(!flipped)} aria-label="Balik kartu">
          <div className="flip-inner relative h-full w-full">
            <div className="flip-face absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <span className="absolute top-4 left-5 text-xs font-bold tracking-wide text-indigo-500 uppercase">Pertanyaan</span>
              <p className="text-center text-xl font-bold whitespace-pre-wrap sm:text-2xl">{current.front}</p>
              <span className="absolute bottom-4 text-xs text-slate-400">Ketuk atau tekan Spasi untuk lihat jawaban</span>
            </div>
            <div className="flip-face flip-back absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-indigo-200 bg-indigo-50 p-6 dark:border-indigo-500/30 dark:bg-indigo-950">
              <span className="absolute top-4 left-5 text-xs font-bold tracking-wide text-indigo-500 uppercase">Jawaban</span>
              <p className="text-center text-lg font-semibold whitespace-pre-wrap sm:text-xl">{current.back}</p>
            </div>
          </div>
        </button>
      )}
      <div className={cn('mt-5 grid grid-cols-4 gap-2 transition-opacity', !flipped && 'pointer-events-none opacity-40')}>
        {([0, 1, 2, 3] as Rating[]).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => rate(r)}
            className={cn(
              'rounded-2xl border-2 px-2 py-3 text-center font-bold transition',
              r === 0 && 'border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10',
              r === 1 && 'border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-500/30 dark:text-amber-300 dark:hover:bg-amber-500/10',
              r === 2 && 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-300 dark:hover:bg-emerald-500/10',
              r === 3 && 'border-sky-200 text-sky-700 hover:bg-sky-50 dark:border-sky-500/30 dark:text-sky-300 dark:hover:bg-sky-500/10',
            )}
          >
            <div className="text-sm">{RATING_LABEL[r]}</div>
            {current && !cram && <div className="text-[11px] font-medium opacity-70">{previewInterval(current, r)}</div>}
            <div className="mt-0.5 hidden text-[10px] font-medium opacity-50 sm:block">tombol {r + 1}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function DeckDetail({ deck, onBack, onStudy }: { deck: Deck; onBack: () => void; onStudy: (cram: boolean) => void }) {
  const cards = useData((s) => s.cards).filter((c) => c.deckId === deck.id);
  const { remove, removeWhere } = useData();
  const [editing, setEditing] = useState<Partial<FCard> | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [deckEdit, setDeckEdit] = useState<Partial<Deck> | null>(null);
  const [q, setQ] = useState('');
  const due = cards.filter(isDue).length;
  const shown = cards.filter((c) => `${c.front} ${c.back}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <Button variant="ghost" size="sm" className="mb-3" onClick={onBack}>
        <ArrowLeft size={16} /> Semua dek
      </Button>
      <PageHeader
        title={deck.name}
        description={deck.description || `${cards.length} kartu · ${due} perlu diulang hari ini`}
        actions={
          <>
            <Button variant="secondary" onClick={() => setDeckEdit(deck)} aria-label="Edit dek">
              <Pencil size={16} />
            </Button>
            <Button
              variant="secondary"
              aria-label="Hapus dek"
              onClick={async () => {
                if (await confirmDialog({ title: `Hapus dek "${deck.name}"?`, message: `${cards.length} kartu di dalamnya juga akan terhapus.`, danger: true, confirmLabel: 'Hapus' })) {
                  removeWhere('cards', (c) => c.deckId === deck.id);
                  remove('decks', deck.id);
                  onBack();
                }
              }}
            >
              <Trash2 size={16} />
            </Button>
            <Button variant="soft" onClick={() => onStudy(true)} disabled={!cards.length}>
              <RotateCcw size={16} /> Latihan bebas
            </Button>
            <Button onClick={() => onStudy(false)} disabled={!due}>
              <Brain size={16} /> Belajar ({due})
            </Button>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Button onClick={() => setEditing({ deckId: deck.id })}>
          <Plus size={16} /> Kartu baru
        </Button>
        <Button variant="secondary" onClick={() => setImportOpen(true)}>
          <FileUp size={16} /> Impor banyak
        </Button>
        {cards.length > 5 && <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kartu…" className="max-w-xs flex-1" />}
      </div>
      {cards.length === 0 ? (
        <EmptyState icon={<Layers size={26} />} title="Dek ini masih kosong" description="Tambah kartu satu per satu atau impor banyak sekaligus dari teks/Excel." />
      ) : (
        <Card className="!p-0 overflow-hidden">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {shown.map((c) => (
              <li key={c.id} className="flex items-start gap-3 px-4 py-3">
                <button type="button" onClick={() => setEditing(c)} className="grid min-w-0 flex-1 gap-1 text-left sm:grid-cols-2 sm:gap-4">
                  <span className="text-sm font-semibold whitespace-pre-wrap">{c.front}</span>
                  <span className="text-sm whitespace-pre-wrap text-slate-600 dark:text-slate-400">{c.back}</span>
                </button>
                <span className={cn('shrink-0 text-xs', isDue(c) ? 'font-semibold text-indigo-600 dark:text-indigo-400' : 'text-slate-400')}>{c.due <= today() ? 'Hari ini' : formatShort(c.due)}</span>
                <button type="button" className="p-1 text-slate-400 hover:text-rose-600" aria-label="Hapus kartu" onClick={() => remove('cards', c.id)}>
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <CardModal card={editing} onClose={() => setEditing(null)} />
      <ImportModal deckId={deck.id} open={importOpen} onClose={() => setImportOpen(false)} />
      <DeckModal deck={deckEdit} onClose={() => setDeckEdit(null)} />
    </>
  );
}

export default function Flashcards() {
  const decks = useData((s) => s.decks);
  const cards = useData((s) => s.cards);
  const q = useHashQuery();
  const [openDeck, setOpenDeck] = useState<string | null>(() => q.get('dek'));
  const [study, setStudy] = useState<{ deckId: string | null; cram: boolean } | null>(null);
  const [deckEdit, setDeckEdit] = useState<Partial<Deck> | null>(null);
  const totalDue = cards.filter(isDue).length;

  if (study) return <Study deckId={study.deckId} cram={study.cram} onExit={() => setStudy(null)} />;

  const deck = decks.find((d) => d.id === openDeck);
  if (deck) return <DeckDetail deck={deck} onBack={() => setOpenDeck(null)} onStudy={(cram) => setStudy({ deckId: deck.id, cram })} />;

  return (
    <>
      <PageHeader
        title="Flashcard"
        icon={<Layers size={22} />}
        description="Kartu hafalan dengan pengulangan berjarak (spaced repetition): kartu yang sulit muncul lebih sering, yang sudah hafal muncul lebih jarang."
        actions={
          <>
            <Button variant="secondary" onClick={() => setDeckEdit({})}>
              <Plus size={16} /> Dek baru
            </Button>
            <Button onClick={() => setStudy({ deckId: null, cram: false })} disabled={!totalDue}>
              <Brain size={16} /> Ulang semua ({totalDue})
            </Button>
          </>
        }
      />
      {decks.length === 0 ? (
        <EmptyState
          icon={<BookOpenCheck size={26} />}
          title="Belum ada dek kartu"
          description="Buat dek untuk vocabulary bahasa Inggris, rumus, istilah biologi, atau tanggal sejarah."
          action={
            <Button onClick={() => setDeckEdit({})}>
              <Plus size={16} /> Buat dek pertama
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((d) => {
            const list = cards.filter((c) => c.deckId === d.id);
            const due = list.filter(isDue).length;
            const learned = list.filter((c) => c.reps >= 2).length;
            return (
              <Card key={d.id} className="flex flex-col">
                <button type="button" className="text-left" onClick={() => setOpenDeck(d.id)}>
                  <h3 className="font-bold">{d.name}</h3>
                  {d.description && <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{d.description}</p>}
                  <div className="mt-3 flex gap-4 text-xs text-slate-500">
                    <span>
                      <b className="text-slate-800 dark:text-slate-200">{list.length}</b> kartu
                    </span>
                    <span>
                      <b className="text-indigo-600 dark:text-indigo-400">{due}</b> perlu diulang
                    </span>
                  </div>
                  <Progress className="mt-2" value={list.length ? (learned / list.length) * 100 : 0} />
                  <p className="mt-1 text-[11px] text-slate-400">{list.length ? `${Math.round((learned / list.length) * 100)}% mulai hafal` : 'Belum ada kartu'}</p>
                </button>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" variant="secondary" className="flex-1" onClick={() => setOpenDeck(d.id)}>
                    Kelola
                  </Button>
                  <Button size="sm" className="flex-1" disabled={!due} onClick={() => setStudy({ deckId: d.id, cram: false })}>
                    Belajar
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <DeckModal deck={deckEdit} onClose={() => setDeckEdit(null)} />
    </>
  );
}
