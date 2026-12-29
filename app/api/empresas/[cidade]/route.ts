/** Proxy da Overpass com cache de 24 h no servidor (todos os visitantes dividem a mesma consulta). */
import { unstable_cache } from 'next/cache';
import { lerGeometrias } from '@/lib/bairros';
import { buscarCidade } from '@/lib/cidades';
import { UM_DIA } from '@/services/comum';
import { buscarNoOsm } from '@/services/osmService';

export const dynamic = 'force-dynamic';

const consultar = unstable_cache(
  async (cidade: string) => buscarNoOsm(await lerGeometrias(cidade), 20_000),
  ['empresas-osm-v1'], { revalidate: UM_DIA },
);
let falhouEm = 0; // depois de uma falha, espera 5 minutos antes de insistir

export async function GET(_: Request, { params }: { params: Promise<{ cidade: string }> }) {
  const cidade = buscarCidade((await params).cidade);
  if (!cidade) return new Response(null, { status: 404 });
  if (Date.now() - falhouEm < 300_000) return new Response(null, { status: 503 });
  try {
    return Response.json(await consultar(cidade.slug));
  } catch (erro) {
    falhouEm = Date.now();
    console.warn('OpenStreetMap indisponível:', erro instanceof Error ? erro.message : erro);
    return new Response(null, { status: 503 });
  }
}
