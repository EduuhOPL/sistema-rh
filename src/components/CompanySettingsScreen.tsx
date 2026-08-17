import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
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
  Calendar,
  Layers,
  Bell,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
  KeyRound,
  CheckCircle2
} from 'lucide-react';

type SettingsTab = 'EMPRESA' | 'POLITICAS_PONTO' | 'PERMISSOES' | 'AUTOMACOES' | 'INTEGRACOES';

export const CompanySettingsScreen: React.FC = () => {
  const { profile } = useAuth();
  const isRH = profile?.role === 'RH_ADMIN';

  // ----------------------------------------------------------------------------
  // ESTADOS DO MÓDULO DE CONFIGURAÇÕES
  // ----------------------------------------------------------------------------
  const [activeTab, setActiveTab] = useState<SettingsTab>('POLITICAS_PONTO');
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Dados da Empresa & Filiais
  const [companyForm, setCompanyForm] = useState({
    razaoSocial: 'Enterprise Tecnologia & Serviços de RH S.A.',
    nomeFantasia: 'EnterpriseRH Corporativo',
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
    requireFacialRecognition: false, // Opt-in por empresa conforme diretriz
    allowOfflineClockIn: true,
    toleranceMinutes: 10,
    bancoHorasRule: 'MENSAL',
    overtimeLimitDaily: 2,
    automaticallyApproveOnTime: true,
  });

  // Permissões RBAC & Segurança
  const [securityForm, setSecurityForm] = useState({
    requireMfa: true,
    sessionTimeoutMinutes: 30,
    allowManagerApproval: true,
    auditLogRetentionDays: 365,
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

  // Marca formulário como editado
  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
  };

  // Handler de salvamento
  const handleSaveSettings = () => {
    setIsDirty(false);
    showToast('Configurações salvas e aplicadas com sucesso!');
  };

  const handleResetSettings = () => {
    setIsDirty(false);
    showToast('Alterações descartadas.');
  };

  const handleCopyApiKey = () => {
    navigator.clipboard.writeText(apiKey);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const handleGenerateNewApiKey = () => {
    const newToken = `sk_live_rh_${Math.random().toString(36).substring(2)}${Math.random().toString(36).substring(2)}`;
    setApiKey(newToken);
    markDirty();
    showToast('Nova chave de API gerada! Lembre-se de salvar as alterações.');
  };

  return (
    <div className="space-y-6 font-sans text-slate-900 selection:bg-[#2563EB] selection:text-white pb-24">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER DA TELA DE CONFIGURAÇÕES */}
        <header className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-semibold text-[#1E1B4B] tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-indigo-50 text-[#2563EB] rounded-lg border border-indigo-100">
                <Sliders className="w-5 h-5" />
              </span>
              <span>Configurações Corporativas</span>
            </h1>
            <p className="text-xs text-slate-500 font-normal">
              Gestão centralizada de parâmetros organizacionais, políticas de jornada, segurança e integrações.
            </p>
          </div>

          <Badge variant="info" size="md" className="font-medium">
            Empresa Ativa: {companyForm.nomeFantasia}
          </Badge>
        </header>

        {/* TOAST DE CONFIRMAÇÃO */}
        {toastMessage && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center justify-between shadow-2xs animate-fadeIn">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {toastMessage}
            </span>
            <button onClick={() => setToastMessage(null)} className="text-slate-400 hover:text-slate-600">✕</button>
          </div>
        )}

        {/* ABAS SUPERIORES DE NAVEGAÇÃO (100% ZERO EMOJI - APENAS LUCIDE ICONS) */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-1.5 shadow-2xs flex items-center gap-1 overflow-x-auto text-xs font-medium scrollbar-none">
          
          <button
            onClick={() => setActiveTab('EMPRESA')}
            className={`px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'EMPRESA'
                ? 'bg-[#1E1B4B] text-white shadow-2xs font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Empresa & Filiais</span>
          </button>

          <button
            onClick={() => setActiveTab('POLITICAS_PONTO')}
            className={`px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'POLITICAS_PONTO'
                ? 'bg-[#1E1B4B] text-white shadow-2xs font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>Políticas de Ponto (Portaria 671)</span>
          </button>

          <button
            onClick={() => setActiveTab('PERMISSOES')}
            className={`px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'PERMISSOES'
                ? 'bg-[#1E1B4B] text-white shadow-2xs font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>Permissões (RBAC) & Segurança</span>
          </button>

          <button
            onClick={() => setActiveTab('AUTOMACOES')}
            className={`px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'AUTOMACOES'
                ? 'bg-[#1E1B4B] text-white shadow-2xs font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-4 h-4 text-amber-400" />
            <span>Automações & Alertas</span>
          </button>

          <button
            onClick={() => setActiveTab('INTEGRACOES')}
            className={`px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'INTEGRACOES'
                ? 'bg-[#1E1B4B] text-white shadow-2xs font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Plug className="w-4 h-4 text-purple-400" />
            <span>Integrações & API</span>
          </button>

        </div>

        {/* ========================================================================= */}
        {/* TAB 1: EMPRESA & FILIAIS */}
        {/* ========================================================================= */}
        {activeTab === 'EMPRESA' && (
          <div className="space-y-6">
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-[#1E1B4B] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#2563EB]" />
                  <span>Dados Cadastrais da Matriz</span>
                </h2>
                <p className="text-xs text-slate-500 font-normal mt-0.5">
                  Informações jurídicas para emissão dos relatórios de auditoria da Portaria 671 MTP.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Razão Social</label>
                  <input
                    type="text"
                    value={companyForm.razaoSocial}
                    onChange={(e) => {
                      setCompanyForm({ ...companyForm, razaoSocial: e.target.value });
                      markDirty();
                    }}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Nome Fantasia</label>
                  <input
                    type="text"
                    value={companyForm.nomeFantasia}
                    onChange={(e) => {
                      setCompanyForm({ ...companyForm, nomeFantasia: e.target.value });
                      markDirty();
                    }}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">CNPJ Matriz</label>
                  <input
                    type="text"
                    value={companyForm.cnpj}
                    onChange={(e) => {
                      setCompanyForm({ ...companyForm, cnpj: e.target.value });
                      markDirty();
                    }}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Inscrição Estadual</label>
                  <input
                    type="text"
                    value={companyForm.inscricaoEstadual}
                    onChange={(e) => {
                      setCompanyForm({ ...companyForm, inscricaoEstadual: e.target.value });
                      markDirty();
                    }}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Endereço Completo da Sede</label>
                  <input
                    type="text"
                    value={companyForm.enderecoMatriz}
                    onChange={(e) => {
                      setCompanyForm({ ...companyForm, enderecoMatriz: e.target.value });
                      markDirty();
                    }}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>
            </Card>

            {/* LISTA DE FILIAIS CADASTRADAS */}
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-[#1E1B4B] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <span>Filiais e Unidades de Trabalho ({companyForm.filiais.length})</span>
                </h2>
                <Button variant="outline" size="sm" className="font-semibold text-xs">
                  + Nova Filial
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {companyForm.filiais.map((filial) => (
                  <div key={filial.id} className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2 text-xs">
                    <span className="font-semibold text-slate-800 block">{filial.nome}</span>
                    <span className="text-[11px] font-mono text-slate-500 block">CNPJ: {filial.cnpj}</span>
                    <span className="text-[11px] text-slate-500 block">{filial.cidade}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: POLÍTICAS DE PONTO (VISUAL DESTAQUE) */}
        {/* ========================================================================= */}
        {activeTab === 'POLITICAS_PONTO' && (
          <div className="space-y-6">
            
            {/* CARDS DE PARÂMETROS E TOGGLES TAILWIND */}
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-[#1E1B4B] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#10B981]" />
                  <span>Regras e Travas de Marcação de Ponto (Portaria 671 MTP)</span>
                </h2>
                <p className="text-xs text-slate-500 font-normal mt-0.5">
                  Defina quais tecnologias e tolerâncias a empresa exigirá nas batidas dos colaboradores.
                </p>
              </div>

              <div className="space-y-4">

                {/* TOGGLE 1: GEOLOCALIZAÇÃO GPS */}
                <div className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-xl flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-blue-50 text-[#2563EB] rounded-xl border border-blue-100">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800 text-xs block">
                        Exigir Geolocalização via GPS nas Batidas
                      </span>
                      <p className="text-[11px] text-slate-500 font-normal">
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
                    className={`w-12 h-6 rounded-full transition-colors relative focus:outline-none ${
                      pontoForm.requireGps ? 'bg-[#10B981]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform shadow-xs ${
                        pontoForm.requireGps ? 'left-6.5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                {/* TOGGLE 2: BIOMETRIA FACIAL E PROVA DE VIVACIDADE */}
                <div className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-xl flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
                      <Camera className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800 text-xs block">
                          Ativar Biometria Facial com Validação de Vivacidade
                        </span>
                        <Badge variant="neutral" size="sm" className="text-[9px]">
                          Opção Corporativa
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500 font-normal">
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
                    className={`w-12 h-6 rounded-full transition-colors relative focus:outline-none ${
                      pontoForm.requireFacialRecognition ? 'bg-[#10B981]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform shadow-xs ${
                        pontoForm.requireFacialRecognition ? 'left-6.5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                {/* TOGGLE 3: REGISTRO PONTO OFFLINE */}
                <div className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-xl flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                      <WifiOff className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800 text-xs block">
                        Permitir Registro de Ponto Offline
                      </span>
                      <p className="text-[11px] text-slate-500 font-normal">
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
                    className={`w-12 h-6 rounded-full transition-colors relative focus:outline-none ${
                      pontoForm.allowOfflineClockIn ? 'bg-[#10B981]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform shadow-xs ${
                        pontoForm.allowOfflineClockIn ? 'left-6.5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

              </div>
            </Card>

            {/* SELETORES NUMÉRICOS E BANCO DE HORAS */}
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-[#1E1B4B]">
                  Tolerâncias e Regras do Banco de Horas
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                
                {/* INPUT TOLERÂNCIA DE ENTRADA/SAÍDA */}
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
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
                      className="w-32 bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-[#2563EB]"
                    />
                    <span className="text-slate-500 font-mono text-xs">minutos (Art. 58 CLT)</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Não serão descontadas nem computadas como jornada extraordinária as variações até o limite estipulado.
                  </p>
                </div>

                {/* SELETOR REGRA DE BANCO DE HORAS */}
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Período de Fechamento do Banco de Horas
                  </label>
                  <select
                    value={pontoForm.bancoHorasRule}
                    onChange={(e) => {
                      setPontoForm({ ...pontoForm, bancoHorasRule: e.target.value });
                      markDirty();
                    }}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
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

        {/* ========================================================================= */}
        {/* TAB 3: PERMISSÕES RBAC & SEGURANÇA */}
        {/* ========================================================================= */}
        {activeTab === 'PERMISSOES' && (
          <div className="space-y-6">
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-[#1E1B4B] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <span>Matriz de Controle de Acesso Baseado em Papéis (RBAC)</span>
                </h2>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl flex justify-between items-center">
                  <div>
                    <span className="font-semibold text-slate-800 block">Administrador de RH (RH_ADMIN)</span>
                    <span className="text-slate-500 text-[11px]">Acesso irrestrito a configurações, ponto, folhas e LGPD.</span>
                  </div>
                  <Badge variant="success" size="sm">Acesso Total</Badge>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl flex justify-between items-center">
                  <div>
                    <span className="font-semibold text-slate-800 block">Gestor de Equipe (GESTOR)</span>
                    <span className="text-slate-500 text-[11px]">Aprovações de atestados e ponto dos liderados diretos.</span>
                  </div>
                  <Badge variant="info" size="sm">Acesso de Liderança</Badge>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl flex justify-between items-center">
                  <div>
                    <span className="font-semibold text-slate-800 block">Colaborador (COLABORADOR)</span>
                    <span className="text-slate-500 text-[11px]">Batida de ponto, espelho pessoal e envio de atestados.</span>
                  </div>
                  <Badge variant="neutral" size="sm">Acesso Pessoal</Badge>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: AUTOMAÇÕES & ALERTAS */}
        {/* ========================================================================= */}
        {activeTab === 'AUTOMACOES' && (
          <div className="space-y-6">
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-[#1E1B4B] flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-amber-500" />
                  <span>Regras de Notificação e Disparos Automáticos</span>
                </h2>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-800 block">Alertar Gestor sobre Excesso de Horas Extras</span>
                    <span className="text-slate-500 text-[11px]">Notifica quando um colaborador excede 2h extras no dia.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={automationsForm.alertManagerOvertime}
                    onChange={(e) => {
                      setAutomationsForm({ ...automationsForm, alertManagerOvertime: e.target.checked });
                      markDirty();
                    }}
                    className="w-4 h-4 text-[#2563EB] rounded focus:ring-blue-500"
                  />
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-800 block">Notificar Faltas Não Justificadas</span>
                    <span className="text-slate-500 text-[11px]">Envia aviso ao RH às 10:00 para ausências sem marcação.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={automationsForm.alertUnjustifiedAbsence}
                    onChange={(e) => {
                      setAutomationsForm({ ...automationsForm, alertUnjustifiedAbsence: e.target.checked });
                      markDirty();
                    }}
                    className="w-4 h-4 text-[#2563EB] rounded focus:ring-blue-500"
                  />
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: INTEGRAÇÕES & API */}
        {/* ========================================================================= */}
        {activeTab === 'INTEGRACOES' && (
          <div className="space-y-6">
            
            {/* CARDS DE STATUS DE CONEXÃO */}
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-[#1E1B4B] flex items-center gap-2">
                  <Plug className="w-4 h-4 text-purple-600" />
                  <span>Integrações com Sistemas de Folha e Comunicação</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Folha de Pagamento */}
                <div className="p-4 bg-white border border-slate-200/80 rounded-xl space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 text-xs">Folha de Pagamento</span>
                    <Badge variant="success" size="sm">Conectado</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono">TOTVS Protheus / Senior ERP</p>
                  <p className="text-[10px] text-slate-400">Última sincronização: Há 15 minutos</p>
                </div>

                {/* Slack */}
                <div className="p-4 bg-white border border-slate-200/80 rounded-xl space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 text-xs">Slack Corporate</span>
                    <Badge variant="success" size="sm">Conectado</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono">#rh-alertas-ponto</p>
                  <p className="text-[10px] text-slate-400">Notificações em tempo real</p>
                </div>

                {/* Webhooks */}
                <div className="p-4 bg-white border border-slate-200/80 rounded-xl space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 text-xs">Webhooks Personalizados</span>
                    <Badge variant="info" size="sm">2 Ativos</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono">https://api.empresa.com/ponto</p>
                  <p className="text-[10px] text-slate-400">Eventos de batida de ponto</p>
                </div>

              </div>
            </Card>

            {/* ÁREA DE GERENCIAMENTO DE API KEY */}
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-[#1E1B4B] flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-500" />
                  <span>Chaves de Autenticação de API (API Keys)</span>
                </h2>
                <p className="text-xs text-slate-500 font-normal mt-0.5">
                  Utilize este token Bearer para autenticar requisições REST da sua empresa.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Token de Produção (Live Key)
                  </label>
                  
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-slate-900 text-slate-200 border border-slate-800 rounded-xl px-3.5 py-2.5 font-mono text-xs flex items-center justify-between shadow-2xs">
                      <span>{showApiKey ? apiKey : '••••••••••••••••••••••••••••••••••••••••'}</span>
                      
                      <button
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="text-slate-400 hover:text-white transition-colors"
                        title={showApiKey ? 'Ocultar Token' : 'Exibir Token'}
                      >
                        {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    <button
                      onClick={handleCopyApiKey}
                      className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-300 font-semibold text-xs flex items-center gap-1.5 transition-colors"
                    >
                      {copiedToken ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedToken ? 'Copiado!' : 'Copiar'}</span>
                    </button>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleGenerateNewApiKey}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regerar Nova Chave de API</span>
                  </button>
                </div>
              </div>
            </Card>

          </div>
        )}

      </div>

      {/* BARRA DE AÇÕES FLUTUANTE NO RODAPÉ (BOTTOM ACTION BAR EXIBIDA AO EDITAR) */}
      {isDirty && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[#1E1B4B] text-white px-6 py-3.5 rounded-2xl shadow-xl border border-indigo-900 flex items-center gap-6 animate-slideUp">
          <div className="flex items-center gap-2.5 text-xs font-medium">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>Você possui alterações não salvas nas configurações corporativas.</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleResetSettings}
              className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Descartar</span>
            </button>

            <button
              onClick={handleSaveSettings}
              className="px-4 py-1.5 bg-[#10B981] hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Salvar Alterações</span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default CompanySettingsScreen;
