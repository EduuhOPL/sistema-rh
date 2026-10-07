// ==============================================================================
// CONTEUDO DA LANDING PAGE
// Somente o que o sistema ENTREGA hoje. Nao ha depoimentos, logotipos de clientes, precos
// nem numeros de mercado: nada disso existe ainda. As imagens sao capturas reais do sistema
// com uma empresa de demonstracao de dados 100% ficticios (supabase/demo).
// Ao incluir algo novo, confirme que esta implementado no sistema.
// ==============================================================================

/** Opcoes de titulo do hero. Troque `ACTIVE_HEADLINE` para testar outra. */
export const HEADLINE_OPTIONS = [
  { lead: 'Ponto, folha e pessoas.', accent: 'Um só sistema.' },
  { lead: 'Gestão de pessoas', accent: 'que você consegue auditar.' },
  { lead: 'Do ponto ao holerite,', accent: 'tudo com rastro.' },
  { lead: 'Ponto, férias e folha', accent: 'sem passivo escondido.' },
] as const;

export const ACTIVE_HEADLINE = 3;

export const HERO = {
  pill: 'Ponto eletrônico · Folha · eSocial · LGPD',
  subtitle:
    'Para empresas de 20 a 300 colaboradores: alertas antes de o prazo estourar e registros que você entrega à fiscalização em minutos. Ponto, folha, eSocial e LGPD em uma só plataforma, com cada ação registrada.',
};

/**
 * Contato direto. Preencha para exibir o botao de WhatsApp na landing (so digitos com DDI, ex.: '5511999999999').
 * Deixe vazio para ocultar.
 */
export const WHATSAPP_NUMBER = '';

export const BADGES = ['Desenhado para a Portaria 671', 'AEJ', 'eSocial', 'LGPD', 'Verificação em duas etapas', 'Multiempresa'];

export const DISCLAIMER = 'Imagens do sistema com dados fictícios de uma empresa de demonstração.';

// ------------------------------------------------------------------ vitrines (imagem + texto)
export interface Showcase {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  bullets: string[];
  image: string;
  width: number;
  height: number;
  alt: string;
  label: string;
}

export const SHOWCASES: Showcase[] = [
  {
    id: 'ponto',
    eyebrow: 'ponto eletrônico',
    title: 'Registro de ponto com PIN e hora oficial.',
    text: 'O colaborador registra a jornada com o PIN pessoal. O comprovante é assinado no servidor e encadeado ao registro anterior.',
    bullets: [
      'PIN individual de 4 dígitos por colaborador',
      'Hora oficial de Brasília (NTP.br) no relógio',
      'Fila de envio quando o aparelho está sem internet',
      'Comprovante assinado (SHA-256) e encadeado',
    ],
    image: '/landing/registro-ponto.webp',
    width: 1050,
    height: 1065,
    alt: 'Tela de registro de ponto com relógio, botões de marcação e teclado de PIN',
    label: 'ponto / registrar',
  },
  {
    id: 'espelho',
    eyebrow: 'espelho de ponto',
    title: 'Horas, saldo e divergências do mês, em uma tela.',
    text: 'Gestão e RH acompanham cada colaborador e tratam inconsistências. A batida original nunca é alterada: o tratamento é um registro à parte e fica na auditoria.',
    bullets: [
      'Horas trabalhadas, saldo do mês e dias com divergência',
      'Gestão e RH ajustam sem aceite; colaborador solicita e a gestão aprova',
      'Espelho em PDF assinado',
    ],
    image: '/landing/espelho.webp',
    width: 2160,
    height: 1350,
    alt: 'Espelho de ponto mensal de um colaborador com horários, totais e saldo',
    label: 'ponto / espelho',
  },
  {
    id: 'gente',
    eyebrow: 'gente e desenvolvimento',
    title: 'Matriz 9-box e PDI ligados às avaliações.',
    text: 'Mapeie talentos por potencial e desempenho e acompanhe o plano de desenvolvimento de cada pessoa, no mesmo lugar do ponto e da folha.',
    bullets: [
      'Matriz 9-box interativa com arrastar e soltar',
      'Avaliações e metas de PDI por colaborador',
      'Clima e eNPS, diversidade e inclusão, carreira e sucessão',
    ],
    image: '/landing/ninebox.webp',
    width: 2160,
    height: 1350,
    alt: 'Matriz 9-box com colaboradores distribuídos entre os quadrantes',
    label: 'gente / avaliação e PDI',
  },
  {
    id: 'folha',
    eyebrow: 'folha e eSocial',
    title: 'Da prévia de cálculo ao holerite.',
    text: 'Cálculo de proventos, INSS progressivo, IRRF e FGTS. A competência em aberto mostra uma prévia e só grava ao ser fechada.',
    bullets: [
      'Demonstrativo consolidado por colaborador',
      'Holerites digitais',
      'Painel de eventos do eSocial; se faltar dado obrigatório, o sistema avisa',
    ],
    image: '/landing/folha.webp',
    width: 2160,
    height: 1350,
    alt: 'Resumo da folha de pagamento com totais e demonstrativo por colaborador',
    label: 'dp / folha e eSocial',
  },
  {
    id: 'auditoria',
    eyebrow: 'auditoria e LGPD',
    title: 'Quem fez o quê, e quando.',
    text: 'Alterações em dados de pessoas, folha, ponto e configurações ficam registradas com o autor, o recurso e o detalhe. Os usuários da sua empresa não conseguem editar nem apagar esse registro.',
    bullets: [
      'Filtro por tipo de ação e busca por e-mail, recurso ou detalhe',
      'Consulta a fichas e documentos também é registrada',
      'Exportação e solicitações de titulares (LGPD)',
    ],
    image: '/landing/auditoria.webp',
    width: 2160,
    height: 1350,
    alt: 'Trilha de auditoria com data, usuário, tipo de operação e recurso afetado',
    label: 'governança / auditoria',
  },
  {
    id: 'colaboradores',
    eyebrow: 'colaboradores',
    title: 'A equipe inteira, com ficha individual.',
    text: 'Lista com busca e filtro por departamento. Cada ficha reúne avaliações, PDI e feedbacks visíveis apenas para a gestão e o RH.',
    bullets: [
      'Busca por nome, cargo ou e-mail',
      'Feedbacks de gestão restritos à gestão e ao RH',
      'Admissão digital e mesa de validação do RH',
    ],
    image: '/landing/colaboradores.webp',
    width: 2160,
    height: 1350,
    alt: 'Lista de colaboradores com cargo, departamento, gestor e data de admissão',
    label: 'gente / colaboradores',
  },
];

// ------------------------------------------------------------------ cards (larguras assimetricas; altura igual)
export interface Feature {
  tag: string;
  title: string;
  text: string;
  /** colunas de 12 no desktop; cada linha soma 12 */
  span: 3 | 4 | 5 | 7 | 8;
}

export const FEATURES: Feature[] = [
  { tag: 'ponto', title: 'Ponto eletrônico', span: 7, text: 'Registro com PIN pessoal e geolocalização, e fila de envio sem internet. Comprovante assinado (SHA-256) no servidor e encadeado ao anterior.' },
  { tag: 'aej', title: 'Arquivo Eletrônico de Jornada', span: 5, text: 'Geração do AEJ do período com todas as marcações da empresa, sem cortes por volume.' },
  { tag: 'folha', title: 'Folha e eSocial', span: 5, text: 'Cálculo da folha, holerites e eventos do eSocial. Se faltar um dado obrigatório, o sistema avisa em vez de inventar.' },
  { tag: 'admissão', title: 'Admissão e recrutamento', span: 7, text: 'Admissão digital com leitura de documentos, mesa de validação do RH, vagas, candidatos e portal do candidato.' },
  { tag: 'férias', title: 'Férias e benefícios', span: 8, text: 'Solicitação e aprovação de férias e gestão dos benefícios oferecidos aos colaboradores.' },
  { tag: 'alertas', title: 'Alertas antes do prazo', span: 4, text: 'Férias perto de virar pagamento em dobro (Art. 137 da CLT) e horas extras acumuladas, com o motivo de cada alerta.' },
];

export interface Domain {
  name: string;
  items: string[];
}

export const DOMAINS: Domain[] = [
  { name: 'Estratégia', items: ['Visão executiva', 'People Analytics', 'Benchmarking interno'] },
  { name: 'Ponto', items: ['Registro de ponto', 'Espelho de ponto', 'Central de aprovações'] },
  { name: 'Departamento pessoal', items: ['Folha e eSocial', 'Férias', 'Benefícios'] },
  { name: 'Carreira', items: ['Recrutamento (ATS)', 'Admissão digital', 'Carreira e sucessão'] },
  { name: 'Gente', items: ['Avaliação e PDI', 'Clima e eNPS', 'Organograma', 'Treinamentos'] },
  { name: 'Governança', items: ['Trilha de auditoria', 'Privacidade e LGPD', 'Integrações', 'Configurações'] },
];

export const SECURITY: Feature[] = [
  { tag: 'isolamento', title: 'Cada empresa vê só o que é seu', span: 5, text: 'O isolamento entre empresas é aplicado no banco de dados, não apenas na tela.' },
  { tag: 'mfa', title: 'Verificação em duas etapas', span: 4, text: 'Obrigatória para administradores de RH. Sem o segundo fator, os privilégios não valem nem por acesso direto à API.' },
  { tag: 'auditoria', title: 'Auditoria imutável', span: 3, text: 'Os usuários da sua empresa não conseguem editar nem apagar o registro de alterações.' },
  { tag: 'lgpd', title: 'Direitos do titular', span: 7, text: 'Cada pessoa baixa os próprios dados e abre solicitações com prazo. O RH exporta e elimina dados de ex-colaboradores.' },
  { tag: 'sensível', title: 'Dados sensíveis por papel', span: 5, text: 'Salário só para o RH; CPF e dados cadastrais só para a gestão e o titular. Documentos em armazenamento privado, com link temporário.' },
];

export interface Step {
  n: string;
  title: string;
  text: string;
  span: 3 | 4 | 5;
}

export const STEPS: Step[] = [
  { n: '01', title: 'Fale com a gente', span: 4, text: 'Conte sobre a sua empresa. Retornamos o contato.' },
  { n: '02', title: 'Criamos o seu ambiente', span: 5, text: 'Sua empresa é criada e o administrador de RH recebe o acesso para definir a própria senha.' },
  { n: '03', title: 'Comece a usar', span: 3, text: 'Cadastre a equipe e ative o ponto. A conta começa em período de teste.' },
];

/** Estrutura real do registro de ponto (sem dados de exemplo inventados). */
export const RECORD_SAMPLE: ReadonlyArray<readonly [string, string]> = [
  ['id', '<uuid do registro>'],
  ['user_id', '<uuid do colaborador>'],
  ['type', 'ENTRADA | PAUSA_INICIO | PAUSA_FIM | SAIDA'],
  ['timestamp', '<horário do servidor, UTC>'],
  ['latitude / longitude', '<geolocalização do aparelho>'],
  ['previous_hash', '<signature_hash do registro anterior>'],
  ['signature_hash', 'SHA-256 de todos os campos acima'],
];

/**
 * Perguntas frequentes da landing. Cada resposta descreve so o que o sistema faz hoje (sem promessa de
 * certificacao, sem numero de prazo ou preco que muda por configuracao). Se uma funcao mudar, revise aqui.
 */
export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQS: FaqItem[] = [
  {
    question: 'O Grid RH usa inteligência artificial?',
    answer:
      'Não. Os cálculos de folha, ponto e alertas seguem regras fixas e conferíveis. Nenhuma decisão sobre pessoas é tomada por IA, e nenhum dado do seu RH é usado para treinar modelos.',
  },
  {
    question: 'Como funciona o ponto eletrônico?',
    answer:
      'Cada batida é assinada digitalmente no servidor, encadeada à anterior e protegida por um PIN individual. Ajustes de gestão ou RH ficam registrados com autor, data e motivo, e o sistema gera o AEJ (Arquivo Eletrônico de Jornada) para a fiscalização.',
  },
  {
    question: 'Os dados da minha empresa ficam separados dos das outras?',
    answer:
      'Sim. O isolamento é feito no próprio banco de dados, não só na tela: uma consulta de um usuário só enxerga a empresa dele. Esse isolamento é verificado por testes automatizados a cada mudança de segurança.',
  },
  {
    question: 'Quem pode ver salários e documentos dos colaboradores?',
    answer:
      'Salários e documentos ficam restritos ao RH. Administradores de RH entram com verificação em duas etapas. Colaboradores e gestores veem apenas o que o papel deles permite.',
  },
  {
    question: 'Como é cobrado?',
    answer:
      'Um valor mínimo mensal mais um valor por colaborador ativo, com faixas de desconto por volume. Há período de teste gratuito, e os valores são combinados na contratação. Ao desligar um colaborador, ele deixa de contar como ativo.',
  },
  {
    question: 'O que acontece se um pagamento atrasar?',
    answer:
      'Há um prazo de carência em que o acesso continua normal. Depois dele, o acesso é bloqueado até a regularização. Os dados não são apagados por causa do atraso.',
  },
  {
    question: 'Posso levar meus dados embora?',
    answer:
      'Sim. O RH exporta todos os dados da empresa em um arquivo estruturado (JSON), com links de download dos documentos, e também os dados de cada colaborador individualmente. Cada exportação fica registrada na auditoria.',
  },
  {
    question: 'A localização (GPS) é obrigatória no ponto?',
    answer:
      'Não. O colaborador autoriza, ou não, o uso da localização, e a escolha fica registrada. Sem autorização, a batida é registrada normalmente, sem local. O sistema nunca inventa uma localização.',
  },
  {
    question: 'O sistema gera os eventos do eSocial?',
    answer:
      'Ele monta e valida eventos como a admissão (S-2200) e o afastamento (S-2230). A assinatura digital depende do certificado digital da sua empresa. A conferência final continua sendo do seu RH e do seu contador.',
  },
  {
    question: 'Como falo com o suporte?',
    answer:
      'Antes de contratar, pelo formulário desta página. Depois, por chamados dentro do próprio sistema, com prazo de primeira resposta visível, e há uma página pública de status com avisos de manutenção.',
  },
];
