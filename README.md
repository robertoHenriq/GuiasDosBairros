# Guia dos Bairros

Mapa interativo do Brasil: estado → cidade → bairro.
Linguagem: **TypeScript**. Ferramenta: **Vite**. Sem framework.

## Rodar no seu computador

1. Instale o Node.js LTS (versão 22.12 ou mais nova): https://nodejs.org
2. Descompacte o .zip e abra a pasta `guia-dos-bairros` no VS Code.
3. No terminal (menu Terminal > Novo Terminal):

       npm install
       npm run dev

4. Abra o endereço que aparecer (normalmente http://localhost:5173).

Salvou um arquivo, a página atualiza sozinha. Para parar: Ctrl+C.
Não abra o `index.html` com duplo clique: o mapa não carrega assim.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | site local para desenvolver |
| `npm run checar` | procura erros de TypeScript |
| `npm run build` | gera a versão final na pasta `dist/` |
| `npm run preview` | testa a versão final |
| `npm run dados` | regera os mapas e listas (precisa de Git e internet) |

## Pastas

    guia-dos-bairros/
    ├── index.html            estrutura da página
    ├── src/
    │   ├── main.ts           liga todas as partes
    │   ├── config.ts         atalhos e cidades com contorno
    │   ├── tipos.ts          formato dos dados
    │   ├── dados/            carregamento dos arquivos
    │   ├── mapa/             desenho, zoom e clique
    │   ├── ui/               busca, seletores e painel
    │   ├── util/             funções auxiliares
    │   └── estilos/          cores e layout (CSS)
    ├── public/
    │   ├── conteudo/         SEUS textos sobre os lugares
    │   └── data/             mapas e listas (gerados)
    └── scripts/              geração dos dados

## Onde mexer

- **Textos dos bairros:** `public/conteudo/bairros.json`. A chave é o código da cidade,
  ou `código:Bairro`, com o nome igual ao que aparece no site. Os códigos estão em
  `public/data/index.json`. Os dois textos que vêm no arquivo são exemplos: troque ou apague.
- **Cores:** `src/estilos/base.css`.
- **Links do painel:** `ATALHOS` em `src/config.ts`.
- **Contorno de bairros em outra cidade:** salve um GeoJSON (coordenadas em graus, WGS84,
  cada área com a propriedade `n` = nome) em `public/data/geo/<código>.json` e adicione
  o código em `CIDADES_COM_CONTORNO`, em `src/config.ts`.

## Colocar no ar

Rode `npm run build` e envie o conteúdo de `dist/` para um serviço de site estático
(Netlify, Vercel, GitHub Pages etc.).

## Como crescer

- Mais informações por bairro (fotos, notas): amplie o tipo `Conteudo` em `tipos.ts`
  e mostre em `ui/painel.ts`.
- Muito conteúdo ou várias pessoas editando: troque `dados/carregar.ts` para ler de uma API.
