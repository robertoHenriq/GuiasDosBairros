set role authenticated;
set teste.uid = '00000000-0000-0000-0000-000000000002';

select public.gerenciar_categoria('joao-pessoa', 'local', 'Categoria local teste', null);
insert into public.locais (cidade, bairro, nome, categoria, endereco, lat, lon)
values ('joao-pessoa', 'tambau', 'Local categoria teste', 'Categoria local teste', 'Rua do Teste, 1', -7.1, -34.8);
select public.gerenciar_categoria('joao-pessoa', 'local', 'Categoria local renomeada', 'Categoria local teste');
select public.confere(
  (select categoria = 'Categoria local renomeada' from public.locais where nome = 'Local categoria teste'),
  'renomear categoria atualiza locais existentes'
);

select public.gerenciar_categoria('joao-pessoa', 'evento', 'Evento categoria teste', null);
insert into public.eventos (cidade, bairro, nome, categoria, inicio)
values ('joao-pessoa', 'tambau', 'Evento categoria teste', 'Evento categoria teste', now() + interval '1 day');
select public.gerenciar_categoria('joao-pessoa', 'evento', 'Evento categoria atualizado', 'Evento categoria teste');
select public.confere(
  (select categoria = 'Evento categoria atualizado' from public.eventos where nome = 'Evento categoria teste'),
  'renomear categoria atualiza eventos existentes'
);

set teste.uid = '00000000-0000-0000-0000-000000000004';
do $$
begin
  begin
    perform public.gerenciar_categoria('joao-pessoa', 'local', 'Categoria sem permissão', null);
  exception when insufficient_privilege then
    return;
  end;
  raise exception 'FALHA: gestor de outra cidade gerenciou categoria';
end $$;

\echo TESTES DE CATEGORIAS PASSARAM
