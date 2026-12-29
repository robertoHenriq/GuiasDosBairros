/**
 * Adaptador da Google Places API (New). SÓ NO SERVIDOR: usa GOOGLE_PLACES_KEY.
 * Desligado por padrão. Antes de ligar, leia docs/EMPRESAS.md: os termos do Google
 * proíbem usar esses dados junto de um mapa que não seja do Google, e proíbem cache.
 */
import type { ColecaoBairros, Empresa } from '@/lib/tipos';
import { bairroDoPonto, caixaDaCidade, linkSeguro } from './comum';

const API = 'https://places.googleapis.com/v1';
const TIPOS = [['pharmacy', 'Farmácia', 'farmácia'], ['restaurant', 'Restaurante', 'restaurante'],
  ['supermarket', 'Mercado', 'supermercado'], ['car_repair', 'Oficina', 'oficina mecânica']];
const CAMPOS = ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount', 'websiteUri',
  'nationalPhoneNumber', 'regularOpeningHours.weekdayDescriptions', 'photos'].map((c) => `places.${c}`).join(',');
export const NOME_DE_FOTO = /^places\/[\w-]+\/photos\/[\w-]+$/;

export const googleLigado = () => process.env.NEXT_PUBLIC_GOOGLE_PLACES === '1' && Boolean(process.env.GOOGLE_PLACES_KEY);

interface Lugar {
  id: string; displayName?: { text: string }; formattedAddress?: string;
  location?: { latitude: number; longitude: number }; rating?: number; userRatingCount?: number;
  websiteUri?: string; nationalPhoneNumber?: string;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  photos?: { name: string; authorAttributions?: { displayName: string; uri?: string }[] }[];
}

export async function buscarNoGoogle(geo: ColecaoBairros): Promise<Empresa[]> {
  const c = caixaDaCidade(geo);
  const listas = await Promise.all(TIPOS.map(async ([tipo, categoria, texto]) => {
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
    return places.flatMap((p): Empresa[] => {
      const lat = p.location?.latitude, lon = p.location?.longitude;
      const bairro = lat !== undefined && lon !== undefined ? bairroDoPonto(geo, lat, lon) : undefined;
      if (!bairro || !p.displayName) return [];
      const foto = p.photos?.[0], autor = foto?.authorAttributions?.[0];
      return [{
        id: `google-${p.id}`, fonte: 'google', nome: p.displayName.text, categoria, descricao: '', bairro,
        endereco: p.formattedAddress ?? '', lat: lat!, lon: lon!, isFeatured: false,
        nota: p.rating, avaliacoes: p.userRatingCount, site: linkSeguro(p.websiteUri),
        telefone: p.nationalPhoneNumber, horario: p.regularOpeningHours?.weekdayDescriptions?.join(' · '),
        fotoApi: foto && `/api/google-foto?nome=${encodeURIComponent(foto.name)}`,
        creditoFoto: autor && { texto: autor.displayName, url: linkSeguro(autor.uri) },
      }];
    });
  }));
  return listas.flat();
}

/** Endereço temporário da foto, sem revelar a chave ao navegador. */
export async function enderecoDaFoto(nome: string) {
  const resposta = await fetch(`${API}/${nome}/media?maxWidthPx=640&skipHttpRedirect=true`, {
    headers: { 'X-Goog-Api-Key': process.env.GOOGLE_PLACES_KEY! }, signal: AbortSignal.timeout(5000), cache: 'no-store',
  });
  return resposta.ok ? (await resposta.json() as { photoUri?: string }).photoUri : undefined;
}
