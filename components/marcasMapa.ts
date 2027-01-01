/** Marcadores do mapa: desenha um ícone por categoria e monta o balão de cada endereço. */
import type { Map as MapaGL } from 'maplibre-gl';
import { buscarGrupo, GRUPOS } from '@/lib/grupos';

export interface Marca {
  id: string; mapId: string; bairro: string; nome: string; categoria: string; grupo: string;
  lat: number; lon: number; tipo: 'lugar' | 'empresa' | 'evento'; inicio?: string; selecionado?: boolean;
  destaque?: boolean;
}

/** Lugares: círculo escuro. Empresas: quadrado amarelo. O desenho diz a categoria. */
export function registrarIcones(mapa: MapaGL, elemento: HTMLElement) {
  const css = getComputedStyle(elemento);
  const cor = (nome: string, reserva: string) => css.getPropertyValue(nome).trim() || reserva;
  const escuro = cor('--texto', '#14243f'), claro = cor('--fundo', '#faf6ec');
  const corPrincipal = cor('--principal', '#1b5fbf'), sobreDestaque = cor('--sobre-principal', '#f8fbff');

  for (const tipo of ['lugar', 'empresa'] as const) {
    for (const grupo of GRUPOS) {
      const tela = document.createElement('canvas');
      tela.width = tela.height = 56; // 28 px na tela, nítido em telas densas
      const c = tela.getContext('2d')!;
      c.beginPath();
      if (tipo === 'lugar') c.arc(28, 28, 25, 0, 2 * Math.PI);
      else c.rect(5, 5, 46, 46);
      c.fillStyle = tipo === 'lugar' ? escuro : corPrincipal;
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

  const comercioDestaque = document.createElement('canvas');
  comercioDestaque.width = comercioDestaque.height = 56;
  const desenhoDestaque = comercioDestaque.getContext('2d')!;
  desenhoDestaque.beginPath();
  desenhoDestaque.arc(28, 28, 25, 0, 2 * Math.PI);
  desenhoDestaque.fillStyle = '#f2a33a';
  desenhoDestaque.fill();
  desenhoDestaque.lineWidth = 5;
  desenhoDestaque.strokeStyle = '#fffdf7';
  desenhoDestaque.stroke();
  desenhoDestaque.beginPath();
  desenhoDestaque.moveTo(28, 14);
  for (let ponta = 0; ponta < 10; ponta++) {
    const raio = ponta % 2 === 0 ? 11 : 5;
    const angulo = -Math.PI / 2 + ponta * Math.PI / 5;
    if (ponta === 0) desenhoDestaque.moveTo(28 + Math.cos(angulo) * raio, 28 + Math.sin(angulo) * raio);
    else desenhoDestaque.lineTo(28 + Math.cos(angulo) * raio, 28 + Math.sin(angulo) * raio);
  }
  desenhoDestaque.closePath();
  desenhoDestaque.fillStyle = '#14243f';
  desenhoDestaque.fill();
  mapa.addImage('empresa-destaque', desenhoDestaque.getImageData(0, 0, 56, 56), { pixelRatio: 2 });

  const evento = document.createElement('canvas');
  evento.width = evento.height = 56;
  const desenho = evento.getContext('2d')!;
  desenho.beginPath();
  desenho.arc(28, 28, 25, 0, 2 * Math.PI);
  desenho.fillStyle = '#c45b32';
  desenho.fill();
  desenho.lineWidth = 4;
  desenho.strokeStyle = claro;
  desenho.stroke();
  desenho.beginPath();
  for (let ponta = 0; ponta < 10; ponta++) {
    const raio = ponta % 2 === 0 ? 18 : 8;
    const angulo = -Math.PI / 2 + ponta * Math.PI / 5;
    const x = 28 + Math.cos(angulo) * raio;
    const y = 28 + Math.sin(angulo) * raio;
    if (ponta === 0) desenho.moveTo(x, y);
    else desenho.lineTo(x, y);
  }
  desenho.closePath();
  desenho.fillStyle = '#fff';
  desenho.fill();
  mapa.addImage('evento', desenho.getImageData(0, 0, 56, 56), { pixelRatio: 2 });
}

type Colecao = { type: 'FeatureCollection'; features: {
  type: 'Feature'; properties: Marca & { icone: string }; geometry: { type: 'Point'; coordinates: [number, number] };
}[] };

export const colecaoDeMarcas = (marcas: Marca[]): Colecao => ({
  type: 'FeatureCollection',
  features: marcas.map((m) => ({
    type: 'Feature',
    properties: { ...m, icone: m.tipo === 'evento' ? 'evento' : m.tipo === 'empresa' && m.destaque ? 'empresa-destaque' : `${m.tipo}-${m.grupo}` },
    geometry: { type: 'Point', coordinates: [m.lon, m.lat] },
  })),
});
export const SEM_MARCAS = colecaoDeMarcas([]);

/** textContent em tudo: nomes vêm de fontes externas. */
export function conteudoDoBalao(m: Marca, abrirNoBairro: () => void, abrirAgenda: () => void) {
  const caixa = document.createElement('div');
  caixa.className = 'balao';
  const nome = caixa.appendChild(document.createElement('strong'));
  nome.textContent = m.nome;
  const tipo = caixa.appendChild(document.createElement('span'));
  tipo.textContent = m.categoria || buscarGrupo(m.grupo).nome;
  if (m.tipo === 'evento' && m.inicio) {
    const data = caixa.appendChild(document.createElement('span'));
    data.className = 'balao-evento-selo';
    data.textContent = `Evento · ${new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Fortaleza',
    }).format(new Date(m.inicio))}`;
  }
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
  } else if (m.tipo === 'evento') {
    const detalhe = caixa.appendChild(document.createElement('button'));
    detalhe.type = 'button';
    detalhe.textContent = 'Ver agenda de eventos';
    detalhe.onclick = abrirAgenda;
  }
  return caixa;
}
