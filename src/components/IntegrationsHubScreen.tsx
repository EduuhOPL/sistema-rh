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
  ShieldAlert,
  FileCode,
  Lock,
  PlusCircle,
  AlertTriangle,
  FileText,
  X,
} from 'lucide-react';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { PageHeader } from './ui/PageHeader';
import { ESocialIntegrationService, ESocialEventRecord } from '../services/esocialIntegrationService';
import { ERPPayrollIntegrationService } from '../services/erpPayrollIntegrationService';
import { CalendarSyncService, CalendarEventItem } from '../services/calendarSyncService';
import { AFDPunchImporterService, AFDParseResult } from '../services/afdPunchImporterService';
import { Payslip } from '../types/rh';

export const IntegrationsHubScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'esocial' | 'erp' | 'calendar' | 'afd'>('esocial');
  const [isTransmitting, setIsTransmitting] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [selectedXml, setSelectedXml] = useState<{ title: string; xml: string } | null>(null);
  const [transmissionModalMessage, setTransmissionModalMessage] = useState<string | null>(null);
  const [afdParseResult, setAfdParseResult] = useState<AFDParseResult | null>(null);
  const [isParsingAfd, setIsParsingAfd] = useState<boolean>(false);

  // Lista de Eventos eSocial (Conectada ao esocial-gateway)
  const [esocialEvents, setEsocialEvents] = useState<ESocialEventRecord[]>([
    {
      id: 'evt-001',
      eventType: 'S-2200',
      employeeId: 'a1111111-1111-1111-1111-111111111111',
      employeeName: 'Mariana Oliveira',
      cpf: '111.222.333-44',
      status: 'PENDING',
      xmlPayload: `<?xml version="1.0" encoding="UTF-8"?>
<eSocial xmlns="http://www.esocial.gov.br/schema/evt/evtAdmissao/v_S_01_02_00">
  <evtAdmissao Id="ID11234567800019020260826150000123456">
    <ideEvento>
      <tpAmb>2</tpAmb>
      <procEmi>1</procEmi>
      <verProc>CoreRH_v4.2</verProc>
    </ideEvento>
    <ideEmpregador>
      <tpInsc>1</tpInsc>
      <nrInsc>12345678000190</nrInsc>
    </ideEmpregador>
    <trabalhador>
      <cpfTrab>11122233344</cpfTrab>
      <nmTrab>MARIANA OLIVEIRA</nmTrab>
      <nascimento>
        <dtNascto>1988-03-20</dtNascto>
      </nascimento>
    </trabalhador>
    <vinculo>
      <matricula>a1111111-1111-1111-1111-111111111111</matricula>
      <tpRegTrab>1</tpRegTrab>
      <tpRegPrev>1</tpRegPrev>
      <infoRegimeTrab>
        <infoCLT>
          <dtAdm>2020-01-15</dtAdm>
          <tpContr>1</tpContr>
        </infoCLT>
      </infoRegimeTrab>
      <infoContrato>
        <cargo>
          <nmCargo>Diretora de Recursos Humanos</nmCargo>
          <cbCargo>123205</cbCargo>
        </cargo>
        <remuneracao>
          <vrSalFx>18500.00</vrSalFx>
          <undSalFixo>7</undSalFixo>
        </remuneracao>
      </infoContrato>
    </vinculo>
  </evtAdmissao>
</eSocial>`,
      responseMessage: 'XML gerado pelo esocial-gateway e validado contra XSD oficial (Assinatura ICP-Brasil pendente).',
      createdAt: '2026-08-26T10:00:00.000Z',
    },
    {
      id: 'evt-002',
      eventType: 'S-1200',
      employeeId: 'c3333333-3333-3333-3333-333333333333',
      employeeName: 'Eduardo Souza',
      cpf: '333.444.555-66',
      competence: '2026-08',
      status: 'PENDING',
      xmlPayload: `<?xml version="1.0" encoding="UTF-8"?>
<eSocial xmlns="http://www.esocial.gov.br/schema/evt/evtRemun/v_S_01_02_00">
  <evtRemun Id="ID11234567800019020260826150000123457">
    <ideEvento>
      <indRetif>1</indRetif>
      <perApur>2026-08</perApur>
      <tpAmb>2</tpAmb>
      <procEmi>1</procEmi>
      <verProc>CoreRH_v4.2</verProc>
    </ideEvento>
    <ideEmpregador>
      <tpInsc>1</tpInsc>
      <nrInsc>12345678000190</nrInsc>
    </ideEmpregador>
    <ideTrabalhador>
      <cpfTrab>33344455566</cpfTrab>
    </ideTrabalhador>
    <dmDev>
      <ideDmDev>DEV_FOLHA_082026</ideDmDev>
      <codCateg>101</codCateg>
      <infoPerApur>
        <ideEstabLot>
          <tpInsc>1</tpInsc>
          <nrInsc>12345678000190</nrInsc>
          <codLotacao>01</codLotacao>
          <remunPerApur>
            <matricula>c3333333-3333-3333-3333-333333333333</matricula>
            <itensRemun>
              <codRubr>1000</codRubr>
              <ideTabRubr>TAB01</ideTabRubr>
              <vrRubr>9250.00</vrRubr>
            </itensRemun>
          </remunPerApur>
        </ideEstabLot>
      </infoPerApur>
    </dmDev>
  </evtRemun>
</eSocial>`,
      responseMessage: 'Demonstrativo de folha gerado pelo esocial-gateway (XSD Validado).',
      createdAt: '2026-08-26T11:00:00.000Z',
    },
  ]);

  const handleGenerateS2200 = async () => {
    setIsGenerating(true);
    try {
      const newEvt = await ESocialIntegrationService.generateS2200ViaGateway({});
      setEsocialEvents((prev) => [newEvt, ...prev]);
    } catch (err: any) {
      alert(`Erro ao gerar S-2200: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateS1200 = async () => {
    setIsGenerating(true);
    try {
      const newEvt = await ESocialIntegrationService.generateS1200ViaGateway({});
      setEsocialEvents((prev) => [newEvt, ...prev]);
    } catch (err: any) {
      alert(`Erro ao gerar S-1200: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleTransmitEvent = async (evt: ESocialEventRecord) => {
    setIsTransmitting(true);
    try {
      const result = await ESocialIntegrationService.transmitEvent(evt);
      setEsocialEvents((prev) => prev.map((e) => (e.id === evt.id ? result : e)));
      if (result.status === 'PENDING') {
        setTransmissionModalMessage(
          'BLOQUEIO DE TRANSMISSÃO OFICIAL:\n\n' +
          'A Supabase Edge Function esocial-gateway detectou que o Certificado Digital ICP-Brasil (A1/A3) ainda não foi configurado no servidor.\n\n' +
          'Conforme exigido pelo Manual de Orientação do eSocial (MOS), o evento precisa ser assinado digitalmente com XML-DSig RSA-SHA256 antes da transmissão ao Ambiente Nacional. Nenhuma simulação fictícia foi realizada.'
        );
      }
    } finally {
      setIsTransmitting(false);
    }
  };

  const MOCK_PAYSLIPS: Payslip[] = [
    {
      id: 'hol-001',
      user_id: 'c3333333-3333-3333-3333-333333333333',
      employee_name: 'Eduardo Souza',
      employee_cpf: '333.444.555-66',
      employee_cargo: 'Engenheiro de Software Senior',
      employee_departamento: 'Tecnologia da Informação',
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
          {/* BANNER INFORMATIVO: INFRAESTRUTURA EDGE FUNCTION & ASSINATURA DIGITAL */}
          <div className="p-4 rounded-xl bg-app-raised border border-line flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-accent-soft text-accent mt-0.5">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-ink">Conector Governamental Centralizado</span>
                  <Badge variant="info" size="sm">Edge Function esocial-gateway</Badge>
                </div>
                <p className="text-[11px] text-ink-muted leading-relaxed">
                  Toda a geração de XML e validação de esquemas XSD roda diretamente no backend. A assinatura digital ICP-Brasil permanece isolada no servidor aguardando configuração de certificado A1/A3.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-stretch md:self-auto shrink-0">
              <Button
                variant="outline"
                size="sm"
                disabled={isGenerating}
                onClick={handleGenerateS2200}
                leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
              >
                Gerar S-2200 (Admissão)
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={isGenerating}
                onClick={handleGenerateS1200}
                leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
              >
                Gerar S-1200 (Folha)
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4 space-y-2">
              <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">Gateway Governamental</span>
              <div className="text-sm font-bold text-ink flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-ok animate-pulse" />
                Supabase Edge Runtime
              </div>
              <span className="text-xs text-ink-muted">Versão dos Schemas: S-1.2 Oficial (XSD)</span>
            </Card>

            <Card className="p-4 space-y-2">
              <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">Certificado Digital ICP-Brasil</span>
              <div className="text-sm font-bold text-accent flex items-center gap-2">
                <Lock className="w-4 h-4 text-accent" />
                Aguardando Certificado A1/A3
              </div>
              <span className="text-xs text-ink-muted">Assinatura XML-DSig Pendente no Servidor</span>
            </Card>

            <Card className="p-4 space-y-2">
              <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">Validação de Esquema</span>
              <div className="text-sm font-bold text-ok font-mono tabular-nums flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-ok" />
                XSDs 100% Conformes
              </div>
              <span className="text-xs text-ink-muted">evtAdmissao & evtRemun validados</span>
            </Card>
          </div>

          {/* LISTAGEM DE EVENTOS */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div>
                <h2 className="text-sm font-bold text-ink">Fila de Eventos Gerados (esocial-gateway)</h2>
                <p className="text-xs text-ink-muted">Eventos de Admissão (S-2200) e Remuneração de Folha (S-1200) prontos para transmissão.</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-line text-ink-faint uppercase text-[10px]">
                    <th className="py-2.5 px-3">Evento</th>
                    <th className="py-2.5 px-3">Colaborador / CPF</th>
                    <th className="py-2.5 px-3">Validação XSD</th>
                    <th className="py-2.5 px-3">Assinatura ICP-Brasil</th>
                    <th className="py-2.5 px-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {esocialEvents.map((evt) => (
                    <tr key={evt.id} className="hover:bg-app-raised/50 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-accent">
                        {evt.eventType}
                        {evt.competence && (
                          <span className="block text-[10px] text-ink-muted font-normal">{evt.competence}</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-ink block">{evt.employeeName}</span>
                        <span className="text-[10px] text-ink-muted font-mono tabular-nums">{evt.cpf}</span>
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant="success" size="sm">
                          XSD Válido (v_S_01_02_00)
                        </Badge>
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant="warning" size="sm">
                          Pendente Certificado
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedXml({ title: `XML Evento ${evt.eventType} - ${evt.employeeName}`, xml: evt.xmlPayload })}
                            leftIcon={<FileCode className="w-3 h-3" />}
                          >
                            Ver XML
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={isTransmitting}
                            onClick={() => handleTransmitEvent(evt)}
                            leftIcon={<Send className="w-3 h-3" />}
                          >
                            Transmitir
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* MODAL DE VISUALIZAÇÃO DE XML */}
          {selectedXml && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-app-raised rounded-2xl border border-line max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl">
                <div className="p-4 border-b border-line flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileCode className="w-5 h-5 text-accent" />
                    <span className="text-sm font-bold text-ink">{selectedXml.title}</span>
                  </div>
                  <button
                    onClick={() => setSelectedXml(null)}
                    className="p-1 rounded-lg hover:bg-line text-ink-muted hover:text-ink transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-4 overflow-auto flex-1 font-mono text-[11px] bg-app text-ink rounded-b-2xl">
                  <pre className="whitespace-pre-wrap">{selectedXml.xml}</pre>
                </div>
                <div className="p-3 border-t border-line flex justify-end gap-2 bg-app-raised rounded-b-2xl">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const blob = new Blob([selectedXml.xml], { type: 'application/xml;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement('a');
                      link.href = url;
                      link.setAttribute('download', `${selectedXml.title.replace(/\s+/g, '_')}.xml`);
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                  >
                    Baixar XML
                  </Button>
                  <Button variant="primary" size="sm" onClick={() => setSelectedXml(null)}>
                    Fechar
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* MODAL DE ALERTA DE TRANSMISSÃO BLOQUEADA (SEM CERTIFICADO) */}
          {transmissionModalMessage && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-app-raised rounded-2xl border border-line max-w-md w-full p-6 space-y-4 shadow-2xl">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-accent-soft text-accent">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-ink">Certificado Digital Pendente</h3>
                    <span className="text-xs text-ink-muted">Validação de Segurança do Gateway</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-app text-xs text-ink-muted whitespace-pre-line leading-relaxed font-sans border border-line">
                  {transmissionModalMessage}
                </div>

                <div className="flex justify-end pt-2">
                  <Button variant="primary" size="sm" onClick={() => setTransmissionModalMessage(null)}>
                    Entendido
                  </Button>
                </div>
              </div>
            </div>
          )}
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
