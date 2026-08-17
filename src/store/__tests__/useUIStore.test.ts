import { describe, it, expect, beforeEach } from 'vitest';
import { useUIStore } from '../useUIStore';

describe('Zustand UI Store (useUIStore)', () => {
  beforeEach(() => {
    useUIStore.setState({
      theme: 'light',
      isCommandPaletteOpen: false,
      activeModalId: null,
      notifications: [],
    });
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

  it('deve controlar a abertura e fechamento de modais ativos', () => {
    useUIStore.getState().openModal('facial-modal');
    expect(useUIStore.getState().activeModalId).toBe('facial-modal');

    useUIStore.getState().closeModal();
    expect(useUIStore.getState().activeModalId).toBeNull();
  });
});
