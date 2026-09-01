import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { DigitalDocument, DocumentFolder } from './types';

const DOC_TYPE_TO_FOLDER: Record<string, DocumentFolder> = {
  RG: 'ADMISSIONAIS',
  CPF: 'ADMISSIONAIS',
  CNH: 'ADMISSIONAIS',
  COMPROVANTE_RESIDENCIA: 'ADMISSIONAIS',
  DIPLOMA: 'ADMISSIONAIS',
  CONTRATO_TRABALHO: 'CONTRATOS',
  ATESTADO_MEDICO: 'ATESTADOS',
  OUTROS: 'OUTROS',
};

async function fetchDocuments(userId: string, canSeeAll: boolean): Promise<DigitalDocument[]> {
  if (!isSupabaseConfigured) return [];

  let query = supabase.from('documents').select('*').order('created_at', { ascending: false });
  if (!canSeeAll) {
    query = query.eq('user_id', userId);
  }

  const { data, error } = await query;
  if (error) throw error;

  return (data ?? []).map((d: any) => ({
    id: d.id,
    userId: d.user_id,
    folder: DOC_TYPE_TO_FOLDER[d.doc_type] || 'OUTROS',
    title: d.title,
    docType: d.doc_type,
    fileUrl: d.file_url,
    uploadDate: (d.created_at || '').slice(0, 10),
    expirationDate: d.expiration_date ?? null,
    requiresSignature: Boolean(d.requires_signature),
    isSigned: Boolean(d.is_signed),
    signedAt: d.signed_at ?? null,
    signedIp: d.signed_ip ?? null,
    signedUserAgent: d.signed_user_agent ?? null,
    signatureHash: d.signature_hash ?? null,
    status: d.status,
  }));
}

export function useDigitalDossierData() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const canSeeAll = profile?.role === 'RH_ADMIN' || profile?.role === 'GESTOR';

  const { data, isLoading } = useQuery<DigitalDocument[]>({
    queryKey: ['documents', profile?.id, canSeeAll],
    queryFn: () => fetchDocuments(profile!.id, canSeeAll),
    enabled: Boolean(profile?.id),
  });

  const signDocumentMutation = useMutation({
    mutationFn: async (doc: DigitalDocument) => {
      const nowISO = new Date().toISOString();
      const userAgent = navigator.userAgent;

      const payloadToHash = `${doc.id}|${profile?.id}|${nowISO}|${userAgent}`;
      const msgBuffer = new TextEncoder().encode(payloadToHash);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
      const hashHex = Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

      const { error } = await supabase
        .from('documents')
        .update({
          is_signed: true,
          signed_at: nowISO,
          signed_user_agent: userAgent,
          signature_hash: hashHex,
          status: 'VALIDADO',
        })
        .eq('id', doc.id);

      if (error) throw error;

      return {
        ...doc,
        isSigned: true,
        signedAt: nowISO,
        signedUserAgent: userAgent,
        signatureHash: hashHex,
        status: 'VALIDADO' as const,
      };
    },
    onSuccess: (updatedDoc) => {
      queryClient.setQueryData<DigitalDocument[]>(['documents', profile?.id, canSeeAll], (old) =>
        (old ?? []).map((d) => (d.id === updatedDoc.id ? updatedDoc : d))
      );
    },
  });

  return {
    documents: data ?? [],
    loading: isLoading,
    signDocument: signDocumentMutation.mutateAsync,
  };
}
