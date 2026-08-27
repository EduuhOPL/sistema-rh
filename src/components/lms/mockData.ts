import { TrainingTrack } from './types';

export const INITIAL_TRAININGS: TrainingTrack[] = [
  {
    id: 'tr-101',
    title: 'Integração & Onboarding Institucional 2026',
    description: 'Trilha obrigatória para novos colaboradores: cultura, políticas internas, segurança do trabalho e LGPD.',
    category: 'Onboarding',
    workloadHours: 6,
    modules: [
      {
        id: 'mod-1',
        title: 'Módulo 1: Cultura, Visão e Valores da Empresa',
        videoUrl: 'https://www.youtube.com/embed/L_LUpnjgPso',
        pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        quiz: [
          {
            id: 'q1',
            question: 'Qual é a principal missão institucional da nossa empresa?',
            options: [
              'Entregar soluções inovadoras com segurança e excelência',
              'Apenas cumprir metas de vendas trimestrais',
              'Evitar novos projetos e manter processos antigos',
            ],
            correctOptionIndex: 0,
          },
        ],
      },
      {
        id: 'mod-2',
        title: 'Módulo 2: Segurança da Informação & Proteção de Dados (LGPD)',
        videoUrl: 'https://www.youtube.com/embed/inWWhr5tnEA',
        pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        quiz: [
          {
            id: 'q2',
            question: 'O que deve ser feito ao identificar um e-mail suspeito de phishing?',
            options: [
              'Abrir os anexos imediatamente',
              'Reportar imediatamente à equipe de Segurança da TI',
              'Encaminhar para todos os colegas de equipe',
            ],
            correctOptionIndex: 1,
          },
        ],
      },
    ],
  },
  {
    id: 'tr-102',
    title: 'Liderança Eficiente e Gestão de Pessoas',
    description: 'Capacitação avançada em comunicação empática, feedbacks construtivos e gestão de metas.',
    category: 'Liderança',
    workloadHours: 12,
    modules: [
      {
        id: 'mod-3',
        title: 'Módulo 1: Comunicação Não-Violenta e Feedbacks',
        videoUrl: 'https://www.youtube.com/embed/H14bBuluwB8',
      },
    ],
  },
];
