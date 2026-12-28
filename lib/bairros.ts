/** Único ponto de leitura dos dados. Quando houver banco, altere só aqui. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { normalizar } from './texto';
import type { ColecaoBairros, ConteudoBairro, ItemBusca, Ponto } from './tipos';

const ler = async <T>(cidade: string, arquivo: string): Promise<T> =>
  JSON.parse(await readFile(path.join(process.cwd(), 'dados', 'cidades', cidade, arquivo), 'utf8'));

export const lerGeometrias = (cidade: string) => ler<ColecaoBairros>(cidade, 'bairros.geojson');
const lerTodoConteudo = (cidade: string) =>
  ler<Record<string, ConteudoBairro>>(cidade, 'conteudo.json');
export const lerPontos = (cidade: string) => ler<Ponto[]>(cidade, 'pontos.json');

export async function listarBairros(cidade: string) {
  const [geo, conteudo] = await Promise.all([lerGeometrias(cidade), lerTodoConteudo(cidade)]);
  return geo.features
    .map((f) => ({ ...f.properties, zona: conteudo[f.properties.slug]?.zona }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
}

export async function lerConteudo(cidade: string, bairro: string): Promise<ConteudoBairro> {
  return (await lerTodoConteudo(cidade))[bairro] ?? {};
}

export async function indiceDeBusca(cidade: string): Promise<ItemBusca[]> {
  const [bairros, pontos] = await Promise.all([listarBairros(cidade), lerPontos(cidade)]);
  const nomes = new Map(bairros.map((b) => [b.slug, b.nome]));
  return [
    ...bairros.map((b) => ({
      titulo: b.nome, detalhe: 'Bairro', href: `/${cidade}/${b.slug}`,
      texto: normalizar(`${b.nome} ${b.zona ?? ''}`),
    })),
    ...pontos.map((p) => ({
      titulo: p.nome,
      detalhe: `${p.categoria} em ${nomes.get(p.bairro)}${p.exemplo ? ' (exemplo)' : ''}`,
      href: `/${cidade}/${p.bairro}#${p.id}`,
      texto: normalizar([p.nome, p.categoria, nomes.get(p.bairro), ...p.tags].join(' ')),
    })),
  ];
}
