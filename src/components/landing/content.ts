// ==============================================================================
// CONTEUDO DA LANDING PAGE
// Somente o que o sistema ENTREGA hoje. Nao ha depoimentos, logotipos de clientes, precos
// nem numeros de mercado: nada disso existe ainda. Ao incluir algo novo, confirme que esta
// implementado no sistema.
// ==============================================================================

/** Opcoes de titulo do hero. Troque `ACTIVE_HEADLINE` para testar outra. */
export const HEADLINE_OPTIONS = [
  { lead: 'Ponto, folha e pessoas.', accent: 'Um só sistema.' },
  { lead: 'Gestão de pessoas', accent: 'que você consegue auditar.' },
  { lead: 'Do ponto ao holerite,', accent: 'tudo com rastro.' },
] as const;

export const ACTIVE_HEADLINE = 1;

export const HERO = {
  pill: 'Ponto eletrônico · Folha · eSocial · LGPD',
  subtitle:
    'O Grid RH reúne registro de ponto, espelho, folha, eSocial, admissão, desenvolvimento e privacidade em uma única plataforma multiempresa, com cada ação registrada.',
};

export const BADGES = ['Portaria 671 / MTP', 'AEJ', 'eSocial', 'LGPD', 'Verificação em duas etapas', 'Multiempresa'];

export interface Feature {
  tag: string;
  title: string;
  text: string;
}

export const FEATURES: Feature[] = [
  {
    tag: 'ponto',
    title: 'Ponto eletrônico',
    text: 'Registro com PIN pessoal e geolocalização, e fila de envio quando o aparelho está sem internet. O comprovante é assinado (SHA-256) no servidor e encadeado ao registro anterior.',
  },
  {
    tag: 'espelho',
    title: 'Espelho e tratamento de ponto',
    text: 'Gestão e RH ajustam o ponto sem aceite; o colaborador solicita e a gestão aprova. A batida original nunca é alterada e cada tratamento fica na auditoria.',
  },
  {
    tag: 'aej',
    title: 'Arquivo Eletrônico de Jornada',
    text: 'Geração do AEJ do período com todas as marcações da empresa, sem cortes por volume.',
  },
  {
    tag: 'folha',
    title: 'Folha e eSocial',
    text: 'Cálculo da folha, holerites e eventos do eSocial. Se faltar um dado obrigatório, o sistema avisa em vez de inventar.',
  },
  {
    tag: 'admissão',
    title: 'Admissão e recrutamento',
    text: 'Admissão digital com leitura de documentos, mesa de validação do RH, vagas, candidatos e portal do candidato.',
  },
  {
    tag: 'gente',
    title: 'Gente e desenvolvimento',
    text: 'Avaliação 9-box, PDI, clima e eNPS, diversidade e inclusão, carreira e sucessão, treinamentos e feedbacks restritos à gestão.',
  },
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
  {
    tag: 'isolamento',
    title: 'Cada empresa vê só o que é seu',
    text: 'O isolamento entre empresas é aplicado no banco de dados, não apenas na tela.',
  },
  {
    tag: 'mfa',
    title: 'Verificação em duas etapas',
    text: 'Obrigatória para administradores de RH. Sem o segundo fator, os privilégios não valem nem por acesso direto à API.',
  },
  {
    tag: 'auditoria',
    title: 'Trilha de auditoria imutável',
    text: 'Alterações em dados de pessoas, folha, ponto e configurações ficam registradas, e o registro não pode ser editado nem apagado.',
  },
  {
    tag: 'lgpd',
    title: 'Direitos do titular',
    text: 'Cada pessoa baixa os próprios dados e abre solicitações com prazo. O RH exporta e elimina dados de ex-colaboradores.',
  },
  {
    tag: 'sensível',
    title: 'Dados sensíveis por papel',
    text: 'Salário visível só ao RH; CPF e dados cadastrais só à gestão e ao próprio titular. Documentos ficam em armazenamento privado com link temporário.',
  },
];

export const STEPS = [
  { n: '01', title: 'Fale com a gente', text: 'Conte sobre a sua empresa. Retornamos o contato.' },
  { n: '02', title: 'Criamos o seu ambiente', text: 'Sua empresa é criada e o administrador de RH recebe o acesso para definir a própria senha.' },
  { n: '03', title: 'Comece a usar', text: 'Cadastre a equipe, ative o ponto e acompanhe tudo pelo painel. A conta começa em período de teste.' },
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
