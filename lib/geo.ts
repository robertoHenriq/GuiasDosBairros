/** O ponto [lon, lat] está dentro do bairro? (RN11) */
import type { ColecaoBairros } from './tipos';

type Anel = [number, number][];
const noAnel = (x: number, y: number, anel: Anel) => anel.reduce((dentro, [x1, y1], i) => {
  const [x2, y2] = anel.at(i - 1)!;
  return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !dentro : dentro;
}, false);

export function contem(g: ColecaoBairros['features'][number]['geometry'], lon: number, lat: number) {
  const poligonos = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  return poligonos.some(([fora, ...furos]) => noAnel(lon, lat, fora) && !furos.some((f) => noAnel(lon, lat, f)));
}
