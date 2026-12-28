import './estilos/base.css';
import './estilos/cabecalho.css';
import './estilos/mapa.css';
import './estilos/painel.css';
import { CIDADES_COM_CONTORNO } from './config';
import { carregarBairros, carregarConteudo, carregarGeo, carregarIndice } from './dados/carregar';
import { Mapa } from './mapa/Mapa';
import type { Indice, Selecao } from './tipos';
import { ligarBusca } from './ui/busca';
import { atualizarPainel } from './ui/painel';
import { atualizarSeletores, ligarSeletores } from './ui/seletores';
import { $ } from './util/dom';
import { normalizar, porNome } from './util/texto';

const dica = $('tip');
const mapa = new Mapa($<SVGSVGElement>('map'), dica);
let indice: Indice;
let selecao: Selecao = { uf: '', mun: '', bai: '' };
let pedido = 0;
let desenhado = '';

async function ir(uf = '', mun = '', bai = '') {
  const meu = ++pedido;
  selecao = { uf, mun, bai };
  history.replaceState(null, '', '#' + (mun || uf || 'brasil'));

  const bairros = uf ? (await carregarBairros(uf))[mun] ?? [] : [];
  const contorno = CIDADES_COM_CONTORNO.has(mun);
  const chave = contorno ? `geo/${mun}` : uf ? `mun/${uf}` : 'br';
  const [geo, conteudo] = await Promise.all([
    carregarGeo(chave),
    carregarConteudo().catch((e) => { console.error(e); return {}; }),
  ]);
  if (meu !== pedido) return; // o usuário já escolheu outra coisa

  const nomeCidade = indice.mun.find(([c]) => c === mun)?.[1] ?? '';

  if (chave !== desenhado) {
    desenhado = chave;
    if (contorno) {
      mapa.desenhar(geo, (p) => normalizar(p.n), (p) => p.n, (id) => {
        navegar(uf, mun, bairros.find((b) => normalizar(b) === id) ?? mapa.nomeDe(id));
      });
    } else if (uf) {
      mapa.desenhar(geo, (p) => p.i, (p) => p.n, (id) => navegar(uf, id));
    } else {
      mapa.desenhar(geo, (p) => p.uf, (p) => indice.uf[p.uf], (id) => navegar(id));
    }
  }
  mapa.destacar(contorno ? normalizar(bai) : mun);
  dica.textContent = bai || nomeCidade || indice.uf[uf] || 'Brasil';

  const cidades = indice.mun
    .filter(([, , u]) => u === uf)
    .map(([c, n]): [string, string] => [c, n])
    .sort(porNome);

  atualizarSeletores(indice, selecao, cidades, bairros);
  atualizarPainel({ indice, selecao, nomeCidade, cidades, bairros, conteudo }, navegar);
}

function falhar(e: unknown) {
  console.error(e);
  dica.textContent = 'Não consegui carregar os dados. Recarregue a página.';
}

const navegar = (uf?: string, mun?: string, bai?: string) => { ir(uf, mun, bai).catch(falhar); };

function lerEndereco() {
  const h = location.hash.slice(1);
  const cidade = indice.mun.find(([c]) => c === h);
  if (cidade) navegar(cidade[2], cidade[0]);
  else navegar(indice.uf[h] ? h : '');
}

carregarIndice().then((dados) => {
  indice = dados;
  ligarBusca(indice, navegar);
  ligarSeletores(navegar, () => selecao);
  $('zin').onclick = () => mapa.zoom(1 / 1.5);
  $('zout').onclick = () => mapa.zoom(1.5);
  $('zfit').onclick = () => mapa.enquadrar();
  addEventListener('hashchange', lerEndereco);
  lerEndereco();
}).catch(falhar);
