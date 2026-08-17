import { z } from 'zod';
import { validateCPF, validatePIS } from './validators';

/**
 * Esquema de Validação para Solicitação de Ajuste/Abono de Ponto
 */
export const adjustmentSchema = z.object({
  date: z.string().min(1, 'A data é obrigatória'),
  type: z.enum([
    'ESQUECIMENTO_PONTO',
    'ATESTADO_MEDICO',
    'SOLICITACAO_FOLGA',
    'ERRO_SISTEMA',
    'OUTROS',
  ], { message: 'Selecione o tipo de justificativa' }),
  reason: z.string().min(10, 'A justificativa deve ter no mínimo 10 caracteres'),
  documentUrl: z.string().optional(),
});

export type AdjustmentFormData = z.infer<typeof adjustmentSchema>;

/**
 * Esquema de Validação para Autenticação (Login)
 */
export const loginSchema = z.object({
  email: z.string().email('Insira um endereço de e-mail válido'),
  password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

/**
 * Esquema de Validação de Dados de Colaborador (Onboarding / Perfil)
 */
export const profileSchema = z.object({
  fullName: z.string().min(3, 'Nome completo deve ter pelo menos 3 caracteres'),
  cpf: z.string().refine(validateCPF, { message: 'CPF inválido. Verifique os números.' }),
  pis: z.string().refine(validatePIS, { message: 'PIS/PASEP inválido.' }).optional().or(z.literal('')),
  email: z.string().email('E-mail inválido'),
  cargo: z.string().min(2, 'Informe o cargo'),
  departamento: z.string().min(2, 'Informe o departamento'),
});

export type ProfileFormData = z.infer<typeof profileSchema>;
