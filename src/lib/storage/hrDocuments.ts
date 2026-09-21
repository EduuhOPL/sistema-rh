import { supabase } from '../supabaseClient';
import { logSensitiveAccess } from '../audit/logSensitiveAccess';

const BUCKET = 'hr-documents';

export function buildHrDocumentPath(companyId: string, userId: string, fileName: string): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9.\-_]/g, '_');
  return `${companyId}/${userId}/${Date.now()}-${safeName}`;
}

export async function uploadHrDocument(companyId: string, userId: string, file: File): Promise<string> {
  const path = buildHrDocumentPath(companyId, userId, file.name);
  const { error } = await supabase.storage.from(BUCKET).upload(path, file);
  if (error) throw error;
  return path;
}

export async function getHrDocumentSignedUrl(path: string, expiresInSeconds = 300): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, expiresInSeconds);
  if (error) throw error;
  // Abrir documento pessoal (RG, CNH, atestado...) fica registrado na auditoria
  void logSensitiveAccess('Documento pessoal', `Visualizacao de arquivo: ${path.split('/').pop()}`);
  return data.signedUrl;
}
