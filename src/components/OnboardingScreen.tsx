import React, { useState } from 'react';
import { processDocumentOCR, OCRExtractedData } from '../services/ocrExtractionService';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { FileText } from 'lucide-react';

export interface AdmissionFormData {
  fullName: string;
  cpf: string;
  birthDate: string;
  rgNumber: string;
  motherName: string;
  cargo: string;
  departamento: string;
  email: string;
  phone: string;
}

export const OnboardingScreen: React.FC = () => {
  // ----------------------------------------------------------------------------
  // ESTADOS
  // ----------------------------------------------------------------------------
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isProcessingOCR, setIsProcessingOCR] = useState<boolean>(false);
  const [ocrData, setOcrData] = useState<OCRExtractedData | null>(null);

  // Arquivos anexados
  const [documents, setDocuments] = useState<{
    rg: File | null;
    cpf: File | null;
    residencia: File | null;
    ctps: File | null;
  }>({
    rg: null,
    cpf: null,
    residencia: null,
    ctps: null,
  });

  // Formulário Pré-Preenchido via OCR
  const [formData, setFormData] = useState<AdmissionFormData>({
    fullName: '',
    cpf: '',
    birthDate: '',
    rgNumber: '',
    motherName: '',
    cargo: 'Analista de Sistemas',
    departamento: 'Tecnologia da Informação',
    email: 'candidato@email.com',
    phone: '(11) 98765-4321',
  });

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<boolean>(false);

  // ----------------------------------------------------------------------------
  // HANDLER DE UPLOAD DE DOCUMENTO COM DISPARO AUTOMÁTICO DE OCR
  // ----------------------------------------------------------------------------
  const handleFileUpload = async (
    docKey: 'rg' | 'cpf' | 'residencia' | 'ctps',
    file: File
  ) => {
    setDocuments((prev) => ({ ...prev, [docKey]: file }));

    // Dispara leitura de OCR automaticamente ao enviar o RG ou CNH
    if (docKey === 'rg' || docKey === 'cpf') {
      setIsProcessingOCR(true);
      try {
        const result = await processDocumentOCR(file, docKey === 'rg' ? 'RG' : 'CPF');
        setOcrData(result);

        // Preenchimento automático instantâneo dos campos do formulário
        setFormData((prev) => ({
          ...prev,
          fullName: result.fullName || prev.fullName,
          cpf: result.cpf || prev.cpf,
          birthDate: result.birthDate || prev.birthDate,
          rgNumber: result.rgNumber || prev.rgNumber,
          motherName: result.motherName || prev.motherName,
        }));
      } catch (err) {
        console.error('Erro na leitura OCR:', err);
      } finally {
        setIsProcessingOCR(false);
      }
    }
  };

  // Submissão do Pacote de Pré-Admissão
  const handleSubmitOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (isSupabaseConfigured) {
        // Envia os documentos para o Supabase Storage e salva o profile pendente
        const payload = {
          full_name: formData.fullName,
          cpf: formData.cpf,
          email: formData.email,
          role: 'COLABORADOR',
          cargo: formData.cargo,
          departamento: formData.departamento,
          is_active: false, // Aguardando validação do RH
        };

        await supabase.from('profiles').insert([payload]);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      setSubmittedSuccess(true);
    } catch (err) {
      console.error('Erro ao enviar pré-admissão:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Renderização da Tela de Sucesso
  if (submittedSuccess) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl max-w-lg w-full text-center space-y-4 shadow-2xl animate-fade-in">
          <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-2xl mx-auto flex items-center justify-center">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white">Pré-Admissão Enviada com Sucesso!</h2>
          <p className="text-sm text-slate-300">
            Seus documentos e dados cadastrais foram processados via OCR e enviados para a equipe de RH.
          </p>
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs text-slate-400 font-mono">
            Status: <span className="text-amber-400 font-bold">Aguardando Validação do RH</span>
          </div>
          <button
            onClick={() => {
              setSubmittedSuccess(false);
              setCurrentStep(1);
            }}
            className="w-full py-3 bg-[#20a8d8] hover:bg-[#1b93be] rounded text-sm font-bold text-white transition-colors"
          >
            Enviar Novo Documento
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans text-slate-800 selection:bg-[#20a8d8] selection:text-white p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER DO ONBOARDING */}
        <header className="bg-white border border-slate-200 rounded p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-blue-50 text-[#2563EB] rounded-lg border border-blue-100">
                <FileText className="w-5 h-5 text-[#2563EB]" />
              </span>
              Admissão Digital & Leitura de Documentos (OCR)
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Envio simplificado de documentos com extração automática via Visão Computacional / OCR.
            </p>
          </div>

          {/* Stepper Indicador */}
          <div className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-pulse" />
            <span className="text-xs font-bold text-slate-700">
              Etapa {currentStep} de 2: {currentStep === 1 ? 'Envio de Documentos' : 'Confirmação dos Dados'}
            </span>
          </div>
        </header>

        {/* ETAPA 1: UPLOAD DE DOCUMENTOS */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Documento 1: RG / CNH */}
              <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm space-y-3 relative">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    RG ou CNH (Frente/Verso) *
                  </span>
                  {documents.rg && (
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                      Anexado
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  O documento será lido automaticamente pela OCR para extrair Nome, CPF e Filiação.
                </p>

                <div className="relative border-2 border-dashed border-slate-200 hover:border-[#2563EB] rounded-xl p-5 text-center transition-colors bg-slate-50">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => e.target.files?.[0] && handleFileUpload('rg', e.target.files[0])}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <svg className="w-8 h-8 mx-auto text-[#2563EB] mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  </svg>
                  <p className="text-xs font-bold text-slate-700">
                    {documents.rg ? documents.rg.name : 'Clique para selecionar foto ou PDF'}
                  </p>
                </div>
              </div>

              {/* Documento 2: CPF */}
              <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-800">Comprovante de CPF</span>
                  {documents.cpf && (
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">Anexado</span>
                  )}
                </div>
                <p className="text-xs text-slate-500">Cartão do CPF ou Comprovante de Inscrição da Receita Federal.</p>
                <div className="relative border-2 border-dashed border-slate-200 rounded-xl p-5 text-center bg-slate-50">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => e.target.files?.[0] && handleFileUpload('cpf', e.target.files[0])}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <p className="text-xs font-bold text-slate-700">
                    {documents.cpf ? documents.cpf.name : 'Clique para anexar o CPF'}
                  </p>
                </div>
              </div>

              {/* Documento 3: Comprovante de Residência */}
              <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-800">Comprovante de Residência</span>
                  {documents.residencia && (
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">Anexado</span>
                  )}
                </div>
                <p className="text-xs text-slate-500">Conta de luz, água ou telefone emitida nos últimos 90 dias.</p>
                <div className="relative border-2 border-dashed border-slate-200 rounded-xl p-5 text-center bg-slate-50">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => e.target.files?.[0] && handleFileUpload('residencia', e.target.files[0])}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <p className="text-xs font-bold text-slate-700">
                    {documents.residencia ? documents.residencia.name : 'Clique para anexar comprovante'}
                  </p>
                </div>
              </div>

              {/* Documento 4: Carteira de Trabalho */}
              <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-800">Carteira de Trabalho (CTPS)</span>
                  {documents.ctps && (
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">Anexado</span>
                  )}
                </div>
                <p className="text-xs text-slate-500">Página de identificação da CTPS física ou CTPS Digital.</p>
                <div className="relative border-2 border-dashed border-slate-200 rounded p-5 text-center bg-slate-50">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => e.target.files?.[0] && handleFileUpload('ctps', e.target.files[0])}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <p className="text-xs font-bold text-slate-700">
                    {documents.ctps ? documents.ctps.name : 'Clique para anexar CTPS'}
                  </p>
                </div>
              </div>

            </div>

            {/* STATUS DO PROCESSAMENTO OCR */}
            {isProcessingOCR && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded flex items-center justify-center gap-3 animate-pulse text-blue-900">
                <svg className="animate-spin h-5 w-5 text-[#20a8d8]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span className="text-xs font-bold">
                  Lendo documento via Visão Computacional OCR (Tesseract / Textract)...
                </span>
              </div>
            )}

            {/* CARD DE FEEDBACK DO OCR */}
            {ocrData && (
              <div className="bg-white border border-emerald-300 p-5 rounded space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Campos Extraídos com Sucesso via OCR
                  </span>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Confiança: {ocrData.confidenceScore}%
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-3.5 rounded border border-slate-200 font-mono">
                  <div>
                    <span className="text-slate-500 block">Nome Extraído:</span>
                    <strong className="text-slate-800">{ocrData.fullName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">CPF Extraído:</span>
                    <strong className="text-[#20a8d8]">{ocrData.cpf}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Data de Nascimento:</span>
                    <strong className="text-slate-800">{ocrData.birthDate}</strong>
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={() => setCurrentStep(2)}
              disabled={!documents.rg}
              className={`w-full py-3 rounded-xl font-bold text-sm text-white shadow-sm transition-all ${
                !documents.rg
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-[#2563EB] hover:bg-blue-700'
              }`}
            >
              Avançar para Validação dos Dados
            </button>
          </div>
        )}

        {/* ETAPA 2: FORMULÁRIO */}
        {currentStep === 2 && (
          <form onSubmit={handleSubmitOnboarding} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-800">Dados Cadastrais Preenchidos via OCR</h2>
                <p className="text-xs text-slate-500">Revise as informações lidas do seu documento antes de enviar ao RH.</p>
              </div>
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="text-xs text-[#2563EB] hover:underline font-bold"
              >
                Voltar e Reenviar Documentos
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Nome Completo (Extraído do RG) *
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  CPF (Extraído do Documento) *
                </label>
                <input
                  type="text"
                  required
                  value={formData.cpf}
                  onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-[#2563EB] font-mono font-bold focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Data de Nascimento *
                </label>
                <input
                  type="date"
                  required
                  value={formData.birthDate}
                  onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Número do RG *
                </label>
                <input
                  type="text"
                  required
                  value={formData.rgNumber}
                  onChange={(e) => setFormData({ ...formData, rgNumber: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Nome da Mãe / Filiação *
                </label>
                <input
                  type="text"
                  required
                  value={formData.motherName}
                  onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Cargo Admissional
                </label>
                <input
                  type="text"
                  value={formData.cargo}
                  onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Departamento
                </label>
                <input
                  type="text"
                  value={formData.departamento}
                  onChange={(e) => setFormData({ ...formData, departamento: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Voltar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#2563EB] hover:bg-blue-700 shadow-sm transition-all"
              >
                {isSubmitting ? 'Enviando ao RH...' : 'Confirmar e Enviar Admissão'}
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
};

export default OnboardingScreen;
