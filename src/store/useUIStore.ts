import { create } from 'zustand';

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  title?: string;
  duration?: number;
}

interface UIState {
  theme: 'light' | 'dark' | 'system';
  isCommandPaletteOpen: boolean;
  activeModalId: string | null;
  notifications: ToastNotification[];
  
  // Ações
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  toggleCommandPalette: (open?: boolean) => void;
  openModal: (modalId: string) => void;
  closeModal: () => void;
  addNotification: (notification: Omit<ToastNotification, 'id'>) => void;
  removeNotification: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  theme: 'light',
  isCommandPaletteOpen: false,
  activeModalId: null,
  notifications: [],

  setTheme: (theme) => set({ theme }),

  toggleCommandPalette: (open) =>
    set((state) => ({
      isCommandPaletteOpen: open !== undefined ? open : !state.isCommandPaletteOpen,
    })),

  openModal: (modalId) => set({ activeModalId: modalId }),
  
  closeModal: () => set({ activeModalId: null }),

  addNotification: (notification) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    const newToast: ToastNotification = { id, ...notification };
    
    set((state) => ({
      notifications: [...state.notifications, newToast],
    }));

    const duration = notification.duration || 4000;
    setTimeout(() => {
      set((state) => ({
        notifications: state.notifications.filter((t) => t.id !== id),
      }));
    }, duration);
  },

  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((t) => t.id !== id),
    })),
}));
