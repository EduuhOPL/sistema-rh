import { useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { CompanyFormData, PontoPolicyFormData } from './types';

const EMPTY_COMPANY_FORM: CompanyFormData = {
  razaoSocial: '',
  nomeFantasia: '',
  cnpj: '',
  inscricaoEstadual: '',
  logradouro: '',
  numero: '',
  bairro: '',
  cidade: '',
  uf: '',
  cep: '',
  filiais: [],
};

const DEFAULT_PONTO_FORM: PontoPolicyFormData = {
  requireGps: true,
  requireFacialRecognition: false,
  allowOfflineClockIn: true,
  toleranceMinutes: 10,
  bancoHorasRule: 'MENSAL',
  overtimeLimitDaily: 2,
  automaticallyApproveOnTime: true,
};

export function useCompanySettings() {
  const { profile } = useAuth();
  const [companyForm, setCompanyForm] = useState<CompanyFormData>(EMPTY_COMPANY_FORM);
  const [pontoForm, setPontoForm] = useState<PontoPolicyFormData>(DEFAULT_PONTO_FORM);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const fetchCompany = useCallback(async () => {
    setLoading(true);

    if (!isSupabaseConfigured || !profile?.id) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('company_id, companies(*)')
      .eq('id', profile.id)
      .single();

    if (error || !data?.companies) {
      console.warn('Não foi possível carregar os dados da empresa:', error);
      setLoading(false);
      return;
    }

    const company: any = data.companies;
    const endereco = company.endereco || {};
    setCompanyId(company.id);
    setCompanyForm({
      razaoSocial: company.razao_social || '',
      nomeFantasia: company.nome_fantasia || '',
      cnpj: company.cnpj || '',
      inscricaoEstadual: company.inscricao_estadual || '',
      logradouro: endereco.logradouro || '',
      numero: endereco.numero || '',
      bairro: endereco.bairro || '',
      cidade: endereco.cidade || '',
      uf: endereco.uf || '',
      cep: endereco.cep || '',
      filiais: [],
    });
    setPontoForm((prev) => ({
      ...prev,
      toleranceMinutes: company.tolerance_minutes ?? prev.toleranceMinutes,
      requireGps: company.geofence_enabled ?? prev.requireGps,
    }));
    setLoading(false);
  }, [profile?.id]);

  useEffect(() => {
    fetchCompany();
  }, [fetchCompany]);

  const saveCompanySettings = async (): Promise<boolean> => {
    if (!isSupabaseConfigured || !companyId) return false;

    setSaving(true);
    const { error } = await supabase
      .from('companies')
      .update({
        razao_social: companyForm.razaoSocial,
        nome_fantasia: companyForm.nomeFantasia,
        cnpj: companyForm.cnpj,
        inscricao_estadual: companyForm.inscricaoEstadual,
        endereco: {
          logradouro: companyForm.logradouro,
          numero: companyForm.numero,
          bairro: companyForm.bairro,
          cidade: companyForm.cidade,
          uf: companyForm.uf,
          cep: companyForm.cep,
        },
        tolerance_minutes: pontoForm.toleranceMinutes,
        geofence_enabled: pontoForm.requireGps,
      })
      .eq('id', companyId);

    setSaving(false);

    if (error) {
      console.error('Erro ao salvar configurações da empresa:', error);
      return false;
    }
    return true;
  };

  return {
    companyForm,
    setCompanyForm,
    pontoForm,
    setPontoForm,
    loading,
    saving,
    saveCompanySettings,
    refetch: fetchCompany,
  };
}
