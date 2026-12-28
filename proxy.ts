/** Renova a sessão nas páginas que exigem login. */
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { CHAVE_PUBLICA, SUPABASE_ATIVO, URL_SUPABASE } from './lib/supabase/config';

export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });
  if (!SUPABASE_ATIVO) return resposta;

  const supabase = createServerClient(URL_SUPABASE, CHAVE_PUBLICA, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista, cabecalhos) => {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        resposta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
        Object.entries(cabecalhos ?? {}).forEach(([k, v]) => resposta.headers.set(k, v));
      },
    },
  });
  await supabase.auth.getClaims();
  return resposta;
}

export const config = { matcher: ['/painel/:path*', '/entrar'] };
