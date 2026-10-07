import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { GettingStartedCard } from '../GettingStartedCard';

const Where = () => <p data-testid="where">{useLocation().pathname}</p>;

describe('GettingStartedCard', () => {
  it('mostra os 3 passos e leva ao cadastro da equipe', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="*" element={<><GettingStartedCard /><Where /></>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar a equipe' }));
    expect(screen.getByTestId('where').textContent).toBe('/colaboradores');
  });
});
