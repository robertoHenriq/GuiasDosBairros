/** Desenho leve (SVG) do bairro com o ponto da empresa: sem biblioteca e sem baixar mapa. */
import type { GeometriaArea } from './tipos';

export interface MiniMapa { contorno: string; x: number; y: number; }
export const LARGURA = 200;
export const ALTURA = 88;
const MARGEM = 8;

const aneis = (g: GeometriaArea) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map((p) => p[0]);

function caixa(g: GeometriaArea) {
  const todos = aneis(g).flat();
  const xs = todos.map((c) => c[0]), ys = todos.map((c) => c[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const;
}

/** Centro da caixa que envolve o bairro (usado só nos exemplos). */
export function centro(g: GeometriaArea): [number, number] {
  const [x0, y0, x1, y1] = caixa(g);
  return [(x0 + x1) / 2, (y0 + y1) / 2];
}

export function miniMapa(g: GeometriaArea, lon: number, lat: number): MiniMapa {
  const [x0, y0, x1, y1] = caixa(g);
  const fx = Math.cos((lat * Math.PI) / 180); // longitude "encolhe" longe do equador
  const escala = Math.min((LARGURA - 2 * MARGEM) / ((x1 - x0) * fx), (ALTURA - 2 * MARGEM) / (y1 - y0));
  const sobraX = (LARGURA - (x1 - x0) * fx * escala) / 2, sobraY = (ALTURA - (y1 - y0) * escala) / 2;
  const ponto = (px: number, py: number) =>
    [+(sobraX + (px - x0) * fx * escala).toFixed(1), +(sobraY + (y1 - py) * escala).toFixed(1)] as const;
  const [x, y] = ponto(lon, lat);
  return { x, y, contorno: aneis(g).map((a) => `M${a.map(([px, py]) => ponto(px, py).join(' ')).join('L')}Z`).join('') };
}
