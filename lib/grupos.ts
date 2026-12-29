/**
 * Grupos do filtro: juntam as várias grafias de categoria (banco, OpenStreetMap, importações)
 * e dão a cada grupo um ícone, usado igual no mapa e nos botões.
 */
import { normalizar } from './texto';

export interface Grupo {
  id: string;
  nome: string;
  /** Traço do ícone em uma área de 24×24 (serve para SVG e para o canvas do mapa). */
  icone: string;
  termos: string[];
}

export const GRUPOS: Grupo[] = [
  { id: 'pracas', nome: 'Praças e parques', termos: ['praca', 'praca ou parque', 'praca esportiva', 'parque'],
    icone: 'M12 3a5 5 0 0 1 4.6 7A4 4 0 0 1 14 17h-4a4 4 0 0 1-2.6-7A5 5 0 0 1 12 3zM12 12v9' },
  { id: 'praias', nome: 'Praias', termos: ['praia'],
    icone: 'M3 10q2.25-2.5 4.500 0t4.500 0t4.500 0t4.500 0M3 16q2.25-2.5 4.500 0t4.500 0t4.500 0t4.500 0' },
  { id: 'igrejas', nome: 'Igrejas', termos: ['igreja'],
    icone: 'M12 3v6M9.500 5.500h5M6 21v-8l6-4 6 4v8M4 21h16M10.500 21v-4h3v4' },
  { id: 'patrimonio', nome: 'Patrimônio', termos: ['patrimonio historico', 'patrimonio'],
    icone: 'M4 9l8-5 8 5zM6 12v6M10 12v6M14 12v6M18 12v6M4 21h16' },
  { id: 'cultura', nome: 'Cultura', termos: ['museu', 'espaco cultural', 'ponto cultural', 'teatro'],
    icone: 'M4 5h16v7a8 8 0 0 1-16 0zM8 9h2M14 9h2M9 14q3 2 6 0' },
  { id: 'passeios', nome: 'Passeios', termos: ['mirante', 'ponto turistico'],
    icone: 'M12 3l2.7 5.700 6.3.8-4.6 4.300 1.2 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z' },
  { id: 'restaurantes', nome: 'Restaurantes', termos: ['restaurante', 'lanchonete'],
    icone: 'M7 3v18M4.500 3v5a2.500 2.500 0 0 0 5 0V3M17 21V3c-3 2-3.500 7-3 10h3' },
  { id: 'mercados', nome: 'Supermercados', termos: ['mercado', 'supermercado'],
    icone: 'M4 9h16l-1.500 11h-13zM8.500 9l3-6M15.500 9l-3-6M9 13v3M15 13v3' },
  { id: 'farmacias', nome: 'Farmácias', termos: ['farmacia', 'drogaria'],
    icone: 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5z' },
  { id: 'oficinas', nome: 'Oficinas', termos: ['oficina'],
    icone: 'M14.500 4a5 5 0 0 0-4.800 6.400L4 16v4h4l5.600-5.700A5 5 0 0 0 20 9.500l-3 3-3.500-.9-.9-3.500 3-3a5 5 0 0 0-1.100-1.100z' },
  { id: 'padarias', nome: 'Padarias', termos: ['padaria'],
    icone: 'M5 11a4 4 0 0 1 1-7.500h12a4 4 0 0 1 1 7.500V20H5zM10 9v3M14 9v3' },
  { id: 'hoteis', nome: 'Hotéis', termos: ['hotel', 'pousada'],
    icone: 'M3 19V6M3 15h18v4M21 15v-2a4 4 0 0 0-4-4h-6v6M7 12.500a1.500 1.500 0 1 0 0-.1' },
  { id: 'outros', nome: 'Outros', termos: [],
    icone: 'M6 12h.1M12 12h.1M18 12h.1' },
];

const POR_TERMO = new Map(GRUPOS.flatMap((g) => g.termos.map((t) => [t, g.id] as const)));
export const grupoDe = (categoria: string) => POR_TERMO.get(normalizar(categoria).trim()) ?? 'outros';
export const buscarGrupo = (id: string) => GRUPOS.find((g) => g.id === id)!;
