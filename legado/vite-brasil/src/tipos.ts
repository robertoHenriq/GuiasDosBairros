export interface Indice {
  uf: Record<string, string>;                              // sigla -> nome do estado
  mun: [codigo: string, nome: string, uf: string][];
}
export type BairrosDaUf = Record<string, string[]>;        // código da cidade -> bairros
export type Conteudo = Record<string, { descricao: string }>;

export interface Selecao { uf: string; mun: string; bai: string; }

type Anel = [number, number][];
export interface Geo {
  features: {
    properties: Record<string, string>;
    geometry:
      | { type: 'Polygon'; coordinates: Anel[] }
      | { type: 'MultiPolygon'; coordinates: Anel[][] }
      | null;
  }[];
}
export type Navegar = (uf?: string, mun?: string, bai?: string) => void;
