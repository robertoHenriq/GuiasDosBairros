/** Único ponto de leitura dos dados. Quando houver banco, altere só aqui. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ColecaoBairros, ConteudoBairro } from './tipos';

const ler = async <T>(cidade: string, arquivo: string): Promise<T> =>
  JSON.parse(await readFile(path.join(process.cwd(), 'dados', 'cidades', cidade, arquivo), 'utf8'));

export const lerGeometrias = (cidade: string) => ler<ColecaoBairros>(cidade, 'bairros.geojson');

export async function listarBairros(cidade: string) {
  const geo = await lerGeometrias(cidade);
  return geo.features.map((f) => f.properties).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
}

export async function lerConteudo(cidade: string, bairro: string): Promise<ConteudoBairro> {
  const tudo = await ler<Record<string, ConteudoBairro>>(cidade, 'conteudo.json');
  return tudo[bairro] ?? {};
}
