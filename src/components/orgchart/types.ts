export interface OrgProfile {
  id: string;
  fullName: string;
  cargo: string;
  departamento: string;
  email: string;
  avatarUrl?: string;
  gestorId: string | null;
}

export interface NodePosition {
  x: number;
  y: number;
}

export interface OrgNodeFormData {
  fullName: string;
  cargo: string;
  departamento: string;
  email: string;
  gestorId: string;
}
