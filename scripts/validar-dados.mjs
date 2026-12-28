/** Confere se textos e pontos apontam para bairros reais e se cada ponto está dentro do seu (RN11). */
import { readdirSync, readFileSync, existsSync } from 'node:fs';

const dentroDoAnel = ([x, y], anel) => anel.reduce((dentro, [x1, y1], i) => {
  const [x2, y2] = anel.at(i - 1);
  return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !dentro : dentro;
}, false);
const contem = (g, p) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
  .some(([fora, ...furos]) => dentroDoAnel(p, fora) && !furos.some((f) => dentroDoAnel(p, f)));

const erros = [];
for (const cidade of readdirSync('dados/cidades')) {
  const ler = (a) => JSON.parse(readFileSync(`dados/cidades/${cidade}/${a}`, 'utf8'));
  const bairros = new Map(ler('bairros.geojson').features.map((f) => [f.properties.slug, f.geometry]));
  const ids = new Set();
  for (const [slug, c] of Object.entries(ler('conteudo.json'))) {
    if (!bairros.has(slug)) erros.push(`conteudo.json: bairro desconhecido "${slug}"`);
    for (const arquivo of [c.bandeira, ...(c.fotos ?? []).map((f) => f.arquivo)].filter(Boolean)) {
      if (!existsSync(`public/fotos/${cidade}/${arquivo}`)) erros.push(`foto ausente: ${arquivo}`);
    }
  }
  for (const p of ler('pontos.json')) {
    if (ids.has(p.id)) erros.push(`ponto repetido: ${p.id}`);
    ids.add(p.id);
    const g = bairros.get(p.bairro);
    if (!g) erros.push(`${p.id}: bairro desconhecido "${p.bairro}"`);
    else if (!contem(g, [p.lon, p.lat])) erros.push(`${p.id}: fora do bairro ${p.bairro}`);
  }
}
if (erros.length) { console.error(erros.join('\n')); process.exit(1); }
console.log('Dados conferidos.');
