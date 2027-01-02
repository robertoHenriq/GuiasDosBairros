/**
 * Confere se textos e pontos apontam para bairros reais e se cada ponto está dentro do seu (RN11).
 * Uso: node scripts/validar-dados.mjs [--tolerancia]
 * --tolerancia: pontos/fotos ausentes geram aviso, não erro fatal.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';

const modoTolerancia = process.argv.includes('--tolerancia');
// Tolerancia em graus para contornos aproximados (0.002 grau ≈ 220m em João Pessoa).
const toleranciaGraus = Math.max(0, Number(process.env.PONTO_TOLERANCIA_GRAUS ?? '0.002'));
const avisos = [];
const erros = [];

const dentroDoAnel = ([x, y], anel) => anel.reduce((dentro, [x1, y1], i) => {
  const [x2, y2] = anel.at(i - 1);
  return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !dentro : dentro;
}, false);

const contem = (g, p) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
  .some(([fora, ...furos]) => dentroDoAnel(p, fora) && !furos.some((f) => dentroDoAnel(p, f)));

for (const cidade of readdirSync('dados/cidades')) {
  const ler = (a) => JSON.parse(readFileSync(`dados/cidades/${cidade}/${a}`, 'utf8'));
  const bairros = new Map(ler('bairros.geojson').features.map((f) => [f.properties.slug, f.geometry]));
  const ids = new Set();

  // Validar conteudo.json
  for (const [slug, c] of Object.entries(ler('conteudo.json'))) {
    if (!bairros.has(slug)) erros.push(`conteudo.json: bairro desconhecido "${slug}"`);
    for (const arquivo of [c.bandeira, ...(c.fotos ?? []).map((f) => f.arquivo)].filter(Boolean)) {
      if (!existsSync(`public/fotos/${cidade}/${arquivo}`)) {
        if (modoTolerancia) avisos.push(`foto ausente (tolerância): ${arquivo}`);
        else erros.push(`foto ausente: ${arquivo}`);
      }
    }
  }

  // Validar pontos.json
  for (const p of ler('pontos.json')) {
    if (ids.has(p.id)) erros.push(`ponto repetido: ${p.id}`);
    ids.add(p.id);
    const g = bairros.get(p.bairro);
    if (!g) erros.push(`${p.id}: bairro desconhecido "${p.bairro}"`);
    else if (!contem(g, [p.lon, p.lat])) {
      const poligonos = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
      const dentroDaFaixa = poligonos.some((partes) => {
        const fora = partes[0];
        const longitudes = fora.map(([lon]) => lon);
        const latitudes = fora.map(([, lat]) => lat);
        return p.lon >= Math.min(...longitudes) - toleranciaGraus
          && p.lon <= Math.max(...longitudes) + toleranciaGraus
          && p.lat >= Math.min(...latitudes) - toleranciaGraus
          && p.lat <= Math.max(...latitudes) + toleranciaGraus;
      });
      if (!dentroDaFaixa) {
        if (modoTolerancia) avisos.push(`${p.id}: ligeiramente fora do contorno de ${p.bairro} (dentro da tolerância)`);
        else erros.push(`${p.id}: fora do bairro ${p.bairro} além da tolerância de ${toleranciaGraus} grau(s)`);
      } else {
        avisos.push(`${p.id}: ligeiramente fora do contorno aproximado de ${p.bairro}`);
      }
    }
  }
}

if (avisos.length) {
  console.warn(`⚠️  ${avisos.length} aviso(s) (modo ${modoTolerancia ? 'tolerância' : 'estrito'}):`);
  for (const a of avisos) console.log(`   ${a}`);
}
if (erros.length) {
  console.error(`❌ ${erros.length} erro(s):`);
  for (const e of erros) console.error(`   ${e}`);
  process.exit(1);
}
console.log('✓ Dados conferidos com sucesso.');
