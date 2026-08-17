import React, { useState } from 'react';
import { useAuth, UserRole } from '../context/AuthContext';
import { User, UserCheck, ShieldCheck } from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (userRole: UserRole) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const { signIn, signInAsDemo, loading } = useAuth();
  
  const [email, setEmail] = useState<string>('colaborador@rh.com');
  const [password, setPassword] = useState<string>('123456');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    const result = await signIn(email, password);

    setIsSubmitting(false);

    if (result.error) {
      setErrorMessage(result.error);
    } else {
      let role: UserRole = 'COLABORADOR';
      if (email.includes('gestor')) role = 'GESTOR';
      if (email.includes('admin') || email.includes('rh')) role = 'RH_ADMIN';

      onLoginSuccess(role);
    }
  };

  const handleDemoClick = (role: UserRole) => {
    signInAsDemo(role);
    onLoginSuccess(role);
  };

  return (
    <div className="min-h-screen bg-[#e4e5e6] text-slate-800 flex items-center justify-center p-4 selection:bg-[#20a8d8] selection:text-white font-sans">
      <div className="w-full max-w-md space-y-6">
        
        {/* LOGO & CABEÇALHO DA EMPRESA */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-[#20a8d8] rounded mx-auto flex items-center justify-center shadow-sm">
            <span className="text-2xl font-extrabold text-white">C</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
            CORE<span className="text-[#20a8d8]">RH</span> Enterprise
          </h1>
          <p className="text-xs text-slate-500">
            Sistema de Gestão de RH, Frequência e Ponto Digital
          </p>
        </div>

        {/* CARD PRINCIPAL DO FORMULÁRIO DE LOGIN */}
        <div className="bg-white border border-slate-200 rounded shadow-sm p-8 space-y-6">
          
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-800">Acesse sua Conta</h2>
            <p className="text-xs text-slate-500">Insira suas credenciais institucionais para prosseguir</p>
          </div>

          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded flex items-center gap-2">
              <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                E-mail Corporativo
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@empresa.com"
                className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#20a8d8] focus:ring-1 focus:ring-[#20a8d8] transition-colors placeholder:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Senha de Acesso
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#20a8d8] focus:ring-1 focus:ring-[#20a8d8] transition-colors placeholder:text-slate-400 font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || loading}
              className="w-full py-2.5 px-4 bg-[#20a8d8] hover:bg-[#1b93be] rounded text-sm font-semibold text-white shadow-sm transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Autenticando...</span>
                </>
              ) : (
                <span>ENTRAR NO SISTEMA</span>
              )}
            </button>
          </form>

          {/* BOTÕES DE DEMONSTRAÇÃO / SELEÇÃO RÁPIDA DE PAPEL */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block text-center">
              Acesso Rápido de Teste (Troca de Perfil)
            </span>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleDemoClick('COLABORADOR')}
                className="py-2.5 px-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-center transition-all group flex flex-col items-center justify-center gap-1"
              >
                <User className="w-5 h-5 text-slate-500 group-hover:text-[#2563EB]" />
                <span className="text-[11px] font-bold text-slate-700 group-hover:text-[#2563EB] block">
                  Colaborador
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleDemoClick('GESTOR')}
                className="py-2.5 px-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-center transition-all group flex flex-col items-center justify-center gap-1"
              >
                <UserCheck className="w-5 h-5 text-slate-500 group-hover:text-amber-600" />
                <span className="text-[11px] font-bold text-slate-700 group-hover:text-amber-600 block">
                  Gestor
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleDemoClick('RH_ADMIN')}
                className="py-2.5 px-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-center transition-all group flex flex-col items-center justify-center gap-1"
              >
                <ShieldCheck className="w-5 h-5 text-slate-500 group-hover:text-emerald-600" />
                <span className="text-[11px] font-bold text-slate-700 group-hover:text-emerald-600 block">
                  Admin RH
                </span>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

