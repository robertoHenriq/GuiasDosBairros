import { readFileSync, writeFileSync } from 'node:fs';

const pontos = JSON.parse(
  readFileSync('dados/cidades/joao-pessoa/pontos.json', 'utf8'),
).filter((ponto) => ponto.fonte);

const sqlTexto = (valor) => `'${String(valor ?? '').replaceAll("'", "''")}'`;
const sqlArray = (valores) =>
  `ARRAY[${valores.map((valor) => sqlTexto(valor)).join(',')}]`;

const linhas = pontos.map((ponto) =>
  `  ('joao-pessoa', ${sqlTexto(ponto.bairro)}, ${sqlTexto(ponto.nome)}, `
  + `${sqlTexto(ponto.categoria)}, ${sqlArray(ponto.tags)}, ${ponto.lat}, ${ponto.lon}, `
  + `${sqlTexto(ponto.descricao)}, false, ${sqlTexto(ponto.fonte)}, 'ODbL 1.0')`);

writeFileSync(
  'supabase/seed-pontos.sql',
  `-- Pontos importados do OpenStreetMap. Revise os dados antes de alterar o selo oficial.\n`
  + `insert into public.pontos (cidade, bairro, nome, categoria, tags, lat, lon, descricao, oficial, fonte, licenca)\n`
  + `values\n${linhas.join(',\n')}\n`
  + `on conflict (fonte) where fonte is not null do nothing;\n`,
);

console.log(`Seed SQL gerado com ${pontos.length} pontos.`);
