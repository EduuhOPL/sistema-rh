import React from 'react';
import { FileSpreadsheet, Building2, Download } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { ERPPayrollIntegrationService } from '../../services/erpPayrollIntegrationService';
import { MOCK_PAYSLIPS } from './mockData';

function downloadTextFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const ErpTab: React.FC = () => {
  const handleDownloadTotvs = () => {
    const txt = ERPPayrollIntegrationService.generateTotvsEventsFile(MOCK_PAYSLIPS);
    downloadTextFile(txt, 'FOLHA_TOTVS_PROTHEUS_202608.txt', 'text/plain;charset=utf-8;');
  };

  const handleDownloadCnab = () => {
    const cnab = ERPPayrollIntegrationService.generateCnab240PayrollFile(MOCK_PAYSLIPS, '12345678000190', 'Grid RH Tecnologia S.A.');
    downloadTextFile(cnab, 'REMESSA_CNAB240_20260821.rem', 'text/plain;charset=utf-8;');
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-accent-soft text-accent rounded-xl border border-accent/20">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-ink">Exportador TOTVS Protheus & RM</h2>
            <p className="text-xs text-ink-muted">Geração de eventos de folha, proventos, horas extras e descontos.</p>
          </div>
        </div>

        <div className="p-4 bg-app-raised rounded-xl border border-line text-xs space-y-2">
          <span className="font-semibold block text-ink">Layout Padronizado de Verbas:</span>
          <ul className="list-disc pl-4 space-y-1 text-ink-muted">
            <li>Verba 001: Salário Base Mensal</li>
            <li>Verba 050: Horas Extras 50% apuradas</li>
            <li>Verba 055: DSR sobre Horas Extras</li>
            <li>Verba 401 & 405: Descontos INSS e IRRF</li>
          </ul>
        </div>

        <Button variant="primary" size="md" onClick={handleDownloadTotvs} className="w-full font-bold" leftIcon={<Download className="w-4 h-4" />}>
          Baixar Arquivo TOTVS (.txt)
        </Button>
      </Card>

      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-ok-soft text-ok rounded-xl border border-ok/20">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-ink">Remessa Bancária CNAB 240</h2>
            <p className="text-xs text-ink-muted">Padrão FEBRABAN para crédito de salários em conta corrente/poupança.</p>
          </div>
        </div>

        <div className="p-4 bg-app-raised rounded-xl border border-line text-xs space-y-2">
          <span className="font-semibold block text-ink">Estrutura de Pagamento em Lote:</span>
          <ul className="list-disc pl-4 space-y-1 text-ink-muted">
            <li>Header e Trailer de Arquivo FEBRABAN 240</li>
            <li>Segmento A de Transferências PIX/TED de Salário</li>
            <li>Validação automática de CPF e dígito de conta</li>
          </ul>
        </div>

        <Button variant="success" size="md" onClick={handleDownloadCnab} className="w-full font-bold" leftIcon={<Download className="w-4 h-4" />}>
          Baixar Remessa CNAB 240 (.rem)
        </Button>
      </Card>
    </div>
  );
};
