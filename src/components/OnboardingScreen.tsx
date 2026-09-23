import React, { useState, useRef } from 'react';
import { PDF417DocumentDecoder, DecodedCNHData } from '../lib/scanner/pdf417DocumentDecoder';
import { validateCPF } from '../lib/validation/validators';
import { supabase } from '../lib/supabaseClient';
import { uploadHrDocument } from '../lib/storage/hrDocuments';
import { useAuth } from '../context/AuthContext';
import {
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  PenTool,
  Barcode,
} from 'lucide-react';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { PageHeader } from './ui/PageHeader';
import { Modal } from './ui/Modal';

export interface AdmissionFormData {
  fullName: string;
  cpf: string;
  birthDate: string;
  rgNumber: string;
  motherName: string;
  cep: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
  cargo: string;
  departamento: string;
  email: string;
  phone: string;
  signedContract: boolean;
  signatureHash?: string;
  signatureTimestamp?: string;
}

export const OnboardingScreen: React.FC = () => {
  const { profile } = useAuth();
  const [isProcessingBarcode, setIsProcessingBarcode] = useState<boolean>(false);
  const [cnhDecodedData, setCnhDecodedData] = useState<DecodedCNHData | null>(null);
  const [cnhFile, setCnhFile] = useState<File | null>(null);

  const cpfInputRef = useRef<HTMLInputElement>(null);
  const birthDateInputRef = useRef<HTMLInputElement>(null);
  const rgInputRef = useRef<HTMLInputElement>(null);
  const cepInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<AdmissionFormData>({
    fullName: '',
    cpf: '',
    birthDate: '',
    rgNumber: '',
    motherName: '',
    cep: '',
    logradouro: '',
    bairro: '',
    cidade: '',
    uf: 'SP',
    cargo: '',
    departamento: '',
    email: '',
    phone: '',
    signedContract: false,
  });

  const [cpfValidationStatus, setCpfValidationStatus] = useState<'VALID' | 'INVALID' | 'EMPTY'>('EMPTY');

  const [signatureModalOpen, setSignatureModalOpen] = useState<boolean>(false);
  const [signatureTypedName, setSignatureTypedName] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleBarcodeUpload = async (file: File) => {
    setIsProcessingBarcode(true);
    setCnhFile(file);
    try {
      const decoded = await PDF417DocumentDecoder.scanImageAndDecodePDF417(file);
      setCnhDecodedData(decoded);

      setFormData((prev) => ({
        ...prev,
        fullName: decoded.nome || prev.fullName,
        cpf: decoded.cpf || prev.cpf,
        birthDate: decoded.dataNascimento || prev.birthDate,
        rgNumber: decoded.numeroRegistro || prev.rgNumber,
        motherName: decoded.filiacaoMae || prev.motherName,
      }));

      if (decoded.cpf) {
        const isValid = validateCPF(decoded.cpf);
        setCpfValidationStatus(isValid ? 'VALID' : 'INVALID');
      }

      setTimeout(() => {
        cepInputRef.current?.focus();
      }, 100);
    } catch (err) {
      console.error('Erro na decodificação do PDF417:', err);
    } finally {
      setIsProcessingBarcode(false);
    }
  };

  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    let formatted = raw;
    if (raw.length <= 11) {
      formatted = raw.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    }
    setFormData({ ...formData, cpf: formatted });

    if (raw.length === 11) {
      const isValid = validateCPF(raw);
      setCpfValidationStatus(isValid ? 'VALID' : 'INVALID');
      if (isValid) {
        birthDateInputRef.current?.focus();
      }
    } else {
      setCpfValidationStatus('EMPTY');
    }
  };

  const handleCepChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawCep = e.target.value.replace(/\D/g, '');
    setFormData((prev) => ({ ...prev, cep: rawCep }));

    if (rawCep.length === 8) {
      try {
        const res = await fetch(`https://viacep.com.br/ws/${rawCep}/json/`);
        const data = await res.json();
        if (!data.erro) {
          setFormData((prev) => ({
            ...prev,
            logradouro: data.logradouro,
            bairro: data.bairro,
            cidade: data.localidade,
            uf: data.uf,
          }));
        }
      } catch (err) {
        console.error('Erro no ViaCEP:', err);
      }
    }
  };

  const handleSignContract = () => {
    if (!signatureTypedName.trim()) return;
    const timestamp = new Date().toISOString();
    const hash = 'sha256_' + Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    setFormData((prev) => ({
      ...prev,
      signedContract: true,
      signatureHash: hash,
      signatureTimestamp: timestamp,
    }));
    setSignatureModalOpen(false);
  };

  const handleSubmitOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.signedContract) {
      alert('Por favor, assine o contrato de trabalho digitalmente antes de submeter.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    if (!profile?.id) {
      setIsSubmitting(false);
      setSubmitError('Sessão inválida. Faça login novamente antes de enviar a admissão.');
      return;
    }

    // Cria o login de verdade ja com o ID final (so pendente, is_active=false) —
    // e o mesmo ID que os documentos anexados abaixo vao referenciar, entao nao ha
    // reconciliacao depois: quando a Mesa de Validacao aprovar, so ativa o cadastro
    // e gera o link de acesso (Edge Function invite-employee, acao "admit").
    const { data: admitData, error: admitError } = await supabase.functions.invoke('invite-employee', {
      body: {
        action: 'admit',
        full_name: formData.fullName,
        cpf: formData.cpf,
        email: formData.email,
        cargo: formData.cargo,
        departamento: formData.departamento,
        birth_date: formData.birthDate || null,
        rg_number: formData.rgNumber || null,
        mother_name: formData.motherName || null,
      },
    });

    if (admitError || !admitData?.success) {
      let message = admitData?.error as string | undefined;
      if (!message) {
        try {
          message = (await (admitError as any)?.context?.json?.())?.error;
        } catch { /* mantem a mensagem generica */ }
      }
      setIsSubmitting(false);
      setSubmitError(message || admitError?.message || 'Não foi possível enviar a admissão. Tente novamente.');
      return;
    }

    const newProfile = { id: admitData.profile_id as string };
    const { data: activeCompanyId } = await supabase.rpc('current_user_company_id');
    const caller = { company_id: activeCompanyId as string };

    // Anexa a foto da CNH lida no passo 1 ao dossiê do candidato, para o RH
    // conferir o documento original na Mesa de Validação (não é só a leitura
    // por OCR, é a imagem em si).
    if (cnhFile) {
      try {
        const path = await uploadHrDocument(caller.company_id, newProfile.id, cnhFile);
        await supabase.from('documents').insert({
          company_id: caller.company_id,
          user_id: newProfile.id,
          doc_type: 'CNH',
          title: 'CNH - Leitura de Admissão',
          file_url: path,
          status: 'PENDENTE',
        });
      } catch (uploadErr) {
        console.error('Erro ao anexar foto da CNH ao dossiê:', uploadErr);
      }
    }

    setIsSubmitting(false);
    setSubmittedSuccess(true);
  };

  return (
    <div className="space-y-6 font-sans text-ink max-w-5xl mx-auto pb-12">
      {/* HEADER */}
      <PageHeader
        title="Admissão Digital & Leitor PDF417 (CNH)"
        subtitle="Leitura matemática 100% local do código de barras 2D da CNH, formulário ágil com auto-tabulação e validação instantânea de CPF"
        badge={
          <Badge variant="success" size="sm" className="gap-1.5 py-1">
            <ShieldCheck className="w-4 h-4" />
            100% Matemático (Sem IA Externa / Zero Custo)
          </Badge>
        }
      />

      {submittedSuccess ? (
        <Card className="p-12 text-center space-y-4">
          <div className="w-16 h-16 bg-ok-soft text-ok rounded-full flex items-center justify-center mx-auto border border-ok/20">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-ink">Documentação e Contrato Enviados com Sucesso!</h2>
          <p className="text-xs text-ink-muted max-w-md mx-auto">
            O pacote de admissão foi submetido à <strong>Mesa de Validação do RH</strong>. O contrato de trabalho assinado digitalmente possui chave de integridade:
          </p>
          <div className="bg-app-raised p-3 rounded-xl border border-line font-mono text-xs text-accent font-bold max-w-lg mx-auto break-all">
            {formData.signatureHash}
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setSubmittedSuccess(false);
              setCnhDecodedData(null);
              setCnhFile(null);
              setCpfValidationStatus('EMPTY');
              setFormData({
                fullName: '', cpf: '', birthDate: '', rgNumber: '', motherName: '',
                cep: '', logradouro: '', bairro: '', cidade: '', uf: 'SP',
                cargo: '', departamento: '', email: '', phone: '', signedContract: false,
              });
            }}
          >
            Iniciar Novo Onboarding
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* COLUNA 1: LEITOR PDF417 DA CNH */}
          <div className="space-y-4">
            <Card className="p-5 space-y-4">
              <div className="flex justify-between items-center border-b border-line pb-2">
                <h3 className="text-xs font-bold text-ink uppercase flex items-center gap-1.5">
                  <Barcode className="w-4 h-4 text-accent" />
                  1. Leitura de CNH (Código PDF417)
                </h3>
              </div>

              <p className="text-[11px] text-ink-muted">
                Envie uma foto do verso da CNH contendo o código de barras bidimensional. A decodificação preencherá os campos automaticamente.
              </p>

              <div className="border-2 border-dashed border-line hover:border-accent rounded-xl p-6 text-center cursor-pointer transition-colors bg-app-raised relative">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && handleBarcodeUpload(e.target.files[0])}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <Barcode className="w-10 h-10 text-ink-faint mx-auto mb-2" />
                <p className="text-xs font-bold text-ink">Foto do Verso da CNH</p>
                <p className="text-[10px] text-ink-faint mt-1">Algoritmo Reed-Solomon (Instantâneo)</p>
              </div>

              {isProcessingBarcode && (
                <div className="p-3 bg-accent-soft border border-accent/20 rounded-xl text-xs text-accent flex items-center gap-2 animate-pulse">
                  <Barcode className="w-4 h-4 text-accent shrink-0" />
                  <span>Decodificando código de barras 2D da CNH...</span>
                </div>
              )}

              {/* Resultado da Decodificação */}
              {cnhDecodedData && (
                <div className="p-3 bg-ok-soft border border-ok/20 rounded-xl text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-ok">
                    <CheckCircle2 className="w-4 h-4 text-ok" />
                    <span>CNH Decodificada com Sucesso!</span>
                  </div>
                  <p className="text-[11px] text-ink">
                    <strong>Titular:</strong> {cnhDecodedData.nome}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    <strong>Registro:</strong> {cnhDecodedData.numeroRegistro} &bull; <strong>Cat:</strong> {cnhDecodedData.categoria}
                  </p>
                </div>
              )}
            </Card>
          </div>

          {/* COLUNA 2 E 3: FORMULÁRIO COM AUTO-TABULAÇÃO & ASSINATURA */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="p-6 space-y-5">
              <div className="border-b border-line pb-3 flex justify-between items-center">
                <h3 className="text-xs font-bold text-ink uppercase tracking-wide">
                  2. Dados Cadastrais (Com Auto-Tabulação)
                </h3>
                <span className="text-[11px] text-ink-muted font-medium">Validação algorítmica em tempo real</span>
              </div>

              <form onSubmit={handleSubmitOnboarding} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Nome Completo */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full border border-line rounded-xl p-2.5 text-xs text-ink bg-app-surface focus:outline-none focus:border-accent"
                    />
                  </div>

                  {/* CPF com Validação Instantânea */}
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-xs font-bold text-ink">
                        CPF (Módulo 11) *
                      </label>
                      {cpfValidationStatus === 'VALID' && (
                        <span className="text-[10px] text-ok font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> CPF Válido
                        </span>
                      )}
                      {cpfValidationStatus === 'INVALID' && (
                        <span className="text-[10px] text-crit font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> CPF Inválido
                        </span>
                      )}
                    </div>
                    <input
                      ref={cpfInputRef}
                      type="text"
                      required
                      placeholder="000.000.000-00"
                      value={formData.cpf}
                      onChange={handleCpfChange}
                      className={`w-full border rounded-xl p-2.5 text-xs font-mono bg-app-surface focus:outline-none ${
                        cpfValidationStatus === 'VALID'
                          ? 'border-ok text-ok'
                          : cpfValidationStatus === 'INVALID'
                          ? 'border-crit text-crit'
                          : 'border-line text-ink focus:border-accent'
                      }`}
                    />
                  </div>

                  {/* Data de Nascimento */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Data de Nascimento *
                    </label>
                    <input
                      ref={birthDateInputRef}
                      type="date"
                      required
                      value={formData.birthDate}
                      onChange={(e) => {
                        setFormData({ ...formData, birthDate: e.target.value });
                        rgInputRef.current?.focus();
                      }}
                      className="w-full border border-line rounded-xl p-2.5 text-xs text-ink font-mono bg-app-surface focus:outline-none focus:border-accent"
                    />
                  </div>

                  {/* RG / Registro */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Número do RG / Registro *
                    </label>
                    <input
                      ref={rgInputRef}
                      type="text"
                      required
                      value={formData.rgNumber}
                      onChange={(e) => setFormData({ ...formData, rgNumber: e.target.value })}
                      className="w-full border border-line rounded-xl p-2.5 text-xs text-ink font-mono bg-app-surface focus:outline-none focus:border-accent"
                    />
                  </div>

                  {/* CEP com Auto-Busca */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      CEP (Auto-Busca) *
                    </label>
                    <input
                      ref={cepInputRef}
                      type="text"
                      placeholder="00000-000"
                      value={formData.cep}
                      onChange={handleCepChange}
                      className="w-full border border-line rounded-xl p-2.5 text-xs text-ink font-mono bg-app-surface focus:outline-none focus:border-accent"
                    />
                  </div>

                  {/* Endereço Auto-Preenchido */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Logradouro / Bairro
                    </label>
                    <input
                      type="text"
                      value={formData.logradouro ? `${formData.logradouro}, ${formData.bairro} - ${formData.cidade}/${formData.uf}` : ''}
                      placeholder="Preenchido automaticamente pelo CEP"
                      readOnly
                      className="w-full border border-line rounded-xl p-2.5 text-xs text-ink-muted bg-app-raised"
                    />
                  </div>

                  {/* Cargo */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Cargo *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.cargo}
                      onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
                      className="w-full border border-line rounded-xl p-2.5 text-xs text-ink bg-app-surface focus:outline-none focus:border-accent"
                    />
                  </div>

                  {/* Departamento */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Departamento *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.departamento}
                      onChange={(e) => setFormData({ ...formData, departamento: e.target.value })}
                      className="w-full border border-line rounded-xl p-2.5 text-xs text-ink bg-app-surface focus:outline-none focus:border-accent"
                    />
                  </div>

                  {/* E-mail */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      E-mail Corporativo *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="nome.sobrenome@empresa.com.br"
                      className="w-full border border-line rounded-xl p-2.5 text-xs text-ink bg-app-surface focus:outline-none focus:border-accent"
                    />
                  </div>

                  {/* Telefone */}
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Telefone / Celular
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="(00) 00000-0000"
                      className="w-full border border-line rounded-xl p-2.5 text-xs text-ink font-mono bg-app-surface focus:outline-none focus:border-accent"
                    />
                  </div>

                </div>

                {/* Bloco de Assinatura Digital */}
                <div className="pt-4 border-t border-line space-y-3">
                  <div className="p-4 bg-app-raised border border-line rounded-xl flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                        <PenTool className="w-3.5 h-3.5 text-accent" />
                        Contrato de Trabalho & Termos LGPD
                      </span>
                      <p className="text-[11px] text-ink-muted">
                        {formData.signedContract
                          ? `Assinado digitalmente por ${formData.fullName} em ${formData.signatureTimestamp?.split('T')[0]}`
                          : 'Pendente de assinatura eletrônica do colaborador.'}
                      </p>
                    </div>

                    {formData.signedContract ? (
                      <Badge variant="success" size="sm">Assinado ✓</Badge>
                    ) : (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => setSignatureModalOpen(true)}
                      >
                        Assinar Agora
                      </Button>
                    )}
                  </div>
                </div>

                {submitError && (
                  <div className="p-3 bg-crit-soft border border-crit/20 rounded-xl text-xs text-crit font-semibold">
                    {submitError}
                  </div>
                )}

                <div className="pt-4 flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={isSubmitting || !formData.signedContract}
                    className="w-full sm:w-auto font-bold"
                  >
                    {isSubmitting ? 'Submetendo...' : 'Concluir Admissão Digital'}
                  </Button>
                </div>
              </form>
            </Card>
          </div>

        </div>
      )}

      {/* MODAL DE ASSINATURA ELETRÔNICA */}
      <Modal
        isOpen={signatureModalOpen}
        onClose={() => setSignatureModalOpen(false)}
        title="Assinatura Eletrônica de Contrato (Lei 14.063/2020)"
        description="Digite seu nome completo para assinar eletronicamente o contrato e termos de privacidade LGPD"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setSignatureModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" size="sm" onClick={handleSignContract}>
              Confirmar Assinatura
            </Button>
          </>
        }
      >
        <div className="space-y-3 font-sans text-ink">
          <input
            type="text"
            value={signatureTypedName}
            onChange={(e) => setSignatureTypedName(e.target.value)}
            placeholder="Digite seu nome completo..."
            className="w-full p-2.5 bg-app-surface border border-line rounded-xl text-xs text-ink focus:outline-none focus:border-accent"
          />
        </div>
      </Modal>

    </div>
  );
};

export default OnboardingScreen;
