// Calculo de ferias vencidas / em dobro (CLT arts. 129-137). Funcao pura, usada pela pagina publica
// /calculadora-ferias-em-dobro. E uma ESTIMATIVA: nao substitui conferencia do RH/contador/advogado.

export type FeriasStatus = 'EM_AQUISICAO' | 'NO_PRAZO' | 'URGENTE' | 'VENCIDA';

export interface FeriasDobroInput {
  /** Inicio do periodo aquisitivo em aberto mais antigo (AAAA-MM-DD): admissao ou fim das ultimas ferias gozadas. */
  inicioAquisitivo: string;
  /** Hoje (AAAA-MM-DD). */
  hoje: string;
  /** Salario mensal bruto (opcional, para estimar o valor). */
  salario?: number;
  /** Dias de ferias do periodo (padrao 30). */
  diasFerias?: number;
}

export interface FeriasDobroResult {
  fimAquisitivo: string;
  limiteConcessivo: string;
  /** Ultimo dia para INICIAR as ferias sem estourar o prazo (todos os dias devem caber no concessivo, Sumula 81 TST). */
  ultimoInicio: string;
  diasParaLimite: number;
  status: FeriasStatus;
  valorSimples?: number;
  valorDobro?: number;
  custoAdicional?: number;
}

const toUTC = (iso: string): number => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
const fmt = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const DAY = 86_400_000;

/** Soma meses preservando o dia (31/01 + 1 mes = 28 ou 29/02). */
function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const first = Date.UTC(y, m - 1 + months, 1);
  const last = new Date(Date.UTC(new Date(first).getUTCFullYear(), new Date(first).getUTCMonth() + 1, 0)).getUTCDate();
  return fmt(Date.UTC(new Date(first).getUTCFullYear(), new Date(first).getUTCMonth(), Math.min(d, last)));
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function calcularFeriasDobro({ inicioAquisitivo, hoje, salario, diasFerias = 30 }: FeriasDobroInput): FeriasDobroResult {
  const fimAquisitivo = addMonths(inicioAquisitivo, 12);
  // Aquisitivo termina na vespera do aniversario; o concessivo vai ate a vespera do segundo aniversario.
  const limiteConcessivo = fmt(toUTC(addMonths(inicioAquisitivo, 24)) - DAY);
  const ultimoInicio = fmt(toUTC(limiteConcessivo) - (diasFerias - 1) * DAY);
  const diasParaLimite = Math.round((toUTC(limiteConcessivo) - toUTC(hoje)) / DAY);

  let status: FeriasStatus;
  if (toUTC(hoje) < toUTC(fimAquisitivo)) status = 'EM_AQUISICAO';
  else if (diasParaLimite < 0) status = 'VENCIDA';
  else if (diasParaLimite <= 45) status = 'URGENTE';
  else status = 'NO_PRAZO';

  const result: FeriasDobroResult = { fimAquisitivo: fmt(toUTC(fimAquisitivo) - DAY), limiteConcessivo, ultimoInicio, diasParaLimite, status };

  if (salario && salario > 0) {
    // remuneracao das ferias = (salario / 30) * dias + 1/3 constitucional; em dobro, o 1/3 tambem dobra (Sumula 450 TST)
    const simples = (salario / 30) * diasFerias * (4 / 3);
    result.valorSimples = round2(simples);
    result.valorDobro = round2(simples * 2);
    result.custoAdicional = round2(simples);
  }
  return result;
}
