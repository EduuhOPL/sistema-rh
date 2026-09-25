/**
 * Pontos de terra para o globo da landing: uma grade regular de longitude/latitude, mantendo so os pontos
 * que caem dentro de algum poligono de terra. Puro (sem canvas nem rede), por isso testavel.
 */
export type LngLat = [number, number];
type Ring = number[][];

interface LandPolygon {
  rings: Ring[]; // [0] = contorno externo, o resto = buracos (lagos, mares interiores)
  bbox: [number, number, number, number]; // minLng, minLat, maxLng, maxLat
}

function ringBBox(ring: Ring): [number, number, number, number] {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of ring) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return [minX, minY, maxX, maxY];
}

/** Ray casting: ponto dentro do anel? */
export function pointInRing([x, y]: LngLat, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Dentro do contorno externo e fora de todos os buracos. */
export function pointInPolygon(point: LngLat, rings: Ring[]): boolean {
  if (!pointInRing(point, rings[0])) return false;
  for (let i = 1; i < rings.length; i++) if (pointInRing(point, rings[i])) return false;
  return true;
}

/** Achata Polygon/MultiPolygon de varias features numa lista de poligonos com caixa delimitadora. */
export function toLandPolygons(features: Array<{ geometry: { type: string; coordinates: any } | null }>): LandPolygon[] {
  const out: LandPolygon[] = [];
  for (const f of features) {
    const g = f.geometry;
    if (!g) continue;
    const polys: Ring[][] = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    for (const rings of polys) out.push({ rings, bbox: ringBBox(rings[0]) });
  }
  return out;
}

export interface DotOptions {
  /** passo da grade em graus (menor = mais pontos) */
  step?: number;
  /** ignora latitudes abaixo disto (a Antartida polui o visual) */
  minLat?: number;
}

export function generateLandDots(polygons: LandPolygon[], { step = 1.6, minLat = -58 }: DotOptions = {}): LngLat[] {
  const dots: LngLat[] = [];
  for (let lng = -180; lng <= 180; lng += step) {
    for (let lat = minLat; lat <= 84; lat += step) {
      const point: LngLat = [lng, lat];
      for (const poly of polygons) {
        const [minX, minY, maxX, maxY] = poly.bbox;
        if (lng < minX || lng > maxX || lat < minY || lat > maxY) continue;
        if (pointInPolygon(point, poly.rings)) {
          dots.push(point);
          break;
        }
      }
    }
  }
  return dots;
}
