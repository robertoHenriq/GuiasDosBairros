/** Único ponto de leitura dos dados. Quando houver banco, altere só aqui. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { SUPABASE_ATIVO } from './supabase/config';
import { clientePublico } from './supabase/publico';
import { normalizar } from './texto';
import type { ColecaoBairros, ConteudoBairro, ItemBusca, Ponto } from './tipos';

const ler = async <T>(cidade: string, arquivo: string): Promise<T> =>
  JSON.parse(await readFile(path.join(process.cwd(), 'dados', 'cidades', cidade, arquivo), 'utf8'));

export const lerGeometrias = (cidade: string) => ler<ColecaoBairros>(cidade, 'bairros.geojson');

/** Arquivo conteudo.json, com o que foi salvo no painel por cima. */
const lerTodoConteudo = cache(async (cidade: string) => {
  const tudo = await ler<Record<string, ConteudoBairro>>(cidade, 'conteudo.json');
  if (!SUPABASE_ATIVO) return tudo;

  let consulta: any = await clientePublico()
    .from('conteudo_bairro')
    .select('slug, descricao, historia, curiosidades, zona, oficial, bandeira, fotos')
    .eq('cidade', cidade);
  if (consulta.error && ['42703', 'PGRST204'].includes(consulta.error.code ?? '')) {
    consulta = await clientePublico()
      .from('conteudo_bairro')
      .select('slug, descricao, historia, curiosidades, zona, oficial')
      .eq('cidade', cidade);
  }
  const { data, error } = consulta;
  if (error) console.warn('Supabase indisponível, usando só os arquivos:', error.message);

  for (const r of data ?? []) {
    tudo[r.slug] = {
      ...tudo[r.slug],
      descricao: r.descricao || undefined,
      historia: r.historia || undefined,
      curiosidades: r.curiosidades?.length ? r.curiosidades : undefined,
      zona: r.zona || undefined,
      oficial: r.oficial,
      bandeira: r.bandeira || undefined,
      fotos: Array.isArray(r.fotos) ? r.fotos : undefined,
    };
  }
  return tudo;
});
/**
 * Com o Supabase ligado, os pontos vêm do painel e os exemplos fictícios somem.
 * Sem ele (ou se a consulta falhar), vale o arquivo pontos.json.
 */
export const lerPontos = cache(async (cidade: string): Promise<Ponto[]> => {
  const arquivo = await ler<Ponto[]>(cidade, 'pontos.json');
  if (!SUPABASE_ATIVO) return arquivo;

  const { data, error } = await clientePublico()
    .from('pontos')
    .select('*') // inclui "fonte" quando a 005 já foi aplicada
    .eq('cidade', cidade)
    .order('nome');
  if (error) {
    console.warn('Não li os pontos do Supabase:', error.message);
    return arquivo;
  }
  // um ponto importado para o banco (seed-pontos.sql) não pode aparecer duas vezes
  const noBanco = new Set(data.map((p) => p.fonte).filter(Boolean));
  return [
    ...arquivo.filter((p) => !p.exemplo && !(p.fonte && noBanco.has(p.fonte))),
    ...data.map((p): Ponto => ({
      id: `ponto-${p.id}`, bairro: p.bairro, nome: p.nome, categoria: p.categoria, tags: p.tags,
      lat: p.lat, lon: p.lon, horario: p.horario ?? undefined, descricao: p.descricao,
      isFeatured: Boolean(p.em_destaque),
      featuredRank: p.ordem_destaque == null ? null : Number(p.ordem_destaque),
      featuredLabel: p.rotulo_destaque ?? undefined,
      oficial: p.oficial, fonte: p.fonte ?? undefined, licenca: p.licenca ?? undefined,
    })),
  ];
});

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
