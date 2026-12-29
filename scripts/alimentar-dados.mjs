import { readFileSync, writeFileSync } from 'node:fs';

const cidade = 'joao-pessoa';
const base = `dados/cidades/${cidade}`;
const geo = JSON.parse(readFileSync(`${base}/bairros.geojson`, 'utf8'));
const atual = JSON.parse(readFileSync(`${base}/pontos.json`, 'utf8'));

const contemAnel = ([lon, lat], anel) => anel.reduce((dentro, [x1, y1], i) => {
  const [x2, y2] = anel.at(i - 1);
  return (y1 > lat) !== (y2 > lat)
    && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1
    ? !dentro
    : dentro;
}, false);

const contem = (geometry, lon, lat) => {
  const poligonos = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return poligonos.some(([fora, ...furos]) =>
    contemAnel([lon, lat], fora)
    && !furos.some((furo) => contemAnel([lon, lat], furo)));
};

const classe = (tags) => {
  if (tags.tourism === 'attraction') return 'Ponto turístico';
  if (tags.historic) return 'Patrimônio histórico';
  if (tags.leisure === 'park') return 'Praça ou parque';
  if (tags.amenity === 'place_of_worship') return 'Igreja';
  return 'Ponto cultural';
};

const nomeLimpo = (nome) => nome.trim().replace(/\s+/g, ' ').slice(0, 120);
const slugSeguro = (nome) => nome.normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')
  .slice(0, 80);

const query = '[out:json][timeout:60];'
  + '(nwr["tourism"="attraction"](-7.28,-34.95,-6.98,-34.78);'
  + 'nwr["historic"](-7.28,-34.95,-6.98,-34.78);'
  + 'nwr["leisure"="park"](-7.28,-34.95,-6.98,-34.78);'
  + 'nwr["amenity"="place_of_worship"](-7.28,-34.95,-6.98,-34.78);'
  + ');out center tags;';

const resposta = await fetch('https://overpass-api.de/api/interpreter', {
  method: 'POST',
  headers: {
    'content-type': 'application/x-www-form-urlencoded',
    'accept': 'application/json',
    'user-agent': 'GuiaDosBairros/1.0 (curadoria de dados públicos)',
  },
  body: `data=${encodeURIComponent(query)}`,
});
if (!resposta.ok) throw new Error(`Overpass: ${resposta.status} ${await resposta.text()}`);
const dados = await resposta.json();

const reais = [];
const ignorados = [];
for (const elemento of dados.elements ?? []) {
  const tags = elemento.tags ?? {};
  const nome = tags.name || tags['name:pt'];
  const lat = elemento.lat ?? elemento.center?.lat;
  const lon = elemento.lon ?? elemento.center?.lon;
  if (!nome || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    ignorados.push({ id: elemento.id, motivo: 'Sem nome ou coordenadas' });
    continue;
  }

  const feature = geo.features.find((item) =>
    contem(item.geometry, lon, lat));
  if (!feature) {
    ignorados.push({ nome, motivo: 'Fora dos bairros mapeados' });
    continue;
  }

  const nomeFinal = nomeLimpo(nome);
  const categoria = classe(tags);
  const osmUrl = `https://www.openstreetmap.org/${elemento.type}/${elemento.id}`;
  reais.push({
    id: `osm-${elemento.type}-${elemento.id}`,
    nome: nomeFinal,
    bairro: feature.properties.slug,
    categoria,
    tags: [categoria.toLowerCase(), ...Object.entries(tags)
      .filter(([chave]) => chave !== 'name')
      .map(([, valor]) => String(valor))
      .filter((valor) => valor.length <= 40)
      .slice(0, 8)],
    lat,
    lon,
    descricao: `${nomeFinal} é um ponto localizado no bairro ${feature.properties.nome}. Dados de inventário obtidos do OpenStreetMap; confirme horários e informações antes da publicação.`,
    fonte: osmUrl,
  });
}

const exemplos = atual.filter((ponto) => ponto.exemplo);
const porNome = new Map();
for (const ponto of [...exemplos, ...reais]) {
  porNome.set(`${ponto.bairro}:${slugSeguro(ponto.nome)}`, ponto);
}
const pontos = [...porNome.values()].sort((a, b) =>
  a.bairro.localeCompare(b.bairro, 'pt') || a.nome.localeCompare(b.nome, 'pt'));
writeFileSync(`${base}/pontos.json`, `${JSON.stringify(pontos, null, 2)}\n`);
writeFileSync(`${base}/overpass-draft.json`, `${JSON.stringify({
  consultadoEm: new Date().toISOString(),
  fonte: 'https://overpass-api.de/',
  licenca: 'ODbL 1.0',
  reconhecimento: 'Dados © contribuidores do OpenStreetMap',
  acrescentados: reais.length,
  ignorados,
}, null, 2)}\n`);

const bairros = JSON.parse(readFileSync(`${base}/conteudo.json`, 'utf8'));
const rascunhos = [];
for (const feature of geo.features) {
  const nome = feature.properties.nome;
  const busca = await fetch(`https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(`${nome} João Pessoa`)}&format=json&origin=*`);
  if (!busca.ok) continue;
  const resultado = await busca.json();
  const hit = resultado.query?.search?.[0];
  rascunhos.push({
    slug: feature.properties.slug,
    nome,
    textoExistente: Boolean(bairros[feature.properties.slug]),
    pesquisa: hit?.title ?? null,
    pagina: hit?.title
      ? `https://pt.wikipedia.org/wiki/${encodeURIComponent(hit.title.replaceAll(' ', '_'))}`
      : null,
  });
  await new Promise((resolve) => setTimeout(resolve, 40));
}
writeFileSync(`${base}/pesquisa-wikipedia-draft.json`, `${JSON.stringify({
  consultadoEm: new Date().toISOString(),
  observacao: 'Rascunho de rastreabilidade. Não usar como texto histórico confirmado.',
  resultados: rascunhos,
}, null, 2)}\n`);

console.log(`Pontos reais: ${reais.length}`);
console.log(`Pontos ignorados: ${ignorados.length}`);
