import { useEffect, useRef, useState } from 'react';
import { Check, Cloud, Copy, Download, Eye, EyeOff, Loader2, Lock, Monitor, Moon, Palette, Plus, RefreshCw, Settings as SettingsIcon, Smartphone, Sun, Trash2, Upload, User } from 'lucide-react';
import { useData, getData } from '../lib/store';
import { normalizeData, SUBJECT_COLORS } from '../lib/defaults';
import type { Grade, ThemeMode } from '../lib/types';
import { connectExisting, deleteRemote, disableSync, enableNewSync, syncNow, useSync } from '../lib/sync';
import { cn, downloadFile, readFileText, toNum, today } from '../lib/utils';
import { confirmDialog, toast } from '../lib/ui';
import { Button, Card, CardTitle, Field, Input, PageHeader, Segmented, Select } from '../components/ui';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

function SyncCard() {
  const sync = useSync();
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [reveal, setReveal] = useState(false);
  const [mode, setMode] = useState<'choose' | 'connect'>('choose');

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try {
      await fn();
      if (ok) toast(ok);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(sync.code ?? '');
      toast('Kode disalin');
    } catch {
      setReveal(true);
      toast('Salin manual kode di bawah', 'info');
    }
  };

  return (
    <Card>
      <CardTitle icon={<Cloud size={18} />} title="Sinkronisasi Cloud" subtitle="Data disimpan aman di server Vercel dan bisa dibuka di banyak perangkat" />
      <div className="mb-4 flex gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
        <Lock size={16} className="mt-0.5 shrink-0 text-emerald-600" />
        <span>
          Data dienkripsi di perangkatmu (AES-256) sebelum dikirim. Server hanya menyimpan data acak yang tidak bisa dibaca tanpa <b>kode sinkronisasi</b>. Tanpa login, tanpa email. <b>Simpan kodenya baik-baik</b>: kode hilang = data cloud tidak bisa dibuka.
        </span>
      </div>

      {sync.code ? (
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Kode sinkronisasi kamu</div>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 px-3 py-2.5 text-center font-mono text-base font-bold tracking-widest text-indigo-800 dark:border-indigo-500/40 dark:bg-indigo-500/10 dark:text-indigo-200">
                {reveal ? sync.code : sync.code.replace(/[A-Z0-9]/g, '•').replace(/^(.{4})/, sync.code.slice(0, 4))}
              </code>
              <Button variant="secondary" className="!px-3" onClick={() => setReveal(!reveal)} aria-label={reveal ? 'Sembunyikan kode' : 'Tampilkan kode'}>
                {reveal ? <EyeOff size={16} /> : <Eye size={16} />}
              </Button>
              <Button variant="secondary" className="!px-3" onClick={copy} aria-label="Salin kode">
                <Copy size={16} />
              </Button>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">Masukkan kode ini di perangkat lain (Pengaturan → Sinkronisasi Cloud → Sambungkan dengan kode).</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/60">
            <span>
              Status:{' '}
              <b className={cn(sync.status === 'error' ? 'text-rose-600' : sync.status === 'idle' ? 'text-emerald-600 dark:text-emerald-400' : '')}>
                {{ idle: 'Tersinkron', syncing: 'Menyinkronkan…', error: 'Gagal', conflict: 'Perlu dipilih', offline: 'Offline', off: 'Mati' }[sync.status]}
              </b>
              {sync.lastSyncAt > 0 && <span className="text-slate-500"> · terakhir {new Date(sync.lastSyncAt).toLocaleString('id-ID')}</span>}
              {sync.error && <span className="block text-xs text-rose-600">{sync.error}</span>}
            </span>
            <Button size="sm" onClick={() => void syncNow()} disabled={sync.status === 'syncing'}>
              <RefreshCw size={14} className={cn(sync.status === 'syncing' && 'animate-spin')} /> Sinkronkan
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                if (await confirmDialog({ title: 'Putuskan sinkronisasi di perangkat ini?', message: 'Data di perangkat ini dan di cloud tetap ada. Kamu bisa menyambung lagi dengan kode yang sama.', confirmLabel: 'Putuskan' })) {
                  disableSync();
                  toast('Sinkronisasi dimatikan di perangkat ini', 'info');
                }
              }}
            >
              Putuskan perangkat ini
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="!text-rose-600"
              onClick={async () => {
                if (await confirmDialog({ title: 'Hapus data dari cloud?', message: 'Data di server akan dihapus permanen. Data di perangkat ini tetap ada. Perangkat lain yang memakai kode ini tidak bisa sinkron lagi.', danger: true, confirmLabel: 'Hapus dari cloud' })) {
                  await run(async () => {
                    await deleteRemote(sync.code!);
                    disableSync();
                  }, 'Data cloud dihapus');
                }
              }}
            >
              <Trash2 size={14} /> Hapus data cloud
            </Button>
          </div>
        </div>
      ) : mode === 'choose' ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => run(enableNewSync, 'Sinkronisasi aktif! Simpan kodenya ya 🔐')}
            className="rounded-2xl border-2 border-indigo-200 bg-indigo-50 p-4 text-left transition hover:border-indigo-400 disabled:opacity-60 dark:border-indigo-500/30 dark:bg-indigo-500/10"
          >
            <div className="flex items-center gap-2 font-bold text-indigo-700 dark:text-indigo-300">
              {busy ? <Loader2 size={18} className="animate-spin" /> : <Cloud size={18} />} Aktifkan sinkronisasi
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Pertama kali? Buat kode baru dan unggah data perangkat ini ke cloud.</p>
          </button>
          <button type="button" onClick={() => setMode('connect')} className="rounded-2xl border-2 border-slate-200 p-4 text-left transition hover:border-slate-300 dark:border-slate-700">
            <div className="flex items-center gap-2 font-bold">
              <Smartphone size={18} /> Sambungkan dengan kode
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Sudah aktif di perangkat lain? Masukkan kodenya untuk mengambil datamu.</p>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <Field label="Kode sinkronisasi" hint="16 karakter, contoh: K7QM-3XPA-9RTD-HW2C. Data di perangkat ini akan diganti dengan data dari cloud.">
            <Input value={input} onChange={(e) => setInput(e.target.value.toUpperCase())} placeholder="XXXX-XXXX-XXXX-XXXX" className="font-mono tracking-widest" autoComplete="off" />
          </Field>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setMode('choose')}>
              Batal
            </Button>
            <Button
              disabled={busy}
              onClick={async () => {
                if (getData().updatedAt > 0 && !(await confirmDialog({ title: 'Ganti data di perangkat ini?', message: 'Semua data di perangkat ini akan diganti dengan data dari cloud. Unduh backup dulu jika perlu.', confirmLabel: 'Ya, ambil dari cloud' }))) return;
                await run(() => connectExisting(input), 'Tersambung! Data berhasil diambil dari cloud ☁️');
              }}
            >
              {busy && <Loader2 size={16} className="animate-spin" />} Sambungkan
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function Settings() {
  const d = useData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [newSubject, setNewSubject] = useState('');
  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const standalone = typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches;

  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);

  const setProfile = (p: Partial<typeof d.profile>) => d.patch((x) => ({ profile: { ...x.profile, ...p } }));
  const setSettings = (p: Partial<typeof d.settings>) => d.patch((x) => ({ settings: { ...x.settings, ...p } }));

  const exportData = () => {
    downloadFile(`jalan-kuliah-backup-${today()}.json`, JSON.stringify(getData(), null, 2));
    toast('Backup diunduh');
  };

  const importData = async (file: File) => {
    try {
      const raw = JSON.parse(await readFileText(file));
      if (!raw || typeof raw !== 'object' || !('profile' in raw)) throw new Error('File bukan backup Jalan Kuliah');
      if (!(await confirmDialog({ title: 'Pulihkan dari backup?', message: 'Semua data sekarang akan diganti dengan isi file backup.', confirmLabel: 'Pulihkan', danger: true }))) return;
      d.replaceAll(normalizeData(raw), false);
      toast('Data berhasil dipulihkan');
    } catch (e) {
      toast((e as Error).message || 'File tidak valid', 'error');
    }
  };

  return (
    <>
      <PageHeader title="Pengaturan" icon={<SettingsIcon size={22} />} description="Profil, tampilan, mapel, sinkronisasi cloud, dan backup data." />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <Card>
            <CardTitle icon={<User size={18} />} title="Profil" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nama panggilan" className="col-span-2 sm:col-span-1">
                <Input value={d.profile.name} onChange={(e) => setProfile({ name: e.target.value })} maxLength={30} />
              </Field>
              <Field label="Sekolah" className="col-span-2 sm:col-span-1">
                <Input value={d.profile.school} onChange={(e) => setProfile({ school: e.target.value })} maxLength={60} />
              </Field>
              <Field label="Kelas">
                <Select value={d.profile.grade} onChange={(e) => setProfile({ grade: e.target.value as Grade })}>
                  <option value="10">Kelas 10</option>
                  <option value="11">Kelas 11</option>
                  <option value="12">Kelas 12</option>
                  <option value="alumni">Gap year / Alumni</option>
                </Select>
              </Field>
              <Field label="Target masuk kuliah">
                <Select value={d.profile.targetYear} onChange={(e) => setProfile({ targetYear: Number(e.target.value) })}>
                  {[2027, 2028, 2029, 2030].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Target fokus harian (menit)" className="col-span-2">
                <Input type="number" min={10} max={720} value={d.settings.dailyGoal} onChange={(e) => setSettings({ dailyGoal: Math.max(10, toNum(e.target.value) ?? 10) })} />
              </Field>
            </div>
          </Card>

          <Card>
            <CardTitle icon={<Palette size={18} />} title="Tampilan" />
            <Segmented<ThemeMode>
              value={d.settings.theme}
              onChange={(v) => setSettings({ theme: v })}
              options={[
                { value: 'system', label: <span className="flex items-center gap-1.5"><Monitor size={14} /> Otomatis</span> },
                { value: 'light', label: <span className="flex items-center gap-1.5"><Sun size={14} /> Terang</span> },
                { value: 'dark', label: <span className="flex items-center gap-1.5"><Moon size={14} /> Gelap</span> },
              ]}
            />
            {!standalone && (
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
                <div className="font-semibold">Install sebagai aplikasi</div>
                <p className="mt-0.5 text-xs text-slate-500">Buka lebih cepat dari layar utama HP/laptop dan tetap bisa dipakai offline.</p>
                {installEvt ? (
                  <Button
                    size="sm"
                    className="mt-2"
                    onClick={async () => {
                      await installEvt.prompt();
                      setInstallEvt(null);
                    }}
                  >
                    <Download size={14} /> Install sekarang
                  </Button>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">iPhone: tombol Bagikan → “Tambah ke Layar Utama”. Android/Chrome: menu ⋮ → “Instal aplikasi”.</p>
                )}
              </div>
            )}
          </Card>

          <Card>
            <CardTitle title="Mata pelajaran" subtitle="Dipakai di tugas, timer, jadwal, dan catatan" />
            <ul className="space-y-2">
              {d.subjects.map((s) => (
                <li key={s.id} className="flex items-center gap-2">
                  <div className="relative">
                    <select
                      aria-label={`Warna ${s.name}`}
                      value={s.color}
                      onChange={(e) => d.update('subjects', s.id, { color: e.target.value })}
                      className="absolute inset-0 cursor-pointer opacity-0"
                    >
                      {SUBJECT_COLORS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <span className="block h-8 w-8 rounded-lg" style={{ backgroundColor: s.color }} />
                  </div>
                  <Input value={s.name} onChange={(e) => d.update('subjects', s.id, { name: e.target.value })} className="!h-9" />
                  <button
                    type="button"
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                    aria-label={`Hapus ${s.name}`}
                    onClick={async () => {
                      if (await confirmDialog({ title: `Hapus mapel "${s.name}"?`, message: 'Tugas/sesi yang memakai mapel ini tetap ada, hanya label mapelnya hilang.', danger: true, confirmLabel: 'Hapus' })) d.remove('subjects', s.id);
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex gap-2">
              <Input
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Tambah mapel…"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newSubject.trim()) {
                    d.add('subjects', { name: newSubject.trim(), color: SUBJECT_COLORS[d.subjects.length % SUBJECT_COLORS.length] });
                    setNewSubject('');
                  }
                }}
              />
              <Button
                variant="secondary"
                onClick={() => {
                  if (!newSubject.trim()) return;
                  d.add('subjects', { name: newSubject.trim(), color: SUBJECT_COLORS[d.subjects.length % SUBJECT_COLORS.length] });
                  setNewSubject('');
                }}
              >
                <Plus size={16} />
              </Button>
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <SyncCard />

          <Card>
            <CardTitle icon={<Download size={18} />} title="Backup & pemulihan" subtitle="Simpan salinan data ke file, atau pulihkan dari file" />
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={exportData}>
                <Download size={16} /> Unduh backup (.json)
              </Button>
              <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                <Upload size={16} /> Pulihkan dari file
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void importData(f);
                  e.target.value = '';
                }}
              />
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="text-sm font-semibold text-rose-600">Zona berbahaya</div>
              <p className="mt-0.5 text-xs text-slate-500">Hapus semua data di perangkat ini dan mulai dari awal.</p>
              <Button
                variant="danger"
                size="sm"
                className="mt-2"
                onClick={async () => {
                  if (await confirmDialog({ title: 'Hapus SEMUA data?', message: 'Tugas, sesi fokus, tryout, catatan, flashcard, keuangan — semuanya akan dihapus dari perangkat ini. Tidak bisa dibatalkan.', danger: true, confirmLabel: 'Hapus semua' })) {
                    d.resetAll();
                    toast('Semua data dihapus', 'info');
                  }
                }}
              >
                <Trash2 size={14} /> Reset semua data
              </Button>
            </div>
          </Card>

          <Card>
            <CardTitle title="Tentang Jalan Kuliah" />
            <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
              <li className="flex gap-2">
                <Check size={16} className="mt-0.5 shrink-0 text-emerald-600" /> Gratis, tanpa iklan, tanpa akun.
              </li>
              <li className="flex gap-2">
                <Check size={16} className="mt-0.5 shrink-0 text-emerald-600" /> Data utama tersimpan di perangkatmu dan bisa dipakai offline.
              </li>
              <li className="flex gap-2">
                <Check size={16} className="mt-0.5 shrink-0 text-emerald-600" /> Jadwal SNPMB 2027 dari snpmb.id. Selalu cek ulang info resmi.
              </li>
            </ul>
            <p className="mt-3 text-xs text-slate-400">Versi 1.0 · Pintasan: Ctrl/⌘ + K untuk cari cepat</p>
          </Card>
        </div>
      </div>
    </>
  );
}
