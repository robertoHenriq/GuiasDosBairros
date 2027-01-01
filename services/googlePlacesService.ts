/**
 * Google Places API (New). SÓ NO SERVIDOR (usa GOOGLE_PLACES_KEY). Desligado por padrão.
 * Leia docs/EMPRESAS.md: os termos do Google limitam cache e exibição.
 */
import { unstable_cache } from 'next/cache';
import { lerGeometrias } from '@/lib/bairros';
import type { ColecaoBairros, NormalizedCompany } from '@/lib/tipos';
import { bairroDoPonto, caixaDaCidade, linkSeguro, redes } from './comum';

const API = process.env.GOOGLE_PLACES_API_URL || 'https://places.googleapis.com/v1';
const BUSCAS = [['pharmacy', 'Farmácia', 'farmácia'], ['restaurant', 'Restaurante', 'restaurante'],
  ['supermarket', 'Mercado', 'supermercado'], ['car_repair', 'Oficina', 'oficina mecânica']];
/** Só o que o card usa: cada campo a mais pode subir a faixa de preço. */
const CAMPOS = ['id', 'displayName', 'formattedAddress', 'location', 'primaryType', 'rating', 'userRatingCount',
  'websiteUri', 'nationalPhoneNumber', 'regularOpeningHours.weekdayDescriptions', 'photos']
  .map((c) => `places.${c}`).join(',');
export const NOME_DE_FOTO = /^places\/[\w-]+\/photos\/[\w-]+$/;

export const googleLigado = () => process.env.NEXT_PUBLIC_GOOGLE_PLACES === '1' && Boolean(process.env.GOOGLE_PLACES_KEY);

/** Trava de custo por dia (por processo do servidor). Configure também a cota no Google Cloud. */
const usado = { dia: '', busca: 0, foto: 0 };
function gastar(tipo: 'busca' | 'foto') {
  const dia = new Date().toISOString().slice(0, 10);
  if (usado.dia !== dia) Object.assign(usado, { dia, busca: 0, foto: 0 });
  const limite = Number(process.env.GOOGLE_PLACES_LIMITE_DIARIO || 200) * (tipo === 'foto' ? 5 : 1);
  if (++usado[tipo] > limite) throw new Error(`Limite diário de ${tipo}s do Google atingido`);
}

interface Lugar {
  id: string; displayName?: { text: string }; formattedAddress?: string; primaryType?: string;
  location?: { latitude: number; longitude: number }; rating?: number; userRatingCount?: number;
  websiteUri?: string; nationalPhoneNumber?: string;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  photos?: { name: string; authorAttributions?: { displayName: string; uri?: string }[] }[];
}

function converter(p: Lugar, categoria: string, geo: ColecaoBairros): NormalizedCompany | undefined {
  const lat = p.location?.latitude, lon = p.location?.longitude;
  if (lat === undefined || lon === undefined || !p.displayName) return;
  const bairro = bairroDoPonto(geo, lat, lon);
  if (!bairro) return;
  const foto = p.photos?.[0], autor = foto?.authorAttributions?.[0];
  return {
    id: `google-${p.id}`, placeId: p.id, fonte: 'google', nome: p.displayName.text,
    categoria: p.primaryType === 'bakery' ? 'Padaria' : categoria,
    descricao: '', bairro, endereco: p.formattedAddress ?? '', lat, lon, isFeatured: false,
    nota: p.rating, avaliacoes: p.userRatingCount, ...redes(linkSeguro(p.websiteUri)),
    telefone: p.nationalPhoneNumber, horario: p.regularOpeningHours?.weekdayDescriptions?.join(' · '),
    fotoApi: foto && `/api/google-foto?nome=${encodeURIComponent(foto.name)}`,
    creditoFoto: autor && { texto: autor.displayName, url: linkSeguro(autor.uri) },
  };
}

async function consultar(cidade: string): Promise<NormalizedCompany[]> {
  const geo = await lerGeometrias(cidade);
  const c = caixaDaCidade(geo);
  const listas = await Promise.all(BUSCAS.map(async ([tipo, categoria, texto]) => {
    gastar('busca');
    const resposta = await fetch(`${API}/places:searchText`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': process.env.GOOGLE_PLACES_KEY!, 'X-Goog-FieldMask': CAMPOS },
      body: JSON.stringify({
        textQuery: `${texto} em João Pessoa`, includedType: tipo, languageCode: 'pt-BR', pageSize: 20,
        locationRestriction: { rectangle: { low: { latitude: c.sul, longitude: c.oeste }, high: { latitude: c.norte, longitude: c.leste } } },
      }),
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    });
    if (!resposta.ok) throw new Error(`Google Places respondeu ${resposta.status}`);
    const { places = [] } = await resposta.json() as { places?: Lugar[] };
    return places.map((p) => converter(p, categoria, geo));
  }));
  // place_id é a chave única: o mesmo lugar pode vir em duas buscas
  return [...new Map(listas.flat().filter((e) => e !== undefined).map((e) => [e.placeId, e])).values()];
}

const emAndamento = new Map<string, Promise<NormalizedCompany[]>>();

/**
 * Pedidos simultâneos dividem uma só consulta. Guardar o resultado é opcional
 * (GOOGLE_PLACES_CACHE_HORAS) porque os termos do Google não permitem.
 */
export function buscarNoGoogle(cidade: string): Promise<NormalizedCompany[]> {
  let pedido = emAndamento.get(cidade);
  if (!pedido) {
    const horas = Number(process.env.GOOGLE_PLACES_CACHE_HORAS || 0);
    pedido = (horas > 0
      // se a atualização falhar (cota, rede), o Next continua entregando a cópia anterior
      ? unstable_cache(() => consultar(cidade), ['google-places', cidade], { revalidate: horas * 3600 })()
      : consultar(cidade)
    ).finally(() => emAndamento.delete(cidade));
    emAndamento.set(cidade, pedido);
  }
  return pedido;
}

/** Endereço temporário da foto, sem revelar a chave ao navegador. */
export async function enderecoDaFoto(nome: string) {
  gastar('foto');
  const resposta = await fetch(`${API}/${nome}/media?maxWidthPx=640&skipHttpRedirect=true`, {
    headers: { 'X-Goog-Api-Key': process.env.GOOGLE_PLACES_KEY! }, signal: AbortSignal.timeout(5000), cache: 'no-store',
  });
  return resposta.ok ? (await resposta.json() as { photoUri?: string }).photoUri : undefined;
}
