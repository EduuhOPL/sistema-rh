import { useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { NodePosition, OrgNodeFormData, OrgProfile } from './types';
import { MOCK_PROFILES } from './mockData';
import { calculateAutoLayout } from './layoutEngine';

type Result = { ok: boolean; message: string };

export function useOrgChartData() {
  const [flatProfiles, setFlatProfiles] = useState<OrgProfile[]>([]);
  const [nodePositions, setNodePositions] = useState<Record<string, NodePosition>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchProfiles = useCallback(async () => {
    setIsLoading(true);

    let loadedProfiles = MOCK_PROFILES;

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, full_name, cargo, departamento, email, gestor_id')
          .eq('is_active', true)
          .eq('is_platform_owner', false);

        if (!error && data) {
          loadedProfiles = data.map((p: any) => ({
            id: p.id,
            fullName: p.full_name,
            cargo: p.cargo || 'Colaborador',
            departamento: p.departamento || 'Operacional',
            email: p.email,
            avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250`,
            gestorId: p.gestor_id || null,
          }));
        }
      } catch (err) {
        console.error('Erro ao buscar profiles:', err);
      }
    }

    setFlatProfiles(loadedProfiles);
    setNodePositions(calculateAutoLayout(loadedProfiles));
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  const resetLayout = () => {
    setNodePositions(calculateAutoLayout(flatProfiles));
  };

  const moveNode = async (nodeId: string, newGestorId: string | null): Promise<void> => {
    setFlatProfiles((prev) => prev.map((p) => (p.id === nodeId ? { ...p, gestorId: newGestorId } : p)));

    if (isSupabaseConfigured) {
      await supabase.from('profiles').update({ gestor_id: newGestorId }).eq('id', nodeId);
    }
  };

  const saveNode = async (formData: OrgNodeFormData, editingNode: OrgProfile | null): Promise<Result> => {
    if (!formData.fullName.trim()) {
      return { ok: false, message: 'Informe o nome completo do colaborador.' };
    }

    const gestorVal = formData.gestorId.trim() !== '' ? formData.gestorId : null;

    if (editingNode) {
      const updatedList = flatProfiles.map((p) =>
        p.id === editingNode.id
          ? {
              ...p,
              fullName: formData.fullName,
              cargo: formData.cargo,
              departamento: formData.departamento,
              email: formData.email,
              gestorId: gestorVal,
            }
          : p
      );
      setFlatProfiles(updatedList);

      if (isSupabaseConfigured) {
        await supabase
          .from('profiles')
          .update({
            full_name: formData.fullName,
            cargo: formData.cargo,
            departamento: formData.departamento,
            email: formData.email,
            gestor_id: gestorVal,
          })
          .eq('id', editingNode.id);
      }

      return { ok: true, message: `Colaborador "${formData.fullName}" atualizado com sucesso.` };
    }

    const newId = `usr-${Date.now()}`;
    const newProfile: OrgProfile = {
      id: newId,
      fullName: formData.fullName,
      cargo: formData.cargo || 'Novo Cargo',
      departamento: formData.departamento || 'Geral',
      email: formData.email || `novo.${Date.now()}@empresa.com`,
      avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250`,
      gestorId: gestorVal,
    };

    const updatedList = [...flatProfiles, newProfile];
    setFlatProfiles(updatedList);
    setNodePositions(calculateAutoLayout(updatedList));

    if (isSupabaseConfigured) {
      await supabase.from('profiles').insert([
        {
          id: newId,
          full_name: formData.fullName,
          cargo: formData.cargo,
          departamento: formData.departamento,
          email: formData.email,
          gestor_id: gestorVal,
          is_active: true,
        },
      ]);
    }

    return { ok: true, message: `Novo colaborador "${formData.fullName}" inserido no organograma.` };
  };

  const deleteNode = async (node: OrgProfile): Promise<Result> => {
    const parentGestorId = node.gestorId;

    const updatedList = flatProfiles
      .filter((p) => p.id !== node.id)
      .map((p) => (p.gestorId === node.id ? { ...p, gestorId: parentGestorId } : p));

    setFlatProfiles(updatedList);
    setNodePositions(calculateAutoLayout(updatedList));

    if (isSupabaseConfigured) {
      await supabase.from('profiles').update({ gestor_id: parentGestorId }).eq('gestor_id', node.id);
      await supabase.from('profiles').update({ is_active: false }).eq('id', node.id);
    }

    return { ok: true, message: `Nó "${node.fullName}" removido do organograma.` };
  };

  return {
    flatProfiles,
    nodePositions,
    setNodePositions,
    isLoading,
    resetLayout,
    moveNode,
    saveNode,
    deleteNode,
  };
}
