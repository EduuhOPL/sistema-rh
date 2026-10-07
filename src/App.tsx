import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PlatformOwnerRoute } from './components/PlatformOwnerRoute';
import { AppLayout } from './components/AppLayout';
import { LoginScreen } from './components/LoginScreen';
import { NotFoundScreen } from './components/NotFoundScreen';
import { TermsGate } from './components/legal/TermsGate';
import { MfaScreen } from './components/MfaScreen';
import { ResetPasswordScreen } from './components/ResetPasswordScreen';
import { BillingBlockedScreen } from './components/billing/BillingBlockedScreen';
import { TimeClockScreen } from './components/TimeClockScreen';
import { LazyMotion, MotionConfig } from 'motion/react';
import { useUIStore } from './store/useUIStore';
import { TERMS_OF_USE, PRIVACY_POLICY } from './components/landing/legalContent';

// Carregamento sob demanda do domAnimation para manter o bundle inicial enxuto (~4.6 kB)
const loadFeatures = () => import('motion/react').then((res) => res.domAnimation);

// Carregamento Preguiçoso (Code-Splitting / Lazy Loading) de telas secundárias
const TimesheetScreen = lazy(() => import('./components/TimesheetScreen').then((m) => ({ default: m.TimesheetScreen })));
const ApprovalsHubScreen = lazy(() => import('./components/ApprovalsHubScreen').then((m) => ({ default: m.ApprovalsHubScreen })));
const AEJReportView = lazy(() => import('./components/AEJReportView').then((m) => ({ default: m.AEJReportView })));
const OnboardingScreen = lazy(() => import('./components/OnboardingScreen').then((m) => ({ default: m.OnboardingScreen })));
const OnboardingValidationScreen = lazy(() => import('./components/OnboardingValidationScreen').then((m) => ({ default: m.OnboardingValidationScreen })));
const DigitalDossierScreen = lazy(() => import('./components/DigitalDossierScreen').then((m) => ({ default: m.DigitalDossierScreen })));
const OrgChartScreen = lazy(() => import('./components/OrgChartScreen').then((m) => ({ default: m.OrgChartScreen })));
const EmployeeManagementScreen = lazy(() => import('./components/EmployeeManagementScreen').then((m) => ({ default: m.EmployeeManagementScreen })));
const LMSTrainingScreen = lazy(() => import('./components/LMSTrainingScreen').then((m) => ({ default: m.LMSTrainingScreen })));
const PerformancePDIScreen = lazy(() => import('./components/PerformancePDIScreen').then((m) => ({ default: m.PerformancePDIScreen })));
const ExecutiveHomeDashboard = lazy(() => import('./components/ExecutiveHomeDashboard').then((m) => ({ default: m.ExecutiveHomeDashboard })));
const ClimateNpsScreen = lazy(() => import('./components/ClimateNpsScreen').then((m) => ({ default: m.ClimateNpsScreen })));
const PeopleAnalyticsDashboard = lazy(() => import('./components/PeopleAnalyticsDashboard').then((m) => ({ default: m.PeopleAnalyticsDashboard })));
const SubscriptionScreen = lazy(() => import('./components/billing/SubscriptionScreen').then((m) => ({ default: m.SubscriptionScreen })));
const BillingAdminScreen = lazy(() => import('./components/billing/BillingAdminScreen').then((m) => ({ default: m.BillingAdminScreen })));
const PrivacyScreen = lazy(() => import('./components/privacy/PrivacyScreen').then((m) => ({ default: m.PrivacyScreen })));
const AuditTrailScreen = lazy(() => import('./components/audit/AuditTrailScreen').then((m) => ({ default: m.AuditTrailScreen })));
const CompanySettingsScreen = lazy(() => import('./components/CompanySettingsScreen').then((m) => ({ default: m.CompanySettingsScreen })));
const VacationManagementScreen = lazy(() => import('./components/VacationManagementScreen').then((m) => ({ default: m.VacationManagementScreen })));
const PayrollScreen = lazy(() => import('./components/PayrollScreen').then((m) => ({ default: m.PayrollScreen })));
const RecruitmentScreen = lazy(() => import('./components/RecruitmentScreen').then((m) => ({ default: m.RecruitmentScreen })));
const CareerSuccessionScreen = lazy(() => import('./components/CareerSuccessionScreen').then((m) => ({ default: m.CareerSuccessionScreen })));
const BenefitsManagementScreen = lazy(() => import('./components/BenefitsManagementScreen').then((m) => ({ default: m.BenefitsManagementScreen })));
const DiversityInclusionScreen = lazy(() => import('./components/DiversityInclusionScreen').then((m) => ({ default: m.DiversityInclusionScreen })));
const CandidatePortalScreen = lazy(() => import('./components/CandidatePortalScreen').then((m) => ({ default: m.CandidatePortalScreen })));
const IntegrationsHubScreen = lazy(() => import('./components/IntegrationsHubScreen').then((m) => ({ default: m.IntegrationsHubScreen })));
const InternalBenchmarkingScreen = lazy(() => import('./components/InternalBenchmarkingScreen').then((m) => ({ default: m.InternalBenchmarkingScreen })));
const LandingPage = lazy(() => import('./components/landing/LandingPage').then((m) => ({ default: m.LandingPage })));
const FeriasDobroPage = lazy(() => import('./components/landing/FeriasDobroPage').then((m) => ({ default: m.FeriasDobroPage })));
const LegalPage = lazy(() => import('./components/landing/LegalPage').then((m) => ({ default: m.LegalPage })));
const ContactsAdminScreen = lazy(() => import('./components/contacts/ContactsAdminScreen').then((m) => ({ default: m.ContactsAdminScreen })));
const SupportScreen = lazy(() => import('./components/support/SupportScreen').then((m) => ({ default: m.SupportScreen })));
const SupportAdminScreen = lazy(() => import('./components/support/SupportAdminScreen').then((m) => ({ default: m.SupportAdminScreen })));
const StatusPage = lazy(() => import('./components/support/StatusPage').then((m) => ({ default: m.StatusPage })));
const CompaniesAdminScreen = lazy(() => import('./components/companies/CompaniesAdminScreen').then((m) => ({ default: m.CompaniesAdminScreen })));

const PageLoader: React.FC = () => (
  <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-ink-muted font-sans">
    <div className="w-9 h-9 border-4 border-accent/30 border-t-accent rounded-full animate-spin" />
    <span className="text-xs font-semibold tracking-wide">Carregando módulo...</span>
  </div>
);

const AppRoutes: React.FC = () => {
  const { reducedMotion } = useUIStore();

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <LazyMotion features={loadFeatures} strict>
        <AppLayout>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route index element={<Navigate to="/dashboard" replace />} />

              <Route path="dashboard" element={<ExecutiveHomeDashboard />} />

              <Route
                path="analytics"
                element={
                  <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                    <PeopleAnalyticsDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="benchmarking"
                element={
                  <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                    <InternalBenchmarkingScreen />
                  </ProtectedRoute>
                }
              />

              <Route
                path="folha-pagamento"
                element={
                  <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                    <PayrollScreen />
                  </ProtectedRoute>
                }
              />

              <Route path="beneficios" element={<BenefitsManagementScreen />} />

              <Route
                path="recrutamento"
                element={
                  <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                    <RecruitmentScreen />
                  </ProtectedRoute>
                }
              />

              <Route path="carreira-sucessao" element={<CareerSuccessionScreen />} />

              <Route
                path="diversidade-inclusao"
                element={
                  <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                    <DiversityInclusionScreen />
                  </ProtectedRoute>
                }
              />

              <Route path="portal-candidato" element={<CandidatePortalScreen />} />

              <Route path="ponto" element={<TimeClockScreen />} />

              <Route path="espelho" element={<TimesheetScreen />} />

              <Route path="clima-enps" element={<ClimateNpsScreen />} />

              <Route path="documentos" element={<DigitalDossierScreen />} />

              <Route path="desempenho-pdi" element={<PerformancePDIScreen />} />

              <Route path="organograma" element={<OrgChartScreen />} />
              <Route
                path="colaboradores"
                element={
                  <ProtectedRoute allowedRoles={["GESTOR", "RH_ADMIN"]}>
                    <EmployeeManagementScreen />
                  </ProtectedRoute>
                }
              />

              <Route path="ferias" element={<VacationManagementScreen />} />

              <Route path="treinamentos" element={<LMSTrainingScreen />} />

              <Route path="onboarding" element={<OnboardingScreen />} />

              <Route
                path="validacao-rh"
                element={
                  <ProtectedRoute allowedRoles={['RH_ADMIN']}>
                    <OnboardingValidationScreen />
                  </ProtectedRoute>
                }
              />

              <Route
                path="aprovacoes"
                element={
                  <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                    <ApprovalsHubScreen />
                  </ProtectedRoute>
                }
              />

              <Route
                path="relatorios"
                element={
                  <ProtectedRoute allowedRoles={['RH_ADMIN']}>
                    <AEJReportView />
                  </ProtectedRoute>
                }
              />

              <Route path="privacidade" element={<PrivacyScreen />} />

              <Route
                path="assinatura"
                element={
                  <ProtectedRoute allowedRoles={['RH_ADMIN']}>
                    <SubscriptionScreen />
                  </ProtectedRoute>
                }
              />

              <Route
                path="assinaturas"
                element={
                  <PlatformOwnerRoute>
                    <BillingAdminScreen />
                  </PlatformOwnerRoute>
                }
              />

              <Route
                path="auditoria"
                element={
                  <ProtectedRoute allowedRoles={['RH_ADMIN']}>
                    <AuditTrailScreen />
                  </ProtectedRoute>
                }
              />

              <Route
                path="integracoes"
                element={
                  <ProtectedRoute allowedRoles={['RH_ADMIN']}>
                    <IntegrationsHubScreen />
                  </ProtectedRoute>
                }
              />

              <Route
                path="configuracoes"
                element={
                  <ProtectedRoute allowedRoles={['RH_ADMIN']}>
                    <CompanySettingsScreen initialTab="EMPRESA" />
                  </ProtectedRoute>
                }
              />

              <Route path="acessibilidade" element={<CompanySettingsScreen initialTab="ACESSIBILIDADE" />} />

              <Route
                path="suporte"
                element={
                  <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                    <SupportScreen />
                  </ProtectedRoute>
                }
              />

              <Route
                path="chamados"
                element={
                  <PlatformOwnerRoute>
                    <SupportAdminScreen />
                  </PlatformOwnerRoute>
                }
              />

              <Route
                path="contatos"
                element={
                  <PlatformOwnerRoute>
                    <ContactsAdminScreen />
                  </PlatformOwnerRoute>
                }
              />

              <Route
                path="empresas"
                element={
                  <PlatformOwnerRoute>
                    <CompaniesAdminScreen />
                  </PlatformOwnerRoute>
                }
              />

              <Route path="*" element={<NotFoundScreen />} />
            </Routes>
          </Suspense>
        </AppLayout>
      </LazyMotion>
    </MotionConfig>
  );
};

const AuthGate: React.FC = () => {
  const { profile, mfaState, recoveryMode, subscription, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Chegou pelo link de redefinicao de senha: define a nova senha antes de qualquer coisa.
  if (recoveryMode) {
    return <ResetPasswordScreen />;
  }

  // Pagina publica de status (tambem acessivel logado ou nao)
  if (location.pathname === '/status') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-nav-bg" />}>
        <StatusPage />
      </Suspense>
    );
  }

  // Calculadora publica de ferias em dobro (SEO / captacao)
  if (location.pathname === '/calculadora-ferias-em-dobro') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-nav-bg" />}>
        <FeriasDobroPage />
      </Suspense>
    );
  }

  // Termos e privacidade sao publicos: acessiveis logado ou nao, de qualquer lugar.
  if (location.pathname === '/termos-de-uso' || location.pathname === '/politica-de-privacidade') {
    const isTerms = location.pathname === '/termos-de-uso';
    return (
      <Suspense fallback={<div className="min-h-screen bg-nav-bg" />}>
        <LegalPage
          title={isTerms ? 'Termos de Uso' : 'Política de Privacidade'}
          sections={isTerms ? TERMS_OF_USE : PRIVACY_POLICY}
        />
      </Suspense>
    );
  }

  // Visitante na raiz ve a landing page; o login fica em /entrar (e em qualquer outro caminho, como antes)
  if (!profile && location.pathname === '/') {
    // enquanto a sessao carrega, nao pisca a landing para quem ja esta logado
    if (loading) return <div className="min-h-screen bg-nav-bg" />;
    return (
      <Suspense fallback={<div className="min-h-screen bg-nav-bg" />}>
        <LandingPage />
      </Suspense>
    );
  }

  if (!profile) {
    return <LoginScreen onLoginSuccess={() => navigate('/dashboard', { replace: true })} />;
  }

  // RH_ADMIN (inclui o dono da plataforma) so entra com o segundo fator confirmado.
  if (mfaState !== 'OK') {
    return <MfaScreen />;
  }

  // Assinatura vencida/suspensa: so a tela de aviso (o banco tambem nega os dados). O dono nunca e bloqueado.
  if (subscription?.blocked && !profile.isPlatformOwner) {
    return <BillingBlockedScreen />;
  }

  return (
    <TermsGate>
      <AppRoutes />
    </TermsGate>
  );
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AuthGate />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
