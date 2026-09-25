import React from 'react';
import { motion } from 'motion/react';
import { FAQS } from './content';

/**
 * Perguntas frequentes. Acordeao com <details>/<summary> nativos: teclado, leitor de tela e "sem JavaScript"
 * ja funcionam, sem biblioteca extra. Tambem publica os dados estruturados FAQPage para buscadores.
 */
export const Faq: React.FC = () => {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'pt-BR',
    mainEntity: FAQS.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  return (
    <section id="perguntas" className="mx-auto w-full max-w-[1200px] scroll-mt-24 px-6 py-20">
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>

      <motion.div
        className="mx-auto max-w-3xl text-center"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <p className="font-mono text-xs uppercase tracking-widest text-blue-400">perguntas_frequentes</p>
        <h2 className="mt-4 text-4xl font-normal leading-[1.1] text-white sm:text-5xl" style={{ letterSpacing: '-0.04em' }}>
          O que costumam perguntar.
        </h2>
        <p className="mt-4 text-lg text-nav-text">
          Respostas diretas sobre ponto, dados, cobrança e suporte. Não achou a sua? Use o formulário acima.
        </p>
      </motion.div>

      <div className="mx-auto mt-14 max-w-3xl border-t border-nav-line">
        {FAQS.map((item, i) => (
          <motion.details
            key={item.question}
            className="group border-b border-nav-line"
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.35, ease: 'easeOut', delay: (i % 5) * 0.05 }}
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-[17px] text-white transition-colors duration-150 hover:text-blue-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 [&::-webkit-details-marker]:hidden">
              <span>{item.question}</span>
              <svg
                aria-hidden
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0 text-nav-group transition-transform duration-200 group-open:rotate-180"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <p className="pb-6 pr-10 text-[15px] leading-relaxed text-nav-text">{item.answer}</p>
          </motion.details>
        ))}
      </div>
    </section>
  );
};
