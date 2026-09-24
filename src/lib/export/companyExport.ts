import { supabase } from '../supabaseClient';
import { fetchAllRows } from '../supabasePaging';

/**
 * Exportacao completa dos dados da empresa (direito do cliente ao fim do contrato / portabilidade).
 * Le pelas mesmas permissoes (RLS) do usuario logado: so RH_ADMIN com MFA enxerga tudo. Se uma tabela
 * falhar, isso aparece em `falhas` no proprio arquivo (nunca vira "lista vazia" silenciosa).
 * Fora do pacote de proposito: PIN, dispositivos, limites de taxa, filas internas e cobranca da plataforma.
 */
export interface ExportTable {
  /** nome no arquivo exportado */
  name: string;
  /** tabela ou view lida (perfis vem da view, que ja aplica a mascara de campos sensiveis) */
  source: string;
}

export const EXPORT_TABLES: ExportTable[] = [
  { name: 'empresa', source: 'companies' },
  { name: 'colaboradores', source: 'profiles_detail' },
  { name: 'registros_de_ponto', source: 'time_logs' },
  { name: 'tratamentos_de_ponto', source: 'time_adjustments' },
  { name: 'documentos', source: 'documents' },
  { name: 'avaliacoes', source: 'evaluations' },
  { name: 'metas_pdi', source: 'pdi_goals' },
  { name: 'pesquisas_de_clima', source: 'climate_surveys' },
  { name: 'ferias', source: 'vacation_requests' },
  { name: 'treinamentos', source: 'trainings' },
  { name: 'modulos_de_treinamento', source: 'training_modules' },
  { name: 'treinamentos_por_colaborador', source: 'user_trainings' },
  { name: 'catalogo_de_beneficios', source: 'benefits_catalog' },
  { name: 'beneficios_por_colaborador', source: 'employee_benefits' },
  { name: 'competencias_folha', source: 'payroll_runs' },
  { name: 'holerites', source: 'payslips' },
  { name: 'itens_de_holerite', source: 'payslip_items' },
  { name: 'eventos_esocial', source: 'esocial_events' },
  { name: 'vagas', source: 'job_openings' },
  { name: 'candidaturas', source: 'candidate_applications' },
  { name: 'trilhas_de_carreira', source: 'career_tracks' },
  { name: 'competencias', source: 'competencies' },
  { name: 'competencias_por_colaborador', source: 'employee_competencies' },
  { name: 'planos_de_sucessao', source: 'succession_plans' },
  { name: 'diversidade', source: 'diversity_demographics' },
  { name: 'feedbacks_da_gestao', source: 'employee_feedbacks' },
  { name: 'solicitacoes_lgpd', source: 'data_subject_requests' },
  { name: 'trilha_de_auditoria', source: 'audit_logs' },
];

export interface CollectResult {
  dados: Record<string, unknown[]>;
  totais: Record<string, number>;
  falhas: Array<{ tabela: string; erro: string }>;
}

/** Percorre as tabelas; falha de uma tabela e registrada e as demais continuam. */
export async function collectCompanyData(
  fetchTable: (source: string) => Promise<unknown[]>,
  tables: ExportTable[] = EXPORT_TABLES,
  onProgress?: (done: number, total: number, current: string) => void,
): Promise<CollectResult> {
  const result: CollectResult = { dados: {}, totais: {}, falhas: [] };
  for (let i = 0; i < tables.length; i++) {
    const t = tables[i];
    onProgress?.(i, tables.length, t.name);
    try {
      const rows = await fetchTable(t.source);
      result.dados[t.name] = rows;
      result.totais[t.name] = rows.length;
    } catch (err: any) {
      result.dados[t.name] = [];
      result.totais[t.name] = 0;
      result.falhas.push({ tabela: t.name, erro: err?.message || 'erro desconhecido' });
    }
  }
  onProgress?.(tables.length, tables.length, '');
  return result;
}

const fetchFromSupabase = (source: string) =>
  fetchAllRows<unknown>((from, to) => supabase.from(source).select('*').order('id').range(from, to), { maxRows: 500_000 });

const SIGNED_URL_DAYS = 7;

/** Acrescenta a cada documento um link temporario de download (7 dias) para o arquivo original. */
async function attachDocumentLinks(rows: any[], falhas: CollectResult['falhas']): Promise<void> {
  const withPath = rows.filter((r) => typeof r?.file_url === 'string' && r.file_url && !/^https?:/i.test(r.file_url));
  for (let i = 0; i < withPath.length; i += 100) {
    const batch = withPath.slice(i, i + 100);
    const { data, error } = await supabase.storage
      .from('hr-documents')
      .createSignedUrls(batch.map((r) => r.file_url), SIGNED_URL_DAYS * 86_400);
    if (error) {
      falhas.push({ tabela: 'documentos (links de download)', erro: error.message });
      return;
    }
    (data ?? []).forEach((item, idx) => {
      batch[idx].download_url = item.signedUrl ?? null;
      batch[idx].download_erro = item.error ?? null;
    });
  }
}

export interface CompanyExportFile {
  formato: string;
  exportado_em: string;
  exportado_por: string;
  aviso: string;
  totais: Record<string, number>;
  falhas: CollectResult['falhas'];
  dados: Record<string, unknown[]>;
}

export async function buildCompanyExport(
  exportedBy: string,
  onProgress?: (done: number, total: number, current: string) => void,
): Promise<CompanyExportFile> {
  const result = await collectCompanyData(fetchFromSupabase, EXPORT_TABLES, onProgress);
  await attachDocumentLinks(result.dados['documentos'] as any[], result.falhas);
  return {
    formato: 'gridrh-exportacao-empresa/v1',
    exportado_em: new Date().toISOString(),
    exportado_por: exportedBy,
    aviso:
      `Arquivo com dados pessoais e sensíveis (LGPD): guarde em local seguro e restrito. Os links de download dos documentos expiram em ${SIGNED_URL_DAYS} dias. ` +
      'Campos sensíveis e salários só aparecem para quem tem permissão de RH.',
    totais: result.totais,
    falhas: result.falhas,
    dados: result.dados,
  };
}
