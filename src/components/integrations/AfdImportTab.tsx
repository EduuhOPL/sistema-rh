import React, { useRef } from 'react';
import { Clock, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { AFDParseResult } from '../../services/afdPunchImporterService';

interface AfdImportTabProps {
  afdParseResult: AFDParseResult | null;
  isParsingAfd: boolean;
  afdError: string | null;
  onUpload: (file: File) => void;
}

export const AfdImportTab: React.FC<AfdImportTabProps> = ({ afdParseResult, isParsingAfd, afdError, onUpload }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUpload(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-line">
          <div className="p-2.5 bg-warn-soft text-warn rounded-xl border border-warn/20">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-ink">Importador de Arquivo Fonte de Dados (AFD - Portaria 671)</h2>
            <p className="text-xs text-ink-muted">Unifique marcações de relógios físicos (Control iD, Henry, Dimep, Secullum) no Grid RH.</p>
          </div>
        </div>

        <div
          className="p-8 border-2 border-dashed border-line hover:border-accent rounded-xl text-center space-y-3 bg-app-raised cursor-pointer transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <input ref={fileInputRef} type="file" accept=".txt" className="hidden" onChange={handleFileChange} />
          <Upload className="w-8 h-8 text-ink-faint mx-auto" />
          <div>
            <span className="font-semibold text-xs text-ink block">
              Clique para selecionar o arquivo .txt AFD exportado do relógio físico
            </span>
            <span className="text-[11px] text-ink-muted">Compatível com Portaria MTP nº 671 e Portaria nº 1.510</span>
          </div>
          {isParsingAfd && <span className="text-xs font-semibold text-accent block">Processando linhas...</span>}
        </div>

        {afdError && (
          <div className="p-4 bg-crit-soft border border-crit/20 rounded-xl text-crit text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{afdError}</span>
          </div>
        )}

        {afdParseResult && (
          <div className="p-5 bg-app-surface border border-line rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-ink flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-ok" />
                Arquivo AFD Processado com Sucesso
              </span>
              <Badge variant="success" size="sm">
                {afdParseResult.validPunchesCount} Batidas Extraídas
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-app-raised p-3 rounded-lg border border-line">
              <div>
                <span className="text-ink-faint block text-[10px]">Empresa:</span>
                <span className="font-semibold text-ink">{afdParseResult.companyName}</span>
              </div>
              <div>
                <span className="text-ink-faint block text-[10px]">CNPJ:</span>
                <span className="font-mono text-ink tabular-nums">{afdParseResult.companyCnpj}</span>
              </div>
              <div>
                <span className="text-ink-faint block text-[10px]">Serial do REP:</span>
                <span className="font-mono text-ink tabular-nums">{afdParseResult.repSerialNumber}</span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="font-semibold text-xs text-ink">Batidas Mapeadas:</span>
              <div className="max-h-48 overflow-y-auto space-y-1.5">
                {afdParseResult.punches.map((p, idx) => (
                  <div key={idx} className="p-2 bg-app-raised rounded-lg text-xs flex items-center justify-between font-mono tabular-nums">
                    <span>NSR: #{p.nsr} &bull; PIS: {p.pisOrCpf}</span>
                    <span className="text-accent font-bold">
                      {p.inferredType} às {p.timestamp.replace('T', ' ').substring(0, 16)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
