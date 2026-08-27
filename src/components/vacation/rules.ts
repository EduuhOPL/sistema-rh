import { VacationRequestFormData } from './types';

export interface VacationValidationResult {
  ok: boolean;
  message: string;
  endDateStr?: string;
}

/**
 * Motor de compliance CLT de férias (Art. 134 e Art. 143).
 * Valida a solicitação e, se aprovada, calcula a data de término.
 */
export function validateVacationRequest(formData: VacationRequestFormData): VacationValidationResult {
  if (!formData.startDate) {
    return { ok: false, message: 'Por favor, informe a data de início das férias.' };
  }

  const start = new Date(formData.startDate + 'T00:00:00');
  const dayOfWeek = start.getDay(); // 0 = Domingo, 1 = Segunda, ..., 4 = Quinta, 5 = Sexta, 6 = Sábado

  // ARTIGO 134, § 3º DA CLT:
  // O início das férias não pode ocorrer nos 2 dias que antecedem feriado ou repouso semanal
  // remunerado (Sábado/Domingo). Ou seja, se o DSR for Sábado/Domingo, não pode iniciar
  // Quinta-feira (4) nem Sexta-feira (5).
  if (dayOfWeek === 4 || dayOfWeek === 5) {
    return {
      ok: false,
      message:
        'Violação da CLT (Art. 134, § 3º): O início das férias não pode ocorrer na Quinta ou Sexta-feira (2 dias antes do repouso semanal). Escolha de Segunda a Quarta-feira.',
    };
  }

  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return { ok: false, message: 'O início das férias não pode ocorrer em Sábado ou Domingo.' };
  }

  // Validação de Fracionamento (Art. 134, § 1º)
  if (formData.durationDays < 5) {
    return {
      ok: false,
      message: 'Violação da CLT (Art. 134, § 1º): Nenhum período de férias pode ser inferior a 5 dias corridos.',
    };
  }

  const end = new Date(start);
  end.setDate(end.getDate() + formData.durationDays - 1);
  const endDateStr = end.toISOString().split('T')[0];

  return { ok: true, message: 'Solicitação válida.', endDateStr };
}
