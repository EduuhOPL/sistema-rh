import React, { useState, useMemo } from 'react';
import {
  HelpCircle,
  X,
  Search,
  BookOpen,
  MessageSquare,
  ChevronDown,
  ChevronUp,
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

interface QuickGuide {
  id: string;
  title: string;
  category: string;
  steps: string[];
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

  const QUICK_GUIDES: QuickGuide[] = [
    {
      id: 'guia-ponto',
      title: 'Como bater o ponto',
      category: 'Ponto eletrônico',
      steps: [
        'Abra Ponto e escolha Registrar Ponto.',
        'Toque no tipo de marcação (entrada, saída para almoço, retorno ou saída).',
        'Digite o seu PIN de 4 dígitos e confirme.',
        'Se o aparelho estiver sem internet, a batida fica na fila e é enviada quando a conexão voltar.',
        'A localização é opcional: você escolhe permitir ou não.',
      ],
    },
    {
      id: 'guia-ferias',
      title: 'Como solicitar férias',
      category: 'Férias',
      steps: [
        'Abra DP e escolha Férias & Ausências.',
        'Toque em Solicitar Férias e informe o período desejado.',
        'Envie o pedido: ele segue para a aprovação da sua gestão.',
        'Acompanhe o status na mesma tela.',
      ],
    },
    {
      id: 'guia-ajuste',
      title: 'Como corrigir uma marcação do ponto',
      category: 'Espelho de ponto',
      steps: [
        'Abra Ponto e escolha Espelho de Ponto.',
        'Localize o dia com divergência.',
        'Toque em Solicitar Ajuste e explique o motivo.',
        'A batida original não é alterada: o ajuste fica como registro à parte, com autor e data.',
      ],
    },
    {
      id: 'guia-gestor',
      title: 'Como aprovar solicitações da equipe',
      category: 'Para gestores',
      steps: [
        'Abra Ponto e escolha Central de Aprovações.',
        'Veja os pedidos de ajuste, atestados e férias pendentes.',
        'Use Detalhes para conferir e Aprovar para concluir.',
      ],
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
                Guias rápidos, perguntas frequentes e suporte ao colaborador.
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
            <BookOpen className="w-4 h-4" />
            <span>Guias Rápidos</span>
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

          {/* ABA 1: GUIAS RAPIDOS (passo a passo em texto) */}
          {activeTab === 'tutoriais' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {QUICK_GUIDES.map((g) => (
                <div key={g.id} className="border border-line rounded-xl bg-app-surface p-4 shadow-sm">
                  <span className="text-[10px] font-bold text-accent uppercase tracking-wider block">{g.category}</span>
                  <h3 className="mt-1 font-bold text-sm text-ink">{g.title}</h3>
                  <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-xs text-ink-muted">
                    {g.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              ))}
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

      </div>
    </div>
  );
};

export default HelpCenterModal;
