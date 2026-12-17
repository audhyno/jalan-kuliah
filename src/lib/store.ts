import { useMemo } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AppData, CollectionKey, ID, ItemOf } from './types';
import { createDefaultData, normalizeData } from './defaults';
import { uid } from './utils';

type NewItem<K extends CollectionKey> = Omit<ItemOf<K>, 'id'> & { id?: ID };

interface DataActions {
  add: <K extends CollectionKey>(key: K, item: NewItem<K>) => ID;
  addMany: <K extends CollectionKey>(key: K, items: NewItem<K>[]) => void;
  update: <K extends CollectionKey>(key: K, id: ID, patch: Partial<ItemOf<K>>) => void;
  remove: <K extends CollectionKey>(key: K, id: ID) => void;
  removeWhere: <K extends CollectionKey>(key: K, pred: (item: ItemOf<K>) => boolean) => void;
  patch: (fn: (d: AppData) => Partial<AppData>) => void;
  /** Ganti seluruh data (dari backup/cloud). updatedAt dipertahankan sesuai sumber. */
  replaceAll: (data: AppData, keepUpdatedAt?: boolean) => void;
  resetAll: () => void;
}

export type DataStore = AppData & DataActions;

const now = () => Date.now();

export const useData = create<DataStore>()(
  persist(
    (set) => ({
      ...createDefaultData(),

      add: (key, item) => {
        const id = item.id ?? uid();
        set((s) => ({ [key]: [...(s[key] as unknown[]), { ...item, id }], updatedAt: now() }) as Partial<DataStore>);
        return id;
      },
      addMany: (key, items) =>
        set(
          (s) =>
            ({
              [key]: [...(s[key] as unknown[]), ...items.map((it) => ({ ...it, id: it.id ?? uid() }))],
              updatedAt: now(),
            }) as Partial<DataStore>,
        ),
      update: (key, id, p) =>
        set(
          (s) =>
            ({
              [key]: (s[key] as { id: ID }[]).map((it) => (it.id === id ? { ...it, ...p } : it)),
              updatedAt: now(),
            }) as Partial<DataStore>,
        ),
      remove: (key, id) =>
        set(
          (s) =>
            ({
              [key]: (s[key] as { id: ID }[]).filter((it) => it.id !== id),
              updatedAt: now(),
            }) as Partial<DataStore>,
        ),
      removeWhere: (key, pred) =>
        set(
          (s) =>
            ({
              [key]: (s[key] as ItemOf<typeof key>[]).filter((it) => !pred(it)),
              updatedAt: now(),
            }) as Partial<DataStore>,
        ),
      patch: (fn) => set((s) => ({ ...fn(s), updatedAt: now() })),
      replaceAll: (data, keepUpdatedAt = true) => {
        const d = normalizeData(data);
        set({ ...d, updatedAt: keepUpdatedAt ? d.updatedAt : now() });
      },
      resetAll: () => set({ ...createDefaultData(), updatedAt: now() }),
    }),
    {
      name: 'jalan-kuliah:data',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => extractData(s),
      merge: (persisted, current) => ({ ...current, ...normalizeData(persisted) }),
    },
  ),
);

/** Ambil hanya bagian data (tanpa fungsi) dari store. */
export const extractData = (s: AppData): AppData => ({
  version: 1,
  updatedAt: s.updatedAt,
  profile: s.profile,
  settings: s.settings,
  subjects: s.subjects,
  tasks: s.tasks,
  sessions: s.sessions,
  schedule: s.schedule,
  decks: s.decks,
  cards: s.cards,
  notes: s.notes,
  tryouts: s.tryouts,
  targets: s.targets,
  raporSubjects: s.raporSubjects,
  events: s.events,
  checklist: s.checklist,
  habits: s.habits,
  txns: s.txns,
  goals: s.goals,
  courses: s.courses,
});

export const getData = () => extractData(useData.getState());

/** Helper untuk mengambil subject berdasarkan id */
export const useSubjectMap = () => {
  const subjects = useData((s) => s.subjects);
  return useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
};
