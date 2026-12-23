import { useEffect, useState } from 'react';
import { useData, useSubjectMap } from '../lib/store';
import { cn } from '../lib/utils';
import { Badge, Select } from './ui';

/** Pembuat aplikasi: di bawah setiap halaman dan di layar selamat datang. */
export function MadeBy({ className }: { className?: string }) {
  return (
    <p className={cn('text-center text-xs text-slate-500 dark:text-slate-400', className)}>
      Dibuat oleh{' '}
      <a href="https://audhyno.vercel.app" className="underline underline-offset-2" target="_blank" rel="noopener">
        Dude Audhyno Danarto
      </a>
    </p>
  );
}

export function SubjectSelect({ value, onChange, emptyLabel = 'Tanpa mapel', className }: { value?: string; onChange: (id?: string) => void; emptyLabel?: string; className?: string }) {
  const subjects = useData((s) => s.subjects);
  return (
    <Select value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)} className={className}>
      <option value="">{emptyLabel}</option>
      {subjects.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </Select>
  );
}

export function SubjectTag({ id }: { id?: string }) {
  const map = useSubjectMap();
  const s = id ? map.get(id) : undefined;
  if (!s) return null;
  return <Badge color={s.color}>{s.name}</Badge>;
}

/** Baca parameter query di hash (#/halaman?baru=1) sekali saat halaman dibuka, lalu bersihkan. */
export function useHashQuery() {
  const [params] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    if (window.location.hash.includes('?')) {
      history.replaceState(null, '', window.location.hash.split('?')[0]);
    }
  }, []);
  return params;
}
