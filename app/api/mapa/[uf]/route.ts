import { lerEstadosMapa, lerMunicipiosMapa } from '@/lib/mapa';

export const dynamic = 'force-static';
export const dynamicParams = false;

export async function generateStaticParams() {
  const estados = await lerEstadosMapa();
  return estados.features.map((estado) => ({ uf: estado.properties.id }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ uf: string }> }) {
  const { uf: parametro } = await params;
  const uf = parametro.replace(/\.json$/i, '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(uf)) return new Response('Estado inválido.', { status: 400 });

  const municipios = await lerMunicipiosMapa(uf);
  if (!municipios) return new Response('Estado não encontrado.', { status: 404 });

  return Response.json(municipios);
}
