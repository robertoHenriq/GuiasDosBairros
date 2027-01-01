/**
 * npm run importar -- <provedor> <arquivo.json|csv> [--aprovar] [--aplicar]
 * Sem --aplicar, gera um .sql para o SQL Editor. Sem --aprovar, entra como "pendente".
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { lerCsv } from '../services/importacao/csv.ts';
import { comoSql, gravar } from '../services/importacao/gravar.ts';
import { CAMPOS, ehProvedor, preparar } from '../services/importacao/mappers.ts';

const [provedor = '', arquivo] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const tem = (f: string) => process.argv.includes(`--${f}`);
const cidade = 'joao-pessoa';
if (!ehProvedor(provedor) || !arquivo) {
  console.error(`Uso: npm run importar -- <${Object.keys(CAMPOS).join('|')}> <arquivo.json|csv> [--aprovar] [--aplicar]`);
  process.exit(1);
}

const texto = readFileSync(arquivo, 'utf8');
const geo = JSON.parse(readFileSync(new URL(`../dados/cidades/${cidade}/bairros.geojson`, import.meta.url), 'utf8'));
const { empresas, ignoradas } = preparar(provedor, /\.csv$/i.test(arquivo) ? lerCsv(texto) : JSON.parse(texto), geo);
console.log(`${empresas.length} empresas prontas. Ignoradas:`, ignoradas);
if (!empresas.length) process.exit(1);

if (tem('aplicar')) console.log(await gravar(cidade, empresas, tem('aprovar')));
else {
  const saida = `${arquivo.replace(/\.(json|csv)$/i, '')}.importar.sql`;
  writeFileSync(saida, comoSql(cidade, empresas, tem('aprovar')));
  console.log(`Cole o conteúdo de ${saida} no SQL Editor do Supabase.`);
}
