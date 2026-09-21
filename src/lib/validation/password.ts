export const MIN_PASSWORD_LENGTH = 10;

/** Regras da nova senha (client). O Supabase valida o minimo dele no servidor. */
export function validateNewPassword(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Use letras e números na senha.';
  if (password !== confirm) return 'A confirmação não é igual à senha.';
  return null;
}
