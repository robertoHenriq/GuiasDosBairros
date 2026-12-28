/** Cliente sem sessão, para as páginas públicas (que ficam em cache). */
import { createClient } from '@supabase/supabase-js';
import { CHAVE_PUBLICA, URL_SUPABASE } from './config';

export const clientePublico = () =>
  createClient(URL_SUPABASE, CHAVE_PUBLICA, { auth: { persistSession: false } });
