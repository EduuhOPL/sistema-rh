import React, { useState, lazy, Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { AuthProvider, useAuth, UserRole } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout, ActiveTab } from './components/AppLayout';
import { LoginScreen } from './components/LoginScreen';
import { TimeClockScreen } from './components/TimeClockScreen';
import { LazyMotion, MotionConfig } from 'motion/react';
import { useUIStore } from './store/useUIStore';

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
const LMSTrainingScreen = lazy(() => import('./components/LMSTrainingScreen').then((m) => ({ default: m.LMSTrainingScreen })));
const PerformancePDIScreen = lazy(() => import('./components/PerformancePDIScreen').then((m) => ({ default: m.PerformancePDIScreen })));
const ExecutiveHomeDashboard = lazy(() => import('./components/ExecutiveHomeDashboard').then((m) => ({ default: m.ExecutiveHomeDashboard })));
const ClimateNpsScreen = lazy(() => import('./components/ClimateNpsScreen').then((m) => ({ default: m.ClimateNpsScreen })));
const PeopleAnalyticsDashboard = lazy(() => import('./components/PeopleAnalyticsDashboard').then((m) => ({ default: m.PeopleAnalyticsDashboard })));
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

const PageLoader: React.FC = () => (
  <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-ink-muted font-sans">
    <div className="w-9 h-9 border-4 border-accent/30 border-t-accent rounded-full animate-spin" />
    <span className="text-xs font-semibold tracking-wide">Carregando módulo...</span>
  </div>
);

const MainNavigationContent: React.FC = () => {
  const { profile } = useAuth();
  const { reducedMotion } = useUIStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  React.useEffect(() => {
    (window as any).__setTab = (tab: ActiveTab) => setActiveTab(tab);
    return () => {
      delete (window as any).__setTab;
    };
  }, []);

  if (!profile) {
    return (
      <LoginScreen
        onLoginSuccess={(role: UserRole) => {
          setActiveTab('dashboard');
        }}
      />
    );
  }

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <LazyMotion features={loadFeatures} strict>
        <AppLayout activeTab={activeTab} onTabChange={setActiveTab}>
          <Suspense fallback={<PageLoader />}>
            {activeTab === 'dashboard' && <ExecutiveHomeDashboard onTabChange={setActiveTab} />}

            {activeTab === 'analytics' && (
              <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                <PeopleAnalyticsDashboard />
              </ProtectedRoute>
            )}

            {activeTab === 'benchmarking' && (
              <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                <InternalBenchmarkingScreen />
              </ProtectedRoute>
            )}

            {activeTab === 'folha-pagamento' && (
              <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                <PayrollScreen />
              </ProtectedRoute>
            )}

            {activeTab === 'beneficios' && <BenefitsManagementScreen />}

            {activeTab === 'recrutamento' && (
              <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                <RecruitmentScreen />
              </ProtectedRoute>
            )}

            {activeTab === 'carreira-sucessao' && <CareerSuccessionScreen />}

            {activeTab === 'diversidade-inclusao' && (
              <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                <DiversityInclusionScreen />
              </ProtectedRoute>
            )}

            {activeTab === 'portal-candidato' && <CandidatePortalScreen />}

            {activeTab === 'ponto' && <TimeClockScreen />}

            {activeTab === 'espelho' && <TimesheetScreen />}

            {activeTab === 'clima-enps' && <ClimateNpsScreen />}

            {activeTab === 'documentos' && <DigitalDossierScreen />}

            {activeTab === 'desempenho-pdi' && <PerformancePDIScreen />}

            {activeTab === 'organograma' && <OrgChartScreen />}

            {activeTab === 'ferias' && <VacationManagementScreen />}

            {activeTab === 'treinamentos' && <LMSTrainingScreen />}

            {activeTab === 'onboarding' && <OnboardingScreen />}

            {activeTab === 'validacao-rh' && (
              <ProtectedRoute allowedRoles={['RH_ADMIN']}>
                <OnboardingValidationScreen />
              </ProtectedRoute>
            )}

            {activeTab === 'aprovacoes' && (
              <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
                <ApprovalsHubScreen />
              </ProtectedRoute>
            )}

            {activeTab === 'relatorios' && (
              <ProtectedRoute allowedRoles={['RH_ADMIN']}>
                <AEJReportView />
              </ProtectedRoute>
            )}

            {activeTab === 'auditoria' && (
              <ProtectedRoute allowedRoles={['RH_ADMIN']}>
                <AuditTrailScreen />
              </ProtectedRoute>
            )}

            {activeTab === 'integracoes' && (
              <ProtectedRoute allowedRoles={['RH_ADMIN']}>
                <IntegrationsHubScreen />
              </ProtectedRoute>
            )}

            {activeTab === 'configuracoes' && (
              <ProtectedRoute allowedRoles={['RH_ADMIN']}>
                <CompanySettingsScreen initialTab="EMPRESA" />
              </ProtectedRoute>
            )}

            {activeTab === 'acessibilidade' && (
              <CompanySettingsScreen initialTab="ACESSIBILIDADE" />
            )}
          </Suspense>
        </AppLayout>
      </LazyMotion>
    </MotionConfig>
  );
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MainNavigationContent />
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
