import type { MetadataRoute } from 'next';
import { listarBairros } from '@/lib/bairros';
import { lerPontos } from '@/lib/bairros';
import { CIDADES } from '@/lib/cidades';

// Defina NEXT_PUBLIC_SITE_URL com o endereço do site publicado.
const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paginas = [{ url: `${BASE}/anuncie`, changeFrequency: 'monthly' as const, priority: 0.8 }];
  const porCidade = await Promise.all(CIDADES.map(async (c) => [
    { url: `${BASE}/${c.slug}` },
    { url: `${BASE}/${c.slug}/locais` },
    { url: `${BASE}/${c.slug}/eventos` },
    ...(await listarBairros(c.slug)).map((b) => ({ url: `${BASE}/${c.slug}/${b.slug}` })),
    ...(await lerPontos(c.slug)).filter((ponto) => !ponto.exemplo).map((ponto) => ({
      url: `${BASE}/${c.slug}/${ponto.bairro}#${ponto.id}`,
      changeFrequency: 'monthly' as const,
      priority: ponto.isFeatured ? 0.8 : 0.6,
    })),
  ]));
  return [...paginas, ...porCidade.flat()];
}
