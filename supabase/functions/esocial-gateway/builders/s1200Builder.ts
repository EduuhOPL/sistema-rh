// ==============================================================================
// CONSTRUTOR DE XML: EVENTO S-1200 (Remuneração de Trabalhador RGPS)
// eSocial Layout Versão S-1.2 / S-1.3
// ==============================================================================

import { generateESocialEventId } from './s2200Builder.ts';

export interface PayslipRubricItem {
  rubric_code: string;
  description: string;
  item_type: 'PROVENTO' | 'DESCONTO' | 'INFORMATIVA';
  reference_quantity?: number;
  amount: number;
}

export interface S1200InputData {
  company: {
    id: string;
    razao_social: string;
    cnpj: string;
  };
  profile: {
    id: string;
    full_name: string;
    cpf?: string;
    birth_date?: string;
  };
  payslip: {
    id: string;
    reference_year: number;
    reference_month: number;
    base_salary: number;
    total_earnings: number;
    total_deductions: number;
    net_salary: number;
    items?: PayslipRubricItem[];
  };
  environment?: '1' | '2'; // 1=Produção, 2=Produção Restrita (Homologação)
}

/**
 * Constrói o XML oficial do evento S-1200 a partir dos dados de Folha de Pagamento do Supabase.
 */
export function buildS1200Xml(data: S1200InputData): string {
  const missing: string[] = [];
  if (!data.profile.cpf) missing.push('CPF do colaborador');
  if (!data.profile.birth_date) missing.push('data de nascimento do colaborador');
  if (!data.payslip.items || data.payslip.items.length === 0) missing.push('rubricas de remuneração da folha');
  if (missing.length > 0) {
    throw new Error(
      `Dados obrigatórios ausentes para gerar o evento S-1200: ${missing.join(', ')}. Complete o cadastro e feche a competência de folha antes de gerar o evento.`
    );
  }

  const cleanCnpj = data.company.cnpj.replace(/\D/g, '');
  const cleanCpf = data.profile.cpf!.replace(/\D/g, '').padStart(11, '0');
  const birthDate = data.profile.birth_date!;
  const eventId = generateESocialEventId(cleanCnpj, true);
  const tpAmb = data.environment || '1';

  const pad = (n: number) => String(n).padStart(2, '0');
  const perApur = `${data.payslip.reference_year}-${pad(data.payslip.reference_month)}`;
  const ideDmDev = `DEV_${data.payslip.id.slice(0, 24)}`;
  const employeeName = data.profile.full_name.trim().toUpperCase();
  const items = data.payslip.items!;

  const itensRemunXml = items
    .map((item) => {
      const rubricCode = item.rubric_code || '1000';
      const vrRubr = Number(item.amount || 0).toFixed(2);
      const qtdRubr = item.reference_quantity ? `<qtdRubr>${Number(item.reference_quantity).toFixed(2)}</qtdRubr>` : '';
      return `              <itensRemun>
                <codRubr>${rubricCode}</codRubr>
                <ideTabRubr>TAB01</ideTabRubr>
                ${qtdRubr}
                <vrRubr>${vrRubr}</vrRubr>
                <indApurIR>0</indApurIR>
              </itensRemun>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<eSocial xmlns="http://www.esocial.gov.br/schema/evt/evtRemun/v_S_01_02_00">
  <evtRemun Id="${eventId}">
    <ideEvento>
      <indRetif>1</indRetif>
      <perApur>${perApur}</perApur>
      <tpAmb>${tpAmb}</tpAmb>
      <procEmi>1</procEmi>
      <verProc>CoreRH_v4.2</verProc>
    </ideEvento>
    <ideEmpregador>
      <tpInsc>1</tpInsc>
      <nrInsc>${cleanCnpj}</nrInsc>
    </ideEmpregador>
    <ideTrabalhador>
      <cpfTrab>${cleanCpf}</cpfTrab>
      <infoComplem>
        <nmTrab>${employeeName}</nmTrab>
        <dtNascto>${birthDate}</dtNascto>
      </infoComplem>
    </ideTrabalhador>
    <dmDev>
      <ideDmDev>${ideDmDev}</ideDmDev>
      <codCateg>101</codCateg>
      <infoPerApur>
        <ideEstabLot>
          <tpInsc>1</tpInsc>
          <nrInsc>${cleanCnpj}</nrInsc>
          <codLotacao>01</codLotacao>
          <remunPerApur>
            <matricula>${data.profile.id.slice(0, 30)}</matricula>
${itensRemunXml}
          </remunPerApur>
        </ideEstabLot>
      </infoPerApur>
    </dmDev>
  </evtRemun>
</eSocial>`;
}
