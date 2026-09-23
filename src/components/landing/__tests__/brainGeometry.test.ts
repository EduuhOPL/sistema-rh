import { describe, expect, it } from 'vitest';
import { buildBrain, project } from '../brainGeometry';

describe('buildBrain', () => {
  const mesh = buildBrain();

  it('gera a malha dos dois hemisferios (aneis + meridianos)', () => {
    expect(mesh.lines.length).toBe(2 * (14 + 26));
    expect(mesh.nodes.length).toBe(2 * 26 * 14);
  });

  it('e simetrico: cada ponto de um hemisferio tem o espelho no outro', () => {
    const half = mesh.lines.length / 2;
    for (let i = 0; i < half; i += 7) {
      mesh.lines[i].forEach((p, k) => {
        const q = mesh.lines[i + half][k];
        expect(q[0]).toBeCloseTo(-p[0], 6);
        expect(q[1]).toBeCloseTo(p[1], 6);
        expect(q[2]).toBeCloseTo(p[2], 6);
      });
    }
  });

  it('cabe no quadro normalizado e deixa a fissura entre os hemisferios', () => {
    const xs = mesh.nodes.map((n) => n[0]);
    const all = mesh.nodes.flat();
    expect(Math.max(...all.map(Math.abs))).toBeLessThan(1.2);
    expect(Math.min(...xs.filter((x) => x > 0))).toBeGreaterThan(0.03); // hemisferio direito nao cruza x=0
  });
});

describe('project', () => {
  it('sem rotacao mantem x e y (perspectiva a parte) e a profundidade', () => {
    const [x, y, z] = project([0.5, 0.25, 0], 0, 0);
    expect(x).toBeCloseTo(0.5, 6);
    expect(y).toBeCloseTo(0.25, 6);
    expect(z).toBeCloseTo(0, 6);
  });

  it('girar 180 graus inverte x e z', () => {
    const [x, , z] = project([0.5, 0, 0.3], Math.PI, 0);
    expect(x).toBeLessThan(0);
    expect(z).toBeLessThan(0);
  });
});
