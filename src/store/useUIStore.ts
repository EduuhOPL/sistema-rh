import { create } from 'zustand';

export type AppTheme = 'light' | 'high-contrast';
export type FontSizeScale = 'normal' | 'large' | 'extra-large';

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  title?: string;
  duration?: number;
}

export interface UserDashboardWidgetConfig {
  id: string;
  label: string;
  enabled: boolean;
}

const DEFAULT_WIDGETS: UserDashboardWidgetConfig[] = [
  { id: 'quick_clock', label: 'Bater Ponto & Registro Rápido', enabled: true },
  { id: 'kpi_metrics', label: 'Métricas de Produtividade & Horas', enabled: true },
  { id: 'mood_tracker', label: 'Termômetro de Humor & Clima', enabled: true },
  { id: 'pending_approvals', label: 'Central de Aprovações Pendentes', enabled: true },
  { id: 'ai_insights', label: 'Insights Preditivos de People Analytics (IA)', enabled: true },
  { id: 'birthdays_announcements', label: 'Aniversariantes & Comunicados', enabled: true },
  { id: 'quick_shortcuts', label: 'Atalhos Rápidos de Produtividade', enabled: true },
];

interface UIState {
  theme: AppTheme;
  fontSizeScale: FontSizeScale;
  reducedMotion: boolean;
  isCommandPaletteOpen: boolean;
  isTourOpen: boolean;
  isAccessibilityBarOpen: boolean;
  isHelpCenterOpen: boolean;
  activeModalId: string | null;
  notifications: ToastNotification[];
  dashboardWidgets: UserDashboardWidgetConfig[];
  
  // Ações
  setTheme: (theme: AppTheme) => void;
  setFontSizeScale: (scale: FontSizeScale) => void;
  setReducedMotion: (reduced: boolean) => void;
  toggleCommandPalette: (open?: boolean) => void;
  toggleTour: (open?: boolean) => void;
  toggleAccessibilityBar: (open?: boolean) => void;
  toggleHelpCenter: (open?: boolean) => void;
  openModal: (modalId: string) => void;
  closeModal: () => void;
  addNotification: (notification: Omit<ToastNotification, 'id'>) => void;
  removeNotification: (id: string) => void;
  setDashboardWidgets: (widgets: UserDashboardWidgetConfig[]) => void;
  toggleWidget: (widgetId: string) => void;
}

const applyThemeToDOM = (theme: AppTheme) => {
  const root = document.documentElement;
  root.classList.remove('dark', 'high-contrast');
  if (theme === 'high-contrast') {
    root.classList.add('high-contrast');
  }
};

const applyFontSizeToDOM = (scale: FontSizeScale) => {
  const root = document.documentElement;
  root.classList.remove('text-scale-large', 'text-scale-xlarge');
  if (scale === 'large') {
    root.classList.add('text-scale-large');
  } else if (scale === 'extra-large') {
    root.classList.add('text-scale-xlarge');
  }
};

// Inicialização segura com localStorage (tratando 'dark' legado como 'light')
const rawStoredTheme = typeof window !== 'undefined' ? localStorage.getItem('rh_theme') : null;
const initialTheme: AppTheme = rawStoredTheme === 'high-contrast' ? 'high-contrast' : 'light';
const initialFontSize = (typeof window !== 'undefined' ? (localStorage.getItem('rh_font_size') as FontSizeScale) : null) || 'normal';
const initialReducedMotion = typeof window !== 'undefined' ? localStorage.getItem('rh_reduced_motion') === 'true' : false;
const savedWidgets = typeof window !== 'undefined' ? localStorage.getItem('rh_dashboard_widgets') : null;
const initialWidgets = savedWidgets ? JSON.parse(savedWidgets) : DEFAULT_WIDGETS;

if (typeof window !== 'undefined') {
  applyThemeToDOM(initialTheme);
  applyFontSizeToDOM(initialFontSize);
}

export const useUIStore = create<UIState>((set) => ({
  theme: initialTheme,
  fontSizeScale: initialFontSize,
  reducedMotion: initialReducedMotion,
  isCommandPaletteOpen: false,
  isTourOpen: false,
  isAccessibilityBarOpen: false,
  isHelpCenterOpen: false,
  activeModalId: null,
  notifications: [],
  dashboardWidgets: initialWidgets,

  setTheme: (theme) => {
    localStorage.setItem('rh_theme', theme);
    applyThemeToDOM(theme);
    set({ theme });
  },

  setFontSizeScale: (fontSizeScale) => {
    localStorage.setItem('rh_font_size', fontSizeScale);
    applyFontSizeToDOM(fontSizeScale);
    set({ fontSizeScale });
  },

  setReducedMotion: (reducedMotion) => {
    localStorage.setItem('rh_reduced_motion', String(reducedMotion));
    set({ reducedMotion });
  },

  toggleCommandPalette: (open) =>
    set((state) => ({
      isCommandPaletteOpen: open !== undefined ? open : !state.isCommandPaletteOpen,
    })),

  toggleTour: (open) =>
    set((state) => ({
      isTourOpen: open !== undefined ? open : !state.isTourOpen,
    })),

  toggleAccessibilityBar: (open) =>
    set((state) => ({
      isAccessibilityBarOpen: open !== undefined ? open : !state.isAccessibilityBarOpen,
    })),

  toggleHelpCenter: (open) =>
    set((state) => ({
      isHelpCenterOpen: open !== undefined ? open : !state.isHelpCenterOpen,
    })),

  openModal: (modalId) => set({ activeModalId: modalId }),
  
  closeModal: () => set({ activeModalId: null }),

  addNotification: (notification) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    const newToast: ToastNotification = { id, ...notification };
    
    set((state) => ({
      notifications: [...state.notifications, newToast],
    }));

    const duration = notification.duration || 4500;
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

  setDashboardWidgets: (widgets) => {
    localStorage.setItem('rh_dashboard_widgets', JSON.stringify(widgets));
    set({ dashboardWidgets: widgets });
  },

  toggleWidget: (widgetId) =>
    set((state) => {
      const updated = state.dashboardWidgets.map((w) =>
        w.id === widgetId ? { ...w, enabled: !w.enabled } : w
      );
      localStorage.setItem('rh_dashboard_widgets', JSON.stringify(updated));
      return { dashboardWidgets: updated };
    }),
}));
