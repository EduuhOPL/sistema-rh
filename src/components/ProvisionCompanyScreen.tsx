import React, { useState } from 'react';
import { Building2, UserPlus, ShieldCheck, ExternalLink } from 'lucide-react';
import { Card, Button, Input, PageHeader, Badge } from './ui';
import { supabase } from '../lib/supabaseClient';
import { useUIStore } from '../store/useUIStore';

interface ProvisionFormData {
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  adminEmail: string;
  adminFullName: string;
  adminCargo: string;
}

const EMPTY_FORM: ProvisionFormData = {
  razaoSocial: '',
  nomeFantasia: '',
  cnpj: '',
  adminEmail: '',
  adminFullName: '',
  adminCargo: 'Administrador de RH',
};

interface ProvisionResult {
  company_id: string;
  admin_user_id: string;
  nome_fantasia: string;
}

export const ProvisionCompanyScreen: React.FC = () => {
  const [form, setForm] = useState<ProvisionFormData>(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<ProvisionResult | null>(null);

  const updateField = (field: keyof ProvisionFormData) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setLastResult(null);

    const { data, error } = await supabase.rpc('provision_client_company', {
      p_admin_email: form.adminEmail.trim().toLowerCase(),
      p_razao_social: form.razaoSocial.trim(),
      p_nome_fantasia: form.nomeFantasia.trim(),
      p_cnpj: form.cnpj.trim(),
      p_admin_full_name: form.adminFullName.trim(),
      p_admin_cargo: form.adminCargo.trim() || 'Administrador de RH',
    });

    setIsSubmitting(false);

    if (error) {
      useUIStore.getState().addNotification({
        type: 'error',
        title: 'Não foi possível provisionar a empresa',
        message: error.message,
      });
      return;
    }

    setLastResult(data as ProvisionResult);
    setForm(EMPTY_FORM);
    useUIStore.getState().addNotification({
      type: 'success',
      title: 'Empresa provisionada com sucesso!',
      message: `${(data as ProvisionResult).nome_fantasia} já pode fazer login com a conta cadastrada.`,
    });
  };

  return (
    <div className="space-y-6 font-sans text-ink max-w-3xl mx-auto pb-12">
      <PageHeader
        title="Provisionar Empresa Cliente"
        subtitle="Ferramenta restrita ao dono da plataforma — cria a empresa e o perfil de administrador de RH atomicamente."
        badge={<Badge variant="info" size="sm">Acesso Restrito</Badge>}
      />

      <Card className="p-5 space-y-3 border-accent/20 bg-accent-soft/30">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-accent-soft text-accent mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 text-xs text-ink-muted leading-relaxed">
            <p className="font-bold text-ink text-sm">Antes de preencher este formulário</p>
            <p>
              1. Crie a conta de login do administrador da empresa cliente no painel do Supabase:{' '}
              <span className="font-mono text-ink">Authentication → Users → Add User</span> (defina um e-mail e uma
              senha temporária, marque "Auto Confirm User").
            </p>
            <p>2. Volte aqui e preencha os dados abaixo com o mesmo e-mail usado no passo 1.</p>
          </div>
        </div>
      </Card>

      <Card className="p-6 space-y-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-ink-muted uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5" />
              <span>Dados da Empresa</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Razão Social"
                required
                value={form.razaoSocial}
                onChange={updateField('razaoSocial')}
                placeholder="Empresa Cliente Tecnologia Ltda."
              />
              <Input
                label="Nome Fantasia"
                required
                value={form.nomeFantasia}
                onChange={updateField('nomeFantasia')}
                placeholder="Empresa Cliente"
              />
            </div>
            <Input
              label="CNPJ"
              required
              value={form.cnpj}
              onChange={updateField('cnpj')}
              placeholder="00.000.000/0001-00"
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-line">
            <div className="flex items-center gap-2 text-xs font-bold text-ink-muted uppercase tracking-wider pt-3">
              <UserPlus className="w-3.5 h-3.5" />
              <span>Administrador de RH da Empresa</span>
            </div>
            <Input
              label="E-mail (o mesmo criado no Supabase Authentication)"
              type="email"
              required
              value={form.adminEmail}
              onChange={updateField('adminEmail')}
              placeholder="admin@empresacliente.com.br"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Nome Completo"
                required
                value={form.adminFullName}
                onChange={updateField('adminFullName')}
                placeholder="Nome do administrador"
              />
              <Input
                label="Cargo"
                value={form.adminCargo}
                onChange={updateField('adminCargo')}
                placeholder="Administrador de RH"
              />
            </div>
          </div>

          <Button type="submit" variant="primary" size="md" disabled={isSubmitting} className="w-full font-bold">
            {isSubmitting ? 'Provisionando...' : 'Provisionar Empresa'}
          </Button>
        </form>
      </Card>

      {lastResult && (
        <Card className="p-5 space-y-2 border-ok/30 bg-ok-soft/30">
          <p className="text-xs font-bold text-ok flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            {lastResult.nome_fantasia} provisionada
          </p>
          <p className="text-[11px] text-ink-muted font-mono">Empresa: {lastResult.company_id}</p>
          <p className="text-[11px] text-ink-muted font-mono">Admin: {lastResult.admin_user_id}</p>
          <a
            href="https://supabase.com/dashboard"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline pt-1"
          >
            Abrir painel do Supabase
            <ExternalLink className="w-3 h-3" />
          </a>
        </Card>
      )}
    </div>
  );
};

export default ProvisionCompanyScreen;
