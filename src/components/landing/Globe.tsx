import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import land from 'world-atlas/land-110m.json';
import { generateLandDots, toLandPolygons } from './globeGeometry';

const BLUE = '96,165,250'; // blue-400, mesma cor do resto da landing
const DEG_PER_SECOND = 9; // giro so na horizontal, devagar

/**
 * Globo em pontos e linhas girando devagar na horizontal (canvas 2D). Decorativo: sem interacao.
 * O mapa vem empacotado (world-atlas), sem baixar nada de terceiros. Pausa fora da tela e fica parado
 * se o visitante pediu menos movimento.
 */
export const Globe: React.FC<{ size?: number }> = ({ size = 320 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const collection = feature(land as any, (land as any).objects.land) as any;
    const features: any[] = collection.features ?? [collection];
    const polygons = toLandPolygons(features);
    const dots = generateLandDots(polygons);
    // contorno sem a Antartida (mesma regra dos pontos): senao vira um anel estranho na base do globo
    const outline = { type: 'MultiPolygon', coordinates: polygons.filter((poly) => poly.bbox[3] > -58).map((poly) => poly.rings) } as any;

    const radius = size / 2 - 4;
    const projection = geoOrthographic().scale(radius).translate([size / 2, size / 2]).clipAngle(90);
    const path = geoPath(projection, ctx);
    const graticule = geoGraticule10();

    let lambda = 50; // comeca com o Brasil de frente
    let raf = 0;
    let visible = true;
    let last = 0;

    const draw = (now: number) => {
      if (last) lambda += ((now - last) / 1000) * DEG_PER_SECOND;
      last = now;
      projection.rotate([lambda, -15]);

      ctx.clearRect(0, 0, size, size);

      ctx.beginPath();
      ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(11,15,23,0.85)';
      ctx.fill();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      path(graticule);
      ctx.strokeStyle = 'rgba(148,163,184,0.13)';
      ctx.stroke();

      ctx.beginPath();
      path(outline);
      ctx.strokeStyle = `rgba(${BLUE},0.5)`;
      ctx.stroke();

      ctx.fillStyle = `rgba(${BLUE},0.6)`;
      for (const dot of dots) {
        const p = projection(dot);
        if (!p) continue; // lado escondido do globo
        ctx.beginPath();
        ctx.arc(p[0], p[1], 1.05, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = !reduce && visible ? requestAnimationFrame(draw) : 0;
      if (!raf) last = 0; // ao voltar a tela, nao "pula" o tempo parado
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !reduce && !raf) raf = requestAnimationFrame(draw);
    });
    observer.observe(canvas);
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [reduce, size]);

  return <canvas ref={canvasRef} aria-hidden style={{ width: size, height: size }} />;
};
