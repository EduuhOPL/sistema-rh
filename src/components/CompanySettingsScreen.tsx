import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { PageHeader } from './ui/PageHeader';
import {
  Building2,
  Clock,
  ShieldCheck,
  Sliders,
  Plug,
  Check,
  Copy,
  Eye,
  EyeOff,
  AlertTriangle,
  Save,
  RotateCcw,
  MapPin,
  Camera,
  WifiOff,
  Layers,
  RefreshCw,
  KeyRound,
  CheckCircle2,
  Contrast,
  Type,
  HelpCircle,
  Sparkles,
  Zap,
  MousePointerClick
} from 'lucide-react';

export type SettingsTab = 'EMPRESA' | 'POLITICAS_PONTO' | 'PERMISSOES' | 'AUTOMACOES' | 'INTEGRACOES' | 'ACESSIBILIDADE';

interface CompanySettingsScreenProps {
  initialTab?: SettingsTab;
}

export const CompanySettingsScreen: React.FC<CompanySettingsScreenProps> = ({ initialTab = 'POLITICAS_PONTO' }) => {
  const { profile } = useAuth();
  const isRH = profile?.role === 'RH_ADMIN';

  const {
    theme,
    fontSizeScale,
    setTheme,
    setFontSizeScale,
    toggleTour,
  } = useUIStore();

  // ----------------------------------------------------------------------------
  // ESTADOS DO MÓDULO DE CONFIGURAÇÕES
  // ----------------------------------------------------------------------------
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sincroniza se a prop initialTab mudar externamente
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Dados da Empresa & Filiais
  const [companyForm, setCompanyForm] = useState({
    razaoSocial: 'Grid RH Tecnologia & Serviços de Pessoas S.A.',
    nomeFantasia: 'Grid RH - Gestão Integrativa de Pessoas',
    cnpj: '12.345.678/0001-90',
    inscricaoEstadual: '123.456.789.110',
    enderecoMatriz: 'Av. Paulista, 1000 - Bela Vista, São Paulo/SP',
    filiais: [
      { id: 'f-1', nome: 'Filial São Paulo (Sede Faria Lima)', cnpj: '12.345.678/0002-71', cidade: 'São Paulo/SP' },
      { id: 'f-2', nome: 'Filial Rio de Janeiro (Hub Porto Maravilha)', cnpj: '12.345.678/0003-52', cidade: 'Rio de Janeiro/RJ' },
      { id: 'f-3', nome: 'Filial Belo Horizonte (Tech Hub Savassi)', cnpj: '12.345.678/0004-33', cidade: 'Belo Horizonte/MG' },
    ],
  });

  // Políticas de Ponto (Portaria 671 MTP)
  const [pontoForm, setPontoForm] = useState({
    requireGps: true,
    requireFacialRecognition: false,
    allowOfflineClockIn: true,
    toleranceMinutes: 10,
    bancoHorasRule: 'MENSAL',
    overtimeLimitDaily: 2,
    automaticallyApproveOnTime: true,
  });

  // Automações & Alertas
  const [automationsForm, setAutomationsForm] = useState({
    alertManagerOvertime: true,
    alertUnjustifiedAbsence: true,
    sendDailyReportEmail: true,
    notifyMedicalCertificateExpiration: true,
  });

  // Integrações & API Key
  const [apiKey, setApiKey] = useState<string>('sk_live_rh_98f7a2b1c4e3d5a6b7c8d9e0f1a2b3c4');
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  const [copiedToken, setCopiedToken] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
  };

  const handleSaveSettings = () => {
    setIsDirty(false);
    showToast('Configurações corporativas atualizadas com sucesso!');
  };

  const handleResetSettings = () => {
    setIsDirty(false);
    showToast('Alterações descartadas.');
  };

  const handleCopyApiKey = () => {
    navigator.clipboard.writeText(apiKey);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2500);
    showToast('Token de API copiado para a área de transferência.');
  };

  const handleGenerateNewApiKey = () => {
    const newKey = `sk_live_rh_${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`;
    setApiKey(newKey);
    markDirty();
    showToast('Nova Chave de API gerada. Salve as alterações para ativar.');
  };

  return (
    <div className="space-y-6 font-sans text-ink pb-24 max-w-7xl mx-auto">
      {/* HEADER */}
      <PageHeader
        title="Configurações & Parâmetros do Sistema"
        subtitle="Gestão centralizada de parâmetros organizacionais, políticas de jornada, segurança e acessibilidade WCAG"
        badge={<Badge variant="info" size="md">Empresa Ativa: {companyForm.nomeFantasia}</Badge>}
      />

      {/* TOAST DE CONFIRMAÇÃO */}
      {toastMessage && (
        <div className="p-4 bg-ok-soft border border-ok/20 rounded-xl text-xs font-semibold text-ok flex items-center justify-between shadow-sm animate-fadeIn">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-ok" />
            {toastMessage}
          </span>
          <button onClick={() => setToastMessage(null)} className="text-ink-muted hover:text-ink">✕</button>
        </div>
      )}

      {/* ABAS SUPERIORES */}
      <div className="bg-app-surface border border-line rounded-xl p-1.5 shadow-sm flex items-center gap-1 overflow-x-auto text-xs font-medium">
        <button
          onClick={() => setActiveTab('EMPRESA')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'EMPRESA'
              ? 'bg-accent text-accent-on shadow-sm font-semibold'
              : 'text-ink-muted hover:bg-app-raised hover:text-ink'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Empresa & Filiais</span>
        </button>

        <button
          onClick={() => setActiveTab('POLITICAS_PONTO')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'POLITICAS_PONTO'
              ? 'bg-accent text-accent-on shadow-sm font-semibold'
              : 'text-ink-muted hover:bg-app-raised hover:text-ink'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Políticas de Ponto (Portaria 671)</span>
        </button>

        <button
          onClick={() => setActiveTab('PERMISSOES')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'PERMISSOES'
              ? 'bg-accent text-accent-on shadow-sm font-semibold'
              : 'text-ink-muted hover:bg-app-raised hover:text-ink'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Permissões (RBAC) & Segurança</span>
        </button>

        <button
          onClick={() => setActiveTab('AUTOMACOES')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'AUTOMACOES'
              ? 'bg-accent text-accent-on shadow-sm font-semibold'
              : 'text-ink-muted hover:bg-app-raised hover:text-ink'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Automações & Alertas</span>
        </button>

        <button
          onClick={() => setActiveTab('INTEGRACOES')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'INTEGRACOES'
              ? 'bg-accent text-accent-on shadow-sm font-semibold'
              : 'text-ink-muted hover:bg-app-raised hover:text-ink'
          }`}
        >
          <Plug className="w-4 h-4" />
          <span>Integrações & API</span>
        </button>

        <button
          onClick={() => setActiveTab('ACESSIBILIDADE')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'ACESSIBILIDADE'
              ? 'bg-accent text-accent-on shadow-sm font-semibold'
              : 'text-ink-muted hover:bg-app-raised hover:text-ink'
          }`}
        >
          <Eye className="w-4 h-4" />
          <span>Acessibilidade (WCAG)</span>
        </button>
      </div>

      {/* TAB 1: EMPRESA & FILIAIS */}
      {activeTab === 'EMPRESA' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-6">
            <div className="pb-4 border-b border-line">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Building2 className="w-4 h-4 text-accent" />
                <span>Dados Cadastrais da Matriz</span>
              </h2>
              <p className="text-xs text-ink-muted font-normal mt-0.5">
                Informações jurídicas para emissão dos relatórios de auditoria da Portaria 671 MTP.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-medium text-ink mb-1">Razão Social</label>
                <input
                  type="text"
                  value={companyForm.razaoSocial}
                  onChange={(e) => {
                    setCompanyForm({ ...companyForm, razaoSocial: e.target.value });
                    markDirty();
                  }}
                  className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block font-medium text-ink mb-1">Nome Fantasia</label>
                <input
                  type="text"
                  value={companyForm.nomeFantasia}
                  onChange={(e) => {
                    setCompanyForm({ ...companyForm, nomeFantasia: e.target.value });
                    markDirty();
                  }}
                  className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block font-medium text-ink mb-1">CNPJ Matriz</label>
                <input
                  type="text"
                  value={companyForm.cnpj}
                  onChange={(e) => {
                    setCompanyForm({ ...companyForm, cnpj: e.target.value });
                    markDirty();
                  }}
                  className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink font-mono focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block font-medium text-ink mb-1">Inscrição Estadual</label>
                <input
                  type="text"
                  value={companyForm.inscricaoEstadual}
                  onChange={(e) => {
                    setCompanyForm({ ...companyForm, inscricaoEstadual: e.target.value });
                    markDirty();
                  }}
                  className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink font-mono focus:outline-none focus:border-accent"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-medium text-ink mb-1">Endereço Completo da Sede</label>
                <input
                  type="text"
                  value={companyForm.enderecoMatriz}
                  onChange={(e) => {
                    setCompanyForm({ ...companyForm, enderecoMatriz: e.target.value });
                    markDirty();
                  }}
                  className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          </Card>

          {/* LISTA DE FILIAIS */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Layers className="w-4 h-4 text-accent" />
                <span>Filiais e Unidades de Trabalho ({companyForm.filiais.length})</span>
              </h2>
              <Button variant="outline" size="sm" className="font-semibold text-xs">
                + Nova Filial
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {companyForm.filiais.map((filial) => (
                <div key={filial.id} className="p-4 bg-app-raised border border-line rounded-xl space-y-2 text-xs">
                  <span className="font-semibold text-ink block">{filial.nome}</span>
                  <span className="text-[11px] font-mono text-ink-muted block tabular-nums">CNPJ: {filial.cnpj}</span>
                  <span className="text-[11px] text-ink-muted block">{filial.cidade}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: POLÍTICAS DE PONTO */}
      {activeTab === 'POLITICAS_PONTO' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-6">
            <div className="pb-4 border-b border-line">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Clock className="w-4 h-4 text-ok" />
                <span>Regras e Travas de Marcação de Ponto (Portaria 671 MTP)</span>
              </h2>
              <p className="text-xs text-ink-muted font-normal mt-0.5">
                Defina quais tecnologias e tolerâncias a empresa exigirá nas batidas dos colaboradores.
              </p>
            </div>

            <div className="space-y-4">
              {/* TOGGLE 1: GPS */}
              <div className="p-4 bg-app-raised border border-line rounded-xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-accent-soft text-accent rounded-xl border border-accent/20">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-semibold text-ink text-xs block">
                      Exigir Geolocalização via GPS nas Batidas
                    </span>
                    <p className="text-[11px] text-ink-muted font-normal">
                      Valida as coordenadas geográficas exatas no momento da marcação de ponto.
                    </p>
                  </div>
                </div>

                <button
                  role="switch"
                  aria-checked={pontoForm.requireGps}
                  onClick={() => {
                    setPontoForm({ ...pontoForm, requireGps: !pontoForm.requireGps });
                    markDirty();
                  }}
                  className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none ${
                    pontoForm.requireGps ? 'bg-ok' : 'bg-line-strong'
                  }`}
                >
                  <span
                    className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform shadow-sm ${
                      pontoForm.requireGps ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              {/* TOGGLE 2: FACIAL */}
              <div className="p-4 bg-app-raised border border-line rounded-xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-accent-soft text-accent rounded-xl border border-accent/20">
                    <Camera className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink text-xs block">
                        Ativar Biometria Facial com Validação de Vivacidade
                      </span>
                      <Badge variant="neutral" size="sm" className="text-[9px]">
                        Opção Corporativa
                      </Badge>
                    </div>
                    <p className="text-[11px] text-ink-muted font-normal">
                      Reconhecimento facial via câmera com detecção contra fotos estáticas.
                    </p>
                  </div>
                </div>

                <button
                  role="switch"
                  aria-checked={pontoForm.requireFacialRecognition}
                  onClick={() => {
                    setPontoForm({ ...pontoForm, requireFacialRecognition: !pontoForm.requireFacialRecognition });
                    markDirty();
                  }}
                  className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none ${
                    pontoForm.requireFacialRecognition ? 'bg-ok' : 'bg-line-strong'
                  }`}
                >
                  <span
                    className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform shadow-sm ${
                      pontoForm.requireFacialRecognition ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              {/* TOGGLE 3: OFFLINE */}
              <div className="p-4 bg-app-raised border border-line rounded-xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-ok-soft text-ok rounded-xl border border-ok/20">
                    <WifiOff className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-semibold text-ink text-xs block">
                      Permitir Registro de Ponto Offline
                    </span>
                    <p className="text-[11px] text-ink-muted font-normal">
                      Armazena a batida criptografada no dispositivo e sincroniza ao reconectar à internet.
                    </p>
                  </div>
                </div>

                <button
                  role="switch"
                  aria-checked={pontoForm.allowOfflineClockIn}
                  onClick={() => {
                    setPontoForm({ ...pontoForm, allowOfflineClockIn: !pontoForm.allowOfflineClockIn });
                    markDirty();
                  }}
                  className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none ${
                    pontoForm.allowOfflineClockIn ? 'bg-ok' : 'bg-line-strong'
                  }`}
                >
                  <span
                    className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform shadow-sm ${
                      pontoForm.allowOfflineClockIn ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </Card>

          {/* BANCO DE HORAS */}
          <Card className="p-6 space-y-6">
            <div className="pb-4 border-b border-line">
              <h2 className="text-sm font-semibold text-ink">
                Tolerâncias e Regras do Banco de Horas
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div>
                <label className="block font-medium text-ink mb-1">
                  Tolerância Geral de Entrada e Saída (Minutos)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={pontoForm.toleranceMinutes}
                    onChange={(e) => {
                      setPontoForm({ ...pontoForm, toleranceMinutes: parseInt(e.target.value) || 0 });
                      markDirty();
                    }}
                    className="w-32 bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink font-mono focus:outline-none focus:border-accent"
                  />
                  <span className="text-ink-muted font-mono text-xs">minutos (Art. 58 CLT)</span>
                </div>
              </div>

              <div>
                <label className="block font-medium text-ink mb-1">
                  Período de Fechamento do Banco de Horas
                </label>
                <select
                  value={pontoForm.bancoHorasRule}
                  onChange={(e) => {
                    setPontoForm({ ...pontoForm, bancoHorasRule: e.target.value });
                    markDirty();
                  }}
                  className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
                >
                  <option value="SEMANAL">Semanal (Compensação na mesma semana)</option>
                  <option value="MENSAL">Mensal (Fechamento no 1º dia útil do mês)</option>
                  <option value="SEMESTRAL">Semestral (Acordo Individual / Coletivo)</option>
                  <option value="ANUAL">Anual (Convenção Coletiva de Trabalho)</option>
                </select>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: PERMISSÕES RBAC */}
      {activeTab === 'PERMISSOES' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-6">
            <div className="pb-4 border-b border-line">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-accent" />
                <span>Matriz de Controle de Acesso Baseado em Papéis (RBAC)</span>
              </h2>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 bg-app-raised border border-line rounded-xl flex justify-between items-center">
                <div>
                  <span className="font-semibold text-ink block">Administrador de RH (RH_ADMIN)</span>
                  <span className="text-ink-muted text-[11px]">Acesso irrestrito a configurações, ponto, folhas e LGPD.</span>
                </div>
                <Badge variant="success" size="sm">Acesso Total</Badge>
              </div>

              <div className="p-4 bg-app-raised border border-line rounded-xl flex justify-between items-center">
                <div>
                  <span className="font-semibold text-ink block">Gestor de Equipe (GESTOR)</span>
                  <span className="text-ink-muted text-[11px]">Aprovações de atestados e ponto dos liderados diretos.</span>
                </div>
                <Badge variant="info" size="sm">Acesso de Liderança</Badge>
              </div>

              <div className="p-4 bg-app-raised border border-line rounded-xl flex justify-between items-center">
                <div>
                  <span className="font-semibold text-ink block">Colaborador (COLABORADOR)</span>
                  <span className="text-ink-muted text-[11px]">Batida de ponto, espelho pessoal e envio de atestados.</span>
                </div>
                <Badge variant="neutral" size="sm">Acesso Pessoal</Badge>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 4: AUTOMAÇÕES */}
      {activeTab === 'AUTOMACOES' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-6">
            <div className="pb-4 border-b border-line">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Sliders className="w-4 h-4 text-warn" />
                <span>Regras de Notificação e Disparos Automáticos</span>
              </h2>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 bg-app-raised border border-line rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-semibold text-ink block">Alertar Gestor sobre Excesso de Horas Extras</span>
                  <span className="text-ink-muted text-[11px]">Notifica quando um colaborador excede 2h extras no dia.</span>
                </div>
                <input
                  type="checkbox"
                  checked={automationsForm.alertManagerOvertime}
                  onChange={(e) => {
                    setAutomationsForm({ ...automationsForm, alertManagerOvertime: e.target.checked });
                    markDirty();
                  }}
                  className="w-4 h-4 text-accent rounded focus:ring-accent"
                />
              </div>

              <div className="p-4 bg-app-raised border border-line rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-semibold text-ink block">Notificar Faltas Não Justificadas</span>
                  <span className="text-ink-muted text-[11px]">Envia aviso ao RH para ausências sem marcação.</span>
                </div>
                <input
                  type="checkbox"
                  checked={automationsForm.alertUnjustifiedAbsence}
                  onChange={(e) => {
                    setAutomationsForm({ ...automationsForm, alertUnjustifiedAbsence: e.target.checked });
                    markDirty();
                  }}
                  className="w-4 h-4 text-accent rounded focus:ring-accent"
                />
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 5: INTEGRAÇÕES */}
      {activeTab === 'INTEGRACOES' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-6">
            <div className="pb-4 border-b border-line">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Plug className="w-4 h-4 text-accent" />
                <span>Integrações com Sistemas de Folha e Comunicação</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-app-surface border border-line rounded-xl space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink text-xs">Folha de Pagamento</span>
                  <Badge variant="success" size="sm">Conectado</Badge>
                </div>
                <p className="text-[11px] text-ink-muted font-mono">TOTVS Protheus / Senior</p>
                <p className="text-[10px] text-ink-faint">Última sincronização: Há 15 min</p>
              </div>

              <div className="p-4 bg-app-surface border border-line rounded-xl space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink text-xs">Slack Corporate</span>
                  <Badge variant="success" size="sm">Conectado</Badge>
                </div>
                <p className="text-[11px] text-ink-muted font-mono">#rh-alertas-ponto</p>
                <p className="text-[10px] text-ink-faint">Notificações ativas</p>
              </div>

              <div className="p-4 bg-app-surface border border-line rounded-xl space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink text-xs">Webhooks Personalizados</span>
                  <Badge variant="info" size="sm">2 Ativos</Badge>
                </div>
                <p className="text-[11px] text-ink-muted font-mono">https://api.empresa.com</p>
                <p className="text-[10px] text-ink-faint">Eventos de batida de ponto</p>
              </div>
            </div>
          </Card>

          {/* API KEY */}
          <Card className="p-6 space-y-6">
            <div className="pb-4 border-b border-line">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-warn" />
                <span>Chaves de Autenticação de API (API Keys)</span>
              </h2>
              <p className="text-xs text-ink-muted font-normal mt-0.5">
                Utilize este token Bearer para autenticar requisições REST da sua empresa.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Token de Produção (Live Key)
                </label>
                
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-nav-bg text-nav-text border border-nav-line rounded-xl px-3.5 py-2.5 font-mono text-xs flex items-center justify-between shadow-sm">
                    <span>{showApiKey ? apiKey : '••••••••••••••••••••••••••••••••••••••••'}</span>
                    
                    <button
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="text-nav-text hover:text-white transition-colors"
                      title={showApiKey ? 'Ocultar Token' : 'Exibir Token'}
                    >
                      {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <Button
                    variant="outline"
                    size="md"
                    onClick={handleCopyApiKey}
                    leftIcon={copiedToken ? <Check className="w-4 h-4 text-ok" /> : <Copy className="w-4 h-4" />}
                  >
                    {copiedToken ? 'Copiado!' : 'Copiar'}
                  </Button>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleGenerateNewApiKey}
                  className="text-xs font-semibold text-crit hover:underline flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Regerar Nova Chave de API</span>
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: ACESSIBILIDADE WCAG & INCLUSÃO */}
      {/* ========================================================================= */}
      {activeTab === 'ACESSIBILIDADE' && (
        <div className="space-y-6 animate-fadeIn">
          
          {/* Card 1: Contraste & Tema */}
          <Card className="p-6 space-y-6">
            <div className="pb-4 border-b border-line">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Contrast className="w-4 h-4 text-accent" />
                <span>Modo Visual & Contraste WCAG 2.1</span>
              </h2>
              <p className="text-xs text-ink-muted font-normal mt-0.5">
                Ajuste os níveis de contraste para conformidade com padrões internacionais de acessibilidade (Critério 1.4.3).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={() => setTheme('light')}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                  theme === 'light'
                    ? 'border-accent bg-accent-soft text-ink ring-2 ring-accent/20'
                    : 'border-line bg-app-surface hover:bg-app-raised'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-xs">Padrão Corporativo Claro</span>
                  {theme === 'light' && <Badge variant="info" size="sm">Ativo</Badge>}
                </div>
                <p className="text-[11px] text-ink-muted leading-relaxed">
                  Paleta equilibrada com alto índice de legibilidade para uso diário contínuo em escritório.
                </p>
              </div>

              <div
                onClick={() => setTheme('high-contrast')}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                  theme === 'high-contrast'
                    ? 'border-accent bg-accent-soft text-ink ring-2 ring-accent/20'
                    : 'border-line bg-app-surface hover:bg-app-raised'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-xs">Alto Contraste (WCAG AAA)</span>
                  {theme === 'high-contrast' && <Badge variant="warning" size="sm">Ativo</Badge>}
                </div>
                <p className="text-[11px] text-ink-muted leading-relaxed">
                  Realce de bordas pretas e elementos acentuados para baixa visão ou ambientes de alta luminosidade.
                </p>
              </div>
            </div>
          </Card>

          {/* Card 2: Escala Tipográfica */}
          <Card className="p-6 space-y-6">
            <div className="pb-4 border-b border-line">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Type className="w-4 h-4 text-accent" />
                <span>Escala Tipográfica & Tamanho do Texto</span>
              </h2>
              <p className="text-xs text-ink-muted font-normal mt-0.5">
                Ajuste a proporção de fontes do sistema sem quebrar os layouts tabulares e numéricos.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setFontSizeScale('normal')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  fontSizeScale === 'normal'
                    ? 'border-accent bg-accent-soft text-ink font-bold ring-2 ring-accent/20'
                    : 'border-line bg-app-surface hover:bg-app-raised text-ink'
                }`}
              >
                <span className="text-xs block">Tamanho Padrão (100%)</span>
                <span className="text-[10px] text-ink-muted mt-0.5 block font-normal">Escala nativa do Grid RH</span>
              </button>

              <button
                type="button"
                onClick={() => setFontSizeScale('large')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  fontSizeScale === 'large'
                    ? 'border-accent bg-accent-soft text-ink font-bold ring-2 ring-accent/20'
                    : 'border-line bg-app-surface hover:bg-app-raised text-ink'
                }`}
              >
                <span className="text-sm block">Grande (+15%)</span>
                <span className="text-[10px] text-ink-muted mt-0.5 block font-normal">Conforto visual aprimorado</span>
              </button>

              <button
                type="button"
                onClick={() => setFontSizeScale('extra-large')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  fontSizeScale === 'extra-large'
                    ? 'border-accent bg-accent-soft text-ink font-bold ring-2 ring-accent/20'
                    : 'border-line bg-app-surface hover:bg-app-raised text-ink'
                }`}
              >
                <span className="text-base block">Extra Grande (+30%)</span>
                <span className="text-[10px] text-ink-muted mt-0.5 block font-normal">Máxima legibilidade</span>
              </button>
            </div>
          </Card>

          {/* Card 3: Navegação por Teclado e Recursos de Inclusão */}
          <Card className="p-6 space-y-6">
            <div className="pb-4 border-b border-line">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <MousePointerClick className="w-4 h-4 text-accent" />
                <span>Navegação Assistiva & Atalhos Globais</span>
              </h2>
              <p className="text-xs text-ink-muted font-normal mt-0.5">
                Suporte nativo a leitores de tela (NVDA/JAWS/TalkBack) e navegação integral por teclado.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-app-raised border border-line rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">Busca Global</span>
                  <kbd className="font-mono text-[10px] bg-app-surface px-1.5 py-0.5 rounded border border-line">⌘K ou Ctrl+K</kbd>
                </div>
                <p className="text-[11px] text-ink-muted leading-relaxed">
                  Abre a command palette para busca instantânea de colaboradores e telas.
                </p>
              </div>

              <div className="p-4 bg-app-raised border border-line rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">Foco Sequencial</span>
                  <kbd className="font-mono text-[10px] bg-app-surface px-1.5 py-0.5 rounded border border-line">Tab / Shift+Tab</kbd>
                </div>
                <p className="text-[11px] text-ink-muted leading-relaxed">
                  Percorre formulários, tabelas e botões com anel visual de alto contraste.
                </p>
              </div>

              <div className="p-4 bg-app-raised border border-line rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">Fechar Janelas</span>
                  <kbd className="font-mono text-[10px] bg-app-surface px-1.5 py-0.5 rounded border border-line">Esc</kbd>
                </div>
                <p className="text-[11px] text-ink-muted leading-relaxed">
                  Fecha qualquer modal, gaveta ou caixa de confirmação aberta.
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-line">
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <Sparkles className="w-4 h-4 text-warn flex-shrink-0" />
                <span>Deseja rever o guia interativo de boas-vindas?</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleTour(true)}
                leftIcon={<HelpCircle className="w-3.5 h-3.5 text-accent" />}
              >
                Reiniciar Tour Guiado do Sistema
              </Button>
            </div>
          </Card>

        </div>
      )}

      {/* BARRA DE AÇÕES FLUTUANTE */}
      {isDirty && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-nav-bg text-nav-text px-6 py-3 rounded-2xl shadow-xl border border-nav-line flex items-center gap-6 animate-fadeIn">
          <div className="flex items-center gap-2.5 text-xs font-medium">
            <AlertTriangle className="w-4 h-4 text-warn flex-shrink-0" />
            <span>Você possui alterações não salvas nas configurações.</span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetSettings}
              className="text-white border-nav-line hover:bg-nav-active"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Descartar
            </Button>

            <Button
              variant="success"
              size="sm"
              onClick={handleSaveSettings}
              leftIcon={<Save className="w-3.5 h-3.5" />}
            >
              Salvar Alterações
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanySettingsScreen;
