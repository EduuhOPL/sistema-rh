import { createClient } from '@supabase/supabase-js';

const env = typeof import.meta !== 'undefined' && (import.meta as any).env
  ? (import.meta as any).env
  : (typeof process !== 'undefined' ? process.env : {});

const SUPABASE_URL = (env.VITE_SUPABASE_URL || env.REACT_APP_SUPABASE_URL || 'https://seu-projeto.supabase.co') as string;
const SUPABASE_ANON_KEY = (env.VITE_SUPABASE_ANON_KEY || env.REACT_APP_SUPABASE_ANON_KEY || 'sua-chave-anonima-publica') as string;

// Instância do Cliente Supabase
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Flag de verificação se o Supabase está configurado no ambiente
export const isSupabaseConfigured = Boolean(
  env.VITE_SUPABASE_URL || env.REACT_APP_SUPABASE_URL
);
