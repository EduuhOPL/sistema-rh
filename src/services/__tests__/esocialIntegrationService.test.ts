import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  ESocialIntegrationService,
  AdmissionEventInput,
  LeaveEventInput,
  ESocialEventRecord,
} from '../esocialIntegrationService';
import { supabase } from '../../lib/supabaseClient';

describe('Conector Governamental eSocial (ESocialIntegrationService & Gateway)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve gerar XML canônico válido para o evento S-2200 (Admissão) no layout oficial', () => {
    const input: AdmissionEventInput = {
      employeeId: 'EMP-099',
      employeeName: 'Carlos Silva',
      cpf: '123.456.789-00',
      nis: '123.45678.90-1',
      birthDate: '1990-05-15',
      admissionDate: '2026-08-01',
      cargo: 'Analista de Sistemas',
      cbo: '2124-05',
      baseSalary: 6500.00,
      contractType: 'CLT_INDETERMINADO',
      workScheduleHoursPerWeek: 40,
    };

    const xml = ESocialIntegrationService.generateAdmissionXML(input, {
      cnpj: '12.345.678/0001-90',
      endereco: { logradouro: 'Rua das Flores', numero: '250', bairro: 'Centro', cep: '30130-000', cidade: 'Belo Horizonte', uf: 'MG' },
    });

    expect(xml).toContain('evtAdmissao');
    expect(xml).toContain('http://www.esocial.gov.br/schema/evt/evtAdmissao/v_S_01_02_00');
    expect(xml).toContain('<cpfTrab>12345678900</cpfTrab>');
    expect(xml).toContain('<nmTrab>CARLOS SILVA</nmTrab>');
    expect(xml).toContain('<vrSalFx>6500.00</vrSalFx>');
    expect(xml).toContain('<matricula>EMP-099</matricula>');
    expect(xml).toContain('<dscLograd>Rua das Flores</dscLograd>');
    expect(xml).toContain('<cep>30130000</cep>');
    expect(xml).not.toContain('Paulista');
  });

  it('S-2200 recusa gerar sem endereço da empresa, em vez de inventar um', () => {
    const input = {
      employeeId: 'E1', employeeName: 'Ana', cpf: '123.456.789-00', nis: '1', birthDate: '1990-01-01',
      admissionDate: '2026-08-01', cargo: 'X', cbo: '2124-05', baseSalary: 1000,
      contractType: 'CLT_INDETERMINADO', workScheduleHoursPerWeek: 40,
    } as AdmissionEventInput;
    expect(() => ESocialIntegrationService.generateAdmissionXML(input, { cnpj: '12.345.678/0001-90' })).toThrow(/logradouro/);
  });

  it('deve gerar XML válido para o evento S-2230 (Afastamento / Férias)', () => {
    const input: LeaveEventInput = {
      employeeId: 'EMP-099',
      employeeName: 'Carlos Silva',
      cpf: '123.456.789-00',
      leaveType: 'FERIAS',
      startDate: '2026-09-01',
      endDate: '2026-09-15',
    };

    const xml = ESocialIntegrationService.generateLeaveXML(input, '12.345.678/0001-90');

    expect(xml).toContain('evtAfastTemp');
    expect(xml).toContain('<codMotAfast>15</codMotAfast>'); // 15 = Férias na Tabela 18 do eSocial
    expect(xml).toContain('<dtIniAfast>2026-09-01</dtIniAfast>');
    expect(xml).toContain('<dtTermAfast>2026-09-15</dtTermAfast>');
  });

  it('deve gerar evento S-2200 via Gateway com validação XSD e assinatura digital pendente', async () => {
    vi.spyOn(supabase, 'functions', 'get').mockReturnValue({
      invoke: vi.fn().mockResolvedValue({
        data: {
          success: true,
          event_id: 'evt-001',
          xml: '<evtAdmissao>...</evtAdmissao>',
          validation: {
            valid: true,
            schemaNamespace: 'http://www.esocial.gov.br/schema/evt/evtAdmissao/v_S_01_02_00',
            schemaVersion: 'v_S_01_02_00',
            issues: [],
            validatedAt: new Date().toISOString(),
          },
          digital_signature: { signed: false, status: 'PENDING_CERTIFICATE', message: 'Certificado pendente.' },
        },
        error: null,
      }),
    } as any);

    const event = await ESocialIntegrationService.generateS2200ViaGateway({
      userId: 'a1111111-1111-1111-1111-111111111111',
    });

    expect(event.eventType).toBe('S-2200');
    expect(event.xmlPayload).toContain('evtAdmissao');
    expect(event.validationReport?.valid).toBe(true);
    expect(event.validationReport?.schemaNamespace).toBe(
      'http://www.esocial.gov.br/schema/evt/evtAdmissao/v_S_01_02_00'
    );
    expect(event.digitalSignatureReport?.status).toBe('PENDING_CERTIFICATE');
    expect(event.digitalSignatureReport?.signed).toBe(false);
  });

  it('deve gerar evento S-1200 via Gateway com validação XSD e assinatura digital pendente', async () => {
    vi.spyOn(supabase, 'functions', 'get').mockReturnValue({
      invoke: vi.fn().mockResolvedValue({
        data: {
          success: true,
          event_id: 'evt-002',
          reference_period: '2026-08',
          xml: '<evtRemun xmlns="http://www.esocial.gov.br/schema/evt/evtRemun/v_S_01_02_00">...</evtRemun>',
          validation: { valid: true, schemaNamespace: '', schemaVersion: 'v_S_01_02_00', issues: [], validatedAt: new Date().toISOString() },
          digital_signature: { signed: false, status: 'PENDING_CERTIFICATE', message: 'Certificado pendente.' },
        },
        error: null,
      }),
    } as any);

    const event = await ESocialIntegrationService.generateS1200ViaGateway({
      userId: 'c3333333-3333-3333-3333-333333333333',
    });

    expect(event.eventType).toBe('S-1200');
    expect(event.xmlPayload).toContain('evtRemun');
    expect(event.xmlPayload).toContain('http://www.esocial.gov.br/schema/evt/evtRemun/v_S_01_02_00');
    expect(event.validationReport?.valid).toBe(true);
    expect(event.digitalSignatureReport?.status).toBe('PENDING_CERTIFICATE');
  });

  it('deve propagar o erro real (sem fabricar XML de fallback) quando o gateway falhar', async () => {
    vi.spyOn(supabase, 'functions', 'get').mockReturnValue({
      invoke: vi.fn().mockResolvedValue({ data: null, error: { message: 'esocial-gateway indisponível' } }),
    } as any);

    await expect(
      ESocialIntegrationService.generateS2200ViaGateway({ userId: 'a1111111-1111-1111-1111-111111111111' })
    ).rejects.toThrow();
  });

  it('deve bloquear a transmissão quando o certificado digital ICP-Brasil não estiver configurado (sem simulação falsa)', async () => {
    const event: ESocialEventRecord = {
      id: 'evt-test-1',
      eventType: 'S-2200',
      employeeId: 'EMP-099',
      employeeName: 'Carlos Silva',
      cpf: '123.456.789-00',
      status: 'PENDING',
      xmlPayload: '<evtAdmissao>...</evtAdmissao>',
      createdAt: new Date().toISOString(),
    };

    const result = await ESocialIntegrationService.transmitEvent(event);
    
    // Nenhuma simulação com recibo fictício deve ocorrer
    expect(result.status).toBe('PENDING');
    expect(result.receiptProtocol).toBeUndefined();
    expect(result.digitalSignatureReport?.status).toBe('PENDING_CERTIFICATE');
    expect(result.responseMessage).toContain('Certificado Digital ICP-Brasil');
  });
});
