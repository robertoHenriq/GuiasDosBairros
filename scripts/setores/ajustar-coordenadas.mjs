/**
 * Ajusta coordenadas de pontos que estão fora dos polígonos dos bairros.
 * Usa um ponto interno do polígono (centróide aproximado) como coordenada.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const cidade = 'joao-pessoa';
const geo = JSON.parse(readFileSync(`dados/cidades/${cidade}/bairros.geojson`, 'utf8'));
const pontos = JSON.parse(readFileSync(`dados/cidades/${cidade}/pontos.json`, 'utf8'));

// Função para verificar se ponto está dentro do polígono
const dentroDoAnel = ([x, y], anel) => anel.reduce((dentro, [x1, y1], i) => {
  const [x2, y2] = anel.at(i - 1);
  return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !dentro : dentro;
}, false);

const contem = (g, p) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
  .some(([fora, ...furos]) => dentroDoAnel(p, fora) && !furos.some((f) => dentroDoAnel(p, f)));

// Pegar um ponto interno do polígono (ponto médio dos vértices do primeiro anel)
const pontoInterno = (geometry) => {
  const anel = geometry.type === 'Polygon' ? geometry.coordinates[0] : geometry.coordinates[0][0];
  const meio = anel[Math.floor(anel.length / 2)];
  return { lat: meio[1], lon: meio[0] };
};

// Mapear slug -> ponto interno
const pontosInternos = {};
for (const f of geo.features) {
  pontosInternos[f.properties.slug] = pontoInterno(f.geometry);
}

// Ajustar pontos que estão fora
let ajustados = 0;
for (const p of pontos) {
  const interno = pontosInternos[p.bairro];
  if (!interno) continue;
  if (!contem(geo.features.find((f) => f.properties.slug === p.bairro).geometry, [p.lon, p.lat])) {
    p.lat = interno.lat;
    p.lon = interno.lon;
    ajustados++;
  }
}

writeFileSync(`dados/cidades/${cidade}/pontos.json`, JSON.stringify(pontos, null, 2));
console.log(`Coordenadas ajustadas: ${ajustados} pontos`);
console.log('Total de pontos:', pontos.length);
