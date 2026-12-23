import { useState } from 'react';
import { ArrowRight, Cloud, Smartphone, Sparkles } from 'lucide-react';
import { useData } from '../lib/store';
import { DEFAULT_SUBJECTS, makeSubjects, SUBJECT_PRESETS } from '../lib/defaults';
import type { Grade } from '../lib/types';
import { cn } from '../lib/utils';
import { MadeBy } from './common';
import { Button, Field, Input, Select } from './ui';

export function Onboarding() {
  const onboarded = useData((s) => s.profile.onboarded);
  const patch = useData((s) => s.patch);
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [school, setSchool] = useState('');
  const [grade, setGrade] = useState<Grade>('12');
  const [targetYear, setTargetYear] = useState(2027);
  const [subjects, setSubjects] = useState<string[]>(DEFAULT_SUBJECTS);
  const [goal, setGoal] = useState(120);

  if (onboarded) return null;

  const finish = () => {
    patch((d) => ({
      profile: { ...d.profile, name: name.trim(), school: school.trim(), grade, targetYear, onboarded: true },
      settings: { ...d.settings, dailyGoal: goal },
      subjects: makeSubjects(subjects),
    }));
  };

  const toggle = (s: string) => setSubjects((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 sm:items-center sm:p-4">
      <div className="anim-pop w-full max-w-lg rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8 dark:bg-slate-900">
        <div className="mb-6 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className={cn('h-1.5 flex-1 rounded-full', i <= step ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700')} />
          ))}
        </div>

        {step === 0 && (
          <>
            <img src="/favicon.svg" alt="" className="mb-4 h-14 w-14 rounded-2xl shadow-lg" />
            <h1 className="text-2xl font-extrabold tracking-tight">Selamat datang di Jalan Kuliah 👋</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Satu tempat buat belajar, ngatur tugas, mantau skor tryout, sampai siap-siap jadi anak kuliahan. Kenalan dulu, yuk!
            </p>
            <div className="mt-6 space-y-4">
              <Field label="Nama panggilan">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="contoh: Dika" maxLength={30} onKeyDown={(e) => e.key === 'Enter' && setStep(1)} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Kelas">
                  <Select value={grade} onChange={(e) => setGrade(e.target.value as Grade)}>
                    <option value="10">Kelas 10</option>
                    <option value="11">Kelas 11</option>
                    <option value="12">Kelas 12</option>
                    <option value="alumni">Gap year / Alumni</option>
                  </Select>
                </Field>
                <Field label="Target masuk kuliah">
                  <Select value={targetYear} onChange={(e) => setTargetYear(Number(e.target.value))}>
                    {[2027, 2028, 2029, 2030].map((y) => (
                      <option key={y} value={y}>
                        Tahun {y}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Sekolah (opsional)">
                <Input value={school} onChange={(e) => setSchool(e.target.value)} placeholder="contoh: SMAN 1 Kota" maxLength={60} />
              </Field>
            </div>
            <Button size="lg" className="mt-6 w-full" onClick={() => setStep(1)}>
              Lanjut <ArrowRight size={18} />
            </Button>
          </>
        )}

        {step === 1 && (
          <>
            <h2 className="text-xl font-extrabold">Mapel yang kamu pelajari</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Dipakai untuk tugas, timer fokus, catatan, dan jadwal. Bisa diubah kapan saja.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {SUBJECT_PRESETS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggle(s)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors',
                    subjects.includes(s)
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:text-slate-300',
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
            <Field label={`Target belajar per hari: ${goal} menit`} className="mt-6">
              <input type="range" min={30} max={360} step={15} value={goal} onChange={(e) => setGoal(Number(e.target.value))} className="w-full accent-indigo-600" />
            </Field>
            <div className="mt-6 flex gap-2">
              <Button variant="secondary" size="lg" onClick={() => setStep(0)}>
                Kembali
              </Button>
              <Button size="lg" className="flex-1" onClick={() => setStep(2)} disabled={subjects.length === 0}>
                Lanjut <ArrowRight size={18} />
              </Button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="text-xl font-extrabold">Siap! Beberapa hal penting:</h2>
            <ul className="mt-4 space-y-4 text-sm">
              <li className="flex gap-3">
                <Sparkles className="mt-0.5 shrink-0 text-indigo-600" size={20} />
                <span>
                  <b>Jadwal resmi SNPMB 2027</b> sudah otomatis ada di menu Agenda, lengkap dengan hitung mundur ke UTBK.
                </span>
              </li>
              <li className="flex gap-3">
                <Cloud className="mt-0.5 shrink-0 text-indigo-600" size={20} />
                <span>
                  Data tersimpan di perangkat ini. Aktifkan <b>Sinkronisasi Cloud</b> di Pengaturan supaya data aman tersimpan di server dan bisa dibuka di HP & laptop.
                </span>
              </li>
              <li className="flex gap-3">
                <Smartphone className="mt-0.5 shrink-0 text-indigo-600" size={20} />
                <span>
                  Bisa di-<b>install</b> seperti aplikasi: buka menu browser → “Tambahkan ke layar utama” / “Install app”. Tetap jalan walau offline.
                </span>
              </li>
            </ul>
            <div className="mt-8 flex gap-2">
              <Button variant="secondary" size="lg" onClick={() => setStep(1)}>
                Kembali
              </Button>
              <Button size="lg" className="flex-1" onClick={finish}>
                Mulai sekarang 🚀
              </Button>
            </div>
          </>
        )}
        <MadeBy className="mt-5" />
      </div>
    </div>
  );
}
