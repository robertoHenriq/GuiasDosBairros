/**
 * Converte exportações (JSON/CSV) de provedores de coleta para NormalizedCompany.
 * Roda só fora do site (script ou webhook). Para mudar um nome de campo, edite CAMPOS.
 */
import type { ColecaoBairros, NormalizedCompany } from '../../lib/tipos';
import { normalizar } from '../../lib/texto.ts';
import { bairroDoPonto, linkSeguro, redes } from '../comum.ts';
import { mesmaEmpresa, preenchidos } from '../mergeService.ts';

type Bruto = Record<string, unknown>;
type Campo = 'nome' | 'endereco' | 'lat' | 'lon' | 'telefone' | 'site' | 'categoria' | 'nota' | 'avaliacoes'
  | 'horario' | 'imagem' | 'placeId' | 'instagram' | 'facebook';

const COMUM: Record<Campo, string[]> = {
  nome: ['name', 'title'], endereco: ['address', 'full_address'], lat: ['latitude', 'lat'], lon: ['longitude', 'lng', 'lon'],
  telefone: ['phone', 'phone_number'], site: ['website', 'site'], categoria: ['category', 'type'],
  nota: ['rating'], avaliacoes: ['reviews_count', 'reviews'], horario: ['opening_hours', 'hours'],
  imagem: ['image_url', 'thumbnail'], placeId: ['place_id'], instagram: ['instagram'], facebook: ['facebook'],
};

/** Nomes próprios de cada um; os de COMUM valem como reserva. */
export const CAMPOS = {
  outscraper: { endereco: ['full_address', 'address'], site: ['site', 'website'], categoria: ['type', 'category'],
    avaliacoes: ['reviews'], horario: ['working_hours', 'working_hours_old_format'], imagem: ['photo'] },
  serpapi: { nome: ['title'], lat: ['gps_coordinates.latitude'], lon: ['gps_coordinates.longitude'],
    categoria: ['type'], avaliacoes: ['reviews'], horario: ['operating_hours', 'hours'] },
  apify: { nome: ['title'], lat: ['location.lat'], lon: ['location.lng'], telefone: ['phone', 'phoneUnformatted'],
    categoria: ['categoryName'], nota: ['totalScore'], avaliacoes: ['reviewsCount'], horario: ['openingHours'],
    imagem: ['imageUrl'], placeId: ['placeId'], instagram: ['instagrams.0', 'instagram'], facebook: ['facebooks.0', 'facebook'] },
  brightdata: { lat: ['lat', 'latitude'], lon: ['lon', 'longitude'], telefone: ['phone_number', 'phone'],
    site: ['open_website', 'website'], avaliacoes: ['reviews_count'], horario: ['open_hours'], imagem: ['main_image'] },
  oxylabs: { nome: ['title', 'name'], lat: ['latitude', 'gps_coordinates.latitude'], lon: ['longitude', 'gps_coordinates.longitude'] },
} satisfies Record<string, Partial<Record<Campo, string[]>>>;

export type Provedor = keyof typeof CAMPOS;
export const ehProvedor = (v: string): v is Provedor => Object.hasOwn(CAMPOS, v);

/** Aceita "a.b" como objeto aninhado ou como coluna de CSV ("a.b" ou "a/b"). */
function valor(item: Bruto, caminho: string): unknown {
  const direto = item[caminho] ?? item[caminho.replaceAll('.', '/')];
  if (direto !== undefined) return direto;
  return caminho.split('.').reduce<unknown>((o, k) => {
    if (typeof o === 'string' && /^[[{]/.test(o)) { try { o = JSON.parse(o); } catch { return undefined; } }
    return (o as Bruto | undefined)?.[k];
  }, item);
}

const CATEGORIAS: [RegExp, string][] = [
  [/supermarket|supermercado|grocery|mercad/, 'Mercado'], [/pharmac|farmac|drog/, 'Farmácia'],
  [/bakery|padaria|panific/, 'Padaria'], [/repair|mechanic|oficina|mecanic/, 'Oficina'],
  [/hotel|pousada|hostel/, 'Hotel'], [/restaur|pizz|lanch|food|churrasc|sushi|burger|hamburg/, 'Restaurante'],
];

function textoHorario(v: unknown): string | undefined {
  if (typeof v === 'string') {
    if (/^[[{]/.test(v.trim())) { try { return textoHorario(JSON.parse(v)); } catch { /* texto comum */ } }
    return v.trim().slice(0, 500) || undefined;
  }
  if (!v || typeof v !== 'object') return;
  const pares = Array.isArray(v)
    ? v.map((d: Bruto) => `${d.day}: ${d.hours}`)
    : Object.entries(v).map(([d, h]) => `${d}: ${Array.isArray(h) ? h.join(', ') : h}`);
  return pares.join(' · ').slice(0, 500) || undefined;
}

export function mapear(provedor: Provedor, item: Bruto, geo: ColecaoBairros): NormalizedCompany | { motivo: string } {
  const proprios: Partial<Record<Campo, string[]>> = CAMPOS[provedor];
  const pegar = (c: Campo) => [...(proprios[c] ?? []), ...COMUM[c]]
    .map((k) => valor(item, k)).find((v) => v !== undefined && v !== null && v !== '');
  const texto = (c: Campo, max: number) => {
    const v = pegar(c);
    return typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : undefined;
  };
  const numero = (c: Campo) => {
    const n = Number(String(pegar(c) ?? '').replace(',', '.') || NaN);
    return Number.isFinite(n) ? n : undefined;
  };

  const nome = texto('nome', 120), lat = numero('lat'), lon = numero('lon');
  if (!nome || nome.length < 2 || lat === undefined || lon === undefined) return { motivo: 'sem nome ou coordenadas' };
  if (/true|closed_permanently/i.test(String(item.permanentlyClosed ?? item.business_status ?? ''))) return { motivo: 'fechada' };
  const bairro = bairroDoPonto(geo, lat, lon);
  if (!bairro) return { motivo: 'fora de João Pessoa' };

  const bruta = normalizar(String(pegar('categoria') ?? ''));
  // CID e outros códigos não são place_id
  const placeId = texto('placeId', 300);
  const nota = numero('nota');
  const perfil = (c: 'instagram' | 'facebook') => {
    const r = redes(linkSeguro(pegar(c)));
    return r[c] ? { [c]: r[c] } : {};
  };
  const nomeBairro = geo.features.find((f) => f.properties.slug === bairro)!.properties.nome;
  const endereco = texto('endereco', 200);
  return {
    id: `importado-${placeId ?? `${lat},${lon}`}`, fonte: 'importado', nome, descricao: '', bairro, lat, lon,
    placeId: placeId && /^(ChIJ|GhIJ|EkQ|Ei)[\w-]+$/.test(placeId) ? placeId : undefined,
    categoria: CATEGORIAS.find(([r]) => r.test(bruta))?.[1] ?? 'Outro',
    endereco: endereco && endereco.length >= 5 ? endereco : `Bairro ${nomeBairro}`,
    telefone: texto('telefone', 30), horario: textoHorario(pegar('horario')),
    imagem: linkSeguro(pegar('imagem'))?.slice(0, 500),
    nota: nota !== undefined && nota >= 0 && nota <= 5 ? nota : undefined,
    avaliacoes: numero('avaliacoes'), isFeatured: false,
    ...redes(linkSeguro(pegar('site'))?.slice(0, 300)), ...perfil('instagram'), ...perfil('facebook'),
  };
}

/** Acha a lista de empresas dentro do envelope de cada provedor. */
export function extrairItens(dados: unknown): Bruto[] {
  if (Array.isArray(dados)) return dados.flatMap(extrairItens);
  if (!dados || typeof dados !== 'object') return [];
  const o = dados as Bruto;
  if (o.name || o.title) return [o];
  return ['local_results', 'places', 'organic', 'results', 'content', 'data', 'items'].flatMap((k) => extrairItens(o[k]));
}

/** Converte, descarta o que não serve e junta repetidas (place_id, ou nome e distância). */
export function preparar(provedor: Provedor, dados: unknown, geo: ColecaoBairros) {
  const empresas: NormalizedCompany[] = [];
  const ignoradas: Record<string, number> = {};
  for (const item of extrairItens(dados)) {
    const e = mapear(provedor, item, geo);
    if ('motivo' in e) { ignoradas[e.motivo] = (ignoradas[e.motivo] ?? 0) + 1; continue; }
    const i = empresas.findIndex((x) => mesmaEmpresa(x, e));
    if (i < 0) empresas.push(e);
    else empresas[i] = { ...empresas[i], ...preenchidos(e) };
  }
  return { empresas, ignoradas };
}
