import React, { useState } from 'react';
import { generateAEJReport, AEJExportResult } from '../services/aejGeneratorService';

export const AEJReportView: React.FC = () => {
  const [year, setYear] = useState<number>(2026);
  const [month, setMonth] = useState<number>(8);
  const [companyName, setCompanyName] = useState<string>('NovusTech Soluções em RH Ltda');
  const [companyCnpj, setCompanyCnpj] = useState<string>('12.345.678/0001-90');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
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
    <div className="space-y-6 font-sans text-slate-800 selection:bg-[#20a8d8] selection:text-white">
      <div className="max-w-4xl mx-auto space-y-6">
        
        <header className="bg-white border border-slate-200 p-6 rounded shadow-sm">
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="p-2 bg-blue-50 text-[#20a8d8] rounded border border-blue-100">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </span>
            Emissão do AEJ (Arquivo Eletrônico de Jornada)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Geração de relatório em conformidade com a Portaria 671/MTE (REP-P) contendo logs imutáveis e trilha de auditoria.
          </p>
        </header>

        <div className="bg-white border border-slate-200 p-6 rounded shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Razão Social da Empresa
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#20a8d8]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                CNPJ do Empregador
              </label>
              <input
                type="text"
                value={companyCnpj}
                onChange={(e) => setCompanyCnpj(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-[#20a8d8]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Ano de Referência
              </label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-[#20a8d8]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Mês de Referência
              </label>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#20a8d8]"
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

          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full py-3 px-6 bg-[#20a8d8] hover:bg-[#1b93be] rounded text-xs font-bold text-white shadow-sm transition-all flex items-center justify-center gap-2"
          >
            {isGenerating ? 'Gerando AEJ...' : 'GERAR ARQUIVO AEJ (PORTARIA 671)'}
          </button>
        </div>

        {result && (
          <div className="bg-white border border-slate-200 p-6 rounded shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Relatório AEJ Gerado com Sucesso</h3>
                <p className="text-xs text-slate-500 font-mono">Arquivo: {result.fileName}</p>
              </div>
              <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded text-xs font-bold">
                SHA-256 Validado
              </span>
            </div>

            <div className="bg-slate-50 p-4 rounded border border-slate-200 text-xs space-y-1 font-mono">
              <p className="text-slate-500">Hash SHA-256 de Integridade:</p>
              <p className="text-[#20a8d8] font-bold break-all">{result.hashIntegridade}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={handleDownloadCSV}
                className="py-2.5 px-4 bg-[#20a8d8] hover:bg-[#1b93be] rounded text-xs font-bold text-white shadow-sm transition-all flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Baixar AEJ (.CSV)
              </button>

              <button
                onClick={handleDownloadJSON}
                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 rounded text-xs font-bold text-slate-700 border border-slate-300 transition-all flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Baixar Dados (.JSON)
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

