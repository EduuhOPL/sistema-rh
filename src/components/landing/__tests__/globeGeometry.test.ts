import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import land from 'world-atlas/land-110m.json';
import { generateLandDots, pointInPolygon, toLandPolygons } from '../globeGeometry';

const square = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
const hole = [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]];

describe('pointInPolygon', () => {
  it('dentro, fora e dentro de um buraco', () => {
    expect(pointInPolygon([2, 2], [square, hole])).toBe(true);
    expect(pointInPolygon([20, 2], [square, hole])).toBe(false);
    expect(pointInPolygon([5, 5], [square, hole])).toBe(false);
  });
});

describe('generateLandDots', () => {
  it('so gera pontos dentro do poligono', () => {
    const polys = toLandPolygons([{ geometry: { type: 'Polygon', coordinates: [square] } }]);
    const dots = generateLandDots(polys, { step: 2, minLat: -10 });
    expect(dots.length).toBeGreaterThan(10);
    for (const [lng, lat] of dots) {
      expect(lng).toBeGreaterThanOrEqual(0);
      expect(lng).toBeLessThanOrEqual(10);
      expect(lat).toBeGreaterThanOrEqual(0);
      expect(lat).toBeLessThanOrEqual(10);
    }
  });

  it('com o mapa-mundi real: tem terra no Brasil e nao no meio do Atlantico', () => {
    const collection = feature(land as any, (land as any).objects.land) as any;
    const polys = toLandPolygons(collection.features ?? [collection]);
    const near = (a: number, b: number, [x, y]: number[]) => Math.abs(x - a) < 1 && Math.abs(y - b) < 1;
    const dots = generateLandDots(polys);
    expect(dots.length).toBeGreaterThan(1500);
    expect(dots.some((d) => near(-52, -12, d))).toBe(true); // Brasil central
    expect(dots.some((d) => near(-30, 0, d))).toBe(false); // Atlantico
  });

  it('ignora a Antartida', () => {
    const collection = feature(land as any, (land as any).objects.land) as any;
    const dots = generateLandDots(toLandPolygons(collection.features ?? [collection]));
    expect(Math.min(...dots.map((d) => d[1]))).toBeGreaterThanOrEqual(-58);
  });
});
