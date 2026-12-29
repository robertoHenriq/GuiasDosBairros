import type { MetadataRoute } from 'next';
import { listarBairros } from '@/lib/bairros';
import { CIDADES } from '@/lib/cidades';

// Defina NEXT_PUBLIC_SITE_URL com o endereço do site publicado.
const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const porCidade = await Promise.all(CIDADES.map(async (c) => [
    { url: `${BASE}/${c.slug}` },
    { url: `${BASE}/${c.slug}/locais` },
    { url: `${BASE}/${c.slug}/eventos` },
    ...(await listarBairros(c.slug)).map((b) => ({ url: `${BASE}/${c.slug}/${b.slug}` })),
  ]));
  return porCidade.flat();
}
