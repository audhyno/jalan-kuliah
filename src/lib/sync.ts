import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppData } from './types';
import { getData, useData } from './store';
import { normalizeData } from './defaults';

/**
 * Sinkronisasi cloud (Vercel Blob) dengan enkripsi end-to-end.
 *
 * - Kode sinkronisasi (mis. "K7QM-3XPA-9RTD-HW2C") hanya ada di perangkat kamu.
 * - id file = SHA-256(kode) → server tidak tahu kodenya.
 * - Kunci AES-GCM 256-bit diturunkan dari kode lewat PBKDF2, jadi isi data tidak bisa dibaca server.
 */

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export const generateCode = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
  return chars.match(/.{4}/g)!.join('-');
};

export const normalizeCode = (code: string) => code.toUpperCase().replace(/[^0-9A-Z]/g, '');

export const formatCode = (code: string) => (normalizeCode(code).match(/.{1,4}/g) ?? []).join('-');

export const isValidCode = (code: string) => {
  const n = normalizeCode(code);
  return n.length === 16 && [...n].every((c) => ALPHABET.includes(c));
};

const enc = new TextEncoder();
const dec = new TextDecoder();

const toB64 = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromB64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

const keyCache = new Map<string, Promise<{ id: string; key: CryptoKey }>>();

export const deriveKeys = (code: string) => {
  const norm = normalizeCode(code);
  let p = keyCache.get(norm);
  if (!p) {
    p = (async () => {
      const hash = await crypto.subtle.digest('SHA-256', enc.encode(`jalan-kuliah:id:${norm}`));
      const id = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
      const base = await crypto.subtle.importKey('raw', enc.encode(norm), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: enc.encode('jalan-kuliah:key:v1'), iterations: 150_000, hash: 'SHA-256' },
        base,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt'],
      );
      return { id, key };
    })();
    keyCache.set(norm, p);
  }
  return p;
};

interface RemoteRecord {
  v: number;
  iv: string;
  ct: string;
  updatedAt: number;
  savedAt?: number;
}

async function apiFetch(input: string, init?: RequestInit) {
  let res: Response;
  try {
    res = await fetch(input, { ...init, cache: 'no-store' });
  } catch {
    throw new Error('Tidak ada koneksi internet');
  }
  return res;
}

export async function pushRemote(code: string, data: AppData) {
  const { id, key } = await deriveKeys(code);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(data)));
  const res = await apiFetch('/api/sync', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id, iv: toB64(iv), ct: toB64(ct), updatedAt: data.updatedAt }),
  });
  if (!res.ok) {
    const msg = (await res.json().catch(() => null))?.error;
    throw new Error(msg || `Gagal mengunggah (${res.status})`);
  }
}

export async function pullRemote(code: string): Promise<{ data: AppData; updatedAt: number } | null> {
  const { id, key } = await deriveKeys(code);
  const res = await apiFetch(`/api/sync?id=${id}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    const msg = (await res.json().catch(() => null))?.error;
    throw new Error(msg || `Gagal mengambil data (${res.status})`);
  }
  const rec = (await res.json()) as RemoteRecord;
  let plain: ArrayBuffer;
  try {
    plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(rec.iv) }, key, fromB64(rec.ct));
  } catch {
    throw new Error('Data cloud tidak bisa dibuka dengan kode ini');
  }
  const data = normalizeData(JSON.parse(dec.decode(plain)));
  return { data, updatedAt: rec.updatedAt };
}

export async function deleteRemote(code: string) {
  const { id } = await deriveKeys(code);
  const res = await apiFetch(`/api/sync?id=${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Gagal menghapus data cloud');
}

// ---------- State sinkronisasi ----------

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'error' | 'conflict' | 'offline';

interface SyncState {
  code: string | null;
  /** updatedAt data lokal saat terakhir berhasil sinkron */
  syncedLocalAt: number;
  /** updatedAt data di cloud yang terakhir kita ketahui */
  knownRemoteAt: number;
  lastSyncAt: number;
  status: SyncStatus;
  error?: string;
  conflict?: { data: AppData; updatedAt: number };
}

export const useSync = create<SyncState>()(
  persist(
    () => ({
      code: null as string | null,
      syncedLocalAt: 0,
      knownRemoteAt: 0,
      lastSyncAt: 0,
      status: 'off' as SyncStatus,
    }),
    {
      name: 'jalan-kuliah:sync',
      partialize: (s) => ({ code: s.code, syncedLocalAt: s.syncedLocalAt, knownRemoteAt: s.knownRemoteAt, lastSyncAt: s.lastSyncAt }),
      merge: (p, c) => {
        const ps = (p ?? {}) as Partial<SyncState>;
        return { ...c, ...ps, status: ps.code ? 'idle' : 'off' };
      },
    },
  ),
);

const markSynced = (localAt: number, remoteAt: number) =>
  useSync.setState({ syncedLocalAt: localAt, knownRemoteAt: remoteAt, lastSyncAt: Date.now(), status: 'idle', error: undefined, conflict: undefined });

let running: Promise<void> | null = null;

/** Sinkronkan sekarang: tarik dari cloud, gabungkan aturan "yang terbaru menang", lalu dorong jika perlu. */
export function syncNow(): Promise<void> {
  if (running) return running;
  running = (async () => {
    const { code } = useSync.getState();
    if (!code) return;
    if (!navigator.onLine) {
      useSync.setState({ status: 'offline' });
      return;
    }
    useSync.setState({ status: 'syncing', error: undefined });
    try {
      const st = useSync.getState();
      const local = getData();
      const dirty = local.updatedAt > st.syncedLocalAt;
      const remote = await pullRemote(code);

      if (!remote) {
        await pushRemote(code, local);
        markSynced(local.updatedAt, local.updatedAt);
        return;
      }
      const remoteChanged = remote.updatedAt !== st.knownRemoteAt;
      if (!remoteChanged) {
        if (dirty) await pushRemote(code, local);
        markSynced(local.updatedAt, dirty ? local.updatedAt : remote.updatedAt);
        return;
      }
      if (!dirty) {
        markSynced(remote.data.updatedAt, remote.updatedAt);
        useData.getState().replaceAll(remote.data);
        return;
      }
      // Dua-duanya berubah → biar pengguna yang memilih
      useSync.setState({ status: 'conflict', conflict: remote });
    } catch (e) {
      useSync.setState({ status: navigator.onLine ? 'error' : 'offline', error: (e as Error).message });
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Selesaikan konflik: pakai data cloud atau data perangkat ini */
export async function resolveConflict(choice: 'remote' | 'local') {
  const { conflict, code } = useSync.getState();
  if (!conflict || !code) return;
  if (choice === 'remote') {
    markSynced(conflict.data.updatedAt, conflict.updatedAt);
    useData.getState().replaceAll(conflict.data);
  } else {
    const local = getData();
    useSync.setState({ status: 'syncing' });
    try {
      await pushRemote(code, local);
      markSynced(local.updatedAt, local.updatedAt);
    } catch (e) {
      useSync.setState({ status: 'error', error: (e as Error).message });
    }
  }
}

/** Aktifkan sync dengan kode baru: data perangkat ini diunggah. */
export async function enableNewSync() {
  const code = generateCode();
  const local = getData();
  await pushRemote(code, local);
  useSync.setState({ code });
  markSynced(local.updatedAt, local.updatedAt);
  return code;
}

/** Sambungkan ke kode yang sudah ada: data cloud menggantikan data perangkat ini. */
export async function connectExisting(inputCode: string) {
  if (!isValidCode(inputCode)) throw new Error('Format kode tidak valid (16 karakter)');
  const code = formatCode(inputCode);
  const remote = await pullRemote(code);
  if (!remote) throw new Error('Kode tidak ditemukan di cloud');
  useSync.setState({ code });
  markSynced(remote.data.updatedAt, remote.updatedAt);
  useData.getState().replaceAll(remote.data);
}

export function disableSync() {
  useSync.setState({ code: null, syncedLocalAt: 0, knownRemoteAt: 0, lastSyncAt: 0, status: 'off', error: undefined, conflict: undefined });
}

/** Pasang sinkronisasi otomatis. Dipanggil sekali di App. */
export function startAutoSync() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = (delay: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), delay);
  };

  if (useSync.getState().code) schedule(800);

  const unsubData = useData.subscribe((s, prev) => {
    const st = useSync.getState();
    if (s.updatedAt !== prev.updatedAt && st.code && st.status !== 'conflict' && s.updatedAt > st.syncedLocalAt) {
      schedule(8000);
    }
  });

  const onVisibility = () => {
    const st = useSync.getState();
    if (!st.code) return;
    if (document.visibilityState === 'hidden') {
      if (getData().updatedAt > st.syncedLocalAt) void syncNow();
    } else if (Date.now() - st.lastSyncAt > 60_000) {
      schedule(300);
    }
  };
  const onOnline = () => useSync.getState().code && schedule(500);

  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('online', onOnline);
  return () => {
    clearTimeout(timer);
    unsubData();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('online', onOnline);
  };
}
