/** Regras do formulario de contato da landing (espelham a Edge Function public-contact). */
export const EMPLOYEE_RANGES = ['Até 15', '16 a 50', '51 a 100', '101 a 300', 'Mais de 300'] as const;

export interface ContactValues {
  name: string;
  email: string;
  phone: string;
  company: string;
  employeesRange: string;
  message: string;
  consent: boolean;
}

export type ContactErrors = Partial<Record<keyof ContactValues, string>>;

export function validateContact(v: ContactValues): ContactErrors {
  const errors: ContactErrors = {};
  const name = v.name.trim();
  const company = v.company.trim();

  if (name.length < 2 || name.length > 120) errors.name = 'Informe seu nome.';
  if (v.email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) errors.email = 'Informe um e-mail válido.';
  if (v.phone.trim().length > 30) errors.phone = 'Telefone muito longo.';
  if (company.length < 2 || company.length > 120) errors.company = 'Informe o nome da empresa.';
  if (!(EMPLOYEE_RANGES as readonly string[]).includes(v.employeesRange)) errors.employeesRange = 'Selecione o número de colaboradores.';
  if (v.message.trim().length > 2000) errors.message = 'A mensagem passa de 2000 caracteres.';
  if (!v.consent) errors.consent = 'É preciso concordar com o contato para enviar.';
  return errors;
}
