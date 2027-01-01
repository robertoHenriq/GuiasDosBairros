# Guia dos Bairros

Next.js + TypeScript + MapLibre. Cidade inicial: João Pessoa.

## Rodar

    npm install
    npm run dev

Abra http://localhost:3000 (requer Node.js 22.12 ou mais novo).

## Publicar no GitHub Pages

O workflow `.github/workflows/deploy-pages.yml` publica automaticamente o site público quando
houver alterações em `main`. O endereço será
<https://robertoHenriq.github.io/GuiasDosBairros/>.

O Pages hospeda apenas arquivos estáticos: o login, painel editorial e gravações no Supabase não
funcionam nessa versão. As páginas e dados públicos são gerados durante o build. Para usar o painel,
rode o Next.js com servidor (`npm run dev`) ou publique-o em uma hospedagem compatível com Next.js.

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

## Textos dos bairros (conteúdo)

Em `dados/cidades/joao-pessoa/conteudo.json`, usando o slug do bairro como chave. Cada bairro
pode ter `descricao`, `historia`, `curiosidades`, `zona`, `resumo`, `bandeira` e `fotos`.
Atualmente preenchido para: centro, tambau, bessa, manaira, cabo-branco, jardim-oceania,
miramar, bancarios, mangabeira, varjao, cristo-redentor, castelo-branco, ponta-do-seixas e roger.

Exemplo:

```json
{ "tambau": { "descricao": "Texto...", "curiosidades": ["..."] } }
```

Depois de editar em produção, gere o site de novo (`npm run build`).

## Pontos turísticos

Em `dados/cidades/joao-pessoa/pontos.json`. Contém 85 pontos reais de João Pessoa
(praias, praças, igrejas, museus, mirantes, centros culturais, shoppings, universidades,
hospitais, mercados e feiras), sem registros marcados como exemplos. `npm run validar`
confere se cada ponto está dentro do bairro informado e aplica tolerância configurável para
contornos aproximados.

Os contornos dos bairros ainda são aproximados; veja `docs/POLIGONOS.md` antes de decisões de
geolocalização comercial ou uso administrativo.

## Comércios locais (monetização)

Em `dados/cidades/joao-pessoa/locais.json` (fallback quando o Supabase não está ativo) ou na
tabela `locais` do Supabase. Cada comércio pode ter:

- `destaque` (boolean): aparece em evidência no topo da lista do bairro
- `plano` (`basico` | `destaque` | `premium`): plano de destaque pago
- `ativo` (boolean): comércio ativo para exibição
- `foto`, `instagram`, `site`: campos de contato e divulgação
- `whatsapp`, `telefone`, `endereco`: dados de contato

A página `/anuncie` apresenta os planos de destaque e abre o WhatsApp comercial para contato.

## Scripts disponíveis

```bash
npm run dev          # Iniciar servidor de desenvolvimento
npm run build        # Build de produção (executa validar antes)
npm run checar       # Verificação de tipos TypeScript
npm run validar      # Validação de dados dos bairros e pontos
npm run importar     # Importar empresas (requer .env.local com Supabase)
```

## Publicação e monetização

- Configure `NEXT_PUBLIC_SITE_URL=https://guiadosbairros.com` no ambiente de produção.
- Execute as migrações `009_zonas_destaques.sql`, `010_excluir_categoria.sql` e
  `011_guia_profissional.sql` no Supabase.
- A página `/anuncie` oferece planos sugeridos e abre o WhatsApp. Substitua o número de exemplo
  em `components/FormAnuncie.tsx` pelo WhatsApp comercial antes da publicação.
- Comércios pagos usam `ativo`, `plano`, `destaque`, `foto`, `instagram` e `site`. O destaque
  continua controlado por editor/admin no painel.
- Domínio personalizado: aponte o DNS de `guiadosbairros.com` para a hospedagem e configure HTTPS.

## Painel de conteúdo

Veja `docs/SUPABASE.md`. Teste das permissões (PostgreSQL local): `sh supabase/testes/rodar.sh`.

## Atenção: licença dos contornos

Vêm de https://github.com/paulovitorweb/geodata-jp, que não tem arquivo de licença.
Peça permissão ao autor ou à Prefeitura antes de uso comercial.

## Publicação e monetização

- Configure `NEXT_PUBLIC_SITE_URL=https://guiadosbairros.com` no ambiente de produção.
- Execute as migrações `009_zonas_destaques.sql`, `010_excluir_categoria.sql` e
  `011_guia_profissional.sql` no Supabase.
- A página `/anuncie` oferece planos sugeridos e abre o WhatsApp. Substitua o número de exemplo
  em `components/FormAnuncie.tsx` pelo WhatsApp comercial antes da publicação.
- Comércios pagos usam `ativo`, `plano`, `destaque`, `foto`, `instagram` e `site`. O destaque
  continua controlado por editor/admin no painel.
- Domínio personalizado: aponte o DNS de `guiadosbairros.com` para a hospedagem e configure HTTPS.

## Google Business Profile

- Cadastre a entidade como “Guia e mapa de bairros” somente se a plataforma tiver endereço
  físico atendido; não use endereço particular para ocultar a atividade.
- Mantenha nome, endereço, telefone, horário e site iguais aos dados da página `/anuncie`.
- Solicite avaliações após atendimento real e não ofereça contrapartida por avaliações positivas.
- Atualize fotos reais, responda perguntas e use posts para divulgar anúncios e eventos.
