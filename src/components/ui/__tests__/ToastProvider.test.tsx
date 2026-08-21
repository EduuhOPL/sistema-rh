import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ToastProvider } from '../ToastProvider';
import { useUIStore } from '../../../store/useUIStore';

describe('ToastProvider Component', () => {
  beforeEach(() => {
    useUIStore.setState({ notifications: [] });
  });

  it('deve renderizar notificações ativas e limitar a no máximo 3 simultâneas', () => {
    act(() => {
      useUIStore.getState().addNotification({
        title: 'Notificação 1',
        message: 'Mensagem 1',
        type: 'info',
      });
      useUIStore.getState().addNotification({
        title: 'Notificação 2',
        message: 'Mensagem 2',
        type: 'success',
      });
      useUIStore.getState().addNotification({
        title: 'Notificação 3',
        message: 'Mensagem 3',
        type: 'warning',
      });
      useUIStore.getState().addNotification({
        title: 'Notificação 4',
        message: 'Mensagem 4',
        type: 'error',
      });
    });

    render(<ToastProvider />);

    // Devem aparecer apenas as 3 últimas (2, 3 e 4)
    expect(screen.queryByText('Notificação 1')).not.toBeInTheDocument();
    expect(screen.getByText('Notificação 2')).toBeInTheDocument();
    expect(screen.getByText('Notificação 3')).toBeInTheDocument();
    expect(screen.getByText('Notificação 4')).toBeInTheDocument();
  });

  it('deve remover a notificação ao clicar no botão fechar', () => {
    act(() => {
      useUIStore.getState().addNotification({
        title: 'Alerta Fechável',
        message: 'Esta notificação pode ser fechada manualmente.',
        type: 'info',
      });
    });

    render(<ToastProvider />);

    expect(screen.getByText('Alerta Fechável')).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: 'Fechar notificação' });
    act(() => {
      fireEvent.click(closeBtn);
    });

    expect(screen.queryByText('Alerta Fechável')).not.toBeInTheDocument();
  });
});
