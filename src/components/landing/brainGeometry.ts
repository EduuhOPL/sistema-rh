/**
 * Cerebro procedural (sem arquivo de modelo, sem licenca): dois hemisferios formados por uma malha de
 * aneis e meridianos sobre uma meia-elipsoide, com "giros" (dobras) gerados por ondas senoidais.
 * A malha ("grid") combina com a identidade do sistema. Tudo em coordenadas normalizadas (~ -1..1).
 */
export interface BrainMesh {
  /** polilinhas (aneis e meridianos) de cada hemisferio: lista de pontos [x, y, z] */
  lines: Array<Array<[number, number, number]>>;
  /** vertices unicos para desenhar os "nos" */
  nodes: Array<[number, number, number]>;
}

const RINGS = 14; // paralelos de cada hemisferio
const MERIDIANS = 26; // meridianos de cada hemisferio

// raios da meia-elipsoide: profundidade (frente-tras), altura, largura de cada hemisferio
const A = 1.0;
const B = 0.74;
const C = 0.6;
const GAP = 0.045; // fissura longitudinal entre os hemisferios

/** Dobras do cortex: soma de ondas de frequencias diferentes (mantem a forma geral, enruga a superficie). */
function fold(alpha: number, beta: number): number {
  return (
    1 +
    0.055 * Math.sin(5 * beta + 3 * alpha) +
    0.035 * Math.sin(9 * beta - 5 * alpha + 1.3) +
    0.02 * Math.sin(15 * beta + 8 * alpha + 2.1)
  );
}

function point(side: 1 | -1, alpha: number, beta: number): [number, number, number] {
  const f = fold(alpha, beta);
  const sinA = Math.sin(alpha);
  let y = B * sinA * Math.sin(beta);
  if (y < 0) y *= 0.62; // base mais achatada (parte de baixo)
  // lobo frontal um pouco mais alto e lobo temporal mais baixo: leve inclinacao no eixo frente-tras
  const z = A * sinA * Math.cos(beta);
  const lobeTilt = 0.08 * (z / A);
  return [side * (GAP + C * Math.cos(alpha) * f), (y + lobeTilt) * f, z * f];
}

export function buildBrain(): BrainMesh {
  const lines: BrainMesh['lines'] = [];
  const nodes: BrainMesh['nodes'] = [];

  for (const side of [1, -1] as const) {
    // aneis: alpha constante, percorre beta
    for (let i = 1; i <= RINGS; i++) {
      const alpha = ((Math.PI / 2) * i) / RINGS;
      const ring: Array<[number, number, number]> = [];
      for (let j = 0; j <= MERIDIANS; j++) {
        ring.push(point(side, alpha, (2 * Math.PI * j) / MERIDIANS));
      }
      lines.push(ring);
    }
    // meridianos: beta constante, percorre alpha
    for (let j = 0; j < MERIDIANS; j++) {
      const beta = (2 * Math.PI * j) / MERIDIANS;
      const meridian: Array<[number, number, number]> = [];
      for (let i = 0; i <= RINGS; i++) {
        const p = point(side, ((Math.PI / 2) * i) / RINGS, beta);
        meridian.push(p);
        if (i > 0) nodes.push(p);
      }
      lines.push(meridian);
    }
  }
  return { lines, nodes };
}

/** Rotacao em Y (giro) e X (inclinacao), depois projecao em perspectiva simples. Devolve [x, y, profundidade]. */
export function project(
  p: [number, number, number],
  yaw: number,
  pitch: number,
): [number, number, number] {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const x1 = p[0] * cy + p[2] * sy;
  const z1 = -p[0] * sy + p[2] * cy;

  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const y2 = p[1] * cp - z1 * sp;
  const z2 = p[1] * sp + z1 * cp;

  const persp = 1 / (1 - z2 * 0.18); // objetos mais proximos parecem maiores
  return [x1 * persp, y2 * persp, z2];
}
