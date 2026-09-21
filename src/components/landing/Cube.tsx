import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

const EDGE = '#1E293B'; // nav-line do sistema
const FACE = '#0B0F17'; // nav-bg do sistema

/**
 * Objeto 3D do hero: cubo preto com arestas em fio de 1px, girando devagar.
 * Feito so com CSS 3D + motion (sem WebGL, sem dependencia extra). Parado se o usuario pediu menos movimento.
 */
export const Cube: React.FC<{ size?: number }> = ({ size = 200 }) => {
  const reduce = useReducedMotion();
  const half = size / 2;

  const faces = [
    `rotateY(0deg) translateZ(${half}px)`,
    `rotateY(90deg) translateZ(${half}px)`,
    `rotateY(180deg) translateZ(${half}px)`,
    `rotateY(-90deg) translateZ(${half}px)`,
    `rotateX(90deg) translateZ(${half}px)`,
    `rotateX(-90deg) translateZ(${half}px)`,
  ];

  return (
    <div aria-hidden style={{ width: size, height: size, perspective: 1000 }}>
      <motion.div
        style={{ width: size, height: size, position: 'relative', transformStyle: 'preserve-3d' }}
        initial={{ rotateX: -24, rotateY: 32 }}
        animate={reduce ? undefined : { rotateY: [32, 392] }}
        transition={{ duration: 40, ease: 'linear', repeat: Infinity }}
      >
        {faces.map((transform, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              inset: 0,
              transform,
              background: FACE,
              border: `1px solid ${EDGE}`,
              // malha sutil: remete ao "grid" do nome, sem cor
              backgroundImage:
                'linear-gradient(rgba(148,163,184,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.05) 1px, transparent 1px)',
              backgroundSize: `${size / 5}px ${size / 5}px`,
            }}
          />
        ))}
      </motion.div>
    </div>
  );
};
