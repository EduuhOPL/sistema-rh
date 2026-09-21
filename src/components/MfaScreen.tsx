import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

const CODE_INPUT =
  'w-full rounded-lg border border-line bg-app-surface px-3 py-3 text-center font-mono text-2xl tracking-[0.4em] text-ink focus:outline-none focus:border-accent';

interface EnrollData {
  factorId: string;
  qrCode: string;
  secret: string;
}

/**
 * Tela obrigatoria de segundo fator (TOTP) para RH_ADMIN e dono da plataforma.
 * - ENROLL: cadastra o autenticador (QR code) e confirma com o primeiro codigo.
 * - CHALLENGE: pede o codigo de 6 digitos do autenticador ja cadastrado.
 */
export const MfaScreen: React.FC = () => {
  const { mfaState, refreshMfa, signOut, profile } = useAuth();
  const [enroll, setEnroll] = useState<EnrollData | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const enrolling = useRef(false);

  // Cadastro: descarta fatores nao confirmados de tentativas anteriores e cria um novo
  useEffect(() => {
    if (mfaState !== 'ENROLL' || enrolling.current) return;
    enrolling.current = true;
    (async () => {
      try {
        const { data: factors } = await supabase.auth.mfa.listFactors();
        for (const f of factors?.all ?? []) {
          if (f.factor_type === 'totp' && f.status === 'unverified') {
            await supabase.auth.mfa.unenroll({ factorId: f.id });
          }
        }
        const { data, error: enrollError } = await supabase.auth.mfa.enroll({
          factorType: 'totp',
          friendlyName: `Grid RH ${new Date().toISOString().slice(0, 16)}`,
        });
        if (enrollError || !data) throw enrollError ?? new Error('Falha ao gerar o QR code.');
        setEnroll({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
      } catch (err: any) {
        setError(err?.message || 'Não foi possível iniciar o cadastro do autenticador.');
        enrolling.current = false;
      }
    })();
  }, [mfaState]);

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      let factorId = enroll?.factorId;
      if (mfaState === 'CHALLENGE') {
        const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
        if (listError) throw listError;
        factorId = factors?.totp?.[0]?.id;
      }
      if (!factorId) throw new Error('Nenhum autenticador encontrado.');

      const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
      if (verifyError) throw verifyError;

      await refreshMfa();
    } catch (err: any) {
      setError(err?.message?.includes('Invalid') ? 'Código inválido ou expirado. Tente o código atual.' : err?.message || 'Falha ao validar o código.');
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-app-bg flex items-center justify-center p-4 font-sans text-ink">
      <div className="w-full max-w-md space-y-5 rounded-xl border border-line bg-app-surface p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded bg-accent-soft text-accent">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold">Verificação em duas etapas</h1>
            <p className="text-xs text-ink-muted">Obrigatória para administradores de RH ({profile?.email})</p>
          </div>
        </div>

        {mfaState === 'ENROLL' ? (
          <div className="space-y-3 text-sm">
            <p>
              1. Abra um aplicativo autenticador (Google Authenticator, Microsoft Authenticator, Authy, 1Password…) e
              escaneie o QR code.
            </p>
            {enroll ? (
              <>
                <img src={enroll.qrCode} alt="QR code do autenticador" className="mx-auto h-44 w-44 rounded border border-line bg-white p-2" />
                <p className="text-xs text-ink-muted">
                  Sem câmera? Digite esta chave no aplicativo:{' '}
                  <span className="select-all break-all font-mono text-ink">{enroll.secret}</span>
                </p>
              </>
            ) : (
              !error && <p className="text-xs text-ink-muted">Gerando QR code…</p>
            )}
            <p>2. Digite o código de 6 dígitos que o aplicativo mostrar.</p>
          </div>
        ) : (
          <p className="text-sm">Digite o código de 6 dígitos do seu aplicativo autenticador para continuar.</p>
        )}

        <form onSubmit={verify} className="space-y-3">
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="000000"
            aria-label="Código de 6 dígitos"
            className={CODE_INPUT}
          />
          {error && <p className="rounded bg-crit-soft p-2 text-xs text-crit">{error}</p>}
          <button
            type="submit"
            disabled={busy || code.length !== 6 || (mfaState === 'ENROLL' && !enroll)}
            className="w-full rounded bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {busy ? 'Verificando…' : mfaState === 'ENROLL' ? 'Ativar e entrar' : 'Confirmar e entrar'}
          </button>
        </form>

        <button type="button" onClick={() => signOut()} className="w-full text-center text-xs text-ink-muted hover:text-ink">
          Sair
        </button>
      </div>
    </div>
  );
};
