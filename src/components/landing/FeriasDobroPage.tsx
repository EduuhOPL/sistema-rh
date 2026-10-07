import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GridRHMark } from '../brand/GridRHMark';
import { calcularFeriasDobro, FeriasStatus } from '../../lib/vacation/feriasDobro';

const WRAP = 'mx-auto w-full max-w-[800px] px-6';
const GHOST =
  'inline-flex items-center rounded-[6px] border border-nav-line px-4 py-2.5 text-sm text-white transition-colors duration-150 hover:border-white';
const PRIMARY =
  'inline-flex items-center rounded-[6px] bg-accent px-5 py-3 text-sm font-medium text-white transition-opacity duration-150 hover:opacity-90';
const FIELD =
  'w-full rounded-[6px] border border-nav-line bg-transparent px-3 py-2.5 text-sm text-white focus:border-white focus:outline-none';

const TITLE = 'Calculadora de férias em dobro (Art. 137 da CLT)';
const DESCRIPTION =
  'Descubra até quando as férias de um colaborador precisam ser concedidas e quanto custa pagá-las em dobro. Cálculo gratuito, sem cadastro.';

const FAQ = [
  {
    q: 'Quando as férias passam a ser pagas em dobro?',
    a: 'Depois de 12 meses de trabalho (período aquisitivo), o empregador tem os 12 meses seguintes (período concessivo) para conceder as férias. Se elas forem concedidas fora desse prazo, a CLT (art. 137) prevê o pagamento em dobro.',
  },
  {
    q: 'As férias precisam terminar dentro do período concessivo?',
    a: 'O entendimento do TST (Súmula 81) é que os dias de férias devem ser gozados dentro do período concessivo. Por isso a calculadora mostra o último dia para começar, não só o fim do prazo.',
  },
  {
    q: 'O terço constitucional também dobra?',
    a: 'Sim, segundo a Súmula 450 do TST a remuneração dobrada inclui o terço constitucional. A estimativa desta página considera isso.',
  },
  {
    q: 'O resultado vale como cálculo oficial?',
    a: 'Não. É uma estimativa para apoiar o planejamento. Fracionamento de férias, abono, faltas e convenções coletivas podem mudar o resultado. Confirme com o seu RH, contador ou advogado trabalhista.',
  },
];

const STATUS: Record<FeriasStatus, { label: string; tone: string; text: string }> = {
  EM_AQUISICAO: { label: 'Período aquisitivo em andamento', tone: 'text-blue-400', text: 'Ainda não há direito a férias deste período.' },
  NO_PRAZO: { label: 'Dentro do prazo', tone: 'text-emerald-400', text: 'Há tempo, mas agende antes que o prazo aperte.' },
  URGENTE: { label: 'Atenção: prazo curto', tone: 'text-amber-400', text: 'Faltam poucos dias. Conceda as férias o quanto antes.' },
  VENCIDA: { label: 'Prazo vencido', tone: 'text-red-400', text: 'O período concessivo acabou: há risco de pagamento em dobro.' },
};

const brDate = (iso: string) => iso.split('-').reverse().join('/');
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Página pública e gratuita: ferramenta de captação de interesse (SEO) para o Grid RH. */
export const FeriasDobroPage: React.FC = () => {
  const navigate = useNavigate();
  const [inicio, setInicio] = useState('');
  const [salario, setSalario] = useState('');
  const hoje = useMemo(todayISO, []);

  const result = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio)) return null;
    const s = Number(salario.replace(/\./g, '').replace(',', '.'));
    return calcularFeriasDobro({ inicioAquisitivo: inicio, hoje, salario: s > 0 ? s : undefined });
  }, [inicio, salario, hoje]);

  useEffect(() => {
    const prevTitle = document.title;
    const meta = document.querySelector('meta[name="description"]') ?? Object.assign(document.createElement('meta'), { name: 'description' });
    const prevDesc = meta.getAttribute('content');
    document.title = `${TITLE} — Grid RH`;
    meta.setAttribute('content', DESCRIPTION);
    if (!meta.parentElement) document.head.appendChild(meta);
    window.scrollTo(0, 0);
    return () => {
      document.title = prevTitle;
      if (prevDesc === null) meta.remove();
      else meta.setAttribute('content', prevDesc);
    };
  }, []);

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'pt-BR',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const st = result ? STATUS[result.status] : null;

  return (
    <div className="min-h-screen bg-nav-bg font-sans text-slate-200">
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      <header className="sticky top-0 z-40 border-b border-nav-line/60 bg-nav-bg/95 backdrop-blur-[25px]">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-6">
          <a href="/" className="flex items-center gap-2 text-white">
            <GridRHMark size={28} ringColor="#F8FAFC" peopleColor="#60A5FA" />
            <span className="text-lg font-semibold tracking-tight">Grid RH</span>
          </a>
          <a className={GHOST} href="/#contato">Agendar demo</a>
        </div>
      </header>

      <main className={`${WRAP} py-16`}>
        <p className="font-mono text-xs uppercase tracking-widest text-blue-400">ferramenta gratuita</p>
        <h1 className="mt-4 text-4xl font-normal leading-[1.1] text-white sm:text-5xl" style={{ letterSpacing: '-0.04em' }}>{TITLE}</h1>
        <p className="mt-4 text-lg text-nav-text">
          Informe quando começou o período aquisitivo e veja até quando conceder as férias, e quanto custaria perder o prazo.
        </p>

        <form className="mt-10 grid gap-4 rounded-2xl border border-nav-line p-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
          <label className="text-xs text-nav-text">
            <span className="mb-1.5 block">Início do período aquisitivo (admissão ou fim das últimas férias)</span>
            <input type="date" className={FIELD} value={inicio} max={hoje} onChange={(e) => setInicio(e.target.value)} />
          </label>
          <label className="text-xs text-nav-text">
            <span className="mb-1.5 block">Salário mensal bruto (opcional)</span>
            <input inputMode="decimal" placeholder="3.000,00" className={FIELD} value={salario} onChange={(e) => setSalario(e.target.value)} />
          </label>
        </form>

        <section aria-live="polite" className="mt-6">
          {result && st && (
            <div className="rounded-2xl border border-nav-line p-6">
              <p className={`font-mono text-xs uppercase tracking-widest ${st.tone}`}>{st.label}</p>
              <p className="mt-2 text-nav-text">{st.text}</p>
              <dl className="mt-6 grid gap-4 sm:grid-cols-3">
                <div><dt className="text-xs text-nav-text">Período aquisitivo termina em</dt><dd className="mt-1 text-lg text-white">{brDate(result.fimAquisitivo)}</dd></div>
                <div><dt className="text-xs text-nav-text">Prazo final para conceder</dt><dd className="mt-1 text-lg text-white">{brDate(result.limiteConcessivo)}</dd></div>
                <div><dt className="text-xs text-nav-text">Último dia para começar (30 dias)</dt><dd className="mt-1 text-lg text-white">{brDate(result.ultimoInicio)}</dd></div>
              </dl>
              {result.valorSimples !== undefined && (
                <dl className="mt-6 grid gap-4 border-t border-nav-line pt-6 sm:grid-cols-3">
                  <div><dt className="text-xs text-nav-text">Férias normais (com 1/3)</dt><dd className="mt-1 text-lg text-white">{brl(result.valorSimples)}</dd></div>
                  <div><dt className="text-xs text-nav-text">Se pagas em dobro</dt><dd className="mt-1 text-lg text-white">{brl(result.valorDobro!)}</dd></div>
                  <div><dt className="text-xs text-nav-text">Custo extra do atraso</dt><dd className="mt-1 text-lg text-red-400">{brl(result.custoAdicional!)}</dd></div>
                </dl>
              )}
              <p className="mt-6 text-xs text-nav-group">Estimativa para planejamento. Não substitui a conferência do seu RH, contador ou advogado.</p>
            </div>
          )}
        </section>

        <section className="mt-12 rounded-2xl border border-nav-line p-8">
          <h2 className="text-2xl text-white">E se você tem 20, 50, 200 colaboradores?</h2>
          <p className="mt-3 text-nav-text">
            Esta conta é fácil para uma pessoa. Difícil é acompanhar todas, todo mês, sem planilha. O Grid RH avisa o RH
            antes do prazo estourar, com o motivo de cada alerta, e registra quem agendou e aprovou as férias.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className={PRIMARY} href="/#contato">Agendar demo de 20 min</a>
            <button className={GHOST} onClick={() => navigate('/')}>Conhecer o Grid RH</button>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="text-2xl text-white">Como funcionam as férias na CLT</h2>
          <p className="mt-3 leading-relaxed text-nav-text">
            A cada 12 meses de trabalho o empregado adquire o direito a 30 dias de férias (período aquisitivo). A empresa
            tem os 12 meses seguintes, o período concessivo, para concedê-las. Perdido esse prazo, as férias devem ser pagas
            em dobro (Art. 137 da CLT). A conta mais comum de errar é esquecer que todos os dias de férias precisam caber
            dentro do período concessivo.
          </p>
          <div className="mt-8 space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="group rounded-xl border border-nav-line px-5 py-4">
                <summary className="cursor-pointer text-white">{f.q}</summary>
                <p className="mt-3 text-[15px] leading-relaxed text-nav-text">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-nav-line">
        <div className={`${WRAP} flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-nav-text`}>
          <span>© {new Date().getFullYear()} Grid RH</span>
          <div className="flex gap-6">
            <a href="/termos-de-uso" className="hover:text-white">Termos de Uso</a>
            <a href="/politica-de-privacidade" className="hover:text-white">Política de Privacidade</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default FeriasDobroPage;
