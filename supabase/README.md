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

O selo de destaque vem de `locais_planos` (plano `destaque` ou `premium` ativo).

De onde vêm as demais empresas: veja `docs/EMPRESAS.md`.
