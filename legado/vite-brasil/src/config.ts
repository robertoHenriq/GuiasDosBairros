/** Cidades que têm o contorno dos bairros em public/data/geo/<código>.json */
export const CIDADES_COM_CONTORNO = new Set(['3304557', '2507507']);

/** Atalhos do painel: [texto do link, prefixo da busca no Google Maps] */
export const ATALHOS: [string, string][] = [
  ['Ver no Google Maps', ''],
  ['Restaurantes por perto', 'restaurantes em '],
  ['Parques e lazer', 'parques e lazer em '],
  ['Escolas', 'escolas em '],
];
