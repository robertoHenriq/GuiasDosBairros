export interface PropsBairro { nome: string; slug: string; }

export interface ColecaoBairros {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    properties: PropsBairro;
    geometry: GeometriaArea;
  }[];
}

export type GeometriaArea =
  | { type: 'Polygon'; coordinates: [number, number][][] }
  | { type: 'MultiPolygon'; coordinates: [number, number][][][] };

export interface ColecaoMapa {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    properties: { id: string; nome: string; uf?: string };
    geometry: GeometriaArea;
  }[];
}

export interface ConteudoBairro {
  descricao?: string;
  historia?: string;
  oficial?: boolean; // editado pela prefeitura (RF14)
  curiosidades?: string[];
  resumo?: { rotulo: string; valor: string }[]; // dados demográficos e culturais
  zona?: string;     // ex.: "Praia"; ativa o filtro por zona
  bandeira?: string; // arquivo em public/fotos/<cidade>/
  fotos?: Foto[];
}

export interface Foto { arquivo: string; legenda: string; credito: string; }

export interface Ponto {
  id: string; nome: string; bairro: string; categoria: string; tags: string[];
  lat: number; lon: number; horario?: string; descricao: string;
  isFeatured?: boolean;
  featuredRank?: number | null;
  featuredLabel?: string;
  exemplo?: boolean; // dado fictício, para mostrar o formato
  oficial?: boolean;
  fonte?: string;
  licenca?: string;
}

export interface ItemBusca { titulo: string; detalhe: string; href: string; texto: string; }

export interface LocalComercial {
  id: number;
  tipo: 'comercio' | 'servico_publico';
  bairro: string;
  nome: string;
  categoria: string;
  descricao: string;
  endereco: string;
  telefone?: string;
  whatsapp?: string;
  lat: number;
  lon: number;
  abre?: string;
  fecha?: string;
  dias: number[];
  aberto_24h: boolean;
  oficial: boolean;
  isFeatured: boolean;
  featuredRank: number | null;
  featuredLabel?: string;
  destaque?: boolean;
  plano?: 'basico' | 'destaque' | 'premium';
  ativo?: boolean;
  foto?: string;
  instagram?: string;
  site?: string;
}

export interface EventoLocal {
  id: number;
  bairro: string;
  nome: string;
  categoria: string;
  descricao: string;
  inicio: string;
  fim?: string;
  endereco?: string;
  lat?: number;
  lon?: number;
  oficial: boolean;
}

/** Formato único de empresa: banco, OpenStreetMap, Google e importações. */
export interface NormalizedCompany {
  id: string;
  nome: string;
  categoria: string;
  descricao: string;
  bairro: string; // slug
  endereco: string;
  lat: number;
  lon: number;
  /** Foto vinda de uma API de lugares (OSM, Wikimedia ou Google). */
  fotoApi?: string;
  /** Imagem cadastrada no nosso banco. */
  imagem?: string;
  creditoFoto?: { texto: string; url?: string };
  telefone?: string;
  horario?: string;
  nota?: number;
  avaliacoes?: number;
  fonte: 'guia' | 'importado' | 'osm' | 'google';
  placeId?: string;
  facebook?: string;
  site?: string;
  instagram?: string;
  palavrasChave?: string[];
  isFeatured: boolean;
  featuredRank?: number | null;
  featuredLabel?: string;
  destaque?: boolean;
  plano?: 'basico' | 'destaque' | 'premium';
  ativo?: boolean;
  foto?: string;
  zona?: import('./zonesConfig').ZoneId;
}
