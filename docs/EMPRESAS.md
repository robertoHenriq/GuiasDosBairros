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

## Antes de ligar o Google

1. **Mapa:** os termos proíbem usar dados do Google Places junto de um mapa que não seja do Google.
   Esta página tem um mapa MapLibre/OpenStreetMap. Para usar o Google de forma regular, a seção
   precisa sair dessa página ou o mapa precisa passar a ser o do Google.
2. **Cache:** só o `place_id` pode ser guardado sem prazo, por isso não há cache e cada visita gera
   4 buscas cobradas, mais as fotos. Defina um limite de cota no Google Cloud.
3. **Créditos:** "Google Maps" e o autor da foto precisam continuar visíveis.

Fontes: https://cloud.google.com/maps-platform/terms/maps-service-terms e
https://developers.google.com/maps/documentation/places/web-service/policies

Para ligar, depois de resolver o item 1: `NEXT_PUBLIC_GOOGLE_PLACES=1` e `GOOGLE_PLACES_KEY` no `.env.local`.
