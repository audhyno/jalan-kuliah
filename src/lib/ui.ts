import { create } from 'zustand';
import { uid } from './utils';

export interface Toast {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
  action?: { label: string; onClick: () => void };
}

interface ConfirmRequest {
  title: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
  resolve: (ok: boolean) => void;
}

interface UIState {
  toasts: Toast[];
  confirm: ConfirmRequest | null;
  paletteOpen: boolean;
  menuOpen: boolean;
  quickAdd: null | 'task' | 'session' | 'txn' | 'tryout';
  setPalette: (v: boolean) => void;
  setMenu: (v: boolean) => void;
  setQuickAdd: (v: UIState['quickAdd']) => void;
}

export const useUI = create<UIState>((set) => ({
  toasts: [],
  confirm: null,
  paletteOpen: false,
  menuOpen: false,
  quickAdd: null,
  setPalette: (v) => set({ paletteOpen: v }),
  setMenu: (v) => set({ menuOpen: v }),
  setQuickAdd: (v) => set({ quickAdd: v }),
}));

export const toast = (message: string, tone: Toast['tone'] = 'success', action?: Toast['action']) => {
  const id = uid();
  useUI.setState((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, tone, action }] }));
  setTimeout(() => useUI.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), action ? 6000 : 3200);
};

export const dismissToast = (id: string) => useUI.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));

export const confirmDialog = (opts: Omit<ConfirmRequest, 'resolve'>) =>
  new Promise<boolean>((resolve) => {
    useUI.setState({
      confirm: {
        ...opts,
        resolve: (ok) => {
          useUI.setState({ confirm: null });
          resolve(ok);
        },
      },
    });
  });
