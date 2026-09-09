import { ESocialEventRecord } from '../../services/esocialIntegrationService';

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
