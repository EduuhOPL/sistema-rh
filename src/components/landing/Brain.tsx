import React, { useEffect, useMemo, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { buildBrain, project } from './brainGeometry';

const LINE = '96,165,250'; // blue-400 (derivado do azul do sistema)

/**
 * Cerebro em malha girando devagar (canvas 2D). Pausa fora da tela e fica parado se o usuario pediu menos movimento.
 * Combina com o cubo: fio fino sobre o fundo escuro, sem preenchimento.
 */
export const Brain: React.FC<{ size?: number }> = ({ size = 320 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const mesh = useMemo(() => buildBrain(), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const scale = size * 0.4;
    const cx = size / 2;
    const cy = size / 2;
    let raf = 0;
    let visible = true;
    const start = performance.now();

    const draw = (now: number) => {
      const t = reduce ? 0 : (now - start) / 1000;
      const yaw = 0.6 + t * 0.32;
      const pitch = 0.22 + Math.sin(t * 0.4) * 0.05;

      ctx.clearRect(0, 0, size, size);
      ctx.lineWidth = 1;

      // linhas: mais nitidas na frente, quase apagadas atras
      for (const line of mesh.lines) {
        let prev = project(line[0], yaw, pitch);
        for (let k = 1; k < line.length; k++) {
          const cur = project(line[k], yaw, pitch);
          const depth = (prev[2] + cur[2]) / 2; // -1 (atras) .. 1 (frente)
          const alpha = 0.06 + 0.34 * ((depth + 1) / 2);
          ctx.strokeStyle = `rgba(${LINE},${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(cx + prev[0] * scale, cy - prev[1] * scale);
          ctx.lineTo(cx + cur[0] * scale, cy - cur[1] * scale);
          ctx.stroke();
          prev = cur;
        }
      }

      // nos que "acendem" em fases diferentes (sinapses)
      mesh.nodes.forEach((n, i) => {
        const p = project(n, yaw, pitch);
        const front = (p[2] + 1) / 2;
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 0.9);
        const a = (0.1 + 0.6 * front) * (0.35 + 0.65 * pulse);
        ctx.fillStyle = `rgba(${LINE},${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx + p[0] * scale, cy - p[1] * scale, 0.9 + 0.9 * front * pulse, 0, Math.PI * 2);
        ctx.fill();
      });

      raf = !reduce && visible ? requestAnimationFrame(draw) : 0;
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(draw); // so reinicia se o loop estava parado
    });
    observer.observe(canvas);
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [mesh, reduce, size]);

  return <canvas ref={canvasRef} aria-hidden style={{ width: size, height: size }} />;
};
