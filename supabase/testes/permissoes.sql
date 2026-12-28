-- Testa quem pode o quê. Qualquer falha interrompe com erro.
insert into auth.users values
  ('00000000-0000-0000-0000-000000000001'), -- admin
  ('00000000-0000-0000-0000-000000000002'), -- gestor de João Pessoa
  ('00000000-0000-0000-0000-000000000003'), -- usuário comum
  ('00000000-0000-0000-0000-000000000004'); -- gestor de outra cidade
update public.perfis set papel = 'admin' where id::text like '%1';
update public.perfis set papel = 'gestor', cidade = 'joao-pessoa' where id::text like '%2';
update public.perfis set papel = 'gestor', cidade = 'outra' where id::text like '%4';

create procedure public.deve_falhar(comando text) language plpgsql as $$
begin
  begin execute comando; exception when insufficient_privilege then return; end;
  raise exception 'FALHA: foi permitido: %', comando;
end $$;
create function public.confere(condicao boolean, nome text) returns void language plpgsql as $$
begin if condicao is not true then raise exception 'FALHA: %', nome; end if; end $$;

set role authenticated;
set teste.uid = '00000000-0000-0000-0000-000000000002';
insert into public.conteudo_bairro (cidade, slug, descricao) values ('joao-pessoa', 'tambau', 'v1');
update public.conteudo_bairro set descricao = 'v2', oficial = false where slug = 'tambau';
select public.confere((select oficial from public.conteudo_bairro), 'selo do gestor nao pode ser forjado');
select public.confere((select count(*) = 2 from public.historico_conteudo), 'historico com 2 versoes');
call public.deve_falhar($c$ update public.perfis set papel = 'admin' $c$);
call public.deve_falhar($c$ delete from public.historico_conteudo $c$);
call public.deve_falhar($c$ delete from public.conteudo_bairro $c$);

set teste.uid = '00000000-0000-0000-0000-000000000003';
call public.deve_falhar($c$ insert into public.conteudo_bairro (cidade, slug) values ('joao-pessoa','bessa') $c$);
update public.conteudo_bairro set descricao = 'invasao';
select public.confere((select descricao = 'v2' from public.conteudo_bairro), 'usuario comum nao altera');
select public.confere((select count(*) = 0 from public.historico_conteudo), 'usuario comum nao ve historico');

set teste.uid = '00000000-0000-0000-0000-000000000004';
update public.conteudo_bairro set descricao = 'invasao';
select public.confere((select descricao = 'v2' from public.conteudo_bairro), 'gestor de outra cidade nao altera');

set role anon;
set teste.uid = '';
select public.confere((select count(*) = 1 from public.conteudo_bairro), 'publico le o conteudo');
call public.deve_falhar($c$ select * from public.historico_conteudo $c$);
call public.deve_falhar($c$ select * from public.perfis $c$);
call public.deve_falhar($c$ update public.conteudo_bairro set descricao = 'x' $c$);

set role authenticated;
set teste.uid = '00000000-0000-0000-0000-000000000001';
update public.conteudo_bairro set descricao = 'admin';
select public.confere((select not oficial and descricao = 'admin' from public.conteudo_bairro), 'admin edita sem selo');
\echo TODOS OS TESTES PASSARAM
