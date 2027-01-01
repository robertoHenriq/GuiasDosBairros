set role authenticated;
set teste.uid = '00000000-0000-0000-0000-000000000002';

insert into public.locais (cidade, bairro, nome, categoria, endereco, lat, lon, status, origem)
values ('joao-pessoa', 'tambau', 'Local destaque teste', 'Outro', 'Rua do Teste, 2', -7.1, -34.8, 'aprovado', 'importado');
update public.locais
set em_destaque = true, ordem_destaque = 1, rotulo_destaque = 'Recomendado'
where nome = 'Local destaque teste';
select public.confere(
  (select em_destaque and ordem_destaque = 1 and rotulo_destaque = 'Recomendado'
    and origem = 'manual' from public.locais where nome = 'Local destaque teste'),
  'gestor configura destaque e protege registro importado'
);

insert into public.pontos (cidade, bairro, nome, categoria, lat, lon)
values ('joao-pessoa', 'tambau', 'Ponto destaque teste', 'Praça', -7.1, -34.8);
update public.pontos
set em_destaque = true, ordem_destaque = 2, rotulo_destaque = 'Vale a visita'
where nome = 'Ponto destaque teste';
select public.confere(
  (select em_destaque and ordem_destaque = 2 and rotulo_destaque = 'Vale a visita'
    from public.pontos where nome = 'Ponto destaque teste'),
  'gestor configura destaque em ponto turistico'
);

do $$
begin
  begin
    update public.locais set ordem_destaque = 0 where nome = 'Local destaque teste';
  exception when check_violation then
    return;
  end;
  raise exception 'FALHA: posição inválida foi aceita';
end $$;

set role anon;
set teste.uid = '';
call public.deve_falhar($c$ update public.locais set em_destaque = false where nome = 'Local destaque teste' $c$);

\echo TESTES DE DESTAQUES PASSARAM
