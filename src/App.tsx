import React, { useState, lazy, Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { AuthProvider, useAuth, UserRole } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout, ActiveTab } from './components/AppLayout';
import { LoginScreen } from './components/LoginScreen';
import { TimeClockScreen } from './components/TimeClockScreen';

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

const PageLoader: React.FC = () => (
  <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-slate-500 font-sans">
    <div className="w-9 h-9 border-4 border-[#20a8d8]/30 border-t-[#20a8d8] rounded-full animate-spin" />
    <span className="text-xs font-semibold tracking-wide">Carregando módulo...</span>
  </div>
);

const MainNavigationContent: React.FC = () => {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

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
    <AppLayout activeTab={activeTab} onTabChange={setActiveTab}>
      <Suspense fallback={<PageLoader />}>
        {activeTab === 'dashboard' && <ExecutiveHomeDashboard onTabChange={setActiveTab} />}

        {activeTab === 'analytics' && (
          <ProtectedRoute allowedRoles={['GESTOR', 'RH_ADMIN']}>
            <PeopleAnalyticsDashboard />
          </ProtectedRoute>
        )}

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

        {activeTab === 'configuracoes' && (
          <ProtectedRoute allowedRoles={['RH_ADMIN']}>
            <CompanySettingsScreen />
          </ProtectedRoute>
        )}
      </Suspense>
    </AppLayout>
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
