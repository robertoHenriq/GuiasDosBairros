/** OpenStreetMap via Overpass API: gratuito, sem chave. Dados sob licença ODbL. */
import type { ColecaoBairros, NormalizedCompany } from '@/lib/tipos';
import { bairroDoPonto, caixaDaCidade, linkSeguro, redes } from './comum';

const ENDERECO = process.env.NEXT_PUBLIC_OVERPASS_URL || 'https://overpass-api.de/api/interpreter';
const FILTROS: [string, string, string][] = [
  ['amenity', 'pharmacy', 'Farmácia'],
  ['amenity', 'restaurant', 'Restaurante'],
  ['amenity', 'fast_food', 'Restaurante'],
  ['shop', 'supermarket', 'Mercado'],
  ['shop', 'car_repair', 'Oficina'],
];

interface Elemento {
  type: string; id: number; lat?: number; lon?: number;
  center?: { lat: number; lon: number }; tags?: Record<string, string>;
}

export function montarConsulta(geo: ColecaoBairros) {
  const c = caixaDaCidade(geo);
  const caixa = [c.sul, c.oeste, c.norte, c.leste].map((v) => v.toFixed(4)).join(',');
  return `[out:json][timeout:20];(${FILTROS.map(([k, v]) => `nwr["${k}"="${v}"]["name"](${caixa});`).join('')});out center tags;`;
}

function instagram(v?: string) {
  if (!v) return;
  const usuario = v.trim().replace(/^.*instagram\.com\//i, '').replace(/^@/, '').split(/[/?;]/)[0];
  return /^[\w.]{1,30}$/.test(usuario) ? `https://www.instagram.com/${usuario}/` : undefined;
}

/** Foto da própria base: arquivo do Wikimedia Commons ou tag "image". */
function foto(tags: Record<string, string>): Pick<NormalizedCompany, 'fotoApi' | 'creditoFoto'> {
  const commons = tags.wikimedia_commons?.startsWith('File:') ? tags.wikimedia_commons.slice(5) : undefined;
  if (commons) {
    const nome = encodeURIComponent(commons.replaceAll(' ', '_'));
    return {
      fotoApi: `https://commons.wikimedia.org/wiki/Special:FilePath/${nome}?width=640`,
      creditoFoto: { texto: 'Wikimedia Commons', url: `https://commons.wikimedia.org/wiki/File:${nome}` },
    };
  }
  const url = linkSeguro(tags.image);
  return url && /\.(jpe?g|png|webp)(\?.*)?$/i.test(url) ? { fotoApi: url, creditoFoto: { texto: new URL(url).hostname } } : {};
}

const DIAS: Record<string, string> = { Mo: 'Seg', Tu: 'Ter', We: 'Qua', Th: 'Qui', Fr: 'Sex', Sa: 'Sáb', Su: 'Dom', PH: 'Feriados' };
const horario = (v?: string) => v === '24/7' ? 'Aberto 24 horas'
  : v?.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, (d) => DIAS[d]).replace(/\boff\b/g, 'fechado');

export function converter(elementos: Elemento[], geo: ColecaoBairros): NormalizedCompany[] {
  const nomes = new Map(geo.features.map((f) => [f.properties.slug, f.properties.nome]));
  return elementos.flatMap((e) => {
    const tags = e.tags ?? {};
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    const categoria = FILTROS.find(([k, v]) => tags[k] === v)?.[2];
    if (!tags.name || !categoria || lat === undefined || lon === undefined) return [];
    const bairro = bairroDoPonto(geo, lat, lon);
    if (!bairro) return []; // fora de João Pessoa (a caixa pega cidades vizinhas)
    const rua = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(', ');
    return [{
      id: `osm-${e.type}-${e.id}`, fonte: 'osm', nome: tags.name.slice(0, 120), categoria, bairro, lat, lon,
      descricao: '', endereco: rua || `Bairro ${nomes.get(bairro)}`, isFeatured: false,
      ...redes(linkSeguro(tags.website ?? tags['contact:website'])),
      ...(instagram(tags['contact:instagram']) && { instagram: instagram(tags['contact:instagram']) }),
      telefone: (tags.phone ?? tags['contact:phone'])?.split(';')[0],
      horario: horario(tags.opening_hours),
      palavrasChave: [tags.cuisine, tags.brand].filter(Boolean),
      ...foto(tags),
    } satisfies NormalizedCompany];
  });
}

/** Lança erro em qualquer falha, para que resultado ruim nunca vá para o cache. */
export async function buscarNoOsm(geo: ColecaoBairros, prazoMs: number): Promise<NormalizedCompany[]> {
  const resposta = await fetch(ENDERECO, {
    method: 'POST',
    body: new URLSearchParams({ data: montarConsulta(geo) }),
    // a Overpass recusa robôs sem identificação; no navegador vale o Referer
    headers: typeof window === 'undefined'
      ? { 'User-Agent': 'GuiaDosBairros/0.1 (https://github.com/robertoHenriq/GuiasDosBairros)' } : undefined,
    signal: AbortSignal.timeout(prazoMs),
    cache: 'no-store',
  });
  if (!resposta.ok) throw new Error(`Overpass respondeu ${resposta.status}`);
  const dados = await resposta.json() as { elements?: Elemento[]; remark?: string };
  if (dados.remark || !dados.elements?.length) throw new Error(dados.remark ?? 'Overpass não devolveu dados');
  return converter(dados.elements, geo);
}
