import { enderecoDaFoto, googleLigado, NOME_DE_FOTO } from '@/services/googlePlacesService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const nome = new URL(request.url).searchParams.get('nome') ?? '';
  if (!googleLigado() || !NOME_DE_FOTO.test(nome)) return new Response(null, { status: 404 });
  const url = await enderecoDaFoto(nome).catch(() => undefined);
  return url ? Response.redirect(url, 302) : new Response(null, { status: 404 });
}
