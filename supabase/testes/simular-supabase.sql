-- SÓ PARA TESTE LOCAL: imita o mínimo do Supabase. Não execute no projeto real.
create role anon; create role authenticated;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('teste.uid', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
-- o Supabase libera tudo por padrão; a migração precisa revogar
alter default privileges in schema public grant all on tables to anon, authenticated;
