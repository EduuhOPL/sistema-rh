import { OrgProfile } from './types';

// Mock de fallback para carregamento do Organograma
export const MOCK_PROFILES: OrgProfile[] = [
  {
    id: 'a1111111-1111-1111-1111-111111111111',
    fullName: 'Mariana Oliveira',
    cargo: 'Diretora de Recursos Humanos (CEO/Executive)',
    departamento: 'Diretoria Executiva',
    email: 'admin@rh.com',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
    gestorId: null,
  },
  {
    id: 'b2222222-2222-2222-2222-222222222222',
    fullName: 'Carlos Eduardo Silva',
    cargo: 'Gerente de Engenharia & TI',
    departamento: 'Tecnologia da Informação',
    email: 'gestor@rh.com',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
    gestorId: 'a1111111-1111-1111-1111-111111111111',
  },
  {
    id: 'c3333333-3333-3333-3333-333333333333',
    fullName: 'Eduardo Souza',
    cargo: 'Engenheiro de Software Sênior',
    departamento: 'Tecnologia da Informação',
    email: 'colaborador1@rh.com',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    gestorId: 'b2222222-2222-2222-2222-222222222222',
  },
  {
    id: 'c4444444-4444-4444-4444-444444444444',
    fullName: 'Beatriz Lima',
    cargo: 'UX/UI Designer Lead',
    departamento: 'Produto & Design',
    email: 'colaborador2@rh.com',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250',
    gestorId: 'b2222222-2222-2222-2222-222222222222',
  },
  {
    id: 'c5555555-5555-5555-5555-555555555555',
    fullName: 'Lucas Mendes',
    cargo: 'Analista Financeiro Pleno',
    departamento: 'Financeiro',
    email: 'colaborador3@rh.com',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
    gestorId: 'a1111111-1111-1111-1111-111111111111',
  },
];
