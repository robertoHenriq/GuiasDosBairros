/** Único lugar que busca dados. Para usar uma API no futuro, altere aqui. */
import type { BairrosDaUf, Conteudo, Geo, Indice } from '../tipos';

const cache = new Map<string, Promise<unknown>>();

function json<T>(caminho: string): Promise<T> {
  let p = cache.get(caminho);
  if (!p) {
    p = fetch(caminho).then((r) => {
      if (!r.ok) throw new Error(`${r.status} ao carregar ${caminho}`);
      return r.json();
    }).catch((e) => { cache.delete(caminho); throw e; });
    cache.set(caminho, p);
  }
  return p as Promise<T>;
}

export const carregarIndice = () => json<Indice>('data/index.json');
export const carregarBairros = (uf: string) => json<BairrosDaUf>(`data/bai/${uf}.json`);
export const carregarGeo = (chave: string) => json<Geo>(`data/${chave}.json`);
export const carregarConteudo = () => json<Conteudo>('conteudo/bairros.json');
