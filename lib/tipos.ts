export interface PropsBairro { nome: string; slug: string; }

export interface ColecaoBairros {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    properties: PropsBairro;
    geometry:
      | { type: 'Polygon'; coordinates: [number, number][][] }
      | { type: 'MultiPolygon'; coordinates: [number, number][][][] };
  }[];
}

export interface ConteudoBairro { descricao?: string; curiosidades?: string[]; }
