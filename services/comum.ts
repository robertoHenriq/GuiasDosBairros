/** Regras usadas por todas as fontes de empresas (roda no servidor e no navegador). */
import { contem } from '../lib/geo.ts';
import type { ColecaoBairros } from '../lib/tipos';

export const UM_DIA = 86_400; // segundos

export function caixaDaCidade(geo: ColecaoBairros) {
  const pontos = geo.features.flatMap(({ geometry: g }) =>
    (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).flatMap((p) => p[0]));
  const lons = pontos.map((c) => c[0]), lats = pontos.map((c) => c[1]);
  return { sul: Math.min(...lats), oeste: Math.min(...lons), norte: Math.max(...lats), leste: Math.max(...lons) };
}

export const bairroDoPonto = (geo: ColecaoBairros, lat: number, lon: number) =>
  geo.features.find((f) => contem(f.geometry, lon, lat))?.properties.slug;

/** Só aceita https (bloqueia "javascript:" e afins); completa "www.site.com". */
export function linkSeguro(v: unknown): string | undefined {
  if (typeof v !== 'string') return;
  const texto = v.trim().split(';')[0];
  const url = /^www\./i.test(texto) ? `https://${texto}` : texto.replace(/^http:\/\//i, 'https://');
  return /^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(url) ? url : undefined;
}

/** O "site" de muitas empresas é o perfil numa rede social. Padroniza o endereço do perfil. */
export function redes(url?: string) {
  const [, rede, caminho = ''] = url?.match(/^https:\/\/(?:[\w-]+\.)?(instagram|facebook)\.com\/([^?#]*)/i) ?? [];
  if (rede?.toLowerCase() === 'facebook' && caminho) return { facebook: `https://www.facebook.com/${caminho}` };
  const usuario = caminho.replace(/\/$/, '');
  if (rede?.toLowerCase() === 'instagram' && /^[\w.]{1,30}$/.test(usuario)) return { instagram: `https://www.instagram.com/${usuario}/` };
  return { site: url }; // post, reel ou outro link: fica como site
}
