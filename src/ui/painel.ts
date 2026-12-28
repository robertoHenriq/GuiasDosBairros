import { ATALHOS, CIDADES_COM_CONTORNO } from '../config';
import type { Conteudo, Indice, Navegar, Selecao } from '../tipos';
import { $, criar } from '../util/dom';
import { porNome } from '../util/texto';

export interface DadosPainel {
  indice: Indice;
  selecao: Selecao;
  nomeCidade: string;
  cidades: [string, string][];
  bairros: string[];
  conteudo: Conteudo;
}

function lista(itens: [texto: string, acao: () => void, ativo?: boolean][]) {
  const div = criar('div', '', { className: 'lista' });
  for (const [texto, acao, ativo] of itens) {
    div.append(criar('button', texto, { onclick: acao, className: ativo ? 'sel' : '' }));
  }
  return div;
}

export function atualizarPainel(d: DadosPainel, navegar: Navegar) {
  const { uf, mun, bai } = d.selecao;
  const caminho = $('crumbs');
  caminho.replaceChildren(criar('button', 'Brasil', { onclick: () => navegar() }));
  if (uf) caminho.append(' › ', criar('button', d.indice.uf[uf], { onclick: () => navegar(uf) }));
  if (mun) caminho.append(' › ', criar('button', d.nomeCidade, { onclick: () => navegar(uf, mun) }));

  const info = $('info');
  info.replaceChildren();

  if (!uf) {
    info.append(
      criar('h2', 'Escolha um estado'),
      criar('p', 'Clique no mapa, selecione acima ou digite na busca.'),
      lista(Object.entries(d.indice.uf).sort(porNome).map(([u, n]) => [n, () => navegar(u)])),
    );
    return;
  }
  if (!mun) {
    info.append(
      criar('h2', d.indice.uf[uf]),
      criar('p', `${d.cidades.length} cidades. Clique no mapa ou escolha na lista.`),
      lista(d.cidades.map(([i, n]) => [n, () => navegar(uf, i)])),
    );
    return;
  }

  const lugar = [bai, d.nomeCidade, uf].filter(Boolean).join(', ');
  info.append(
    criar('h2', bai || d.nomeCidade),
    criar('p', bai ? `Bairro de ${d.nomeCidade} (${uf})`
      : d.bairros.length ? `${d.bairros.length} bairros na base.`
      : 'A base usada não traz bairros desta cidade.'),
  );
  const texto = d.conteudo[bai ? `${mun}:${bai}` : mun]?.descricao;
  if (texto) info.append(criar('p', texto, { className: 'descricao' }));

  for (const [rotulo, prefixo] of ATALHOS) {
    info.append(criar('a', `${rotulo} ↗`, {
      href: 'https://www.google.com/maps/search/' + encodeURIComponent(prefixo + lugar),
      target: '_blank',
      rel: 'noopener',
    }));
  }
  if (d.bairros.length) {
    info.append(
      criar('p', CIDADES_COM_CONTORNO.has(mun)
        ? 'Bairros (também clicáveis no mapa):'
        : 'Bairros (o mapa desta cidade ainda não tem os contornos deles):'),
      lista(d.bairros.map((b) => [b, () => navegar(uf, mun, b), b === bai])),
    );
  }
}
