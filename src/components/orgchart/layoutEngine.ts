import { NodePosition, OrgProfile } from './types';

export const CARD_WIDTH = 256;
export const CARD_HEIGHT = 110;

// Cálculo de auto layout hierárquico inicial (posicionamento de nós)
export function calculateAutoLayout(profiles: OrgProfile[]): Record<string, NodePosition> {
  const positions: Record<string, NodePosition> = {};
  const horizontalGap = 24;
  const verticalGap = 110;
  const startY = 30;

  // Constrói mapa de filhos por gestor
  const childrenMap: Record<string, OrgProfile[]> = {};
  profiles.forEach((p) => {
    const parentId = p.gestorId || 'ROOT';
    if (!childrenMap[parentId]) childrenMap[parentId] = [];
    childrenMap[parentId].push(p);
  });

  // Função recursiva para calcular largura da sub-árvore
  const getSubtreeWidth = (nodeId: string): number => {
    const kids = childrenMap[nodeId] || [];
    if (kids.length === 0) return CARD_WIDTH;
    const totalKidsWidth = kids.reduce((sum, kid) => sum + getSubtreeWidth(kid.id), 0);
    const totalGaps = (kids.length - 1) * horizontalGap;
    return Math.max(CARD_WIDTH, totalKidsWidth + totalGaps);
  };

  // Posiciona recursivamente os nós
  const positionNode = (node: OrgProfile, currentX: number, currentY: number): number => {
    const kids = childrenMap[node.id] || [];
    const nodeSubtreeWidth = getSubtreeWidth(node.id);

    // Posição x centralizada para o nó atual
    const nodeX = currentX + nodeSubtreeWidth / 2 - CARD_WIDTH / 2;
    positions[node.id] = { x: Math.round(nodeX), y: Math.round(currentY) };

    if (kids.length > 0) {
      let kidX = currentX;
      kids.forEach((kid) => {
        const kidWidth = getSubtreeWidth(kid.id);
        positionNode(kid, kidX, currentY + verticalGap);
        kidX += kidWidth + horizontalGap;
      });
    }

    return nodeSubtreeWidth;
  };

  // Processa raízes
  const roots = childrenMap['ROOT'] || [];
  let startX = 100;
  roots.forEach((root) => {
    const rootWidth = positionNode(root, startX, startY);
    startX += rootWidth + horizontalGap * 2;
  });

  return positions;
}

// Busca de subordinados recursivos (anti-ciclos)
export function getDescendantIds(nodeId: string, profiles: OrgProfile[]): string[] {
  const children = profiles.filter((p) => p.gestorId === nodeId);
  let ids: string[] = [];
  for (const child of children) {
    ids.push(child.id);
    ids = ids.concat(getDescendantIds(child.id, profiles));
  }
  return ids;
}
