/** Cliente com a sessão do usuário (cookies). As permissões são aplicadas pelo banco (RLS). */
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { CHAVE_PUBLICA, URL_SUPABASE } from './config';

export async function clienteServidor() {
  const jarra = await cookies();
  return createServerClient(URL_SUPABASE, CHAVE_PUBLICA, {
    cookies: {
      getAll: () => jarra.getAll(),
      setAll: (lista) => {
        try { lista.forEach(({ name, value, options }) => jarra.set(name, value, options)); }
        catch { /* em Server Component não dá para gravar; o proxy.ts renova a sessão */ }
      },
    },
  });
}
