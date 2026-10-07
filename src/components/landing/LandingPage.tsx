import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, MotionConfig, useScroll, useTransform } from 'motion/react';
import '@fontsource/playfair-display/400.css';
import { Globe } from './Globe';
import { GridRHMark } from '../brand/GridRHMark';
import { ContactForm } from './ContactForm';
import { Faq } from './Faq';
import { ProductWindow } from './ProductWindow';
import {
  ACTIVE_HEADLINE, BADGES, DISCLAIMER, DOMAINS, FEATURES, HEADLINE_OPTIONS, HERO, RECORD_SAMPLE, SECURITY, SHOWCASES, STEPS, WHATSAPP_NUMBER,
  Feature,
} from './content';

// Identidade do sistema em fundo escuro: canvas = nav-bg, fio = nav-line, texto = nav-text.
const SERIF = { fontFamily: '"Playfair Display", Georgia, serif', letterSpacing: '-0.01em' } as const;
const WRAP = 'mx-auto w-full max-w-[1200px] px-6';
const GHOST =
  'inline-flex items-center rounded-[6px] border border-nav-line px-4 py-2.5 text-sm text-white transition-colors duration-150 hover:border-white';

const PRIMARY =
  'inline-flex items-center rounded-[6px] bg-accent px-5 py-3 text-sm font-medium text-white transition-opacity duration-150 hover:opacity-90';
const WHATSAPP_URL = WHATSAPP_NUMBER
  ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Olá! Quero conhecer o Grid RH.')}`
  : '';

// Classes estaticas (o Tailwind precisa enxergar o texto completo): larguras assimetricas na horizontal.
const SPAN: Record<number, string> = {
  3: 'md:col-span-3',
  4: 'md:col-span-4',
  5: 'md:col-span-5',
  7: 'md:col-span-7',
  8: 'md:col-span-8',
};

/** Entra suave ao aparecer na tela (fade + deslize), uma unica vez. */
const Reveal: React.FC<{ children: React.ReactNode; delay?: number; className?: string }> = ({ children, delay = 0, className }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-60px' }}
    transition={{ duration: 0.5, ease: 'easeOut', delay }}
  >
    {children}
  </motion.div>
);

const SectionTitle: React.FC<{ eyebrow: string; title: string; text?: string }> = ({ eyebrow, title, text }) => (
  <Reveal className="max-w-2xl">
    <p className="font-mono text-xs uppercase tracking-widest text-blue-400">{eyebrow}</p>
    <h2 className="mt-4 text-4xl font-normal leading-[1.1] text-white sm:text-5xl" style={{ letterSpacing: '-0.04em' }}>{title}</h2>
    {text && <p className="mt-4 text-lg text-nav-text">{text}</p>}
  </Reveal>
);

/**
 * Grade de 12 colunas: cada card tem largura propria (assimetria so na horizontal) e TODAS as linhas
 * tem a mesma altura (auto-rows-fr) - o tamanho vertical e igual para todos os cards.
 */
const CardGrid: React.FC<{ items: ReadonlyArray<Feature | { tag: string; title: string; text: string; span: 3 | 4 | 5 }> }> = ({ items }) => (
  <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-12">
    {items.map((f, i) => (
      <Reveal key={f.tag + f.title} delay={(i % 3) * 0.06} className={`${SPAN[f.span]} min-h-[200px]`}>
        <div className="flex h-full flex-col rounded-2xl border border-nav-line p-8 transition-colors duration-150 hover:border-nav-group">
          <span className="font-mono text-xs text-blue-400">{f.tag}</span>
          <h3 className="mt-3 text-xl text-white">{f.title}</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-nav-text">{f.text}</p>
        </div>
      </Reveal>
    ))}
  </div>
);

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const headline = HEADLINE_OPTIONS[ACTIVE_HEADLINE];

  // janela de produto do hero: sobe levemente ao rolar
  const shotRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: shotRef, offset: ['start end', 'end start'] });
  const shotY = useTransform(scrollYProgress, [0, 1], [50, -50]);

  // titulo/descricao proprios e rolagem suave, restaurados ao sair
  useEffect(() => {
    const previousTitle = document.title;
    const meta = document.querySelector('meta[name="description"]') ?? Object.assign(document.createElement('meta'), { name: 'description' });
    const previousDescription = meta.getAttribute('content');
    document.title = 'Grid RH — Ponto, férias e folha sem passivo escondido';
    meta.setAttribute('content', HERO.subtitle);
    if (!meta.parentElement) document.head.appendChild(meta);
    document.documentElement.style.scrollBehavior = 'smooth';

    return () => {
      document.title = previousTitle;
      if (previousDescription === null) meta.remove();
      else meta.setAttribute('content', previousDescription);
      document.documentElement.style.scrollBehavior = '';
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-nav-bg font-sans text-slate-200 selection:bg-accent selection:text-white">
        {/* ------------------------------------------------ NAV */}
        <header className="sticky top-0 z-40 border-b border-nav-line/60 bg-nav-bg/95 backdrop-blur-[25px]">
          <div className={`${WRAP} flex h-16 items-center justify-between`}>
            <a href="#topo" className="flex items-center gap-2 text-white">
              <GridRHMark size={28} ringColor="#F8FAFC" peopleColor="#60A5FA" />
              <span className="text-lg font-semibold tracking-tight">Grid RH</span>
            </a>
            <nav aria-label="Principal" className="hidden items-center gap-7 text-sm text-slate-200 md:flex">
              <a className="transition-colors duration-150 hover:text-white" href="#produto">Produto</a>
              <a className="transition-colors duration-150 hover:text-white" href="#recursos">Recursos</a>
              <a className="transition-colors duration-150 hover:text-white" href="#seguranca">Segurança</a>
              <a className="transition-colors duration-150 hover:text-white" href="#como-funciona">Como funciona</a>
            </nav>
            <div className="flex items-center gap-2">
              <button className={GHOST} onClick={() => navigate('/entrar')}>Entrar</button>
              <a className={`${PRIMARY} !px-4 !py-2.5`} href="#contato"><span className="sm:hidden">Demo</span><span className="hidden sm:inline">Agendar demo</span></a>
            </div>
          </div>
        </header>

        <main id="topo">
          {/* ------------------------------------------------ HERO */}
          <section className={`${WRAP} grid items-center gap-12 pb-10 pt-20 sm:pt-28 lg:grid-cols-[1.7fr_1fr]`}>
            <div>
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="inline-block rounded-full border border-nav-line px-3 py-1.5 font-mono text-xs text-slate-200"
              >
                {HERO.pill}
              </motion.p>

              <h1 className="mt-8 text-5xl font-normal leading-[1.02] text-white sm:text-7xl lg:text-[76px]" style={SERIF}>
                <motion.span
                  className="block"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
                >
                  {headline.lead}
                </motion.span>
                <motion.span
                  className="block text-nav-text"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: 'easeOut', delay: 0.25 }}
                >
                  {headline.accent}
                </motion.span>
              </h1>

              <motion.p
                className="mt-8 max-w-xl text-lg leading-relaxed text-nav-text"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut', delay: 0.4 }}
              >
                {HERO.subtitle}
              </motion.p>

              <motion.div
                className="mt-10 flex flex-wrap gap-3"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut', delay: 0.55 }}
              >
                <a className={PRIMARY} href="#contato">Agendar demo de 20 min</a>
                {WHATSAPP_URL && <a className={GHOST} href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Chamar no WhatsApp</a>}
                <a className={`${GHOST} text-nav-text`} href="#produto">Ver o sistema ›</a>
              </motion.div>
            </div>

            <motion.div
              className="flex justify-center lg:justify-end"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
            >
              <div className="scale-[0.8] sm:scale-100">
                <Globe size={300} />
              </div>
            </motion.div>
          </section>

          {/* ------------------------------------------------ JANELA DE PRODUTO (painel executivo) */}
          <section id="produto" className={`${WRAP} scroll-mt-24 pb-16`}>
            <motion.div ref={shotRef} style={{ y: shotY }}>
              <Reveal>
                <ProductWindow
                  src="/landing/painel.webp"
                  alt="Painel executivo do Grid RH com headcount, presença, batidas do dia e aprovações pendentes"
                  label="estratégia / visão geral executiva"
                  width={2160}
                  height={1350}
                  priority
                />
              </Reveal>
            </motion.div>
            <p className="mt-4 text-center font-mono text-xs text-nav-group">{DISCLAIMER}</p>
          </section>

          {/* ------------------------------------------------ SELOS */}
          <section aria-label="Destaques" className={`${WRAP} pb-20`}>
            <Reveal>
              <ul className="flex flex-wrap justify-center gap-x-8 gap-y-3 border-y border-nav-line py-6">
                {BADGES.map((b) => (
                  <li key={b} className="flex items-center gap-2 font-mono text-xs text-nav-text">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {b}
                  </li>
                ))}
              </ul>
            </Reveal>
          </section>

          {/* ------------------------------------------------ VITRINES: texto + captura, alternando */}
          <section aria-label="O sistema por dentro" className={`${WRAP} space-y-24 pb-12 sm:space-y-32`}>
            {SHOWCASES.map((s, i) => (
              <div key={s.id} className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
                <div className={`${i % 2 === 0 ? 'lg:col-span-5' : 'lg:col-span-5 lg:order-2'}`}>
                  <SectionTitle eyebrow={s.eyebrow} title={s.title} text={s.text} />
                  <Reveal delay={0.1}>
                    <ul className="mt-6 space-y-2.5 text-[15px] text-slate-200">
                      {s.bullets.map((b) => (
                        <li key={b} className="flex gap-3">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </Reveal>
                </div>
                <Reveal delay={0.1} className={`${i % 2 === 0 ? 'lg:col-span-7' : 'lg:col-span-7 lg:order-1'} ${s.id === 'ponto' ? 'mx-auto w-full max-w-[520px] lg:max-w-none' : ''}`}>
                  <ProductWindow src={s.image} alt={s.alt} label={s.label} width={s.width} height={s.height} />
                </Reveal>
              </div>
            ))}
          </section>

          {/* ------------------------------------------------ RECURSOS (cards assimetricos) */}
          <section id="recursos" className={`${WRAP} scroll-mt-24 py-20`}>
            <SectionTitle
              eyebrow="recursos"
              title="Do registro do ponto ao holerite."
              text="O que o sistema entrega hoje, em um só lugar e com um só acesso."
            />
            <div className="mt-12">
              <CardGrid items={FEATURES} />
            </div>

            <Reveal className="mt-4">
              <div className="rounded-2xl border border-nav-line p-8">
                <p className="font-mono text-xs uppercase tracking-widest text-nav-group">tudo o que está dentro</p>
                <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                  {DOMAINS.map((d) => (
                    <div key={d.name}>
                      <h3 className="text-sm font-medium text-white">{d.name}</h3>
                      <ul className="mt-3 space-y-1.5 text-sm text-nav-text">
                        {d.items.map((item) => <li key={item}>{item}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </section>

          {/* ------------------------------------------------ REGISTRO DE PONTO (janela mono) */}
          <section className={`${WRAP} py-20`}>
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <SectionTitle
                eyebrow="rastreável"
                title="Se a fiscalização pedir o ponto de 2 anos atrás, você entrega."
                text="Cada batida é ligada à anterior e assinada no servidor: se alguém tentar alterar o passado, a cadeia acusa. Para a TI, abaixo está a estrutura real de um registro."
              />
              <Reveal delay={0.1}>
                <div className="overflow-hidden rounded-2xl border border-nav-line">
                  <div className="flex items-center gap-1.5 border-b border-nav-line px-4 py-3">
                    <span className="h-2 w-2 rounded-full bg-nav-line" />
                    <span className="h-2 w-2 rounded-full bg-nav-line" />
                    <span className="h-2 w-2 rounded-full bg-nav-line" />
                    <span className="ml-3 font-mono text-xs text-nav-group">registro_de_ponto</span>
                  </div>
                  <dl className="space-y-2 p-6 font-mono text-[13px] leading-6">
                    {RECORD_SAMPLE.map(([key, value]) => (
                      <div key={key} className="flex flex-wrap gap-x-3">
                        <dt className="text-blue-400">{key}</dt>
                        <dd className="text-slate-300">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </Reveal>
            </div>
          </section>

          {/* ------------------------------------------------ SEGURANCA (cards assimetricos) */}
          <section id="seguranca" className={`${WRAP} scroll-mt-24 py-20`}>
            <SectionTitle
              eyebrow="segurança e privacidade"
              title="Dados de pessoas exigem cuidado."
              text="Proteções aplicadas no banco de dados, não só na tela."
            />
            <div className="mt-12">
              <CardGrid items={SECURITY} />
            </div>
          </section>

          {/* ------------------------------------------------ COMO FUNCIONA (cards assimetricos) */}
          <section id="como-funciona" className={`${WRAP} scroll-mt-24 py-20`}>
            <SectionTitle eyebrow="como funciona" title="Da conversa ao primeiro ponto." />
            <div className="mt-12">
              <CardGrid items={STEPS.map((s) => ({ tag: s.n, title: s.title, text: s.text, span: s.span }))} />
            </div>
          </section>

          {/* ------------------------------------------------ CONTATO */}
          <section id="contato" className={`${WRAP} scroll-mt-24 py-20`}>
            <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
              <SectionTitle
                eyebrow="contato"
                title="Agende uma demo de 20 minutos."
                text="Conte um pouco sobre a sua empresa. Mostramos só o que resolve os problemas do seu RH e respondemos pelo e-mail ou telefone que você informar."
              />
              <Reveal delay={0.1}>
                <ContactForm />
              </Reveal>
            </div>
          </section>

          {/* ------------------------------------------------ PERGUNTAS FREQUENTES (depois do contato) */}
          <Faq />
        </main>

        {/* ------------------------------------------------ RODAPE */}
        <footer className="border-t border-nav-line">
          <div className={`${WRAP} flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-nav-text`}>
            <span>© {new Date().getFullYear()} Grid RH · {DISCLAIMER}</span>
            <div className="flex items-center gap-6">
              <a href="/calculadora-ferias-em-dobro" className="transition-colors duration-150 hover:text-white">Calculadora de férias em dobro</a>
              <a href="/termos-de-uso" className="transition-colors duration-150 hover:text-white">Termos de Uso</a>
              <a href="/politica-de-privacidade" className="transition-colors duration-150 hover:text-white">Política de Privacidade</a>
              <button onClick={() => navigate('/entrar')} className="transition-colors duration-150 hover:text-white">
                Entrar no sistema
              </button>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
};

export default LandingPage;
