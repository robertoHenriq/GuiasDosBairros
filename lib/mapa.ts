import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ColecaoMapa, GeometriaArea } from './tipos';

interface GeoFonte {
  features: {
    properties: Record<string, string>;
    geometry: GeometriaArea | null;
  }[];
}

interface IndiceFonte {
  uf: Record<string, string>;
}

const diretorio = path.join(process.cwd(), 'legado', 'vite-brasil', 'public', 'data');
const lerJson = async <T>(arquivo: string): Promise<T> =>
  JSON.parse(await readFile(path.join(diretorio, arquivo), 'utf8'));

export async function lerEstadosMapa(): Promise<ColecaoMapa> {
  const [geo, indice] = await Promise.all([
    lerJson<GeoFonte>('br.json'),
    lerJson<IndiceFonte>('index.json'),
  ]);

  return {
    type: 'FeatureCollection',
    features: geo.features.flatMap(({ properties, geometry }) => {
      const uf = properties.uf;
      const nome = indice.uf[uf];
      return geometry && nome
        ? [{ type: 'Feature' as const, properties: { id: uf, nome }, geometry }]
        : [];
    }),
  };
}

export async function lerMunicipiosMapa(uf: string): Promise<ColecaoMapa | null> {
  const indice = await lerJson<IndiceFonte & { mun: [string, string, string][] }>('index.json');
  if (!indice.uf[uf]) return null;

  const geo = await lerJson<GeoFonte>(`mun/${uf}.json`);
  return {
    type: 'FeatureCollection',
    features: geo.features.flatMap(({ properties, geometry }) => {
      const id = properties.i;
      const nome = properties.n;
      return geometry && id && nome
        ? [{ type: 'Feature' as const, properties: { id, nome, uf }, geometry }]
        : [];
    }),
  };
}
