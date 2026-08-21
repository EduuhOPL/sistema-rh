import { describe, it, expect, beforeEach } from 'vitest';
import { useUIStore } from '../useUIStore';

describe('Zustand UI Store (useUIStore)', () => {
  beforeEach(() => {
    useUIStore.setState({
      theme: 'light',
      fontSizeScale: 'normal',
      isCommandPaletteOpen: false,
      isTourOpen: false,
      isAccessibilityBarOpen: false,
      activeModalId: null,
      notifications: [],
      dashboardWidgets: [
        { id: 'quick_clock', label: 'Bater Ponto & Registro Rápido', enabled: true },
        { id: 'kpi_metrics', label: 'Métricas de Produtividade & Horas', enabled: true },
      ],
    });
  });

  it('deve gerenciar o tema entre light e high-contrast e persistir no DOM', () => {
    expect(useUIStore.getState().theme).toBe('light');

    useUIStore.getState().setTheme('high-contrast');
    expect(useUIStore.getState().theme).toBe('high-contrast');
    expect(document.documentElement.classList.contains('high-contrast')).toBe(true);

    useUIStore.getState().setTheme('light');
    expect(useUIStore.getState().theme).toBe('light');
    expect(document.documentElement.classList.contains('high-contrast')).toBe(false);
  });

  it('deve ajustar o tamanho da fonte para acessibilidade WCAG', () => {
    expect(useUIStore.getState().fontSizeScale).toBe('normal');

    useUIStore.getState().setFontSizeScale('large');
    expect(useUIStore.getState().fontSizeScale).toBe('large');

    useUIStore.getState().setFontSizeScale('extra-large');
    expect(useUIStore.getState().fontSizeScale).toBe('extra-large');
  });

  it('deve alternar e persistir a visibilidade dos widgets do dashboard', () => {
    const initialWidgets = useUIStore.getState().dashboardWidgets;
    const initialQuickClock = initialWidgets.find((w) => w.id === 'quick_clock')?.enabled;
    expect(initialQuickClock).toBe(true);

    useUIStore.getState().toggleWidget('quick_clock');
    const updated = useUIStore.getState().dashboardWidgets;
    expect(updated.find((w) => w.id === 'quick_clock')?.enabled).toBe(false);
  });

  it('deve alternar o estado do Command Palette (Cmd + K)', () => {
    expect(useUIStore.getState().isCommandPaletteOpen).toBe(false);

    useUIStore.getState().toggleCommandPalette(true);
    expect(useUIStore.getState().isCommandPaletteOpen).toBe(true);

    useUIStore.getState().toggleCommandPalette(false);
    expect(useUIStore.getState().isCommandPaletteOpen).toBe(false);
  });

  it('deve adicionar e remover notificações Toast de forma reativa', () => {
    useUIStore.getState().addNotification({
      type: 'success',
      title: 'Ponto Registrado',
      message: 'Marcação efetuada com sucesso.',
    });

    const notifications = useUIStore.getState().notifications;
    expect(notifications.length).toBe(1);
    expect(notifications[0].title).toBe('Ponto Registrado');
    expect(notifications[0].type).toBe('success');

    const toastId = notifications[0].id;
    useUIStore.getState().removeNotification(toastId);
    expect(useUIStore.getState().notifications.length).toBe(0);
  });

  it('deve controlar o tour interativo de onboarding', () => {
    expect(useUIStore.getState().isTourOpen).toBe(false);
    useUIStore.getState().toggleTour(true);
    expect(useUIStore.getState().isTourOpen).toBe(true);
    useUIStore.getState().toggleTour(false);
    expect(useUIStore.getState().isTourOpen).toBe(false);
  });

  it('deve alternar a preferência de movimento reduzido (reducedMotion)', () => {
    expect(useUIStore.getState().reducedMotion).toBe(false);
    useUIStore.getState().setReducedMotion(true);
    expect(useUIStore.getState().reducedMotion).toBe(true);
    expect(localStorage.getItem('rh_reduced_motion')).toBe('true');
    useUIStore.getState().setReducedMotion(false);
    expect(useUIStore.getState().reducedMotion).toBe(false);
    expect(localStorage.getItem('rh_reduced_motion')).toBe('false');
  });
});
