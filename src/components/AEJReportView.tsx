import React, { useState, useEffect, useRef } from 'react';
import { m } from 'motion/react';
import { AsyncQueueService } from '../services/asyncQueueService';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { BackgroundJob } from '../types/rh';
import { PageHeader, Card, Button, Badge, MotionContainer, MotionItem } from './ui';
import { Download, Zap, AlertCircle } from 'lucide-react';

// Formato devolvido pelo worker real (`process-background-jobs`, job
// GENERATE_AEJ_REPORT), já no layout oficial do Anexo VI da Portaria 671.
interface AEJJobResult {
  fileName: string;
  hashIntegridade: string;
  csv: string;
  layoutVersion: string;
  digitalSignaturePending: boolean;
  json: {
    totalVinculos: number;
    totalMarcacoes: number;
    vinculos: unknown[];
    marcacoes: unknown[];
  };
}

// O Anexo VI exige o arquivo em texto puro codificado em ISO-8859-1, não
// UTF-8 — sem essa conversão, caracteres acentuados quebrariam a
// conformidade do arquivo baixado.
function encodeLatin1(text: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(text.length));
  for (let i = 0; i < text.length; i++) {
    bytes[i] = text.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export const AEJReportView: React.FC = () => {
  const { profile } = useAuth();
  const [year, setYear] = useState<number>(2026);
  const [month, setMonth] = useState<number>(8);
  const [companyName, setCompanyName] = useState<string>('');
  const [companyCnpj, setCompanyCnpj] = useState<string>('');
  const [isQueueing, setIsQueueing] = useState<boolean>(false);
  const [activeJob, setActiveJob] = useState<BackgroundJob | null>(null);
  const [jobProgress, setJobProgress] = useState<number>(0);
  const [result, setResult] = useState<AEJJobResult | null>(null);
  const [queueError, setQueueError] = useState<string | null>(null);

  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !profile?.companyId) return;
    supabase
      .from('companies')
      .select('razao_social, cnpj')
      .eq('id', profile.companyId)
      .single()
      .then(({ data }) => {
        if (data) {
          setCompanyName(data.razao_social);
          setCompanyCnpj(data.cnpj);
        }
      });
  }, [profile?.companyId]);

  useEffect(() => {
    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

  const handleEnqueueAsync = async () => {
    if (!profile?.companyId) {
      setQueueError('Não foi possível identificar sua empresa.');
      return;
    }

    setIsQueueing(true);
    setJobProgress(0);
    setQueueError(null);
    try {
      const job = await AsyncQueueService.enqueueJob(profile.companyId, 'GENERATE_AEJ_REPORT', {
        year,
        month,
        companyName,
        companyCnpj,
      });
      setActiveJob(job);

      // Inicia monitoramento em tempo real (Supabase Realtime / Polling)
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }

      unsubscribeRef.current = AsyncQueueService.subscribeToJob(job.id, (updatedJob) => {
        setActiveJob(updatedJob);
        setJobProgress(updatedJob.progress_percent || 0);

        if (updatedJob.status === 'COMPLETED') {
          setIsQueueing(false);
          if (updatedJob.result && (updatedJob.result as any).csv) {
            setResult(updatedJob.result as AEJJobResult);
          }
        } else if (updatedJob.status === 'FAILED' || updatedJob.status === 'CANCELLED') {
          setIsQueueing(false);
        }
      });
    } catch (err: any) {
      setQueueError(err?.message || 'Não foi possível enfileirar a geração do AEJ.');
      setIsQueueing(false);
    }
  };

  const handleDownloadCSV = () => {
    if (!result) return;
    // ISO-8859-1, conforme exigido pelo Anexo VI — não UTF-8.
    const blob = new Blob([encodeLatin1(result.csv)], { type: 'text/plain;charset=iso-8859-1;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', result.fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadJSON = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result.json, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', result.fileName.replace('.csv', '.json'));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <MotionContainer className="space-y-6 font-sans text-ink max-w-4xl mx-auto pb-12">
      <MotionItem>
        <PageHeader
          title="Emissão do AEJ (Arquivo Eletrônico de Jornada)"
          subtitle="Geração de relatório em conformidade com a Portaria 671/MTE (REP-P) contendo logs imutáveis e hash SHA-256"
          badge={<Badge variant="info" size="sm">Portaria 671 / MTP</Badge>}
        />
      </MotionItem>

      <MotionItem>
        <Card className="p-6 space-y-4 border-line shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink mb-1">
                Razão Social da Empresa
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink mb-1">
                CNPJ do Empregador
              </label>
              <input
                type="text"
                value={companyCnpj}
                onChange={(e) => setCompanyCnpj(e.target.value)}
                className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink font-mono focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink mb-1">
                Ano de Referência
              </label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink font-mono focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink mb-1">
                Mês de Referência
              </label>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
              >
                {[
                  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
                  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
                ].map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {idx + 1} - {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {queueError && (
            <div className="bg-crit-soft border border-crit/20 text-crit-text p-3 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-crit shrink-0" />
              <span>{queueError}</span>
            </div>
          )}

          <div className="pt-2">
            <Button
              variant="primary"
              size="md"
              onClick={handleEnqueueAsync}
              disabled={isQueueing}
              className="w-full shadow-xs"
              leftIcon={<Zap className="w-4 h-4" />}
            >
              {isQueueing ? `Gerando AEJ no worker (${jobProgress}%)...` : 'Gerar AEJ'}
            </Button>
          </div>
        </Card>
      </MotionItem>

      {activeJob && (
        <MotionItem>
          <Card className="bg-nav-bg text-nav-text border-nav-line p-5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-ok animate-ping" />
                Job Assíncrono: <span className="font-mono text-nav-text">{activeJob.id}</span>
              </span>
              <Badge variant={activeJob.status === 'COMPLETED' ? 'success' : 'info'} size="sm">
                {activeJob.status} ({jobProgress}%)
              </Badge>
            </div>

            <div className="w-full bg-nav-active rounded-full h-2 overflow-hidden border border-nav-line">
              <m.div
                initial={{ width: 0 }}
                animate={{ width: `${jobProgress}%` }}
                transition={{ duration: 0.3 }}
                className="bg-accent h-2 rounded-full"
              />
            </div>

            {activeJob.artifact_url && (
              <p className="text-xs text-ok font-mono">
                ✓ Artefato processado em background: {activeJob.artifact_url}
              </p>
            )}
          </Card>
        </MotionItem>
      )}

      {result && (
        <MotionItem>
          <Card className="p-6 space-y-4 border-line shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-line">
              <div>
                <h3 className="text-sm font-bold text-ink">Relatório AEJ Gerado com Sucesso</h3>
                <p className="text-xs text-ink-muted font-mono">{result.fileName}</p>
              </div>
              <Badge variant={result.digitalSignaturePending ? 'warning' : 'success'} size="sm">
                {result.digitalSignaturePending ? 'Sem Assinatura ICP-Brasil' : 'Assinado Digitalmente'}
              </Badge>
            </div>

            {result.digitalSignaturePending && (
              <p className="text-xs text-warn">
                O arquivo segue o layout oficial (Anexo VI da Portaria 671), com hash SHA-256 gravado no rodapé fiscal.
              </p>
            )}

            <div className="bg-app-raised p-4 rounded-lg border border-line text-xs space-y-1 font-mono">
              <p className="text-ink-muted">Hash SHA-256 de Integridade:</p>
              <p className="text-accent font-bold break-all">{result.hashIntegridade}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button
                variant="primary"
                size="md"
                onClick={handleDownloadCSV}
                leftIcon={<Download className="w-4 h-4" />}
              >
                Baixar AEJ (.CSV)
              </Button>

              <Button
                variant="outline"
                size="md"
                onClick={handleDownloadJSON}
                leftIcon={<Download className="w-4 h-4" />}
              >
                Baixar Dados (.JSON)
              </Button>
            </div>
          </Card>
        </MotionItem>
      )}
    </MotionContainer>
  );
};

export default AEJReportView;
