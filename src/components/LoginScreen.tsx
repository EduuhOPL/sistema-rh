import React, { useState } from 'react';
import { useAuth, UserRole } from '../context/AuthContext';
import { RateLimiter } from '../lib/security/rateLimiter';
import {
  ShieldCheck,
  FileCheck2,
  Lock,
  Eye,
  EyeOff,
  Building2,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  UserCheck,
  User
} from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (userRole: UserRole) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const { signIn, signInAsDemo, loading } = useAuth();

  const [email, setEmail] = useState<string>('colaborador@rh.com');
  const [password, setPassword] = useState<string>('123456');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Modais de suporte ao usuário
  const [isForgotModalOpen, setIsForgotModalOpen] = useState<boolean>(false);
  const [isCpfActivationOpen, setIsCpfActivationOpen] = useState<boolean>(false);
  const [cpfInput, setCpfInput] = useState<string>('');
  const [activationFeedback, setActivationFeedback] = useState<string | null>(null);
  const [forgotEmail, setForgotEmail] = useState<string>('');
  const [forgotFeedback, setForgotFeedback] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Rate Limiting Anti-Brute-Force (checagem server-side via RPC, com fallback local se offline)
    const rateCheck = await RateLimiter.checkAndConsumeAsync(email.toLowerCase().trim(), 'LOGIN');
    if (!rateCheck.allowed) {
      const waitSeconds = rateCheck.retryAfterSeconds ?? 60;
      setErrorMessage(`Muitas tentativas de login. Por segurança, tente novamente em ${waitSeconds} segundos.`);
      return;
    }

    setIsSubmitting(true);

    const result = await signIn(email, password);
    setIsSubmitting(false);

    if (result.error) {
      setErrorMessage(result.error);
    } else {
      RateLimiter.reset(email.toLowerCase().trim(), 'LOGIN');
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

  const handleSsoClick = () => {
    // Simula login SSO Corporativo / Google Workspace / Azure AD
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      handleDemoClick('RH_ADMIN');
    }, 600);
  };

  const handleCpfActivationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cpfInput.replace(/\D/g, '').length === 11) {
      setActivationFeedback('Cadastro localizado com sucesso! Enviamos um link de primeiro acesso para o seu e-mail institucional.');
    } else {
      setActivationFeedback('Por favor, informe um CPF válido com 11 dígitos.');
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotEmail.includes('@')) {
      setForgotFeedback(`Instruções de redefinição de senha foram enviadas para ${forgotEmail}.`);
    } else {
      setForgotFeedback('Informe um e-mail corporativo válido.');
    }
  };

  return (
    <div className="min-h-screen w-full bg-nav-bg text-ink flex flex-col lg:flex-row font-sans selection:bg-accent selection:text-white">
      
      {/* ========================================================================= */}
      {/* PAINEL ESQUERDO: BRANDING, HEADLINE & DESTAQUES DE SEGURANÇA */}
      {/* ========================================================================= */}
      <div className="lg:w-[48%] xl:w-[46%] bg-nav-bg text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden shrink-0 border-b lg:border-b-0 lg:border-r border-nav-line">
        
        {/* Linhas geométricas sutis de fundo */}
        <svg
          className="absolute -right-24 -bottom-24 w-96 h-96 opacity-10 pointer-events-none text-accent"
          viewBox="0 0 400 400"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <circle cx="200" cy="200" r="160" />
          <circle cx="200" cy="200" r="110" />
          <path d="M50 200 H350 M200 50 V350" />
          <rect x="120" y="120" width="160" height="160" rx="24" />
        </svg>

        {/* 1. Header do Painel: Logo & Assinatura da Marca */}
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-nav-active border border-nav-line flex items-center justify-center font-bold text-white text-sm tracking-wider font-mono shadow-sm">
              GR
            </div>
            <div>
              <span className="text-lg font-bold text-white tracking-tight">Grid RH</span>
            </div>
          </div>
          <p className="text-[10.5px] font-semibold text-nav-text tracking-wide uppercase pl-12">
            Gestão Integrativa de Pessoas
          </p>
        </div>

        {/* 2. Headline Principal e Argumentos de Autoridade */}
        <div className="relative z-10 my-10 lg:my-0 space-y-10 max-w-lg">
          
          <h1 className="text-3xl sm:text-4xl xl:text-[40px] font-extrabold text-white leading-[1.15] tracking-tight">
            Sua jornada de trabalho, auditável do ponto ao holerite.
          </h1>

          <div className="space-y-6 pt-2">
            {/* Destaque 1: REP-P */}
            <div className="flex items-start gap-3.5">
              <div className="p-1 text-nav-text flex-shrink-0 mt-0.5">
                <ShieldCheck className="w-5 h-5 text-nav-text" />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-white">REP-P homologado</h2>
                <p className="text-xs text-nav-text leading-relaxed">
                  Portaria MTP 671/2021, com PIN individual, dispositivo confiável e cerca geográfica.
                </p>
              </div>
            </div>

            {/* Destaque 2: AEJ */}
            <div className="flex items-start gap-3.5">
              <div className="p-1 text-nav-text flex-shrink-0 mt-0.5">
                <FileCheck2 className="w-5 h-5 text-nav-text" />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-white">AEJ em corrente SHA-256</h2>
                <p className="text-xs text-nav-text leading-relaxed">
                  Cada marcação assinada e encadeada à anterior — o arquivo fiscal sai sem retrabalho.
                </p>
              </div>
            </div>

            {/* Destaque 3: Auditoria LGPD */}
            <div className="flex items-start gap-3.5">
              <div className="p-1 text-nav-text flex-shrink-0 mt-0.5">
                <Lock className="w-5 h-5 text-nav-text" />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-white">Trilha de auditoria LGPD</h2>
                <p className="text-xs text-nav-text leading-relaxed">
                  Todo acesso a dado pessoal registrado, com ator, IP e dispositivo.
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* 3. Rodapé do Painel Esquerdo */}
        <div className="relative z-10 pt-6 text-[11px] font-mono text-nav-text/70">
          Grid RH v2.4.0 &bull; 2026 &bull; Todos os direitos reservados
        </div>

      </div>

      {/* ========================================================================= */}
      {/* PAINEL DIREITO: FORMULÁRIO DE LOGIN LIMPO & CORPORATIVO */}
      {/* ========================================================================= */}
      <div className="flex-1 bg-app-surface flex items-center justify-center p-6 sm:p-12 lg:p-16">
        
        <div className="w-full max-w-md space-y-7">
          
          {/* Título & Subtítulo */}
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
              Bem-vindo de volta
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted">
              Entre para continuar de onde parou
            </p>
          </div>

          {/* Mensagem de Erro (se houver) */}
          {errorMessage && (
            <div className="p-3.5 bg-crit-soft border border-crit/20 text-crit text-xs font-semibold rounded-xl flex items-center gap-2.5 animate-fadeIn">
              <AlertCircle className="w-4 h-4 text-crit flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Formulário Principal */}
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            
            {/* Campo E-mail */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-ink">
                E-mail corporativo
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome.sobrenome@empresa.com.br"
                className="w-full bg-app-surface border border-line rounded-xl px-4 py-3 text-sm text-ink placeholder-ink-faint focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all shadow-sm"
              />
            </div>

            {/* Campo Senha com link "Esqueci minha senha" */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-ink">
                  Senha
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsForgotModalOpen(true);
                    setForgotFeedback(null);
                  }}
                  className="text-xs font-semibold text-accent hover:underline focus:outline-none"
                >
                  Esqueci minha senha
                </button>
              </div>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-app-surface border border-line rounded-xl px-4 py-3 pr-11 text-sm text-ink placeholder-ink-faint focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 font-mono transition-all shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink transition-colors p-1"
                  title={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Botão Principal Entrar */}
            <button
              type="submit"
              disabled={isSubmitting || loading}
              className="w-full py-3.5 px-4 bg-accent hover:bg-accent-hover active:scale-[0.99] text-white rounded-xl text-sm font-bold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Entrando...</span>
                </>
              ) : (
                <span>Entrar</span>
              )}
            </button>

          </form>

          {/* Divisor "ou" */}
          <div className="relative flex items-center justify-center my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-line" />
            </div>
            <div className="relative bg-app-surface px-3 text-xs text-ink-muted uppercase font-medium">
              ou
            </div>
          </div>

          {/* Botão SSO Login Corporativo */}
          <button
            type="button"
            onClick={handleSsoClick}
            className="w-full py-3 px-4 bg-app-surface hover:bg-app-raised border border-line rounded-xl text-xs sm:text-sm font-semibold text-ink transition-all flex items-center justify-center gap-2.5 shadow-sm active:scale-[0.99] cursor-pointer"
          >
            <Building2 className="w-4 h-4 text-ink-muted" />
            <span>Entrar com o login da empresa</span>
          </button>

          {/* Acesso Rápido de Teste (Pills Discretas para Demo e Homologação) */}
          <div className="pt-2">
            <div className="flex items-center justify-between gap-2 p-2 bg-app-raised border border-line rounded-xl">
              <span className="text-[10px] font-bold uppercase tracking-wide text-ink-muted pl-1">
                Atalhos Demo:
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleDemoClick('RH_ADMIN')}
                  className="px-2.5 py-1 bg-app-surface hover:bg-line/60 border border-line rounded-lg text-[11px] font-bold text-ink hover:text-accent transition-colors"
                >
                  Admin RH
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoClick('GESTOR')}
                  className="px-2.5 py-1 bg-app-surface hover:bg-line/60 border border-line rounded-lg text-[11px] font-bold text-ink hover:text-warn transition-colors"
                >
                  Gestor
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoClick('COLABORADOR')}
                  className="px-2.5 py-1 bg-app-surface hover:bg-line/60 border border-line rounded-lg text-[11px] font-bold text-ink hover:text-ok transition-colors"
                >
                  Colaborador
                </button>
              </div>
            </div>
          </div>

          {/* Link de Primeiro Acesso */}
          <div className="text-center text-xs text-ink-muted pt-1">
            <span>Primeiro acesso? </span>
            <button
              type="button"
              onClick={() => {
                setIsCpfActivationOpen(true);
                setActivationFeedback(null);
              }}
              className="font-bold text-accent hover:underline focus:outline-none"
            >
              Ative sua conta com o CPF
            </button>
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* MODAL: ATIVAÇÃO DE CONTA COM CPF */}
      {/* ========================================================================= */}
      {isCpfActivationOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-app-surface border border-line w-full max-w-md rounded-2xl shadow-xl p-6 space-y-4 text-ink animate-fadeIn">
            <div className="flex justify-between items-center pb-3 border-b border-line">
              <h3 className="text-base font-bold text-ink flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-accent" />
                <span>Primeiro Acesso com CPF</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCpfActivationOpen(false)}
                className="text-ink-faint hover:text-ink text-lg"
              >
                ✕
              </button>
            </div>

            {activationFeedback ? (
              <div className="p-4 bg-ok-soft border border-ok/20 rounded-xl text-xs text-ok space-y-3">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-ok flex-shrink-0 mt-0.5" />
                  <p>{activationFeedback}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCpfActivationOpen(false)}
                  className="w-full py-2 bg-ok text-white font-bold rounded-lg text-xs hover:opacity-90"
                >
                  Entendido
                </button>
              </div>
            ) : (
              <form onSubmit={handleCpfActivationSubmit} className="space-y-4">
                <p className="text-xs text-ink-muted">
                  Informe o seu CPF cadastrado pelo RH para validar seus dados e receber o link de criação de senha.
                </p>

                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    CPF do Colaborador
                  </label>
                  <input
                    type="text"
                    required
                    value={cpfInput}
                    onChange={(e) => setCpfInput(e.target.value)}
                    placeholder="000.000.000-00"
                    className="w-full bg-app-surface border border-line rounded-xl px-3.5 py-2.5 text-xs text-ink font-mono focus:outline-none focus:border-accent"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={() => setIsCpfActivationOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-ink-muted hover:bg-app-raised"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-accent text-white rounded-xl text-xs font-bold hover:bg-accent-hover flex items-center gap-1.5"
                  >
                    <span>Localizar Cadastro</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ESQUECI MINHA SENHA */}
      {/* ========================================================================= */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-app-surface border border-line w-full max-w-md rounded-2xl shadow-xl p-6 space-y-4 text-ink animate-fadeIn">
            <div className="flex justify-between items-center pb-3 border-b border-line">
              <h3 className="text-base font-bold text-ink flex items-center gap-2">
                <Lock className="w-5 h-5 text-accent" />
                <span>Recuperação de Senha</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsForgotModalOpen(false)}
                className="text-ink-faint hover:text-ink text-lg"
              >
                ✕
              </button>
            </div>

            {forgotFeedback ? (
              <div className="p-4 bg-ok-soft border border-ok/20 rounded-xl text-xs text-ok space-y-3">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-ok flex-shrink-0 mt-0.5" />
                  <p>{forgotFeedback}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(false)}
                  className="w-full py-2 bg-ok text-white font-bold rounded-lg text-xs hover:opacity-90"
                >
                  Fechar
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <p className="text-xs text-ink-muted">
                  Insira o seu e-mail corporativo cadastrado para receber um token de redefinição de credenciais.
                </p>

                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    E-mail Corporativo
                  </label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="nome.sobrenome@empresa.com.br"
                    className="w-full bg-app-surface border border-line rounded-xl px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:border-accent"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={() => setIsForgotModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-ink-muted hover:bg-app-raised"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-accent text-white rounded-xl text-xs font-bold hover:bg-accent-hover"
                  >
                    Enviar Link de Recuperação
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default LoginScreen;
