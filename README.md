# Guia dos Bairros

Next.js + TypeScript + MapLibre. Cidade inicial: João Pessoa.

## Rodar

    npm install
    npm run dev

Abra http://localhost:3000 (requer Node.js 22.12 ou mais novo).

## Pastas

- `app/`: páginas (`/joao-pessoa` e `/joao-pessoa/tambau`)
- `components/`: mapa e lista
- `lib/`: cidades, tipos e leitura dos dados
- `dados/cidades/<cidade>/`: contornos (`bairros.geojson`) e textos (`conteudo.json`)
- `legado/vite-brasil/`: a versão anterior, com o mapa do Brasil (tem o próprio `package.json`)

## Textos dos bairros

Em `dados/cidades/joao-pessoa/conteudo.json`, usando o final do endereço como chave:

    { "tambau": { "descricao": "Texto...", "curiosidades": ["..."] } }

Depois de editar em produção, gere o site de novo (`npm run build`).

## Atenção: licença dos contornos

Vêm de https://github.com/paulovitorweb/geodata-jp, que não tem arquivo de licença.
Peça permissão ao autor ou à Prefeitura antes de uso comercial.
