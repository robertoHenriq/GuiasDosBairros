import type { Indice, Navegar, Selecao } from '../tipos';
import { $, criar } from '../util/dom';
import { porNome } from '../util/texto';

function preencher(id: string, rotulo: string, itens: [string, string][], valor: string) {
  const sel = $<HTMLSelectElement>(id);
  sel.replaceChildren(
    criar('option', rotulo, { value: '' }),
    ...itens.map(([v, t]) => criar('option', t, { value: v })),
  );
  sel.value = valor;
  sel.disabled = !itens.length;
}

export function ligarSeletores(navegar: Navegar, atual: () => Selecao) {
  const valor = (e: Event) => (e.target as HTMLSelectElement).value;
  $('sUf').onchange = (e) => navegar(valor(e));
  $('sMun').onchange = (e) => navegar(atual().uf, valor(e));
  $('sBai').onchange = (e) => navegar(atual().uf, atual().mun, valor(e));
}

export function atualizarSeletores(
  indice: Indice, { uf, mun, bai }: Selecao, cidades: [string, string][], bairros: string[],
) {
  preencher('sUf', 'Estado', Object.entries(indice.uf).sort(porNome), uf);
  preencher('sMun', 'Cidade', cidades, mun);
  const opcoes = bai && !bairros.includes(bai) ? [...bairros, bai] : bairros;
  preencher('sBai', mun && !opcoes.length ? 'Sem bairros na base' : 'Bairro',
    opcoes.map((b) => [b, b]), bai);
}
