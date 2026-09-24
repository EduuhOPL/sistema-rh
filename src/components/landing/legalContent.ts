/**
 * Termos de Uso e Política de Privacidade — texto describe o que o sistema realmente faz hoje.
 * Os dois campos marcados como "[PREENCHER]" dependem de quem contrata o Grid RH (razão social,
 * CNPJ) e não podem ser inventados aqui; o dono do sistema deve substituí-los antes de publicar
 * para clientes fora de teste.
 */
export interface LegalSection {
  title: string;
  paragraphs: string[];
}

const UPDATED_AT = 'setembro de 2026';

/** Versao dos Termos + Politica. Mude ao alterar os textos: todos os usuarios precisam aceitar de novo. */
export const LEGAL_VERSION = '2026-09-24';

export const TERMS_OF_USE: LegalSection[] = [
  {
    title: '1. O que é o Grid RH',
    paragraphs: [
      'O Grid RH é um sistema de gestão de pessoas fornecido como software (SaaS) para empresas clientes ("contratantes"). Cada contratante opera em um ambiente isolado dos demais: ponto, folha, documentos, avaliações e demais dados de uma empresa não são acessíveis por outra.',
      'Ao criar uma conta ou usar o sistema em nome de uma empresa, você declara ter poderes para representá-la e aceita estes Termos em nome dela.',
    ],
  },
  {
    title: '2. Contas e responsabilidade pelo acesso',
    paragraphs: [
      'Cada colaborador acessa com credenciais próprias. A contratante é responsável por manter corretos os papéis de acesso (colaborador, gestor, RH) de cada usuário e por desligar o acesso de quem deixa a empresa.',
      'Administradores de RH têm autenticação em duas etapas (MFA) obrigatória. O uso do PIN de ponto é pessoal e intransferível.',
    ],
  },
  {
    title: '3. Uso permitido',
    paragraphs: [
      'O sistema deve ser usado apenas para a gestão de pessoas da própria contratante, respeitando a legislação trabalhista e de proteção de dados aplicável. É proibido usar o sistema para armazenar dados de terceiros sem base legal, tentar acessar dados de outra empresa cliente, ou contornar os controles de segurança.',
    ],
  },
  {
    title: '4. Registro de ponto e trilha de auditoria',
    paragraphs: [
      'Batidas de ponto são assinadas digitalmente no servidor no momento do registro (Portaria 671/MTP) e não podem ser alteradas retroativamente sem deixar rastro: todo ajuste de ponto feito por gestor, RH ou pelo administrador da plataforma fica registrado com autor, data e motivo.',
      'A captura de localização (GPS) depende de o navegador do colaborador permitir; quando indisponível, o sistema registra a ausência de localização — nunca substitui por um valor presumido.',
    ],
  },
  {
    title: '5. Disponibilidade e suporte',
    paragraphs: [
      'O sistema é oferecido "como está", com esforço razoável de disponibilidade. Manutenções podem causar indisponibilidade temporária, com aviso quando possível.',
    ],
  },
  {
    title: '6. Cobrança e cancelamento',
    paragraphs: [
      'Planos, valores e condições de pagamento são os informados na contratação. O não pagamento pode levar à suspensão do acesso após o prazo de carência informado na tela de assinatura. O cancelamento pode ser solicitado a qualquer momento pelos canais de contato.',
    ],
  },
  {
    title: '7. Alterações destes Termos',
    paragraphs: [
      `Estes Termos podem ser atualizados; a versão vigente é sempre a publicada nesta página. Última atualização: ${UPDATED_AT}.`,
    ],
  },
  {
    title: '8. Identificação do fornecedor',
    paragraphs: ['[PREENCHER] Razão social, CNPJ e endereço do fornecedor do Grid RH.'],
  },
];

export const PRIVACY_POLICY: LegalSection[] = [
  {
    title: '1. Quem trata os dados',
    paragraphs: [
      'O Grid RH é o operador dos dados pessoais inseridos no sistema; cada empresa contratante é a controladora dos dados de seus próprios colaboradores, nos termos da LGPD (Lei 13.709/2018).',
      '[PREENCHER] Razão social, CNPJ e contato do encarregado (DPO) do fornecedor.',
    ],
  },
  {
    title: '2. Quais dados são tratados',
    paragraphs: [
      'Dados cadastrais e de admissão de colaboradores (nome, CPF, cargo, departamento), registros de ponto com data, hora e localização opcional, documentos enviados pela empresa (contratos, atestados), avaliações de desempenho, dados de folha de pagamento quando o módulo está em uso, e dados sensíveis quando aplicável (ex.: exames admissionais), sempre restritos ao papel de RH.',
      'Dados de acesso: e-mail, senha (armazenada com hash, nunca em texto claro), e dispositivo usado para login, para segurança da conta.',
    ],
  },
  {
    title: '3. Base legal e finalidade',
    paragraphs: [
      'O tratamento ocorre para execução do contrato de trabalho e obrigações legais e regulatórias (trabalhistas, previdenciárias, fiscais) da empresa contratante, conforme art. 7º, incisos II e V, da LGPD.',
    ],
  },
  {
    title: '4. Isolamento entre empresas clientes',
    paragraphs: [
      'O banco de dados aplica controle de acesso por linha (Row Level Security): cada consulta é filtrada automaticamente pela empresa do usuário autenticado, no próprio banco — não apenas na tela. Colaboradores de uma empresa não conseguem ler dados de outra.',
    ],
  },
  {
    title: '5. Com quem os dados são compartilhados',
    paragraphs: [
      'Prestadores que processam dados em nome do Grid RH (subcontratados): Supabase (banco de dados, autenticação e armazenamento de arquivos), Vercel (hospedagem), Sentry (monitoramento de erros técnicos, sem dados de folha/ponto). Quando configurado pela contratante, também: serviço de e-mail para notificações e gateway de pagamento para cobrança.',
      'Dados de folha de pagamento e eSocial podem ser transmitidos aos órgãos públicos competentes quando a empresa contratante utiliza esse módulo, conforme obrigação legal.',
    ],
  },
  {
    title: '6. Direitos do titular',
    paragraphs: [
      'Colaboradores podem solicitar acesso, correção, portabilidade, anonimização ou exclusão dos seus dados pessoais pelo canal de Privacidade dentro do sistema (aba "Privacidade", disponível a qualquer usuário logado) ou diretamente com a empresa contratante, controladora dos dados.',
      'Pedidos de exclusão podem ser limitados quando a lei exige a guarda do dado por período determinado (ex.: registros trabalhistas e fiscais).',
    ],
  },
  {
    title: '7. Retenção',
    paragraphs: [
      'Dados são mantidos enquanto durar o contrato com a empresa e pelos prazos de guarda exigidos pela legislação trabalhista, previdenciária e fiscal aplicável, mesmo após o fim do contrato.',
    ],
  },
  {
    title: '8. Segurança',
    paragraphs: [
      'Isolamento por empresa no banco de dados, autenticação em duas etapas para administradores, senhas com hash, trilha de auditoria imutável para ações sensíveis, e monitoramento de erros em produção.',
    ],
  },
  {
    title: '9. Contato',
    paragraphs: [
      'Dúvidas sobre esta política podem ser enviadas pelo formulário de contato desta página.',
    ],
  },
  {
    title: '10. Alterações',
    paragraphs: [`Esta política pode ser atualizada; a versão vigente é sempre a publicada aqui. Última atualização: ${UPDATED_AT}.`],
  },
];
