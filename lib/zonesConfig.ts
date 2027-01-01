import { normalizar } from './texto.ts';

export const ZONES_CONFIG = [
  {
    id: 'norte',
    nome: 'Zona Norte',
    cor: '#0EA5E9',
    corTexto: '#082F49',
    bairros: [
      'Centro', 'Varadouro', 'Róger', 'Torre', 'Tambiá', 'Treze de Maio',
      'Jardim 13 de Maio', 'Padre Zé', 'Bairro dos Estados', 'Bairro dos Ipês',
      'Mandacaru', 'Alto do Céu', 'Pedro Gondim', 'Conjunto Pedro Gondim',
    ],
  },
  {
    id: 'sul',
    nome: 'Zona Sul',
    cor: '#10B981',
    corTexto: '#022C22',
    bairros: [
      'Castelo Branco', 'Bancários', 'Mangabeira', 'Água Fria', 'Ernesto Geisel',
      'José Américo', 'Valentina', 'Valentina de Figueiredo', 'Cuiá', 'Gramame',
      'Grotão', 'Funcionários', 'Barra de Gramame', 'Costa do Sol', 'Muçumagro',
      'Paratibe', 'Planalto da Boa Esperança', 'Jardim Cidade Universitária',
      'Jardim São Paulo', 'Cidade dos Colibris', 'Anatólia',
    ],
  },
  {
    id: 'leste',
    nome: 'Zona Leste',
    cor: '#F59E0B',
    corTexto: '#451A03',
    bairros: [
      'Manaíra', 'Tambaú', 'Cabo Branco', 'Bessa', 'Tambauzinho', 'Miramar',
      'Altiplano Cabo Branco', 'Jardim Oceania', 'Brisamar', 'João Agripino',
      'São José', 'Aeroclube', 'Penha', 'Ponta do Seixas', 'Portal do Sol', 'Expedicionários',
    ],
  },
  {
    id: 'oeste',
    nome: 'Zona Oeste',
    cor: '#8B5CF6',
    corTexto: '#10072D',
    bairros: [
      'Cristo Redentor', 'Cruz das Armas', 'Oitizeiro', 'Varjão',
      'Alto do Mateus', 'Ilha do Bispo', 'Jardim Veneza', 'Bairro das Indústrias',
      'Costa e Silva', 'Ernani Sátiro', 'João Paulo II', 'Jaguaribe', 'Trincheiras',
      'Mumbaba', 'Mussuré', 'Distrito Industrial',
    ],
  },
] as const;

export type ZoneId = (typeof ZONES_CONFIG)[number]['id'];

const chave = (valor: string) => normalizar(valor).replace(/[^a-z0-9]+/g, ' ').trim();
const ZONA_POR_BAIRRO = new Map<string, ZoneId>(
  ZONES_CONFIG.flatMap((zona) => zona.bairros.map((bairro) => [chave(bairro), zona.id] as const)),
);

export function zonaDoBairro(bairro?: string | null, nome?: string | null): ZoneId | null {
  for (const valor of [nome, bairro]) {
    if (!valor) continue;
    const zona = ZONA_POR_BAIRRO.get(chave(valor));
    if (zona) return zona;
  }
  return null;
}

export function configurarZona(id: ZoneId) {
  return ZONES_CONFIG.find((zona) => zona.id === id)!;
}
