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
  ShieldCheck,
  Dumbbell,
  DollarSign,
  Download,
  Plus,
  CheckCircle2,
  Users,
  Building2
} from 'lucide-react';
import { BenefitItem, BenefitCategory } from '../types/rh';

export const BenefitsManagementScreen: React.FC = () => {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'CATALOGO' | 'CUSTOS'>('CATALOGO');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [benefits, setBenefits] = useState<BenefitItem[]>([
    {
      id: 'ben-1',
      name: 'Vale Refeição & Alimentação',
      category: 'ALIMENTACAO_REFEICAO',
      provider_name: 'Ticket Refeição Flex',
      cost_company: 850.00,
      cost_employee: 0.00,
      description: 'Cartão bandeirado com flexibilidade entre supermercado e restaurantes.',
      is_active: true,
      enrolled_count: 54,
    },
    {
      id: 'ben-2',
      name: 'Plano de Saúde Nacional Premium',
      category: 'SAUDE',
      provider_name: 'Bradesco Saúde Top Nacional',
      cost_company: 620.00,
      cost_employee: 130.00,
      description: 'Cobertura completa ambulatorial + hospitalar com quarto privativo.',
      is_active: true,
      enrolled_count: 48,
    },
    {
      id: 'ben-3',
      name: 'Plano Odontológico Completo',
      category: 'ODONTOLOGICO',
      provider_name: 'OdontoPrev Master',
      cost_company: 45.00,
      cost_employee: 0.00,
      description: 'Prevenção, clínica geral, endodontia e ortodontia sem carência.',
      is_active: true,
      enrolled_count: 42,
    },
    {
      id: 'ben-4',
      name: 'Vale Transporte Urbano',
      category: 'TRANSPORTE',
      provider_name: 'SPTrans / EMTU',
      cost_company: 280.00,
      cost_employee: 0.00,
      employee_discount_percentage: 6,
      description: 'Desconto legal de até 6% do salário base ou valor total consumido.',
      is_active: true,
      enrolled_count: 22,
    },
    {
      id: 'ben-5',
      name: 'Gympass / TotalPass (Academia)',
      category: 'BEM_ESTAR',
      provider_name: 'Wellhub (Gympass)',
      cost_company: 50.00,
      cost_employee: 29.90,
      description: 'Acesso a milhares de academias e estúdios em todo o Brasil.',
      is_active: true,
      enrolled_count: 36,
    },
  ]);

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
            Administração de planos de saúde, vale refeição/transporte, co-participação e rateio de custos.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button size="sm" variant="secondary" onClick={() => showToast('Arquivo de conciliação para operadoras gerado!')}>
            <Download className="w-4 h-4 mr-1.5" />
            Exportar Pedido às Operadoras
          </Button>
        </div>
      </div>

      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded text-xs flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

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

      {/* Grade de Benefícios */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {benefits.map((b) => (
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
              <Badge variant="success">Ativo</Badge>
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

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                {b.enrolled_count} colaboradores
              </span>
              <Button size="sm" variant="outline" onClick={() => showToast(`Benefício ${b.name} editado.`)}>
                Editar
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
