import React, { useState } from 'react';
import { PageHeader } from './ui/PageHeader';
import { Badge } from './ui/Badge';
import { IntegrationsTabId } from './integrations/types';
import { IntegrationsTabsNav } from './integrations/IntegrationsTabsNav';
import { EsocialTab } from './integrations/EsocialTab';
import { ErpTab } from './integrations/ErpTab';
import { CalendarTab } from './integrations/CalendarTab';
import { AfdImportTab } from './integrations/AfdImportTab';
import { useEsocialEvents } from './integrations/useEsocialEvents';
import { useAfdImport } from './integrations/useAfdImport';

export const IntegrationsHubScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<IntegrationsTabId>('esocial');
  const esocial = useEsocialEvents();
  const afd = useAfdImport();

  return (
    <div className="space-y-6 font-sans text-ink pb-12 max-w-7xl mx-auto">
      <PageHeader
        title="Hub de Integrações & Ecossistema"
        subtitle="Conectores oficiais com o eSocial, ERPs de Folha (TOTVS/SAP), Google/Outlook Calendar e Importador AFD"
        badge={<Badge variant="success" size="sm">Conectores Ativos</Badge>}
      />

      <IntegrationsTabsNav activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === 'esocial' && (
        <EsocialTab
          events={esocial.esocialEvents}
          isGenerating={esocial.isGenerating}
          isTransmitting={esocial.isTransmitting}
          transmissionModalMessage={esocial.transmissionModalMessage}
          onGenerateS2200={esocial.handleGenerateS2200}
          onGenerateS1200={esocial.handleGenerateS1200}
          onTransmit={esocial.handleTransmitEvent}
          onDismissTransmissionModal={() => esocial.setTransmissionModalMessage(null)}
        />
      )}

      {activeTab === 'erp' && <ErpTab />}
      {activeTab === 'calendar' && <CalendarTab />}
      {activeTab === 'afd' && (
        <AfdImportTab
          afdParseResult={afd.afdParseResult}
          isParsingAfd={afd.isParsingAfd}
          afdError={afd.afdError}
          onUpload={afd.handleUploadAfdFile}
        />
      )}
    </div>
  );
};

export default IntegrationsHubScreen;
