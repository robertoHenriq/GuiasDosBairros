/** Google Places (desligado por padrão). Sem cache: cada chamada é cobrada pelo Google. */
import { lerGeometrias } from '@/lib/bairros';
import { buscarCidade } from '@/lib/cidades';
import { buscarNoGoogle, googleLigado } from '@/services/googlePlacesService';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ cidade: string }> }) {
  const cidade = buscarCidade((await params).cidade);
  if (!cidade || !googleLigado()) return new Response(null, { status: 404 });
  try {
    return Response.json(await buscarNoGoogle(await lerGeometrias(cidade.slug)), { headers: { 'Cache-Control': 'no-store' } });
  } catch (erro) {
    console.warn(erro instanceof Error ? erro.message : erro);
    return new Response(null, { status: 503 });
  }
}
