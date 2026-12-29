/** Google Places (desligado por padrão). Falhou? A página segue com o banco e o OpenStreetMap. */
import { buscarCidade } from '@/lib/cidades';
import { buscarNoGoogle, googleLigado } from '@/services/googlePlacesService';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ cidade: string }> }) {
  const cidade = buscarCidade((await params).cidade);
  if (!cidade || !googleLigado()) return new Response(null, { status: 404 });
  try {
    return Response.json(await buscarNoGoogle(cidade.slug), { headers: { 'Cache-Control': 'no-store' } });
  } catch (erro) {
    console.warn(erro instanceof Error ? erro.message : erro);
    return new Response(null, { status: 503 });
  }
}
