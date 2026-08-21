import React, { useState } from 'react';
import {
  Globe,
  Calendar,
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  Download,
  Send,
  Building2,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { PageHeader } from './ui/PageHeader';
import { ESocialEventRecord } from '../services/esocialIntegrationService';
import { ERPPayrollIntegrationService } from '../services/erpPayrollIntegrationService';
import { CalendarSyncService, CalendarEventItem } from '../services/calendarSyncService';
import { AFDPunchImporterService, AFDParseResult } from '../services/afdPunchImporterService';
import { Payslip } from '../types/rh';

export const IntegrationsHubScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'esocial' | 'erp' | 'calendar' | 'afd'>('esocial');
  const [isTransmitting, setIsTransmitting] = useState<boolean>(false);
  const [afdParseResult, setAfdParseResult] = useState<AFDParseResult | null>(null);
  const [isParsingAfd, setIsParsingAfd] = useState<boolean>(false);

  // Mock de Eventos eSocial
  const [esocialEvents, setEsocialEvents] = useState<ESocialEventRecord[]>([
    {
      id: 'evt-001',
      eventType: 'S-2200',
      employeeId: 'EMP-0142',
      employeeName: 'Eduardo Souza',
      cpf: '123.456.789-00',
      status: 'ACCEPTED',
      receiptProtocol: '1.2.202608.000491829104',
      xmlPayload: '<evtAdmissao Id="ID1123456780001902026081042">...</evtAdmissao>',
      responseMessage: 'Sucesso: Evento recebido e homologado pelo Ambiente Nacional.',
      createdAt: '2026-08-20T10:00:00.000Z',
      transmittedAt: '2026-08-20T10:02:15.000Z',
    },
    {
      id: 'evt-002',
      eventType: 'S-2230',
      employeeId: 'EMP-0145',
      employeeName: 'Beatriz Lima',
      cpf: '321.654.987-11',
      status: 'PENDING',
      xmlPayload: '<evtAfastTemp Id="ID1123456780001902026081043">...</evtAfastTemp>',
      createdAt: '2026-08-21T08:30:00.000Z',
    },
    {
      id: 'evt-003',
      eventType: 'S-1200',
      employeeId: 'EMP-0142',
      employeeName: 'Eduardo Souza',
      cpf: '123.456.789-00',
      competence: '2026-08',
      status: 'PENDING',
      xmlPayload: '<evtRemun Id="ID1123456780001902026081044">...</evtRemun>',
      createdAt: '2026-08-21T09:00:00.000Z',
    },
  ]);

  const MOCK_PAYSLIPS: Payslip[] = [
    {
      id: 'hol-001',
      user_id: 'EMP-0142',
      employee_name: 'Eduardo Souza',
      employee_cpf: '123.456.789-00',
      employee_cargo: 'Engenheiro de Software',
      employee_departamento: 'Tecnologia',
      reference_year: 2026,
      reference_month: 8,
      base_salary: 8000.00,
      total_earnings: 9250.00,
      total_deductions: 2180.50,
      net_salary: 7069.50,
      inss_discount: 908.86,
      irrf_discount: 1121.64,
      fgts_amount: 740.00,
      fgts_base: 9250.00,
      inss_base: 9250.00,
      irrf_base: 8341.14,
      created_at: new Date().toISOString(),
      items: [
        { rubric_code: '050', description: 'Horas Extras 50%', item_type: 'PROVENTO', reference_quantity: 10, amount: 545.45 },
        { rubric_code: '055', description: 'DSR s/ Horas Extras', item_type: 'PROVENTO', reference_quantity: 0, amount: 109.09 },
        { rubric_code: '410', description: 'Vale-Transporte', item_type: 'DESCONTO', reference_quantity: 0, amount: 480.00 },
      ],
    },
  ];

  const MOCK_CALENDAR_EVENTS: CalendarEventItem[] = [
    {
      id: 'cal-1',
      title: 'Férias Regulamentares - Eduardo Souza',
      startDate: '2026-09-01',
      endDate: '2026-09-15',
      employeeName: 'Eduardo Souza',
      category: 'FERIAS',
      description: 'Período de descanso anual aprovado pelo gestor.',
    },
    {
      id: 'cal-2',
      title: 'Feriado Nacional - Independência do Brasil',
      startDate: '2026-09-07',
      endDate: '2026-09-07',
      employeeName: 'Todos',
      category: 'FERIADO',
      description: 'Feriado Nacional obrigatório sem expediente.',
    },
  ];

  const handleTransmitEvent = async (evt: ESocialEventRecord) => {
    setIsTransmitting(true);
    setTimeout(() => {
      setEsocialEvents((prev) =>
        prev.map((e) =>
          e.id === evt.id
            ? {
                ...e,
                status: 'ACCEPTED',
                receiptProtocol: `1.2.202608.${Math.floor(100000000000 + Math.random() * 900000000000)}`,
                transmittedAt: new Date().toISOString(),
              }
            : e
        )
      );
      setIsTransmitting(false);
    }, 1200);
  };

  const handleDownloadTotvs = () => {
    const txt = ERPPayrollIntegrationService.generateTotvsEventsFile(MOCK_PAYSLIPS);
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `FOLHA_TOTVS_PROTHEUS_202608.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadCnab = () => {
    const cnab = ERPPayrollIntegrationService.generateCnab240PayrollFile(
      MOCK_PAYSLIPS,
      '12345678000190',
      'Grid RH Tecnologia S.A.'
    );
    const blob = new Blob([cnab], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `REMESSA_CNAB240_20260821.rem`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadICal = () => {
    const ics = CalendarSyncService.generateICalendarFeed(MOCK_CALENDAR_EVENTS, 'Grid RH - Calendário Corporativo');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `GRID_RH_CALENDARIO.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSimulateAfdUpload = () => {
    setIsParsingAfd(true);
    const sampleAfd = `000000000112345678000190123456789110TechCorp Matriz SP000123456789010120260821
0000000002210820260800012345678901
0000000003210820261200012345678901
0000000004210820261300012345678901
0000000005210820261800012345678901
99999999900000000400000000000000000001`;

    setTimeout(() => {
      const result = AFDPunchImporterService.parseAFD(sampleAfd);
      setAfdParseResult(result);
      setIsParsingAfd(false);
    }, 600);
  };

  return (
    <div className="space-y-6 font-sans text-ink pb-12 max-w-7xl mx-auto">
      {/* HEADER */}
      <PageHeader
        title="Hub de Integrações & Ecossistema"
        subtitle="Conectores oficiais com o eSocial, ERPs de Folha (TOTVS/SAP), Google/Outlook Calendar e Importador AFD"
        badge={<Badge variant="success" size="sm">Conectores Ativos</Badge>}
      />

      {/* NAVEGAÇÃO ENTRE ABAS */}
      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        <button
          onClick={() => setActiveTab('esocial')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'esocial' ? 'bg-accent text-accent-on shadow-sm' : 'bg-app-raised text-ink-muted hover:text-ink'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>eSocial Oficial</span>
        </button>

        <button
          onClick={() => setActiveTab('erp')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'erp' ? 'bg-accent text-accent-on shadow-sm' : 'bg-app-raised text-ink-muted hover:text-ink'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>ERPs & Folha</span>
        </button>

        <button
          onClick={() => setActiveTab('calendar')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'calendar' ? 'bg-accent text-accent-on shadow-sm' : 'bg-app-raised text-ink-muted hover:text-ink'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Google & Outlook</span>
        </button>

        <button
          onClick={() => setActiveTab('afd')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'afd' ? 'bg-accent text-accent-on shadow-sm' : 'bg-app-raised text-ink-muted hover:text-ink'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Importador AFD</span>
        </button>
      </div>

      {/* ABA 1: eSOCIAL */}
      {activeTab === 'esocial' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4 space-y-2">
              <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">Ambiente de Transmissão</span>
              <div className="text-base font-bold text-ink flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-ok animate-pulse" />
                Produção Restrita / Nacional
              </div>
              <span className="text-xs text-ink-muted">Versão dos Schemas: S-1.2 Oficial</span>
            </Card>

            <Card className="p-4 space-y-2">
              <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">Certificado Digital</span>
              <div className="text-base font-bold text-ink flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-ok" />
                ICP-Brasil A1 Ativo
              </div>
              <span className="text-xs text-ink-muted">Validade até Dez/2026</span>
            </Card>

            <Card className="p-4 space-y-2">
              <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">Eventos Homologados</span>
              <div className="text-base font-bold text-ok font-mono tabular-nums">
                99.4% Taxa de Aceite
              </div>
              <span className="text-xs text-ink-muted">Zero rejeições críticas no mês</span>
            </Card>
          </div>

          {/* LISTAGEM DE EVENTOS */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div>
                <h2 className="text-sm font-bold text-ink">Fila de Eventos do eSocial</h2>
                <p className="text-xs text-ink-muted">Eventos de Admissão (S-2200), Afastamentos (S-2230) e Folha (S-1200).</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-line text-ink-faint uppercase text-[10px]">
                    <th className="py-2.5 px-3">Evento</th>
                    <th className="py-2.5 px-3">Colaborador / CPF</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Recibo / Protocolo</th>
                    <th className="py-2.5 px-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {esocialEvents.map((evt) => (
                    <tr key={evt.id} className="hover:bg-app-raised/50 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-accent">
                        {evt.eventType}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-ink block">{evt.employeeName}</span>
                        <span className="text-[10px] text-ink-muted font-mono tabular-nums">{evt.cpf}</span>
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant={evt.status === 'ACCEPTED' ? 'success' : 'warning'} size="sm">
                          {evt.status === 'ACCEPTED' ? 'Homologado' : 'Pendente Envio'}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-ink-muted tabular-nums">
                        {evt.receiptProtocol || 'Aguardando Transmissão'}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {evt.status === 'PENDING' ? (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={isTransmitting}
                            onClick={() => handleTransmitEvent(evt)}
                            leftIcon={<Send className="w-3 h-3" />}
                          >
                            Transmitir
                          </Button>
                        ) : (
                          <span className="text-[11px] text-ok font-bold flex items-center justify-end gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Aceito
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ABA 2: ERPs DE FOLHA */}
      {activeTab === 'erp' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-accent-soft text-accent rounded-xl border border-accent/20">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-ink">Exportador TOTVS Protheus & RM</h2>
                <p className="text-xs text-ink-muted">Geração de eventos de folha, proventos, horas extras e descontos.</p>
              </div>
            </div>

            <div className="p-4 bg-app-raised rounded-xl border border-line text-xs space-y-2">
              <span className="font-semibold block text-ink">Layout Padronizado de Verbas:</span>
              <ul className="list-disc pl-4 space-y-1 text-ink-muted">
                <li>Verba 001: Salário Base Mensal</li>
                <li>Verba 050: Horas Extras 50% apuradas</li>
                <li>Verba 055: DSR sobre Horas Extras</li>
                <li>Verba 401 & 405: Descontos INSS e IRRF</li>
              </ul>
            </div>

            <Button variant="primary" size="md" onClick={handleDownloadTotvs} className="w-full font-bold" leftIcon={<Download className="w-4 h-4" />}>
              Baixar Arquivo TOTVS (.txt)
            </Button>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-ok-soft text-ok rounded-xl border border-ok/20">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-ink">Remessa Bancária CNAB 240</h2>
                <p className="text-xs text-ink-muted">Padrão FEBRABAN para crédito de salários em conta corrente/poupança.</p>
              </div>
            </div>

            <div className="p-4 bg-app-raised rounded-xl border border-line text-xs space-y-2">
              <span className="font-semibold block text-ink">Estrutura de Pagamento em Lote:</span>
              <ul className="list-disc pl-4 space-y-1 text-ink-muted">
                <li>Header e Trailer de Arquivo FEBRABAN 240</li>
                <li>Segmento A de Transferências PIX/TED de Salário</li>
                <li>Validação automática de CPF e dígito de conta</li>
              </ul>
            </div>

            <Button variant="success" size="md" onClick={handleDownloadCnab} className="w-full font-bold" leftIcon={<Download className="w-4 h-4" />}>
              Baixar Remessa CNAB 240 (.rem)
            </Button>
          </Card>
        </div>
      )}

      {/* ABA 3: SINCRONIZAÇÃO DE CALENDÁRIOS */}
      {activeTab === 'calendar' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-accent-soft text-accent rounded-xl border border-accent/20">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-ink">Calendário Corporativo de Ausências & Férias</h2>
                  <p className="text-xs text-ink-muted">Sincronize períodos de férias e folgas para evitar conflitos de agenda.</p>
                </div>
              </div>

              <Button variant="outline" size="sm" onClick={handleDownloadICal} leftIcon={<Download className="w-3.5 h-3.5" />}>
                Baixar Feed iCal (.ics)
              </Button>
            </div>

            <div className="space-y-3">
              {MOCK_CALENDAR_EVENTS.map((evt) => (
                <div key={evt.id} className="p-4 bg-app-raised rounded-xl border border-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-ink text-sm">{evt.title}</span>
                      <Badge variant="info" size="sm">{evt.category}</Badge>
                    </div>
                    <p className="text-ink-muted mt-0.5">{evt.description}</p>
                    <span className="font-mono text-ink-muted mt-1 block tabular-nums">
                      Período: {evt.startDate} até {evt.endDate}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={CalendarSyncService.getGoogleCalendarQuickAddUrl(evt)}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 bg-app-surface border border-line rounded-lg text-ink font-semibold hover:bg-app-raised flex items-center gap-1 shadow-sm"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Google Calendar
                    </a>

                    <a
                      href={CalendarSyncService.getOutlookWebQuickAddUrl(evt)}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 bg-app-surface border border-line rounded-lg text-ink font-semibold hover:bg-app-raised flex items-center gap-1 shadow-sm"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Outlook 365
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ABA 4: IMPORTADOR AFD */}
      {activeTab === 'afd' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-line">
              <div className="p-2.5 bg-warn-soft text-warn rounded-xl border border-warn/20">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-ink">Importador de Arquivo Fonte de Dados (AFD - Portaria 671)</h2>
                <p className="text-xs text-ink-muted">Unifique marcações de relógios físicos (Control iD, Henry, Dimep, Secullum) no Grid RH.</p>
              </div>
            </div>

            <div className="p-8 border-2 border-dashed border-line rounded-xl text-center space-y-3 bg-app-raised">
              <Upload className="w-8 h-8 text-ink-faint mx-auto" />
              <div>
                <span className="font-semibold text-xs text-ink block">
                  Arraste o arquivo .txt AFD do relógio físico ou clique para selecionar
                </span>
                <span className="text-[11px] text-ink-muted">Compatível com Portaria MTP nº 671 e Portaria nº 1.510</span>
              </div>
              <Button variant="primary" size="sm" onClick={handleSimulateAfdUpload} disabled={isParsingAfd}>
                {isParsingAfd ? 'Processando Linhas...' : 'Processar Arquivo AFD de Demonstração'}
              </Button>
            </div>

            {afdParseResult && (
              <div className="p-5 bg-app-surface border border-line rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-ink flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-ok" />
                    Arquivo AFD Processado com Sucesso
                  </span>
                  <Badge variant="success" size="sm">
                    {afdParseResult.validPunchesCount} Batidas Extraídas
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-app-raised p-3 rounded-lg border border-line">
                  <div>
                    <span className="text-ink-faint block text-[10px]">Empresa:</span>
                    <span className="font-semibold text-ink">{afdParseResult.companyName}</span>
                  </div>
                  <div>
                    <span className="text-ink-faint block text-[10px]">CNPJ:</span>
                    <span className="font-mono text-ink tabular-nums">{afdParseResult.companyCnpj}</span>
                  </div>
                  <div>
                    <span className="text-ink-faint block text-[10px]">Serial do REP:</span>
                    <span className="font-mono text-ink tabular-nums">{afdParseResult.repSerialNumber}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="font-semibold text-xs text-ink">Batidas Mapeadas:</span>
                  <div className="max-h-48 overflow-y-auto space-y-1.5">
                    {afdParseResult.punches.map((p, idx) => (
                      <div key={idx} className="p-2 bg-app-raised rounded-lg text-xs flex items-center justify-between font-mono tabular-nums">
                        <span>NSR: #{p.nsr} &bull; PIS: {p.pisOrCpf}</span>
                        <span className="text-accent font-bold">{p.inferredType} às {p.timestamp.replace('T', ' ').substring(0, 16)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default IntegrationsHubScreen;
