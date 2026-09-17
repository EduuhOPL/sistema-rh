import React from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Building2, Layers } from 'lucide-react';
import { CompanyFormData } from './types';

interface CompanyTabProps {
  companyForm: CompanyFormData;
  onChange: (form: CompanyFormData) => void;
}

export const CompanyTab: React.FC<CompanyTabProps> = ({ companyForm, onChange }) => (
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
            onChange={(e) => onChange({ ...companyForm, razaoSocial: e.target.value })}
            className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="block font-medium text-ink mb-1">Nome Fantasia</label>
          <input
            type="text"
            value={companyForm.nomeFantasia}
            onChange={(e) => onChange({ ...companyForm, nomeFantasia: e.target.value })}
            className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="block font-medium text-ink mb-1">CNPJ Matriz</label>
          <input
            type="text"
            value={companyForm.cnpj}
            onChange={(e) => onChange({ ...companyForm, cnpj: e.target.value })}
            className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink font-mono focus:outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="block font-medium text-ink mb-1">Inscrição Estadual</label>
          <input
            type="text"
            value={companyForm.inscricaoEstadual}
            onChange={(e) => onChange({ ...companyForm, inscricaoEstadual: e.target.value })}
            className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink font-mono focus:outline-none focus:border-accent"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block font-medium text-ink mb-1">Logradouro</label>
          <input
            type="text"
            value={companyForm.logradouro}
            onChange={(e) => onChange({ ...companyForm, logradouro: e.target.value })}
            placeholder="Ex: Avenida Paulista"
            className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="block font-medium text-ink mb-1">Número</label>
          <input
            type="text"
            value={companyForm.numero}
            onChange={(e) => onChange({ ...companyForm, numero: e.target.value })}
            className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="block font-medium text-ink mb-1">Bairro</label>
          <input
            type="text"
            value={companyForm.bairro}
            onChange={(e) => onChange({ ...companyForm, bairro: e.target.value })}
            className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="block font-medium text-ink mb-1">Cidade</label>
          <input
            type="text"
            value={companyForm.cidade}
            onChange={(e) => onChange({ ...companyForm, cidade: e.target.value })}
            className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="block font-medium text-ink mb-1">UF</label>
          <input
            type="text"
            value={companyForm.uf}
            onChange={(e) => onChange({ ...companyForm, uf: e.target.value.toUpperCase().slice(0, 2) })}
            maxLength={2}
            className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink font-mono focus:outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="block font-medium text-ink mb-1">CEP</label>
          <input
            type="text"
            value={companyForm.cep}
            onChange={(e) => onChange({ ...companyForm, cep: e.target.value })}
            placeholder="00000-000"
            className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink font-mono focus:outline-none focus:border-accent"
          />
        </div>
      </div>
    </Card>

    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-line">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Layers className="w-4 h-4 text-accent" />
          <span>Filiais e Unidades de Trabalho ({companyForm.filiais.length})</span>
        </h2>
        <Button variant="outline" size="sm" className="font-semibold text-xs" disabled title="Cadastro de filiais ainda não disponível">
          + Nova Filial
        </Button>
      </div>

      {companyForm.filiais.length === 0 ? (
        <p className="text-xs text-ink-muted text-center py-6">
          Suporte a múltiplas filiais ainda não disponível — a empresa opera hoje como uma única unidade.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {companyForm.filiais.map((filial) => (
            <div key={filial.id} className="p-4 bg-app-raised border border-line rounded-xl space-y-2 text-xs">
              <span className="font-semibold text-ink block">{filial.nome}</span>
              <span className="text-[11px] font-mono text-ink-muted block tabular-nums">CNPJ: {filial.cnpj}</span>
              <span className="text-[11px] text-ink-muted block">{filial.cidade}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  </div>
);
