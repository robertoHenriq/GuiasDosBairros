/**
 * Gera public/data a partir das fontes públicas (ver FONTES.md).
 * Uso: npm run dados   (precisa de git e internet)
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';

const FONTES = '.fontes';
const SAIDA = 'public/data';
const repositorios = [
  'tbrugz/geodata-br', 'chandez/Estados-Cidades-IBGE',
  'DATAUNIRIO/Mapas_e_Shapesfiles', 'paulovitorweb/geodata-jp',
];

mkdirSync(FONTES, { recursive: true });
for (const r of repositorios) {
  const pasta = `${FONTES}/${r.split('/')[1]}`;
  if (!existsSync(pasta)) {
    execFileSync('git', ['clone', '--depth', '1', `https://github.com/${r}.git`, pasta], { stdio: 'inherit' });
  }
}
for (const p of ['mun', 'bai', 'geo']) mkdirSync(`${SAIDA}/${p}`, { recursive: true });

function lerJson(caminho: string): any {
  const bytes = readFileSync(caminho);
  let texto: string;
  try { texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { texto = bytes.toString('latin1'); }
  return JSON.parse(texto.replace(/^\uFEFF/, ''));
}

// CSV com campos que podem vir entre aspas (há nomes de bairro com vírgula)
function separar(linha: string): string[] {
  const campos = linha.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g) ?? [];
  return campos.map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'));
}

function lerCsv(nome: string): Record<string, string>[] {
  const [cab, ...linhas] = readFileSync(`${FONTES}/Estados-Cidades-IBGE/csv/${nome}.csv`, 'utf8')
    .replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
  const colunas = separar(cab);
  return linhas.map((l) => {
    const v = separar(l);
    return Object.fromEntries(colunas.map((c, i) => [c, v[i]]));
  });
}

function simplificar(geo: unknown, saida: string, taxa: string, precisao: string, extra: string[] = []) {
  const temp = `${FONTES}/temp.json`;
  writeFileSync(temp, JSON.stringify(geo));
  execFileSync(process.execPath, ['node_modules/mapshaper/bin/mapshaper', temp,
    '-simplify', taxa, 'keep-shapes', ...extra,
    '-o', saida, 'format=geojson', `precision=${precisao}`, 'force']);
  rmSync(temp);
}

const estados = lerCsv('estados');
const nomes = new Map(lerCsv('municipios').map((m) => [m.Codigo, m.Nome]));
const siglas = new Map(estados.map((e) => [e.CodigoUf, e.Uf]));

const todos: any[] = [];
for (const e of estados) {
  const geo = lerJson(`${FONTES}/geodata-br/geojson/geojs-${e.CodigoUf}-mun.json`);
  for (const f of geo.features) {
    const id = String(f.properties.id);
    f.properties = { i: id, n: nomes.get(id) ?? f.properties.name, uf: e.Uf };
  }
  todos.push(...geo.features);
  simplificar(geo, `${SAIDA}/mun/${e.Uf}.json`, '12%', '0.001');
}
simplificar({ type: 'FeatureCollection', features: todos }, `${SAIDA}/br.json`, '4%', '0.01', ['-dissolve', 'uf']);

writeFileSync(`${SAIDA}/index.json`, JSON.stringify({
  uf: Object.fromEntries(estados.map((e) => [e.Uf, e.Nome])),
  mun: [...nomes].map(([c, n]) => [c, n, siglas.get(c.slice(0, 2))]),
}));

const porUf: Record<string, Record<string, Set<string>>> = {};
for (const e of estados) porUf[e.Uf] = {};
for (const b of lerCsv('bairros')) {
  const cidade = b.Codigo.slice(0, 7);
  const sufixo = ` - ${nomes.get(cidade)}`;
  const nome = (b.Nome.endsWith(sufixo) ? b.Nome.slice(0, -sufixo.length) : b.Nome).trim();
  (porUf[siglas.get(cidade.slice(0, 2))!][cidade] ??= new Set()).add(nome);
}
for (const [uf, cidades] of Object.entries(porUf)) {
  writeFileSync(`${SAIDA}/bai/${uf}.json`, JSON.stringify(Object.fromEntries(
    Object.entries(cidades).map(([c, s]) => [c, [...s].sort()]),
  )));
}

const titulo = (s: string) => s.toLowerCase()
  .replace(/(^|[\s'-])(\p{L})/gu, (_, a, l) => a + l.toUpperCase())
  .replace(/ (D[aeo]s?|E) /g, (m) => m.toLowerCase());

for (const [arquivo, codigo] of [
  ['Mapas_e_Shapesfiles/rio/Limite_de_Bairros.geojson', '3304557'],
  ['geodata-jp/data/bairros.geojson', '2507507'],
]) {
  const geo = lerJson(`${FONTES}/${arquivo}`);
  for (const f of geo.features) {
    let n: string = f.properties.nome.split(/\s+/).filter(Boolean).join(' ');
    if (n === n.toUpperCase()) n = titulo(n);
    f.properties = { n };
  }
  simplificar(geo, `${SAIDA}/geo/${codigo}.json`, '20%', '0.0001');
}
console.log('Dados gerados em', SAIDA);
