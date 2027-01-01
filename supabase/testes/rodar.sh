#!/bin/sh
# Teste das permissoes em um PostgreSQL local temporario (nao use como root).
set -e
cd "$(dirname "$0")/.."
D=$(mktemp -d)
initdb -D "$D/pg" -A trust >/dev/null
pg_ctl -D "$D/pg" -o "-k $D -p 5499 -c listen_addresses=" -l "$D/log" -w start >/dev/null
trap 'pg_ctl -D "$D/pg" stop >/dev/null' EXIT
psql -q -h "$D" -p 5499 -d postgres -v ON_ERROR_STOP=1 \
  -f testes/simular-supabase.sql -f migrations/001_inicial.sql -f migrations/002_pontos.sql \
  -f migrations/003_comunidade.sql -f migrations/004_fotos.sql -f migrations/005_fontes.sql \
  -f migrations/006_correcoes_e_empresas.sql \
  -f migrations/007_importacao.sql -f migrations/008_painel_eventos_categorias.sql \
  -f migrations/009_zonas_destaques.sql -f seed.sql -f migrations/010_excluir_categoria.sql \
  -f testes/permissoes.sql -f testes/permissoes-pontos.sql \
  -f testes/permissoes-comunidade.sql \
  -f testes/permissoes-categorias.sql \
  -f testes/permissoes-destaques.sql \
  -f testes/permissoes-importacao.sql
