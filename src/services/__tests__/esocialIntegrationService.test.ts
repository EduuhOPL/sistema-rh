import { describe, it, expect } from 'vitest';
import { ESocialIntegrationService, AdmissionEventInput, LeaveEventInput } from '../esocialIntegrationService';

describe('Conector Governamental eSocial (ESocialIntegrationService)', () => {
  it('deve gerar XML válido para o evento S-2200 (Admissão)', () => {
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

    const xml = ESocialIntegrationService.generateAdmissionXML(input, '12.345.678/0001-90');

    expect(xml).toContain('evtAdmissao');
    expect(xml).toContain('<cpfTrab>12345678900</cpfTrab>');
    expect(xml).toContain('<nmTrab>CARLOS SILVA</nmTrab>');
    expect(xml).toContain('<vrSalFx>6500.00</vrSalFx>');
    expect(xml).toContain('<matricula>EMP-099</matricula>');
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

  it('deve simular transmissão e retornar recibo oficial do Ambiente Nacional', async () => {
    const event = {
      id: 'evt-test-1',
      eventType: 'S-2200' as const,
      employeeId: 'EMP-099',
      employeeName: 'Carlos Silva',
      cpf: '123.456.789-00',
      status: 'PENDING' as const,
      xmlPayload: '<evtAdmissao>...</evtAdmissao>',
      createdAt: new Date().toISOString(),
    };

    const result = await ESocialIntegrationService.transmitEvent(event);
    expect(result.status).toBe('ACCEPTED');
    expect(result.receiptProtocol).toBeDefined();
    expect(result.receiptProtocol).toContain('1.2.202608.');
  });
});
