import { ESocialEventRecord } from '../../services/esocialIntegrationService';
import { Payslip } from '../../types/rh';
import { CalendarEventItem } from '../../services/calendarSyncService';

export const INITIAL_ESOCIAL_EVENTS: ESocialEventRecord[] = [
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
];

export const MOCK_PAYSLIPS: Payslip[] = [
  {
    id: 'hol-001',
    user_id: 'c3333333-3333-3333-3333-333333333333',
    employee_name: 'Eduardo Souza',
    employee_cpf: '333.444.555-66',
    employee_cargo: 'Engenheiro de Software Senior',
    employee_departamento: 'Tecnologia da Informação',
    reference_year: 2026,
    reference_month: 8,
    base_salary: 8000.0,
    total_earnings: 9250.0,
    total_deductions: 2180.5,
    net_salary: 7069.5,
    inss_discount: 908.86,
    irrf_discount: 1121.64,
    fgts_amount: 740.0,
    fgts_base: 9250.0,
    inss_base: 9250.0,
    irrf_base: 8341.14,
    created_at: new Date().toISOString(),
    items: [
      { rubric_code: '050', description: 'Horas Extras 50%', item_type: 'PROVENTO', reference_quantity: 10, amount: 545.45 },
      { rubric_code: '055', description: 'DSR s/ Horas Extras', item_type: 'PROVENTO', reference_quantity: 0, amount: 109.09 },
      { rubric_code: '410', description: 'Vale-Transporte', item_type: 'DESCONTO', reference_quantity: 0, amount: 480.0 },
    ],
  },
];

export const MOCK_CALENDAR_EVENTS: CalendarEventItem[] = [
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

export const SAMPLE_AFD_FILE = `000000000112345678000190123456789110TechCorp Matriz SP000123456789010120260821
0000000002210820260800012345678901
0000000003210820261200012345678901
0000000004210820261300012345678901
0000000005210820261800012345678901
99999999900000000400000000000000000001`;
