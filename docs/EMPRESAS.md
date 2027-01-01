# Guia comercial: de onde vêm as empresas

| Ordem | Fonte | Onde fica o código |
|---|---|---|
| 1 | Cadastros do guia (Supabase), com os pagos no topo | `services/partnersService.ts` |
| 2 | Google Places (desligado) | `services/googlePlacesService.ts` |
| 3 | OpenStreetMap (Overpass) | `services/osmService.ts` |

Empresa repetida (nome parecido a menos de 150 m) vira um card só: o cadastro do guia manda
e a API preenche o que faltar. Foto: a da API, depois a do banco, depois a ilustração em
`public/fallbacks/`.

## Cache e limites

- Servidor: a consulta à Overpass vale 24 h para todos os visitantes (`/api/empresas/joao-pessoa`).
- Navegador: 24 h no `localStorage`. Para testar de novo, apague a chave `empresas:v1:joao-pessoa`.
- O navegador desiste após 5 s e mostra só os cadastros. Depois de uma falha, o servidor espera 5 min.
- GitHub Pages não tem servidor: lá o navegador consulta a Overpass direto e não há cadastros do guia.
- A instância pública da Overpass é gratuita e compartilhada. Com muito movimento, use outra
  (`NEXT_PUBLIC_OVERPASS_URL`).

## Google Places

Ligue com `NEXT_PUBLIC_GOOGLE_PLACES=1` e `GOOGLE_PLACES_KEY`. Os dados aparecem em
`/empresas/joao-pessoa`, uma página **sem mapa**, porque os termos proíbem usar o Google Places
junto de um mapa que não seja do Google.

- **Cache:** os termos permitem guardar o `place_id` sem prazo e as coordenadas por até 30 dias;
  o restante não. Por isso `GOOGLE_PLACES_CACHE_HORAS` é `0`. Se puser `24`, a decisão e o risco
  (inclusive suspensão da chave) são seus.
- **Custo:** sem cache, cada visita faz 4 buscas e baixa as fotos. `GOOGLE_PLACES_LIMITE_DIARIO`
  trava o dia; configure também a cota e o alerta de cobrança no Google Cloud.
- **Exigências:** manter "Google Maps" e o autor da foto visíveis; publicar termos de uso e
  política de privacidade que citem o Google.
- A API não informa redes sociais; quando o "site" é um Instagram ou Facebook, vira o botão certo.

Fontes: https://cloud.google.com/maps-platform/terms/maps-service-terms e
https://developers.google.com/maps/documentation/places/web-service/policies

## Importação em lote

    npm run importar -- apify dados.json            # gera dados.importar.sql (sem chave secreta)
    npm run importar -- outscraper dados.csv --aprovar --aplicar

Provedores: `outscraper`, `serpapi`, `apify`, `brightdata`, `oxylabs`. Rode a migração 007 antes.

- Entra como **pendente** (aprove no Table Editor, coluna `status`), salvo com `--aprovar`.
- Cadastro manual ou com plano pago nunca é sobrescrito: só campos vazios são preenchidos.
- Ao editar um importado no SQL Editor, mude `origem` para `manual` para protegê-lo.
- Os nomes dos campos variam entre ferramentas de cada provedor (e o da Oxylabs não foi
  conferido). Teste com poucos registros; para ajustar, edite `CAMPOS` em
  `services/importacao/mappers.ts`.
- **Atenção:** vários desses serviços coletam dados do Google Maps, o que os termos do Google
  proíbem. Avalie o risco antes de publicar esses dados.

Webhook (opcional): `POST /api/importar/<provedor>` com `Authorization: Bearer <IMPORT_WEBHOOK_SECRET>`
(mínimo de 24 caracteres) e o JSON no corpo, até 4 MB.

## Painel: locais, eventos e categorias

No `/painel`, escolha a cidade e depois a área de edição:

- **Estabelecimentos e locais:** cadastre comércio ou serviço público, marque o ponto no mapa,
  complete contatos e escolha publicar ou deixar como rascunho. Abra um registro para editar.
- **Eventos:** informe bairro, categoria, início e encerramento; endereço e marcador no mapa são
  opcionais. Eventos aprovados e futuros aparecem no diretório da cidade.
- **Destaques:** ative o destaque de locais ou pontos turísticos no cadastro, defina uma posição
  opcional (menor aparece primeiro) e um selo. A lista resumida de locais no painel permite
  reordenar destaques sem abrir cada cadastro.
- **Categorias:** crie categorias separadas para locais, pontos turísticos e eventos. Renomear uma
  categoria também atualiza os registros já associados.
- **Bairros e pontos:** abra um bairro para editar o texto e gerenciar seus pontos turísticos.

É necessário estar autenticado como `admin` ou `gestor` autorizado para a cidade. Para habilitar
eventos, categorias e controles de destaque no painel, execute as migrações 008 e 009 depois das
migrações 001–007 no mesmo projeto Supabase usado pelo site.

## Zonas de João Pessoa

Os bairros existentes são classificados por nome/slug normalizados em `lib/zonesConfig.ts`.
Os filtros por zona combinam-se no navegador com busca e categoria; bairros sem mapeamento
continuam visíveis em **Todas as Zonas** e não geram registros vazios no banco.
