import { useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { NodePosition, OrgNodeFormData, OrgProfile } from './types';
import { calculateAutoLayout } from './layoutEngine';

type Result = { ok: boolean; message: string; accessLink?: string | null };

export function useOrgChartData() {
  const { profile } = useAuth();
  const [flatProfiles, setFlatProfiles] = useState<OrgProfile[]>([]);
  const [nodePositions, setNodePositions] = useState<Record<string, NodePosition>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchProfiles = useCallback(async () => {
    setIsLoading(true);

    let loadedProfiles: OrgProfile[] = [];
    let error: string | null = null;

    if (isSupabaseConfigured) {
      const { data, error: fetchErr } = await supabase
        .from('profiles')
        .select('id, full_name, cargo, departamento, email, gestor_id')
        .eq('is_active', true)
        .eq('is_platform_owner', false);

      if (fetchErr) {
        error = fetchErr.message;
      } else {
        loadedProfiles = (data ?? []).map((p: any) => ({
          id: p.id,
          fullName: p.full_name,
          cargo: p.cargo || 'Colaborador',
          departamento: p.departamento || 'Operacional',
          email: p.email,
          gestorId: p.gestor_id || null,
        }));
      }
    }

    setFetchError(error);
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

  const moveNode = async (nodeId: string, newGestorId: string | null): Promise<Result> => {
    if (!isSupabaseConfigured) return { ok: false, message: 'Supabase não configurado.' };

    const { error } = await supabase.from('profiles').update({ gestor_id: newGestorId }).eq('id', nodeId);
    if (error) return { ok: false, message: error.message };

    setFlatProfiles((prev) => prev.map((p) => (p.id === nodeId ? { ...p, gestorId: newGestorId } : p)));
    return { ok: true, message: 'Hierarquia atualizada com sucesso.' };
  };

  const saveNode = async (formData: OrgNodeFormData, editingNode: OrgProfile | null): Promise<Result> => {
    if (!formData.fullName.trim()) {
      return { ok: false, message: 'Informe o nome completo do colaborador.' };
    }
    if (!isSupabaseConfigured) return { ok: false, message: 'Supabase não configurado.' };

    const gestorVal = formData.gestorId.trim() !== '' ? formData.gestorId : null;

    if (editingNode) {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.fullName,
          cargo: formData.cargo,
          departamento: formData.departamento,
          email: formData.email,
          gestor_id: gestorVal,
        })
        .eq('id', editingNode.id);

      if (error) return { ok: false, message: error.message };

      setFlatProfiles((prev) =>
        prev.map((p) =>
          p.id === editingNode.id
            ? { ...p, fullName: formData.fullName, cargo: formData.cargo, departamento: formData.departamento, email: formData.email, gestorId: gestorVal }
            : p
        )
      );
      return { ok: true, message: `Colaborador "${formData.fullName}" atualizado com sucesso.` };
    }

    if (!profile?.companyId) {
      return { ok: false, message: 'Não foi possível identificar sua empresa. Tente novamente.' };
    }
    if (!formData.email.trim()) {
      return { ok: false, message: 'Informe o e-mail — é para onde vai o link de acesso do colaborador.' };
    }

    // Cria o login de verdade (Edge Function, service_role): so um INSERT direto em
    // profiles nao gera conta em auth.users e o colaborador nunca conseguiria entrar.
    const { data, error } = await supabase.functions.invoke('invite-employee', {
      body: {
        action: 'invite',
        full_name: formData.fullName,
        email: formData.email,
        cargo: formData.cargo,
        departamento: formData.departamento,
        gestor_id: gestorVal,
      },
    });

    if (error || !data?.success) {
      let message = data?.error as string | undefined;
      if (!message) {
        try {
          message = (await (error as any)?.context?.json?.())?.error;
        } catch { /* mantem a mensagem generica */ }
      }
      return { ok: false, message: message || error?.message || 'Não foi possível convidar o colaborador.' };
    }

    const newProfile: OrgProfile = {
      id: data.profile_id,
      fullName: formData.fullName,
      cargo: formData.cargo || 'Novo Cargo',
      departamento: formData.departamento || 'Geral',
      email: formData.email,
      gestorId: gestorVal,
    };
    const updatedList = [...flatProfiles, newProfile];
    setFlatProfiles(updatedList);
    setNodePositions(calculateAutoLayout(updatedList));

    return {
      ok: true,
      message: `Colaborador "${formData.fullName}" convidado — envie o link de acesso a ele.`,
      accessLink: data.access_link ?? null,
    };
  };

  const deleteNode = async (node: OrgProfile): Promise<Result> => {
    if (!isSupabaseConfigured) return { ok: false, message: 'Supabase não configurado.' };

    const parentGestorId = node.gestorId;

    const { error: reparentError } = await supabase.from('profiles').update({ gestor_id: parentGestorId }).eq('gestor_id', node.id);
    if (reparentError) return { ok: false, message: reparentError.message };

    // Desligar de verdade: perfil inativo (o banco nega o acesso) + login bloqueado (Edge Function).
    const { data: offData, error: deactivateError } = await supabase.functions.invoke('invite-employee', {
      body: { action: 'deactivate', profile_id: node.id },
    });
    if (deactivateError || !offData?.success) {
      let message = offData?.error as string | undefined;
      if (!message) {
        try {
          message = (await (deactivateError as any)?.context?.json?.())?.error;
        } catch { /* mantem a mensagem generica */ }
      }
      return { ok: false, message: message || deactivateError?.message || 'Não foi possível desligar o colaborador.' };
    }

    const updatedList = flatProfiles
      .filter((p) => p.id !== node.id)
      .map((p) => (p.gestorId === node.id ? { ...p, gestorId: parentGestorId } : p));

    setFlatProfiles(updatedList);
    setNodePositions(calculateAutoLayout(updatedList));

    return { ok: true, message: `Nó "${node.fullName}" desligado: o acesso ao sistema foi encerrado.` };
  };

  return {
    flatProfiles,
    nodePositions,
    setNodePositions,
    isLoading,
    fetchError,
    resetLayout,
    moveNode,
    saveNode,
    deleteNode,
  };
}
