/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { build } from 'esbuild';

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Texto da landing em HTML estatico dentro do #root: robôs de busca/IA que nao rodam JS leem o conteudo; o React substitui ao montar. */
const landingStaticHtml = () => ({
  name: 'landing-static-html',
  async transformIndexHtml(html: string) {
    const out = await build({ entryPoints: ['src/components/landing/content.ts'], bundle: true, write: false, format: 'esm', platform: 'node' });
    const m = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
    const body = [
      `<h1>Grid RH — ${esc(m.HEADLINE_OPTIONS[m.ACTIVE_HEADLINE].lead)} ${esc(m.HEADLINE_OPTIONS[m.ACTIVE_HEADLINE].accent)}</h1>`,
      `<p>${esc(m.HERO.subtitle)}</p>`,
      '<h2>Recursos</h2><ul>' + m.FEATURES.map((f: any) => `<li>${esc(f.title)}: ${esc(f.text)}</li>`).join('') + '</ul>',
      '<h2>Perguntas frequentes</h2>' + m.FAQS.map((f: any) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`).join(''),
    ].join('');
    return html.replace('<div id="root"></div>', `<div id="root"><main style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap">${body}</main></div>`);
  },
});


export default defineConfig({
  plugins: [react(), landingStaticHtml()],
  server: {
    port: 3000,
    open: true,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/cypress/**',
      '**/.{idea,git,cache,output,temp}/**',
      '**/{karma,rollup,webpack,vite,vitest,jest,ava,babel,nyc,cypress,tsup,build}.config.*',
      // Pacote de terceiros solto na raiz do projeto (não pertence a este
      // repositório) cujos próprios testes não são compatíveis com Vitest.
      '**/ponytail/**',
    ],
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          supabase: ['@supabase/supabase-js'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
