import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import {
  Gift,
  HeartPulse,
  Utensils,
  Bus,
  Smile,
  Dumbbell,
  Download,
  Plus,
  CheckCircle2,
  Users,
  Clock,
} from 'lucide-react';
import { BenefitCategory } from '../types/rh';
import { useBenefitsData, useMyBenefitEnrollments, usePendingBenefitApprovals } from './benefits/useBenefitsData';

const EMPTY_FORM = {
  name: '',
  category: 'ALIMENTACAO_REFEICAO' as BenefitCategory,
  provider_name: '',
  cost_company: '',
  cost_employee: '',
  employee_discount_percentage: '',
  description: '',
};

export const BenefitsManagementScreen: React.FC = () => {
  const { profile } = useAuth();
  const isGestor = profile?.role === 'GESTOR' || profile?.role === 'RH_ADMIN';

  const { benefits, loading, createBenefit } = useBenefitsData();
  const { enrollments, requestEnrollment } = useMyBenefitEnrollments(profile?.id);
  const { pendingRequests, error: pendingRequestsError, refresh: refreshPendingRequests, reviewEnrollment } = usePendingBenefitApprovals(isGestor);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [requestingBenefitId, setRequestingBenefitId] = useState<string | null>(null);

  const totalCostCompany = benefits.reduce((acc, b) => acc + (b.cost_company * (b.enrolled_count || 0)), 0);
  const totalCostEmployee = benefits.reduce((acc, b) => acc + (b.cost_employee * (b.enrolled_count || 0)), 0);

  const getCategoryIcon = (category: BenefitCategory) => {
    switch (category) {
      case 'SAUDE': return <HeartPulse className="w-4 h-4 text-red-500" />;
      case 'ALIMENTACAO_REFEICAO': return <Utensils className="w-4 h-4 text-amber-500" />;
      case 'TRANSPORTE': return <Bus className="w-4 h-4 text-blue-500" />;
      case 'ODONTOLOGICO': return <Smile className="w-4 h-4 text-teal-500" />;
      case 'BEM_ESTAR': return <Dumbbell className="w-4 h-4 text-purple-500" />;
      default: return <Gift className="w-4 h-4 text-slate-500" />;
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleCreateBenefit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await createBenefit({
        name: form.name,
        category: form.category,
        provider_name: form.provider_name,
        cost_company: Number(form.cost_company) || 0,
        cost_employee: Number(form.cost_employee) || 0,
        employee_discount_percentage: form.employee_discount_percentage ? Number(form.employee_discount_percentage) : undefined,
        description: form.description || undefined,
      });
      setIsModalOpen(false);
      setForm(EMPTY_FORM);
      showToast(`Benefício ${form.name} cadastrado com sucesso!`);
    } catch (err: any) {
      showToast(err?.message || 'Não foi possível cadastrar o benefício.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestEnrollment = async (benefitId: string, benefitName: string) => {
    setRequestingBenefitId(benefitId);
    try {
      await requestEnrollment(benefitId);
      showToast(`Solicitação de adesão a "${benefitName}" enviada para aprovação!`);
    } catch (err: any) {
      showToast(err?.message || 'Não foi possível enviar a solicitação.');
    } finally {
      setRequestingBenefitId(null);
    }
  };

  const handleReview = async (id: string, status: 'ATIVO' | 'RECUSADO') => {
    try {
      await reviewEnrollment({ id, status, reviewerId: profile!.id, reviewerEmail: profile!.email });
      showToast(status === 'ATIVO' ? 'Adesão aprovada com sucesso!' : 'Adesão recusada.');
    } catch (err: any) {
      showToast(err?.message || 'Não foi possível processar a solicitação.');
    }
  };

  return (
    <div className="space-y-6 font-sans text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="p-2 bg-amber-50 text-amber-600 rounded border border-amber-100">
              <Gift className="w-5 h-5" />
            </span>
            Gestão de Benefícios Corporativos
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isGestor
              ? 'Administração de planos, co-participação, rateio de custos e aprovação de adesões.'
              : 'Consulte o catálogo de benefícios disponíveis e solicite sua adesão.'}
          </p>
        </div>

        {isGestor && (
          <div className="flex items-center gap-3">
            <Button size="sm" variant="outline" onClick={() => showToast('Arquivo de conciliação para operadoras gerado!')}>
              <Download className="w-4 h-4 mr-1.5" />
              Exportar Pedido às Operadoras
            </Button>
            <Button size="sm" variant="primary" onClick={() => setIsModalOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" />
              Novo Benefício
            </Button>
          </div>
        )}
      </div>

      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded text-xs flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {isGestor && (
        <>
          {/* KPIs de Custos de Benefícios */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-4 bg-white border-slate-200">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Investimento Empresa / Mês</span>
              <p className="text-lg font-extrabold text-slate-800 font-mono mt-1">
                R$ {totalCostCompany.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </Card>
            <Card className="p-4 bg-white border-slate-200">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Desconto Colaboradores</span>
              <p className="text-lg font-extrabold text-amber-600 font-mono mt-1">
                R$ {totalCostEmployee.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </Card>
            <Card className="p-4 bg-white border-slate-200">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Benefícios Ativos</span>
              <p className="text-lg font-extrabold text-accent font-mono mt-1">
                {benefits.length} Programas
              </p>
            </Card>
          </div>

          {/* FILA DE APROVAÇÃO DE ADESÕES */}
          <Card className="p-5 space-y-3">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              Adesões Pendentes de Aprovação ({pendingRequests.length})
            </h2>

            {pendingRequestsError ? (
              <div className="bg-crit-soft border border-crit/20 text-crit-text p-3 rounded-lg text-xs flex items-center justify-between gap-3">
                <span>Erro ao carregar adesões pendentes: {pendingRequestsError}</span>
                <Button size="sm" variant="outline" onClick={() => refreshPendingRequests()}>
                  Tentar novamente
                </Button>
              </div>
            ) : pendingRequests.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">Nenhuma solicitação de adesão pendente.</p>
            ) : (
              <div className="space-y-2">
                {pendingRequests.map((req) => (
                  <div key={req.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="font-bold text-slate-800 block">{req.employeeName}</span>
                      <span className="text-slate-500">
                        Quer aderir a <strong className="text-slate-700">{req.benefitName}</strong>
                        {req.costEmployee > 0 && ` (co-participação R$ ${req.costEmployee.toFixed(2)})`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 justify-end shrink-0">
                      <button onClick={() => handleReview(req.id, 'RECUSADO')} className="px-3 py-1.5 rounded-md text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200">
                        Recusar
                      </button>
                      <button onClick={() => handleReview(req.id, 'ATIVO')} className="px-3 py-1.5 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover">
                        Aprovar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      {loading && <p className="text-xs text-slate-500 text-center py-8">Carregando...</p>}

      {!loading && benefits.length === 0 && (
        <div className="p-8 bg-white border border-dashed border-slate-200 rounded-xl text-center">
          <p className="text-sm font-bold text-slate-800">Nenhum benefício cadastrado ainda.</p>
        </div>
      )}

      {/* Grade de Benefícios */}
      {!loading && benefits.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {benefits.map((b) => {
            const myEnrollment = enrollments[b.id];

            return (
              <Card key={b.id} className="p-5 bg-white border-slate-200 space-y-4 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-slate-50 rounded border border-slate-100">
                      {getCategoryIcon(b.category)}
                    </span>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">{b.name}</h3>
                      <p className="text-xs text-slate-500 font-medium">{b.provider_name}</p>
                    </div>
                  </div>
                  <Badge variant={b.is_active ? 'success' : 'outline'}>{b.is_active ? 'Ativo' : 'Inativo'}</Badge>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2">{b.description}</p>

                <div className="bg-slate-50 p-3 rounded border border-slate-100 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Custo Empresa</span>
                    <strong className="font-mono text-slate-800">R$ {b.cost_company.toFixed(2)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Co-participação</span>
                    <strong className="font-mono text-amber-600">R$ {b.cost_employee.toFixed(2)}</strong>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 gap-2">
                  {isGestor && (
                    <span className="flex items-center gap-1 shrink-0">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {b.enrolled_count} colaboradores
                    </span>
                  )}

                  {!myEnrollment && (
                    <button
                      onClick={() => handleRequestEnrollment(b.id, b.name)}
                      disabled={requestingBenefitId === b.id}
                      className="ml-auto px-3 py-1.5 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover disabled:opacity-60"
                    >
                      {requestingBenefitId === b.id ? 'Enviando...' : 'Aderir'}
                    </button>
                  )}
                  {myEnrollment?.status === 'PENDENTE' && (
                    <Badge variant="warning" size="sm" className="ml-auto">Aguardando Aprovação</Badge>
                  )}
                  {myEnrollment?.status === 'ATIVO' && (
                    <Badge variant="success" size="sm" className="ml-auto">Você Aderiu</Badge>
                  )}
                  {myEnrollment?.status === 'RECUSADO' && (
                    <button
                      onClick={() => handleRequestEnrollment(b.id, b.name)}
                      disabled={requestingBenefitId === b.id}
                      className="ml-auto px-3 py-1.5 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover disabled:opacity-60"
                    >
                      Recusado — Solicitar Novamente
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-lg rounded-lg p-6 shadow-lg space-y-4 text-slate-800 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-800">Novo Benefício</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-800">✕</button>
            </div>

            <form onSubmit={handleCreateBenefit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Nome do Benefício *</label>
                <input
                  type="text" required value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Categoria</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as BenefitCategory })}
                    className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-accent"
                  >
                    <option value="ALIMENTACAO_REFEICAO">Alimentação/Refeição</option>
                    <option value="SAUDE">Saúde</option>
                    <option value="ODONTOLOGICO">Odontológico</option>
                    <option value="TRANSPORTE">Transporte</option>
                    <option value="BEM_ESTAR">Bem-estar</option>
                    <option value="SEGURO_VIDA">Seguro de Vida</option>
                    <option value="OUTROS">Outros</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Operadora/Fornecedor *</label>
                  <input
                    type="text" required value={form.provider_name}
                    onChange={(e) => setForm({ ...form, provider_name: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Custo Empresa (R$)</label>
                  <input
                    type="number" step="0.01" value={form.cost_company}
                    onChange={(e) => setForm({ ...form, cost_company: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs text-slate-800 font-mono focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Co-participação (R$)</label>
                  <input
                    type="number" step="0.01" value={form.cost_employee}
                    onChange={(e) => setForm({ ...form, cost_employee: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs text-slate-800 font-mono focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Descrição</label>
                <textarea
                  rows={2} value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded p-2.5 text-xs text-slate-800 resize-none focus:outline-none focus:border-accent"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 rounded-md">
                  Cancelar
                </button>
                <button type="submit" disabled={isSaving} className="px-4 py-2 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-xs transition-colors disabled:opacity-60">
                  {isSaving ? 'Salvando...' : 'Cadastrar Benefício'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
