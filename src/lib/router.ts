import { useSyncExternalStore } from 'react';

const getHash = () => window.location.hash.replace(/^#\/?/, '').split('?')[0] || 'beranda';

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};

export const useRoute = () => useSyncExternalStore(subscribe, getHash, () => 'beranda');

export const navigate = (path: string) => {
  window.location.hash = `/${path}`;
};

export const getQuery = () => new URLSearchParams(window.location.hash.split('?')[1] ?? '');
