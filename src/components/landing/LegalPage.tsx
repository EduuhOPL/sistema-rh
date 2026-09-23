import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LegalSection } from './legalContent';
import { GridRHMark } from '../brand/GridRHMark';

const WRAP = 'mx-auto w-full max-w-[800px] px-6';
const GHOST =
  'inline-flex items-center rounded-[6px] border border-nav-line px-4 py-2.5 text-sm text-white transition-colors duration-150 hover:border-white';

/** Página pública de texto legal (Termos de Uso / Política de Privacidade), no mesmo padrão visual da landing. */
export const LegalPage: React.FC<{ title: string; sections: LegalSection[] }> = ({ title, sections }) => {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = `${title} — Grid RH`;
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <div className="min-h-screen bg-nav-bg font-sans text-slate-200">
      <header className="sticky top-0 z-40 border-b border-nav-line/60 bg-nav-bg/95 backdrop-blur-[25px]">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-6">
          <a href="/" className="flex items-center gap-2 text-white">
            <GridRHMark size={28} ringColor="#F8FAFC" peopleColor="#60A5FA" />
            <span className="text-lg font-semibold tracking-tight">Grid RH</span>
          </a>
          <button className={GHOST} onClick={() => navigate('/')}>Voltar</button>
        </div>
      </header>

      <main className={`${WRAP} py-16`}>
        <h1 className="text-3xl font-normal text-white sm:text-4xl" style={{ letterSpacing: '-0.03em' }}>{title}</h1>
        <div className="mt-10 space-y-8">
          {sections.map((s) => (
            <section key={s.title}>
              <h2 className="text-lg text-white">{s.title}</h2>
              {s.paragraphs.map((p, i) => (
                <p key={i} className="mt-2 text-[15px] leading-relaxed text-nav-text">{p}</p>
              ))}
            </section>
          ))}
        </div>
      </main>

      <footer className="border-t border-nav-line">
        <div className={`${WRAP} flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-nav-text`}>
          <span>© {new Date().getFullYear()} Grid RH</span>
          <button onClick={() => navigate('/')} className="transition-colors duration-150 hover:text-white">
            Voltar para o início
          </button>
        </div>
      </footer>
    </div>
  );
};
