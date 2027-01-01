reset role;
insert into auth.users values
  ('00000000-0000-0000-0000-000000000005');

set role authenticated;
set teste.uid = '00000000-0000-0000-0000-000000000002';
insert into public.locais (
  cidade, bairro, tipo, nome, categoria, descricao, endereco, telefone,
  whatsapp, lat, lon, status
) values (
  'joao-pessoa', 'tambau', 'comercio', 'Cantina Teste',
  'Restaurante', 'Descricao', 'Rua Teste, 10', '8311111111',
  '83999999999', -7.115, -34.86, 'aprovado'
) returning id \gset

select public.confere((select oficial from public.locais where id = :id), 'gestor aprova local com selo');

set teste.uid = '00000000-0000-0000-0000-000000000003';
call public.deve_falhar($c$
  insert into public.locais (
    cidade, bairro, nome, categoria, endereco, lat, lon
  ) values (
    'joao-pessoa', 'tambau', 'Local bloqueado', 'Loja', 'Rua X, 1', -7.1, -34.8
  )
$c$);

insert into public.reivindicacoes (local_id, usuario, mensagem)
values (:id, '00000000-0000-0000-0000-000000000003', 'Quero gerenciar');

set teste.uid = '00000000-0000-0000-0000-000000000002';
update public.reivindicacoes
set status = 'aprovado'
where local_id = :id
  and usuario = '00000000-0000-0000-0000-000000000003';

set teste.uid = '00000000-0000-0000-0000-000000000003';
select public.confere(
  (select count(*) = 1
   from public.locais_donos
   where local_id = :id
     and dono = '00000000-0000-0000-0000-000000000003'),
  'reivindicacao aprovada cria dono'
);

set teste.uid = '00000000-0000-0000-0000-000000000003';
update public.locais
set descricao = 'Editado pelo dono'
where id = :id;

select public.confere(
  (select status = 'pendente' and descricao = 'Editado pelo dono'
   from public.locais where id = :id),
  'dono nao pode publicar sem moderacao'
);

set teste.uid = '00000000-0000-0000-0000-000000000002';
update public.locais
set status = 'aprovado'
where id = :id;

-- o dono não pode se dar um plano; só o administrador
set teste.uid = '00000000-0000-0000-0000-000000000003';
select set_config('teste.local', :'id', false) \g /dev/null
call public.deve_falhar($c$
  insert into public.locais_planos (local_id, plano_id, status)
  values (current_setting('teste.local')::bigint, 'premium', 'ativo')
$c$);
call public.deve_falhar($c$
  insert into public.avaliacoes (local_id, usuario, nota)
  values (current_setting('teste.local')::bigint, '00000000-0000-0000-0000-000000000003', 5)
$c$);
set teste.uid = '00000000-0000-0000-0000-000000000001';
insert into public.locais_planos (local_id, plano_id, status)
values (:id, 'premium', 'ativo');
set teste.uid = '00000000-0000-0000-0000-000000000003';

insert into public.cupons (local_id, titulo, codigo, valido_ate)
values (:id, 'Almoco', 'ALMOCO10', now() + interval '7 days');

insert into public.favoritos (usuario, tipo, cidade, slug)
values (
  '00000000-0000-0000-0000-000000000003',
  'bairro',
  'joao-pessoa',
  'tambau'
);

set role anon;
set teste.uid = '';
select public.confere(
  (select count(*) = 1
   from public.locais
   where id = :id and status = 'aprovado'),
  'publico nao le local pendente'
);
select public.confere(
  (select count(*) = 1
   from public.cupons
   where local_id = :id and codigo = 'ALMOCO10'),
  'cupom premium fica publico'
);
call public.deve_falhar($c$ select * from public.favoritos $c$);

set role authenticated;
set teste.uid = '00000000-0000-0000-0000-000000000002';
insert into public.fotos (cidade, bairro, usuario, arquivo)
values (
  'joao-pessoa',
  'tambau',
  '00000000-0000-0000-0000-000000000002',
  'bairros/tambau.jpg'
);

set role anon;
set teste.uid = '';
call public.deve_falhar($c$ select * from public.historico_fotos $c$);

\echo TESTES DA COMUNIDADE PASSARAM
