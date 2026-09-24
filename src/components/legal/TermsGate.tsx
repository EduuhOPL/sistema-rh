import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { LEGAL_VERSION } from '../landing/legalContent';

/**
 * Aceite eletronico versionado dos Termos de Uso e da Politica de Privacidade (clickwrap).
 * Bloqueia o uso ate o usuario aceitar a versao vigente; o servidor grava usuario, versao, data e hash do IP.
 * O dono da plataforma (o proprio fornecedor) nao passa por aqui.
 */
export const TermsGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [agree, setAgree] = useState(false);
  const exempt = Boolean(profile?.isPlatformOwner);

  const check = useQuery<boolean>({
    queryKey: ['terms-accepted', LEGAL_VERSION, profile?.id],
    enabled: !exempt && Boolean(profile?.id),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_terms_accepted', { p_version: LEGAL_VERSION });
      if (error) throw error;
      return Boolean(data);
    },
  });

  const accept = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('accept_terms', { p_version: LEGAL_VERSION });
      if (error) throw error;
    },
    onSuccess: () => queryClient.setQueryData(['terms-accepted', LEGAL_VERSION, profile?.id], true),
  });

  if (exempt || check.data === true) return <>{children}</>;
  if (check.isLoading) return <div className="min-h-screen bg-nav-bg" />;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-nav-bg p-6 font-sans text-slate-200">
      <div className="w-full max-w-lg space-y-5 rounded-2xl border border-nav-line p-8">
        <h1 className="text-xl font-semibold text-white">Termos de Uso e Política de Privacidade</h1>
        <p className="text-sm leading-relaxed text-nav-text">
          Para continuar, leia e aceite os documentos abaixo. O aceite fica registrado (usuário, versão e data) como prova do
          contrato e do tratamento dos seus dados pessoais.
        </p>
        <ul className="space-y-2 text-sm">
          <li><a className="text-blue-400 underline" href="/termos-de-uso" target="_blank" rel="noreferrer">Termos de Uso</a></li>
          <li><a className="text-blue-400 underline" href="/politica-de-privacidade" target="_blank" rel="noreferrer">Política de Privacidade</a></li>
        </ul>
        <label className="flex cursor-pointer items-start gap-3 text-sm text-nav-text">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-4 w-4 accent-blue-500" />
          <span>Li e concordo com os Termos de Uso e com a Política de Privacidade.</span>
        </label>
        {(check.error || accept.error) && (
          <p role="alert" className="text-sm text-rose-300">
            Não foi possível registrar agora. {check.error ? 'Recarregue a página e tente de novo.' : (accept.error as Error).message}
          </p>
        )}
        <button
          disabled={!agree || accept.isPending}
          onClick={() => accept.mutate()}
          className="w-full rounded-[6px] bg-white px-4 py-2.5 text-sm font-semibold text-nav-bg disabled:opacity-50"
        >
          {accept.isPending ? 'Registrando…' : 'Aceitar e continuar'}
        </button>
      </div>
    </div>
  );
};
