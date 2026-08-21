import React, { useState, useMemo } from 'react';
import {
  HelpCircle,
  X,
  Search,
  Video,
  BookOpen,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Play,
  CheckCircle2,
  Send,
  Sparkles,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useUIStore } from '../../store/useUIStore';

interface HelpCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TutorialVideo {
  id: string;
  title: string;
  category: string;
  duration: string;
  description: string;
  thumbnailUrl: string;
}

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: 'GERAL' | 'PONTO' | 'FERIAS' | 'FOLHA' | 'GESTOR';
}

export const HelpCenterModal: React.FC<HelpCenterModalProps> = ({ isOpen, onClose }) => {
  const { toggleTour } = useUIStore();
  const [activeTab, setActiveTab] = useState<'tutoriais' | 'faq' | 'suporte'>('tutoriais');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>('faq-1');
  const [ticketSubmitted, setTicketSubmitted] = useState<boolean>(false);
  const [activeVideoModal, setActiveVideoModal] = useState<TutorialVideo | null>(null);

  const TUTORIAL_VIDEOS: TutorialVideo[] = [
    {
      id: 'vid-1',
      title: 'Como Bater Ponto com Geolocalização e PIN',
      category: 'Ponto Eletrônico REP-P',
      duration: '2:15 min',
      description: 'Aprenda a efetuar o registro de ponto, permitir o GPS e registrar marcações mesmo em modo offline.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&q=80&w=400',
    },
    {
      id: 'vid-2',
      title: 'Solicitação de Férias e Abono Pecuniário',
      category: 'Gestão de Férias',
      duration: '3:00 min',
      description: 'Como solicitar períodos de férias, simular abono de 10 dias e acompanhar a aprovação da liderança.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&q=80&w=400',
    },
    {
      id: 'vid-3',
      title: 'Tratamento de Ponto e Envio de Atestado Médico',
      category: 'Controle de Jornada',
      duration: '2:40 min',
      description: 'Passo a passo para enviar atestados médicos com anexo ou solicitar correção de esquecimento de marcação.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=400',
    },
    {
      id: 'vid-4',
      title: 'Aprovação de Solicitações para Gestores de Equipe',
      category: 'Gestão de Equipe',
      duration: '3:30 min',
      description: 'Como gestores revisam e aprovam ajustes de ponto, férias e atestados com 1 clique.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=400',
    },
  ];

  const FAQ_ITEMS: FAQItem[] = [
    {
      id: 'faq-1',
      category: 'PONTO',
      question: 'O que fazer se eu estiver sem internet no momento de bater o ponto?',
      answer: 'O sistema possui tecnologia PWA com armazenamento local. Você pode bater o ponto normalmente mesmo offline. Sua batida será assinada com hash SHA-256 e sincronizada automaticamente assim que o dispositivo reconectar à internet.',
    },
    {
      id: 'faq-2',
      category: 'PONTO',
      question: 'Como funciona a tolerância de horário e as horas extras?',
      answer: 'Conforme o Artigo 58 da CLT e a Portaria MTP nº 671/2021, há uma tolerância de até 10 minutos diários (5 min por batida). Variações além desse limite serão automaticamente computadas como horas extras ou débito no espelho de ponto.',
    },
    {
      id: 'faq-3',
      category: 'FERIAS',
      question: 'Com quanta antecedência devo solicitar minhas férias?',
      answer: 'A legislação trabalhista (Art. 135 da CLT) determina que as férias devem ser avisadas com no mínimo 30 dias de antecedência. No Grid RH, você pode simular os períodos disponíveis no seu painel de férias.',
    },
    {
      id: 'faq-4',
      category: 'FOLHA',
      question: 'Onde encontro meu holerite e comprovante de rendimentos?',
      answer: 'Seu holerite mensal está disponível na aba "Folha & eSocial", permitindo a visualização dos proventos, descontos de INSS/IRRF e download em PDF assinado.',
    },
    {
      id: 'faq-5',
      category: 'GESTOR',
      question: 'Como aprovar ou recusar solicitações da minha equipe?',
      answer: 'Gestores e RH possuem acesso à "Central de Aprovações", onde todas as pendências (atestados, abonos, ajustes de ponto e férias) são listadas com filtros e histórico de aprovação.',
    },
  ];

  const filteredFaqs = useMemo(() => {
    if (!searchQuery) return FAQ_ITEMS;
    const q = searchQuery.toLowerCase();
    return FAQ_ITEMS.filter(
      (f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  if (!isOpen) return null;

  const handleStartTour = () => {
    onClose();
    toggleTour(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm animate-fadeIn font-sans"
    >
      <div className="bg-app-surface rounded-2xl shadow-lg w-full max-w-3xl max-h-[90vh] overflow-hidden border border-line text-ink flex flex-col">
        
        {/* CABEÇALHO */}
        <div className="p-5 bg-app-raised border-b border-line flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-accent-soft text-accent rounded-xl">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 id="help-title" className="text-base font-bold text-ink">
                Central de Ajuda & Guia
              </h2>
              <p className="text-xs text-ink-muted">
                Tutoriais em vídeo, FAQ interativo e suporte ao colaborador.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleStartTour}
              leftIcon={<Sparkles className="w-3.5 h-3.5 text-accent" />}
            >
              Tour do Sistema
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="text-ink-faint hover:text-ink p-1 rounded"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* NAVEGAÇÃO DE ABAS */}
        <div className="flex border-b border-line px-5 pt-3 gap-2 bg-app-raised text-xs font-semibold">
          <button
            onClick={() => setActiveTab('tutoriais')}
            className={`pb-3 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'tutoriais'
                ? 'border-accent text-accent font-bold'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            <Video className="w-4 h-4" />
            <span>Vídeos Tutoriais</span>
          </button>

          <button
            onClick={() => setActiveTab('faq')}
            className={`pb-3 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'faq'
                ? 'border-accent text-accent font-bold'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Perguntas Frequentes (FAQ)</span>
          </button>

          <button
            onClick={() => setActiveTab('suporte')}
            className={`pb-3 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'suporte'
                ? 'border-accent text-accent font-bold'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Falar com o RH / Suporte</span>
          </button>
        </div>

        {/* CONTEÚDO PRINCIPAL */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">

          {/* ABA 1: VÍDEOS TUTORIAIS */}
          {activeTab === 'tutoriais' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {TUTORIAL_VIDEOS.map((vid) => (
                  <div
                    key={vid.id}
                    className="border border-line rounded-xl overflow-hidden bg-app-surface shadow-sm hover:border-line-strong transition-all flex flex-col justify-between"
                  >
                    <div className="relative group cursor-pointer" onClick={() => setActiveVideoModal(vid)}>
                      <img src={vid.thumbnailUrl} alt={vid.title} className="w-full h-32 object-cover" />
                      <div className="absolute inset-0 bg-ink/40 flex items-center justify-center group-hover:bg-ink/50 transition-colors">
                        <div className="p-3 bg-app-surface rounded-full shadow text-accent group-hover:scale-110 transition-transform">
                          <Play className="w-5 h-5 fill-current" />
                        </div>
                      </div>
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 bg-ink/70 text-white rounded text-[10px] font-mono tabular-nums">
                        {vid.duration}
                      </span>
                    </div>

                    <div className="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-accent uppercase tracking-wider block">
                          {vid.category}
                        </span>
                        <h3 className="font-bold text-xs text-ink line-clamp-2">
                          {vid.title}
                        </h3>
                        <p className="text-[11px] text-ink-muted mt-1 line-clamp-2">
                          {vid.description}
                        </p>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveVideoModal(vid)}
                        className="w-full mt-3 text-xs"
                      >
                        Assistir Demonstração
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ABA 2: FAQ INTERATIVO */}
          {activeTab === 'faq' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-ink-faint absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar dúvida ou palavra-chave (ex: atestado, horas extras, férias)..."
                  className="w-full pl-9 pr-4 py-2.5 bg-app-surface border border-line rounded-xl text-xs text-ink placeholder-ink-faint focus:outline-none focus:border-accent"
                />
              </div>

              <div className="space-y-2">
                {filteredFaqs.map((faq) => {
                  const isExpanded = expandedFaqId === faq.id;

                  return (
                    <div
                      key={faq.id}
                      className="border border-line rounded-xl overflow-hidden transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedFaqId(isExpanded ? null : faq.id)}
                        className="w-full p-3.5 bg-app-raised hover:bg-line/40 text-left flex items-center justify-between text-xs font-bold text-ink"
                      >
                        <span className="flex items-center gap-2">
                          <Badge variant="info" size="sm">{faq.category}</Badge>
                          <span>{faq.question}</span>
                        </span>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-ink-faint" /> : <ChevronDown className="w-4 h-4 text-ink-faint" />}
                      </button>

                      {isExpanded && (
                        <div className="p-4 bg-app-surface text-xs text-ink-muted border-t border-line leading-relaxed animate-fadeIn">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ABA 3: SUPORTE AO RH */}
          {activeTab === 'suporte' && (
            <div className="space-y-4">
              {ticketSubmitted ? (
                <div className="p-6 bg-ok-soft border border-ok/20 rounded-2xl text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-ok mx-auto" />
                  <h3 className="font-bold text-sm text-ok">
                    Chamado Registrado com Sucesso!
                  </h3>
                  <p className="text-xs text-ink max-w-md mx-auto">
                    Seu chamado <strong>#RH-2026-0842</strong> foi encaminhado para a equipe de Recursos Humanos. O prazo de resposta é de até 24 horas úteis.
                  </p>
                  <Button variant="outline" size="sm" onClick={() => setTicketSubmitted(false)}>
                    Abrir Outro Chamado
                  </Button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setTicketSubmitted(true);
                  }}
                  className="space-y-3"
                >
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-ink">
                      Assunto / Categoria do Chamado
                    </label>
                    <select className="w-full p-2.5 bg-app-surface border border-line rounded-xl text-xs text-ink font-medium focus:outline-none focus:border-accent">
                      <option value="ponto">Dúvida sobre Registro de Ponto / Espelho</option>
                      <option value="folha">Dúvida sobre Holerite / Descontos</option>
                      <option value="ferias">Agendamento ou Saldo de Férias</option>
                      <option value="beneficios">Inclusão / Alteração de Benefícios</option>
                      <option value="ti">Problema Técnico / Acesso</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-ink">
                      Descrição da Solicitação
                    </label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Descreva detalhadamente sua dúvida ou solicitação para a equipe de RH..."
                      className="w-full p-3 bg-app-surface border border-line rounded-xl text-xs text-ink placeholder-ink-faint focus:outline-none focus:border-accent"
                    />
                  </div>

                  <Button type="submit" variant="primary" size="md" className="w-full">
                    <Send className="w-4 h-4 mr-2" />
                    Enviar Chamado ao RH
                  </Button>
                </form>
              )}
            </div>
          )}

        </div>

        {/* MODAL DE PLAYER DE VÍDEO TUTORIAL */}
        {activeVideoModal && (
          <div className="p-4 bg-nav-bg text-nav-text border-t border-nav-line flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Play className="w-4 h-4 text-accent" />
              <div>
                <span className="text-xs font-bold text-white block">{activeVideoModal.title}</span>
                <span className="text-[10px] text-nav-group font-mono">Duração: {activeVideoModal.duration}</span>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveVideoModal(null)}>
              Fechar Vídeo
            </Button>
          </div>
        )}

      </div>
    </div>
  );
};

export default HelpCenterModal;
