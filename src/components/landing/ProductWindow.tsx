import React from 'react';

interface ProductWindowProps {
  src: string;
  alt: string;
  label: string;
  width: number;
  height: number;
  priority?: boolean;
}

/** Janela escura com a captura do sistema (fio de 1px, sem sombra), no padrao do modelo. */
export const ProductWindow: React.FC<ProductWindowProps> = ({ src, alt, label, width, height, priority }) => (
  <div className="overflow-hidden rounded-2xl border border-nav-line bg-nav-bg">
    <div className="flex items-center gap-1.5 border-b border-nav-line px-4 py-3">
      <span className="h-2 w-2 rounded-full bg-nav-line" />
      <span className="h-2 w-2 rounded-full bg-nav-line" />
      <span className="h-2 w-2 rounded-full bg-nav-line" />
      <span className="ml-3 font-mono text-xs text-nav-group">{label}</span>
    </div>
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className="block h-auto w-full"
    />
  </div>
);
