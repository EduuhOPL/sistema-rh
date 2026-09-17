import React, { useEffect, useState } from 'react';
import { useUIStore } from '../store/useUIStore';
import { PageHeader } from './ui/PageHeader';
import { Badge } from './ui/Badge';
import { SettingsTab } from './settings/types';
import { SettingsTabs } from './settings/SettingsTabs';
import { CompanyTab } from './settings/CompanyTab';
import { PontoPolicyTab } from './settings/PontoPolicyTab';
import { PermissionsTab } from './settings/PermissionsTab';
import { AutomationsTab } from './settings/AutomationsTab';
import { IntegrationsTab } from './settings/IntegrationsTab';
import { AccessibilityTab } from './settings/AccessibilityTab';
import { UnsavedChangesBar } from './settings/UnsavedChangesBar';
import { useCompanySettings } from './settings/useCompanySettings';

interface CompanySettingsScreenProps {
  initialTab?: SettingsTab;
}

export const CompanySettingsScreen: React.FC<CompanySettingsScreenProps> = ({ initialTab = 'POLITICAS_PONTO' }) => {
  const { theme, fontSizeScale, setTheme, setFontSizeScale, toggleTour } = useUIStore();
  const addNotification = useUIStore((s) => s.addNotification);

  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [isDirty, setIsDirty] = useState<boolean>(false);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  const {
    companyForm,
    setCompanyForm,
    pontoForm,
    setPontoForm,
    automationsForm,
    setAutomationsForm,
    loading: settingsLoading,
    saving,
    saveCompanySettings,
  } = useCompanySettings();

  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
  };

  const handleSaveSettings = async () => {
    const ok = await saveCompanySettings();
    if (!ok) {
      addNotification({ type: 'error', message: 'Não foi possível salvar as configurações da empresa. Tente novamente.' });
      return;
    }
    setIsDirty(false);
    addNotification({ type: 'success', message: 'Configurações corporativas atualizadas com sucesso!' });
  };

  const handleResetSettings = () => {
    setIsDirty(false);
    addNotification({ type: 'info', message: 'Alterações descartadas.' });
  };

  return (
    <div className="space-y-6 font-sans text-ink pb-24 max-w-7xl mx-auto">
      <PageHeader
        title="Configurações & Parâmetros do Sistema"
        subtitle="Gestão centralizada de parâmetros organizacionais, políticas de jornada, segurança e acessibilidade WCAG"
        badge={
          <Badge variant="info" size="md">
            Empresa Ativa: {settingsLoading ? 'Carregando...' : companyForm.nomeFantasia || 'Não configurada'}
          </Badge>
        }
      />

      <SettingsTabs activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === 'EMPRESA' && (
        <CompanyTab
          companyForm={companyForm}
          onChange={(form) => {
            setCompanyForm(form);
            markDirty();
          }}
        />
      )}

      {activeTab === 'POLITICAS_PONTO' && (
        <PontoPolicyTab
          pontoForm={pontoForm}
          onChange={(form) => {
            setPontoForm(form);
            markDirty();
          }}
        />
      )}

      {activeTab === 'PERMISSOES' && <PermissionsTab />}

      {activeTab === 'AUTOMACOES' && (
        <AutomationsTab
          automationsForm={automationsForm}
          onChange={(form) => {
            setAutomationsForm(form);
            markDirty();
          }}
        />
      )}

      {activeTab === 'INTEGRACOES' && <IntegrationsTab />}

      {activeTab === 'ACESSIBILIDADE' && (
        <AccessibilityTab
          theme={theme}
          onThemeChange={setTheme}
          fontSizeScale={fontSizeScale}
          onFontSizeScaleChange={setFontSizeScale}
          onRestartTour={() => toggleTour(true)}
        />
      )}

      {isDirty && <UnsavedChangesBar onDiscard={handleResetSettings} onSave={handleSaveSettings} isSaving={saving} />}
    </div>
  );
};

export default CompanySettingsScreen;
