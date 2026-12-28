import { carregarBairros } from '../dados/carregar';
import type { Indice, Navegar } from '../tipos';
import { $, criar } from '../util/dom';
import { normalizar } from '../util/texto';

interface Lugar {
  nome: string; detalhe: string; chave: string; texto: string;
  destino: [string, string?, string?];
  tipo: number;    // 0 estado, 1 cidade, 2 bairro
  tamanho: number; // nº de bairros da cidade, para desempate
}

const lugar = (nome: string, detalhe: string, destino: Lugar['destino'], tipo: number, tamanho = 0): Lugar => ({
  nome, detalhe, destino, tipo, tamanho,
  chave: normalizar(nome), texto: normalizar(`${nome} ${detalhe}`),
});

export function ligarBusca(indice: Indice, navegar: Navegar) {
  const campo = $<HTMLInputElement>('q');
  const caixa = $('res');
  const nomes = new Map(indice.mun.map(([codigo, nome]) => [codigo, nome]));
  const lugares = [
    ...Object.entries(indice.uf).map(([uf, n]) => lugar(n, 'estado', [uf], 0)),
    ...indice.mun.map(([codigo, n, uf]) => lugar(n, `cidade em ${uf}`, [uf, codigo], 1)),
  ];
  let bairrosProntos: Promise<unknown> | null = null;

  const carregarTodos = () => (bairrosProntos ??= Promise.all(
    Object.keys(indice.uf).map((uf) => carregarBairros(uf).then((cidades) => {
      for (const [mun, bairros] of Object.entries(cidades)) {
        for (const b of bairros) {
          lugares.push(lugar(b, `${nomes.get(mun)} (${uf})`, [uf, mun, b], 2, bairros.length));
        }
      }
    }).catch(console.error)),
  ));

  async function buscar() {
    const q = normalizar(campo.value);
    if (q.length < 2) { caixa.replaceChildren(); return; }
    const palavras = q.split(/[\s,]+/).filter(Boolean);
    const mostrar = () => {
      if (normalizar(campo.value) !== q) return;
      const nota = (l: Lugar) => (l.chave === q ? 0 : l.chave.startsWith(palavras[0]) ? 10 : 20) + l.tipo;
      const achados = lugares
        .filter((l) => palavras.every((p) => l.texto.includes(p)))
        .sort((a, b) => nota(a) - nota(b) || b.tamanho - a.tamanho || a.chave.length - b.chave.length)
        .slice(0, 30);
      caixa.replaceChildren(...achados.map((l) => criar('button', `${l.nome} — ${l.detalhe}`, {
        onclick: () => { caixa.replaceChildren(); campo.value = l.nome; navegar(...l.destino); },
      })));
      if (!achados.length) caixa.append(criar('button', 'Nada encontrado', { disabled: true }));
    };
    mostrar();
    await carregarTodos();
    mostrar();
  }

  campo.oninput = buscar;
  campo.onfocus = buscar;
  campo.onkeydown = (e) => {
    if (e.key === 'Enter') caixa.querySelector('button')?.click();
    if (e.key === 'Escape') caixa.replaceChildren();
  };
  document.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('.busca')) caixa.replaceChildren();
  });
}
