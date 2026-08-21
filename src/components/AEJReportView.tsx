import React, { useState } from 'react';
import { generateAEJReport, AEJExportResult } from '../services/aejGeneratorService';
import { AsyncQueueService } from '../services/asyncQueueService';
import { BackgroundJob } from '../types/rh';
import { PageHeader, Card, Button, Badge } from './ui';
import { Download, FileText, Zap } from 'lucide-react';

export const AEJReportView: React.FC = () => {
  const [year, setYear] = useState<number>(2026);
  const [month, setMonth] = useState<number>(8);
  const [companyName, setCompanyName] = useState<string>('TechCorp Matriz SP');
  const [companyCnpj, setCompanyCnpj] = useState<string>('12.345.678/0001-90');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isQueueing, setIsQueueing] = useState<boolean>(false);
  const [activeJob, setActiveJob] = useState<BackgroundJob | null>(null);
  const [jobProgress, setJobProgress] = useState<number>(0);
  const [result, setResult] = useState<AEJExportResult | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const exportResult = await generateAEJReport({
        year,
        month,
        companyName,
        companyCnpj,
      });
      setResult(exportResult);
    } catch (err) {
      console.error('Erro ao gerar AEJ:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEnqueueAsync = async () => {
    setIsQueueing(true);
    setJobProgress(0);
    try {
      const job = await AsyncQueueService.enqueueJob(
        '11111111-0000-0000-0000-000000000001',
        'GENERATE_AEJ_REPORT',
        { year, month, companyName, companyCnpj }
      );
      setActiveJob(job);
      
      const completed = await AsyncQueueService.processJobLocally(job, (p) => {
        setJobProgress(p);
      });
      setActiveJob(completed);
    } catch (err) {
      console.error('Erro na fila assíncrona:', err);
    } finally {
      setIsQueueing(false);
    }
  };

  const handleDownloadCSV = () => {
    if (!result) return;
    const blob = new Blob([result.csv], { type: 'text/csv;charset=utf-8;' });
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
    <div className="space-y-6 font-sans text-ink max-w-4xl mx-auto pb-12">
      <PageHeader
        title="Emissão do AEJ (Arquivo Eletrônico de Jornada)"
        subtitle="Geração de relatório em conformidade com a Portaria 671/MTE (REP-P) contendo logs imutáveis e hash SHA-256"
        badge={<Badge variant="info" size="sm">Portaria 671 / MTP</Badge>}
      />

      <Card className="p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-ink mb-1">
              Razão Social da Empresa
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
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
              className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink font-mono focus:outline-none focus:border-accent"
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
              className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink font-mono focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-ink mb-1">
              Mês de Referência
            </label>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <Button
            variant="primary"
            size="md"
            onClick={handleGenerate}
            disabled={isGenerating || isQueueing}
            className="w-full"
            leftIcon={<FileText className="w-4 h-4" />}
          >
            {isGenerating ? 'Gerando AEJ Localmente...' : 'Gerar AEJ Síncrono'}
          </Button>

          <Button
            variant="outline"
            size="md"
            onClick={handleEnqueueAsync}
            disabled={isGenerating || isQueueing}
            className="w-full"
            leftIcon={<Zap className="w-4 h-4 text-warn" />}
          >
            {isQueueing ? `Processando em Fila (${jobProgress}%)...` : 'Enfileirar na Fila Assíncrona'}
          </Button>
        </div>
      </Card>

      {activeJob && (
        <Card className="bg-nav-bg text-nav-text border-nav-line p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-ok animate-ping" />
              Job de Mensageria Assíncrona: <span className="font-mono text-nav-text">{activeJob.id}</span>
            </span>
            <Badge variant={activeJob.status === 'COMPLETED' ? 'success' : 'info'} size="sm">
              {activeJob.status} ({jobProgress}%)
            </Badge>
          </div>

          <div className="w-full bg-nav-active rounded-full h-2 overflow-hidden border border-nav-line">
            <div
              className="bg-accent h-2 transition-all duration-300 rounded-full"
              style={{ width: `${jobProgress}%` }}
            />
          </div>

          {activeJob.artifact_url && (
            <p className="text-xs text-ok font-mono">
              ✓ Artefato processado em background disponível: {activeJob.artifact_url}
            </p>
          )}
        </Card>
      )}

      {result && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-line">
            <div>
              <h3 className="text-sm font-bold text-ink">Relatório AEJ Gerado com Sucesso</h3>
              <p className="text-xs text-ink-muted font-mono">{result.fileName}</p>
            </div>
            <Badge variant="success" size="sm">
              SHA-256 Validado
            </Badge>
          </div>

          <div className="bg-app-raised p-4 rounded-xl border border-line text-xs space-y-1 font-mono">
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
      )}
    </div>
  );
};

export default AEJReportView;
