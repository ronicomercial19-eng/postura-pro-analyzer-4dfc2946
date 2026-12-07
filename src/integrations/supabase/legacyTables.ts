import { supabase } from './client';

/**
 * Acesso às tabelas legadas que ainda não constam nos tipos gerados do Supabase.
 * Mantém o cliente, a sessão e as políticas de segurança existentes.
 */
export type LegacyTable = 'evaluations' | 'postural_analyses';

type LegacyClient = {
  from: (table: LegacyTable) => any;
};

export const legacyTable = (table: LegacyTable) =>
  (supabase as unknown as LegacyClient).from(table);
