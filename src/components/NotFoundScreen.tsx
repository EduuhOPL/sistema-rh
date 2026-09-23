import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Tela cheia (cobre a barra lateral) para rota inexistente — mesmo layout aprovado no protótipo.
 */
export const NotFoundScreen: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-7 px-6 text-center font-sans"
      style={{ background: '#0B0F17' }}
    >
      <div
        className="text-[120px] font-black leading-none tracking-tighter sm:text-[168px]"
        style={{
          backgroundImage: 'linear-gradient(180deg, #E2E8F0 0%, #64748B 55%, #0B0F17 100%)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        }}
      >
        404
      </div>
      <p className="max-w-[460px] text-[17px] leading-relaxed text-[#94A3B8]">
        A página que você está procurando pode ter sido <span className="font-semibold text-[#60A5FA]">movida</span> ou não existe mais.
      </p>
      <button
        onClick={() => navigate('/dashboard')}
        className="inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-bold"
        style={{ background: '#F8FAFC', color: '#0B0F17' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 11l9-8 9 8" />
          <path d="M5 10v10h14V10" />
        </svg>
        Ir para o início
      </button>
    </div>
  );
};
