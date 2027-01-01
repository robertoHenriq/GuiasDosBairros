# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Guia comercial

Execute `migrations/006_correcoes_e_empresas.sql` (uma vez, depois da 005). Ela corrige
permissões e cria as colunas `site`, `instagram` e `imagem` (somente endereços `https://`).
Para publicar uma empresa de teste, no SQL Editor:

    insert into public.locais (cidade, bairro, nome, categoria, endereco, lat, lon, site, status)
    values ('joao-pessoa', 'tambau', 'Nome da empresa', 'Farmácia', 'Rua e número',
            -7.1150, -34.8231, 'https://exemplo.com.br', 'aprovado');

O selo também pode ser controlado no painel (`em_destaque`, `ordem_destaque` e
`rotulo_destaque`). Planos `destaque` e `premium` ativos continuam em destaque.

De onde vêm as demais empresas: veja `docs/EMPRESAS.md`.

## Eventos e categorias editáveis

Depois das migrações 001–007, execute `migrations/008_painel_eventos_categorias.sql`.
A migração adiciona categoria aos eventos, cria categorias separadas por cidade e tipo de
conteúdo, importa os nomes que já existem e permite renomeá-los em uma operação protegida
que também atualiza os registros relacionados. O painel oferece páginas para eventos, locais
e categorias em `/painel`.

Depois da 008, execute `migrations/009_zonas_destaques.sql` para habilitar o controle de
destaques, selos e posição no ranking de locais e pontos turísticos. As cores e zonas geográficas
dos bairros de João Pessoa são derivadas dos nomes/aliases em `lib/zonesConfig.ts`; não criam
registros no banco.

Depois da 009, execute `migrations/010_excluir_categoria.sql` para habilitar a exclusão protegida
de categorias. Registros vinculados são mantidos e reclassificados automaticamente como “Outro”;
essa categoria padrão não pode ser excluída.

Execute `migrations/011_guia_profissional.sql` para adicionar bandeiras/histórico visual ao
conteúdo dos bairros e os campos `ativo`, `plano`, `foto`, `instagram` e `site` aos comércios.
