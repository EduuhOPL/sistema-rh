import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';
import { VacationTab, VacationRequest, VacationRequestFormData } from './vacation/types';
import { createInitialMyRequests, INITIAL_EMPLOYEE_RISKS, INITIAL_TEAM_REQUESTS } from './vacation/mockData';
import { validateVacationRequest } from './vacation/rules';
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

  // MOCK DE DADOS DE FÉRIAS DA EQUIPE E RISCOS CLT — este módulo ainda não
  // tem persistência real (Supabase); assim como no arquivo original, as
  // ações abaixo só mutam o estado local.
  const [myRequests, setMyRequests] = useState<VacationRequest[]>(() =>
    createInitialMyRequests(profile?.fullName || 'Eduardo Souza')
  );
  const [teamRequests, setTeamRequests] = useState<VacationRequest[]>(INITIAL_TEAM_REQUESTS);
  const [employeeRisks] = useState(INITIAL_EMPLOYEE_RISKS);

  const handleValidateAndSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();

    const result = validateVacationRequest(formData);
    if (!result.ok) {
      addNotification({ type: 'error', message: result.message });
      return;
    }

    const newReq: VacationRequest = {
      id: `req-new-${Date.now()}`,
      employeeName: profile?.fullName || 'Colaborador Solicitante',
      department: 'Tecnologia da Informação',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
      startDate: formData.startDate,
      endDate: result.endDateStr!,
      daysCount: formData.durationDays,
      abonoPecuniario: formData.abonoPecuniario,
      advanceThirteenth: formData.advanceThirteenth,
      status: 'PENDENTE',
      requestedAt: new Date().toISOString().split('T')[0],
    };

    setMyRequests([newReq, ...myRequests]);
    setTeamRequests([newReq, ...teamRequests]);
    setRequestModalOpen(false);
    addNotification({ type: 'success', message: 'Solicitação de férias enviada com sucesso ao gestor!' });
  };

  const handleApproveRequest = (id: string) => {
    setTeamRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'APROVADO' } : r)));
    addNotification({ type: 'success', message: 'Solicitação de férias aprovada com sucesso!' });
  };

  const handleRejectRequest = (id: string) => {
    setTeamRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'RECUSADO' } : r)));
    addNotification({ type: 'error', message: 'Solicitação de férias recusada.' });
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

  return (
    <div className="space-y-6 font-sans text-ink selection:bg-accent selection:text-white pb-16">
      <div className="max-w-7xl mx-auto space-y-6">
        <VacationHeader onRequestVacation={() => setRequestModalOpen(true)} />

        <VacationKpis />

        <VacationTabs activeTab={activeTab} onChange={setActiveTab} showRiskTab={isGestor} />

        {activeTab === 'MINHAS_FERIAS' && (
          <MyVacationsTab myRequests={myRequests} onDownloadReceipt={handleOpenPdfNotice} />
        )}

        {activeTab === 'CALENDARIO_EQUIPE' && <TeamCalendarTab />}

        {activeTab === 'GESTAO_RISCOS' && isGestor && (
          <RiskManagementTab
            filteredRisks={filteredRisks}
            riskFilter={riskFilter}
            onRiskFilterChange={setRiskFilter}
            deptFilter={deptFilter}
            onDeptFilterChange={setDeptFilter}
            onGenerateNotice={handleOpenPdfNotice}
            pendingTeamRequests={teamRequests.filter((r) => r.status === 'PENDENTE')}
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
