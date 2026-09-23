import React from 'react';

interface GridRHMarkProps {
  size?: number;
  /** Cor do anel/"G". Use claro (#F8FAFC) sobre fundo escuro, escuro (#0B0F17) sobre fundo claro. */
  ringColor?: string;
  peopleColor?: string;
  className?: string;
}

/**
 * Símbolo da marca: um "G" em anel com a barra do G, preenchido por uma grade 2x2 de pessoas.
 * Mesma geometria do logo aprovado (ring r=74, strokeWidth=32, gap de 58° no lado direito).
 */
export const GridRHMark: React.FC<GridRHMarkProps> = ({
  size = 32,
  ringColor = '#0B0F17',
  peopleColor = '#2563EB',
  className,
}) => (
  <svg viewBox="0 0 200 200" width={size} height={size} className={className} aria-hidden>
    <circle
      cx="100"
      cy="100"
      r="74"
      fill="none"
      stroke={ringColor}
      strokeWidth="32"
      strokeLinecap="round"
      strokeDasharray="390.06 74.9"
      strokeDashoffset="37.45"
    />
    <rect x="124" y="85" width="66" height="30" rx="8" fill={ringColor} />
    <g fill={peopleColor}>
      <g transform="translate(70,84)">
        <circle cx="0" cy="-9" r="7" />
        <path d="M -11,14 L -11,2 A 11,11 0 0 1 11,2 L 11,14 Z" />
      </g>
      <g transform="translate(101,84)">
        <circle cx="0" cy="-9" r="7" />
        <path d="M -11,14 L -11,2 A 11,11 0 0 1 11,2 L 11,14 Z" />
      </g>
      <g transform="translate(70,116)">
        <circle cx="0" cy="-9" r="7" />
        <path d="M -11,14 L -11,2 A 11,11 0 0 1 11,2 L 11,14 Z" />
      </g>
      <g transform="translate(101,116)">
        <circle cx="0" cy="-9" r="7" />
        <path d="M -11,14 L -11,2 A 11,11 0 0 1 11,2 L 11,14 Z" />
      </g>
    </g>
  </svg>
);
