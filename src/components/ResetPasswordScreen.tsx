import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { validateNewPassword } from '../lib/validation/password';

const FIELD =
  'w-full rounded-lg border border-line bg-app-surface px-3 py-2.5 text-sm text-ink focus:outline-none focus:border-accent';

/**
 * Definir nova senha apos abrir o link "Esqueci minha senha".
 * Quem tem MFA cadastrado precisa confirmar o codigo TOTP antes: o Supabase exige
 * sessao aal2 para trocar a senha de uma conta com segundo fator.
 */
export const ResetPasswordScreen: React.FC = () => {
  const { endRecovery, signOut, refreshMfa } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateNewPassword(password, confirm);
    if (validation) {
      setError(validation);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      if (needsCode) {
        const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
        if (listError) throw listError;
        const factorId = factors?.totp?.[0]?.id;
        if (!factorId) throw new Error('Nenhum autenticador encontrado.');
        const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
        if (verifyError) throw verifyError;
      }

      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        if (updateError.code === 'insufficient_aal' || /aal2/i.test(updateError.message)) {
          setNeedsCode(true);
          setError('Sua conta usa verificação em duas etapas. Digite o código do autenticador e confirme de novo.');
          return;
        }
        throw updateError;
      }

      // Encerra as outras sessoes abertas (se a senha vazou, quem a tinha perde o acesso)
      await supabase.auth.signOut({ scope: 'others' });
      await refreshMfa();
      endRecovery();
    } catch (err: any) {
      setError(err?.message || 'Não foi possível definir a nova senha.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-app-bg flex items-center justify-center p-4 font-sans text-ink">
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-xl border border-line bg-app-surface p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded bg-accent-soft text-accent">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold">Definir nova senha</h1>
            <p className="text-xs text-ink-muted">Escolha uma senha nova para acessar o Grid RH.</p>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold" htmlFor="new-password">Nova senha</label>
          <input id="new-password" type="password" autoComplete="new-password" autoFocus className={FIELD} value={password} onChange={(e) => setPassword(e.target.value)} />
          <p className="text-[11px] text-ink-muted">Mínimo de 10 caracteres, com letras e números.</p>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-bold" htmlFor="confirm-password">Confirmar nova senha</label>
          <input id="confirm-password" type="password" autoComplete="new-password" className={FIELD} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>

        {needsCode && (
          <div className="space-y-1">
            <label className="text-xs font-bold" htmlFor="totp-code">Código do autenticador</label>
            <input
              id="totp-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className={`${FIELD} text-center font-mono tracking-[0.4em]`}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
            />
          </div>
        )}

        {error && <p className="rounded bg-crit-soft p-2 text-xs text-crit">{error}</p>}

        <button
          type="submit"
          disabled={busy || !password || !confirm || (needsCode && code.length !== 6)}
          className="w-full rounded bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-50"
        >
          {busy ? 'Salvando…' : 'Salvar nova senha'}
        </button>
        <button type="button" onClick={() => signOut()} className="w-full text-center text-xs text-ink-muted hover:text-ink">
          Cancelar e sair
        </button>
      </form>
    </div>
  );
};
