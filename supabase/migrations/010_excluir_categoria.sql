-- Keep existing records valid when an editor removes a category.
insert into public.categorias (cidade, entidade, nome)
select cidade, entidades.entidade, 'Outro'
from (select distinct cidade from public.bairros) cidades
cross join (values ('local'), ('ponto'), ('evento')) as entidades(entidade)
on conflict do nothing;

create function public.excluir_categoria(p_cidade text, p_entidade text, p_nome text)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  registro public.categorias;
  fallback_id bigint;
  quantidade integer := 0;
begin
  if p_entidade is null or p_entidade not in ('local', 'ponto', 'evento') then
    raise exception 'tipo de categoria inválido' using errcode = '22023';
  end if;
  if not public.pode_editar(p_cidade) then
    raise exception 'sem permissão para editar esta cidade' using errcode = '42501';
  end if;

  insert into public.categorias (cidade, entidade, nome)
  values (p_cidade, p_entidade, 'Outro')
  on conflict do nothing;

  select * into registro
  from public.categorias
  where cidade = p_cidade and entidade = p_entidade and lower(nome) = lower(btrim(p_nome))
  for update;
  if not found then
    raise exception 'categoria não encontrada' using errcode = 'P0002';
  end if;
  if lower(registro.nome) = 'outro' then
    raise exception 'a categoria Outro é reservada' using errcode = '22023';
  end if;

  select id into fallback_id
  from public.categorias
  where cidade = p_cidade and entidade = p_entidade and lower(nome) = 'outro'
  limit 1;
  if fallback_id is null then
    raise exception 'categoria de fallback ausente' using errcode = '22023';
  end if;

  if p_entidade = 'local' then
    update public.locais l set categoria = 'Outro'
    where l.cidade = p_cidade and lower(l.categoria) = lower(registro.nome);
    get diagnostics quantidade = row_count;
  elsif p_entidade = 'ponto' then
    update public.pontos p set categoria = 'Outro'
    where p.cidade = p_cidade and lower(p.categoria) = lower(registro.nome);
    get diagnostics quantidade = row_count;
  else
    update public.eventos e set categoria = 'Outro'
    where e.cidade = p_cidade and lower(e.categoria) = lower(registro.nome);
    get diagnostics quantidade = row_count;
  end if;

  delete from public.categorias where id = registro.id;
  return quantidade;
end $$;

revoke execute on function public.excluir_categoria(text, text, text) from public, anon;
grant execute on function public.excluir_categoria(text, text, text) to authenticated;
