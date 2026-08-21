import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { HoldToConfirm } from '../HoldToConfirm';
import { useUIStore } from '../../../store/useUIStore';

describe('HoldToConfirm UI Component', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useUIStore.setState({ reducedMotion: false });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('deve renderizar o rótulo inicial e aria-label', () => {
    render(<HoldToConfirm label="Gerar agora" onConfirm={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Gerar agora' })).toBeInTheDocument();
    expect(screen.getByText('Gerar agora')).toBeInTheDocument();
  });

  it('não deve disparar onConfirm se o usuário soltar o clique antes de 1000ms', () => {
    const onConfirmMock = vi.fn();
    render(<HoldToConfirm label="Excluir Registro" onConfirm={onConfirmMock} holdMs={1000} />);

    const button = screen.getByRole('button');
    fireEvent.mouseDown(button);

    // Avança 500ms (metade do tempo)
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Solta antes do tempo
    fireEvent.mouseUp(button);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onConfirmMock).not.toHaveBeenCalled();
  });

  it('deve disparar onConfirm após pressionar continuamente por 1000ms', async () => {
    const onConfirmMock = vi.fn();
    render(
      <HoldToConfirm
        label="Confirmar dados"
        confirmingLabel="Confirmando..."
        doneLabel="Confirmado!"
        onConfirm={onConfirmMock}
        holdMs={1000}
      />
    );

    const button = screen.getByRole('button');
    act(() => {
      fireEvent.mouseDown(button);
      vi.advanceTimersByTime(1050);
    });

    expect(onConfirmMock).toHaveBeenCalledTimes(1);
  });

  it('deve permitir confirmação via teclado segurando a barra de espaço ou enter', () => {
    const onConfirmMock = vi.fn();
    render(<HoldToConfirm label="Fechar Competência" onConfirm={onConfirmMock} holdMs={1000} />);

    const button = screen.getByRole('button');
    act(() => {
      fireEvent.keyDown(button, { key: 'Enter' });
      vi.advanceTimersByTime(1050);
    });

    expect(onConfirmMock).toHaveBeenCalledTimes(1);
  });

  it('deve exibir contador textual quando reducedMotion estiver ativado', () => {
    useUIStore.setState({ reducedMotion: true });

    render(
      <HoldToConfirm
        label="Gerar agora"
        confirmingLabel="Processando..."
        onConfirm={vi.fn()}
        holdMs={1000}
      />
    );

    const button = screen.getByRole('button');
    act(() => {
      fireEvent.mouseDown(button);
    });

    expect(screen.getByText(/Processando\.\.\. \([0-9.]+s\)/)).toBeInTheDocument();
  });
});
