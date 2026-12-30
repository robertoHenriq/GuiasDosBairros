/** Marcadores do mapa: desenha um ícone por categoria e monta o balão de cada endereço. */
import type { Map as MapaGL } from 'maplibre-gl';
import { buscarGrupo, GRUPOS } from '@/lib/grupos';

export interface Marca {
  id: string; bairro: string; nome: string; categoria: string; grupo: string;
  lat: number; lon: number; tipo: 'lugar' | 'empresa';
}

/** Lugares: círculo escuro. Empresas: quadrado na cor de destaque. O desenho diz a categoria. */
export function registrarIcones(mapa: MapaGL, elemento: HTMLElement) {
  const css = getComputedStyle(elemento);
  const cor = (nome: string, reserva: string) => css.getPropertyValue(nome).trim() || reserva;
  const escuro = cor('--texto', '#181612'), claro = cor('--fundo', '#f8f7f4');
  const destaque = cor('--principal', '#1b5fbf'), sobreDestaque = cor('--sobre-principal', '#f8fbff');

  for (const tipo of ['lugar', 'empresa'] as const) {
    for (const grupo of GRUPOS) {
      const tela = document.createElement('canvas');
      tela.width = tela.height = 56; // 28 px na tela, nítido em telas densas
      const c = tela.getContext('2d')!;
      c.beginPath();
      if (tipo === 'lugar') c.arc(28, 28, 25, 0, 2 * Math.PI);
      else c.rect(5, 5, 46, 46);
      c.fillStyle = tipo === 'lugar' ? escuro : destaque;
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = claro;
      c.stroke();
      c.translate(12.5, 12.5);
      c.scale(1.3, 1.3);
      c.lineWidth = 1.9;
      c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = tipo === 'lugar' ? claro : sobreDestaque;
      c.stroke(new Path2D(grupo.icone));
      mapa.addImage(`${tipo}-${grupo.id}`, c.getImageData(0, 0, 56, 56), { pixelRatio: 2 });
    }
  }
}

type Colecao = { type: 'FeatureCollection'; features: {
  type: 'Feature'; properties: Marca & { icone: string }; geometry: { type: 'Point'; coordinates: [number, number] };
}[] };

export const colecaoDeMarcas = (marcas: Marca[]): Colecao => ({
  type: 'FeatureCollection',
  features: marcas.map((m) => ({
    type: 'Feature',
    properties: { ...m, icone: `${m.tipo}-${m.grupo}` },
    geometry: { type: 'Point', coordinates: [m.lon, m.lat] },
  })),
});
export const SEM_MARCAS = colecaoDeMarcas([]);

/** textContent em tudo: nomes vêm de fontes externas. */
export function conteudoDoBalao(m: Marca, abrirNoBairro: () => void) {
  const caixa = document.createElement('div');
  caixa.className = 'balao';
  const nome = caixa.appendChild(document.createElement('strong'));
  nome.textContent = m.nome;
  const tipo = caixa.appendChild(document.createElement('span'));
  tipo.textContent = m.categoria || buscarGrupo(m.grupo).nome;
  const rota = caixa.appendChild(document.createElement('a'));
  rota.href = `https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lon}`;
  rota.target = '_blank';
  rota.rel = 'noopener noreferrer';
  rota.textContent = 'Como chegar';
  if (m.tipo === 'lugar') {
    const detalhe = caixa.appendChild(document.createElement('button'));
    detalhe.type = 'button';
    detalhe.textContent = 'Ler sobre o lugar';
    detalhe.onclick = abrirNoBairro;
  }
  return caixa;
}
