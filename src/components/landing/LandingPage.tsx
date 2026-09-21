import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, MotionConfig } from 'motion/react';
import '@fontsource/playfair-display/400.css';
import { Cube } from './Cube';
import { ContactForm } from './ContactForm';
import {
  ACTIVE_HEADLINE, BADGES, DOMAINS, FEATURES, HEADLINE_OPTIONS, HERO, RECORD_SAMPLE, SECURITY, STEPS,
} from './content';

// Identidade do sistema em fundo escuro: canvas = nav-bg, fio = nav-line, texto = nav-text.
const SERIF = { fontFamily: '"Playfair Display", Georgia, serif', letterSpacing: '-0.01em' } as const;
const WRAP = 'mx-auto w-full max-w-[1200px] px-6';
const GHOST =
  'inline-flex items-center rounded-[6px] border border-nav-line px-4 py-2.5 text-sm text-white transition-colors duration-150 hover:border-white';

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

const Card: React.FC<{ tag: string; title: string; text: string; delay?: number }> = ({ tag, title, text, delay }) => (
  <Reveal delay={delay}>
    <div className="h-full rounded-2xl border border-nav-line p-8 transition-colors duration-150 hover:border-nav-group">
      <span className="font-mono text-xs text-blue-400">{tag}</span>
      <h3 className="mt-3 text-xl text-white">{title}</h3>
      <p className="mt-2 text-[15px] leading-relaxed text-nav-text">{text}</p>
    </div>
  </Reveal>
);

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const headline = HEADLINE_OPTIONS[ACTIVE_HEADLINE];

  // titulo/descricao proprios e rolagem suave, restaurados ao sair
  useEffect(() => {
    const previousTitle = document.title;
    const meta = document.querySelector('meta[name="description"]') ?? Object.assign(document.createElement('meta'), { name: 'description' });
    const previousDescription = meta.getAttribute('content');
    document.title = 'Grid RH — Gestão de pessoas que você consegue auditar';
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
              <span className="font-mono text-sm tracking-tight">grid</span>
              <span className="text-lg font-semibold tracking-tight">RH</span>
            </a>
            <nav aria-label="Principal" className="hidden items-center gap-7 text-sm text-slate-200 md:flex">
              <a className="transition-colors duration-150 hover:text-white" href="#recursos">Recursos</a>
              <a className="transition-colors duration-150 hover:text-white" href="#seguranca">Segurança</a>
              <a className="transition-colors duration-150 hover:text-white" href="#como-funciona">Como funciona</a>
            </nav>
            <div className="flex items-center gap-2">
              <button className={GHOST} onClick={() => navigate('/entrar')}>Entrar</button>
              <a className={`${GHOST} hidden sm:inline-flex`} href="#contato">Falar com a gente</a>
            </div>
          </div>
        </header>

        <main id="topo">
          {/* ------------------------------------------------ HERO */}
          <section className={`${WRAP} grid items-center gap-12 py-20 sm:py-28 lg:grid-cols-[1.7fr_1fr]`}>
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
                <a className={GHOST} href="#contato">Falar com a gente</a>
                <a className={`${GHOST} text-nav-text`} href="#recursos">Conhecer os recursos ›</a>
              </motion.div>
            </div>

            <motion.div
              className="flex justify-center lg:justify-end"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
            >
              <div className="scale-[0.8] sm:scale-100">
                <Cube size={220} />
              </div>
            </motion.div>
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

          {/* ------------------------------------------------ RECURSOS */}
          <section id="recursos" className={`${WRAP} scroll-mt-24 py-20`}>
            <SectionTitle
              eyebrow="recursos"
              title="Do registro do ponto ao holerite."
              text="O que o sistema entrega hoje, em um só lugar e com um só acesso."
            />
            <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f, i) => (
                <Card key={f.tag} {...f} delay={(i % 3) * 0.06} />
              ))}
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
                title="Cada batida é um bloco encadeado."
                text="O comprovante é assinado no servidor e carrega o hash do registro anterior. Se alguém tentar alterar o passado, a cadeia acusa. Abaixo, a estrutura real de um registro."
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

          {/* ------------------------------------------------ SEGURANCA */}
          <section id="seguranca" className={`${WRAP} scroll-mt-24 py-20`}>
            <SectionTitle
              eyebrow="segurança e privacidade"
              title="Dados de pessoas exigem cuidado."
              text="Proteções aplicadas no banco de dados, não só na tela."
            />
            <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {SECURITY.map((s, i) => (
                <Card key={s.tag} {...s} delay={(i % 3) * 0.06} />
              ))}
            </div>
          </section>

          {/* ------------------------------------------------ COMO FUNCIONA */}
          <section id="como-funciona" className={`${WRAP} scroll-mt-24 py-20`}>
            <SectionTitle eyebrow="como funciona" title="Da conversa ao primeiro ponto." />
            <ol className="mt-12 grid gap-4 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <Reveal key={s.n} delay={i * 0.08}>
                  <li className="h-full rounded-2xl border border-nav-line p-8">
                    <span className="font-mono text-sm text-blue-400">{s.n}</span>
                    <h3 className="mt-3 text-xl text-white">{s.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-nav-text">{s.text}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </section>

          {/* ------------------------------------------------ CONTATO */}
          <section id="contato" className={`${WRAP} scroll-mt-24 py-20`}>
            <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
              <SectionTitle
                eyebrow="contato"
                title="Vamos conversar."
                text="Conte um pouco sobre a sua empresa. Respondemos pelo e-mail ou telefone que você informar."
              />
              <Reveal delay={0.1}>
                <ContactForm />
              </Reveal>
            </div>
          </section>
        </main>

        {/* ------------------------------------------------ RODAPE */}
        <footer className="border-t border-nav-line">
          <div className={`${WRAP} flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-nav-text`}>
            <span>© {new Date().getFullYear()} Grid RH</span>
            <button onClick={() => navigate('/entrar')} className="transition-colors duration-150 hover:text-white">
              Entrar no sistema
            </button>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
};

export default LandingPage;
