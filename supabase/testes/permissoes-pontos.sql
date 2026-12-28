reset role;
set role authenticated;
set teste.uid = '00000000-0000-0000-0000-000000000002';
insert into public.pontos (cidade, bairro, nome, categoria, lat, lon)
  values ('joao-pessoa', 'tambau', 'Teste', 'Praia', -7.11, -34.82);
select public.confere((select oficial from public.pontos), 'ponto do gestor tem selo');

set teste.uid = '00000000-0000-0000-0000-000000000003';
call public.deve_falhar($c$ insert into public.pontos (cidade, bairro, nome, categoria, lat, lon) values ('joao-pessoa','tambau','Xx','Praia',0,0) $c$);
delete from public.pontos;
select public.confere((select count(*) = 1 from public.pontos), 'usuario comum nao exclui');

set role anon;
select public.confere((select count(*) = 1 from public.pontos), 'publico le pontos');
call public.deve_falhar($c$ delete from public.pontos $c$);
call public.deve_falhar($c$ select * from public.historico_pontos $c$);

set role authenticated;
set teste.uid = '00000000-0000-0000-0000-000000000002';
delete from public.pontos;
select public.confere((select count(*) = 2 from public.historico_pontos), 'criacao e exclusao auditadas');
\echo TESTES DE PONTOS PASSARAM
