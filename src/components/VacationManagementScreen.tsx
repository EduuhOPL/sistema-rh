import React, { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';
import { VacationTab, VacationRequestFormData } from './vacation/types';
import { validateVacationRequest } from './vacation/rules';
import { daysAccruedForMonths } from './vacation/clt';
import { useMyVacationData, useTeamVacationData } from './vacation/useVacationData';
import { VacationHeader } from './vacation/VacationHeader';
import { VacationKpis } from './vacation/VacationKpis';
import { VacationTabs } from './vacation/VacationTabs';
import { MyVacationsTab } from './vacation/MyVacationsTab';
import { TeamCalendarTab } from './vacation/TeamCalendarTab';
import { RiskManagementTab } from './vacation/RiskManagementTab';
import { RequestVacationModal } from './vacation/RequestVacationModal';
import { PdfNoticeModal } from './vacation/PdfNoticeModal';

export const VacationManagementScreen: React.FC = () => {
  const { profile } = useAuth();
  const isGestor = profile?.role === 'GESTOR' || profile?.role === 'RH_ADMIN';
  const addNotification = useUIStore((s) => s.addNotification);

  const { summary, submitRequest } = useMyVacationData(profile?.id, profile?.fullName || '', profile?.departamento || 'Geral');
  const { teamRequests, employeeRisks, departments, reviewRequest } = useTeamVacationData(isGestor);

  const [activeTab, setActiveTab] = useState<VacationTab>('MINHAS_FERIAS');

  const [riskFilter, setRiskFilter] = useState<string>('TODOS');
  const [deptFilter, setDeptFilter] = useState<string>('TODOS');

  const [requestModalOpen, setRequestModalOpen] = useState<boolean>(false);
  const [formData, setFormData] = useState<VacationRequestFormData>({
    startDate: '',
    durationDays: 15,
    abonoPecuniario: false,
    advanceThirteenth: false,
  });

  const [pdfNoticeModalOpen, setPdfNoticeModalOpen] = useState<boolean>(false);
  const [selectedPdfDoc, setSelectedPdfDoc] = useState<{ title: string; employee: string; period: string } | null>(null);

  const handleValidateAndSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();

    const result = validateVacationRequest(formData);
    if (!result.ok) {
      addNotification({ type: 'error', message: result.message });
      return;
    }

    try {
      await submitRequest({ ...formData, endDate: result.endDateStr! });
      setRequestModalOpen(false);
      addNotification({ type: 'success', message: 'Solicitação de férias enviada com sucesso ao gestor!' });
    } catch (err: any) {
      addNotification({ type: 'error', message: err?.message || 'Não foi possível enviar a solicitação.' });
    }
  };

  const handleApproveRequest = async (id: string) => {
    try {
      await reviewRequest({ id, status: 'APROVADO', reviewerId: profile!.id, reviewerEmail: profile!.email });
      addNotification({ type: 'success', message: 'Solicitação de férias aprovada com sucesso!' });
    } catch (err: any) {
      addNotification({ type: 'error', message: err?.message || 'Não foi possível aprovar a solicitação.' });
    }
  };

  const handleRejectRequest = async (id: string) => {
    try {
      await reviewRequest({ id, status: 'RECUSADO', reviewerId: profile!.id, reviewerEmail: profile!.email });
      addNotification({ type: 'error', message: 'Solicitação de férias recusada.' });
    } catch (err: any) {
      addNotification({ type: 'error', message: err?.message || 'Não foi possível recusar a solicitação.' });
    }
  };

  const handleOpenPdfNotice = (employee: string, period: string) => {
    setSelectedPdfDoc({
      title: 'Aviso Prévio Oficial de Férias (Art. 135 CLT - 30 Dias Antecedência)',
      employee,
      period,
    });
    setPdfNoticeModalOpen(true);
  };

  const filteredRisks = employeeRisks.filter((item) => {
    const matchRisk = riskFilter === 'TODOS' || item.riskStatus === riskFilter;
    const matchDept = deptFilter === 'TODOS' || item.department === deptFilter;
    return matchRisk && matchDept;
  });

  const pendingTeamRequests = teamRequests.filter((r) => r.status === 'PENDENTE');

  const today = new Date().toISOString().slice(0, 10);
  const ausentesHoje = useMemo(
    () =>
      teamRequests
        .filter((r) => r.status === 'EM_GOZO' && r.startDate <= today && r.endDate >= today)
        .map((r) => r.employeeName),
    [teamRequests, today]
  );

  const diasAdquiridos = summary?.openCycle ? daysAccruedForMonths(summary.openCycle.monthsCompleted) : 0;

  return (
    <div className="space-y-6 font-sans text-ink selection:bg-accent selection:text-white pb-16">
      <div className="max-w-7xl mx-auto space-y-6">
        <VacationHeader onRequestVacation={() => setRequestModalOpen(true)} />

        <VacationKpis
          saldoDias={summary?.saldoDias ?? 0}
          cycleStart={summary?.openCycle?.start ?? null}
          cycleEnd={summary?.openCycle?.end ?? null}
          monthsCompleted={summary?.openCycle?.monthsCompleted ?? 0}
          riskCount={employeeRisks.length}
          ausentesHoje={ausentesHoje}
        />

        <VacationTabs activeTab={activeTab} onChange={setActiveTab} showRiskTab={isGestor} />

        {activeTab === 'MINHAS_FERIAS' && (
          <MyVacationsTab
            myRequests={summary?.requests ?? []}
            onDownloadReceipt={handleOpenPdfNotice}
            monthsCompleted={summary?.openCycle?.monthsCompleted ?? 0}
            cycleStart={summary?.openCycle?.start ?? null}
            cycleEnd={summary?.openCycle?.end ?? null}
            diasAdquiridos={diasAdquiridos}
          />
        )}

        {activeTab === 'CALENDARIO_EQUIPE' && <TeamCalendarTab teamRequests={teamRequests} />}

        {activeTab === 'GESTAO_RISCOS' && isGestor && (
          <RiskManagementTab
            filteredRisks={filteredRisks}
            riskFilter={riskFilter}
            onRiskFilterChange={setRiskFilter}
            deptFilter={deptFilter}
            onDeptFilterChange={setDeptFilter}
            departments={departments}
            onGenerateNotice={handleOpenPdfNotice}
            pendingTeamRequests={pendingTeamRequests}
            onApprove={handleApproveRequest}
            onReject={handleRejectRequest}
          />
        )}

        {requestModalOpen && (
          <RequestVacationModal
            formData={formData}
            setFormData={setFormData}
            onClose={() => setRequestModalOpen(false)}
            onSubmit={handleValidateAndSubmitRequest}
          />
        )}

        {pdfNoticeModalOpen && selectedPdfDoc && (
          <PdfNoticeModal
            doc={selectedPdfDoc}
            onClose={() => setPdfNoticeModalOpen(false)}
            onDownload={() => {
              setPdfNoticeModalOpen(false);
              addNotification({ type: 'success', message: 'Download do PDF do Recibo iniciado!' });
            }}
          />
        )}
      </div>
    </div>
  );
};

export default VacationManagementScreen;
