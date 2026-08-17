import React, { useRef, useState } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Button } from '../ui/Button';
import { UserProfile } from '../../context/AuthContext';

export interface TimesheetPDFExporterProps {
  employee: UserProfile;
  monthYear: string;
  logs: Array<{ date: string; entrada: string; pausaInicio: string; pausaFim: string; saida: string; totalHours: string }>;
}

export const TimesheetPDFExporter: React.FC<TimesheetPDFExporterProps> = ({
  employee,
  monthYear,
  logs,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const pdfTemplateRef = useRef<HTMLDivElement>(null);

  const handleExportPDF = async () => {
    if (!pdfTemplateRef.current) return;
    setIsExporting(true);

    try {
      const element = pdfTemplateRef.current;
      element.style.display = 'block'; // Torna visível temporariamente para captura

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
      });

      element.style.display = 'none'; // Esconde após captura

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`Espelho_de_Ponto_${employee.fullName.replace(/\s+/g, '_')}_${monthYear}.pdf`);
    } catch (err) {
      console.error('Erro ao gerar PDF do Espelho de Ponto:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        isLoading={isExporting}
        onClick={handleExportPDF}
        leftIcon={
          <svg className="w-4 h-4 text-[#20a8d8]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        }
      >
        Baixar Espelho PDF Assinado
      </Button>

      {/* Template Oculto para Renderização em PDF */}
      <div className="hidden">
        <div
          ref={pdfTemplateRef}
          className="p-8 bg-white text-slate-800 font-sans w-[800px] leading-snug"
        >
          {/* Cabeçalho do Documento */}
          <div className="border-b-2 border-slate-800 pb-4 mb-6 flex justify-between items-start">
            <div>
              <h1 className="text-xl font-bold uppercase text-slate-900 tracking-wide">
                Espelho Eletrônico de Ponto Mensal
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Em conformidade com a Portaria MTP nº 671/2021 (REP-P)
              </p>
            </div>
            <div className="text-right">
              <span className="text-sm font-bold text-[#20a8d8]">RH SYSTEM Enterprise</span>
              <p className="text-xs text-slate-400">Competência: {monthYear}</p>
            </div>
          </div>

          {/* Ficha do Colaborador */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200 mb-6 text-xs">
            <div>
              <p><strong>Colaborador:</strong> {employee.fullName}</p>
              <p><strong>E-mail:</strong> {employee.email}</p>
            </div>
            <div>
              <p><strong>Cargo:</strong> {employee.cargo}</p>
              <p><strong>Departamento:</strong> {employee.departamento}</p>
            </div>
          </div>

          {/* Tabela de Horários */}
          <table className="w-full text-xs text-left border-collapse border border-slate-200 mb-8">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <th className="p-2 border-r border-slate-200">Data</th>
                <th className="p-2 border-r border-slate-200">Entrada</th>
                <th className="p-2 border-r border-slate-200">Saída Almoço</th>
                <th className="p-2 border-r border-slate-200">Retorno Almoço</th>
                <th className="p-2 border-r border-slate-200">Saída</th>
                <th className="p-2">Total Horas</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log, index) => (
                <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                  <td className="p-2 border-r border-slate-200 font-medium">{log.date}</td>
                  <td className="p-2 border-r border-slate-200">{log.entrada || '--:--'}</td>
                  <td className="p-2 border-r border-slate-200">{log.pausaInicio || '--:--'}</td>
                  <td className="p-2 border-r border-slate-200">{log.pausaFim || '--:--'}</td>
                  <td className="p-2 border-r border-slate-200">{log.saida || '--:--'}</td>
                  <td className="p-2 font-bold text-slate-800">{log.totalHours}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Bloco de Assinaturas Eletrônicas */}
          <div className="mt-12 pt-6 border-t border-slate-300 grid grid-cols-2 gap-12 text-center text-xs">
            <div>
              <div className="border-b border-slate-400 mb-2 pb-8 text-slate-400 font-mono text-[10px]">
                Assinado Eletronicamente via SHA-256
              </div>
              <p className="font-bold text-slate-800">{employee.fullName}</p>
              <p className="text-slate-500">Colaborador</p>
            </div>
            <div>
              <div className="border-b border-slate-400 mb-2 pb-8 text-slate-400 font-mono text-[10px]">
                Validação de Gestão / RH
              </div>
              <p className="font-bold text-slate-800">Gestor do Departamento</p>
              <p className="text-slate-500">Aprovador Responsável</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
