-- Painel de gestão de eventos e categorias reutilizáveis.
alter table public.eventos
  add column if not exists categoria text not null default 'Evento'
  check (char_length(categoria) between 1 and 40);

create table public.categorias (
  id bigint generated always as identity primary key,
  cidade text not null,
  entidade text not null check (entidade in ('local', 'ponto', 'evento')),
  nome text not null check (char_length(nome) between 1 and 40),
  criado_em timestamptz not null default now()
);

create unique index categorias_cidade_entidade_nome_unico
  on public.categorias (cidade, entidade, lower(nome));
create index categorias_cidade_entidade_idx
  on public.categorias (cidade, entidade, nome);

alter table public.categorias enable row level security;
revoke all on public.categorias from anon, authenticated;
grant select on public.categorias to authenticated;
create policy "editores leem categorias da cidade"
  on public.categorias for select to authenticated
  using (public.pode_editar(cidade));

-- Preserva o que já existe e adiciona opções iniciais úteis para o painel.
insert into public.categorias (cidade, entidade, nome)
select c.cidade, defaults.entidade, defaults.nome
from (select distinct cidade from public.bairros) c
cross join (values
  ('local', 'Estabelecimento'), ('local', 'Restaurante'), ('local', 'Farmácia'),
  ('local', 'Mercado'), ('local', 'Padaria'), ('local', 'Unidade de saúde'),
  ('local', 'Escola'), ('local', 'Serviço público'), ('local', 'Outro'),
  ('ponto', 'Praia'), ('ponto', 'Praça'), ('ponto', 'Igreja'),
  ('ponto', 'Museu'), ('ponto', 'Espaço cultural'), ('ponto', 'Mirante'),
  ('ponto', 'Outro'), ('evento', 'Evento'), ('evento', 'Cultural'),
  ('evento', 'Esportivo'), ('evento', 'Feira'), ('evento', 'Religioso')
) as defaults(entidade, nome)
on conflict do nothing;

insert into public.categorias (cidade, entidade, nome)
select cidade, 'local', min(categoria)
from public.locais
where nullif(btrim(categoria), '') is not null
group by cidade, lower(categoria)
on conflict do nothing;

insert into public.categorias (cidade, entidade, nome)
select cidade, 'ponto', min(categoria)
from public.pontos
where nullif(btrim(categoria), '') is not null
group by cidade, lower(categoria)
on conflict do nothing;

insert into public.categorias (cidade, entidade, nome)
select cidade, 'evento', min(categoria)
from public.eventos
where nullif(btrim(categoria), '') is not null
group by cidade, lower(categoria)
on conflict do nothing;

update public.locais l set categoria = c.nome
from public.categorias c
where c.cidade = l.cidade and c.entidade = 'local' and lower(c.nome) = lower(l.categoria)
  and c.nome <> l.categoria;
update public.pontos p set categoria = c.nome
from public.categorias c
where c.cidade = p.cidade and c.entidade = 'ponto' and lower(c.nome) = lower(p.categoria)
  and c.nome <> p.categoria;
update public.eventos e set categoria = c.nome
from public.categorias c
where c.cidade = e.cidade and c.entidade = 'evento' and lower(c.nome) = lower(e.categoria)
  and c.nome <> e.categoria;

create function public.gerenciar_categoria(
  p_cidade text,
  p_entidade text,
  p_nome text,
  p_nome_atual text default null
) returns public.categorias
language plpgsql security definer set search_path = '' as $$
declare
  nome_novo text := nullif(btrim(p_nome), '');
  nome_antigo text;
  categoria_id bigint;
  registro_categoria public.categorias;
begin
  if p_entidade is null or p_entidade not in ('local', 'ponto', 'evento') then
    raise exception 'tipo de categoria inválido' using errcode = '22023';
  end if;
  if not public.pode_editar(p_cidade) then
    raise exception 'sem permissão para editar esta cidade' using errcode = '42501';
  end if;
  if nome_novo is null or char_length(nome_novo) > 40 then
    raise exception 'o nome deve ter de 1 a 40 caracteres' using errcode = '22023';
  end if;

  if p_nome_atual is null then
    insert into public.categorias (cidade, entidade, nome)
      values (p_cidade, p_entidade, nome_novo)
      returning * into registro_categoria;
    return registro_categoria;
  end if;

  select * into registro_categoria
  from public.categorias
  where cidade = p_cidade and entidade = p_entidade and lower(nome) = lower(btrim(p_nome_atual))
  for update;
  if not found then
    raise exception 'categoria não encontrada' using errcode = 'P0002';
  end if;
  categoria_id := registro_categoria.id;
  nome_antigo := registro_categoria.nome;

  if registro_categoria.nome = nome_novo then
    return registro_categoria;
  end if;
  if exists (
    select 1 from public.categorias
    where cidade = p_cidade and entidade = p_entidade and id <> categoria_id
      and lower(nome) = lower(nome_novo)
  ) then
    raise exception 'já existe uma categoria com esse nome' using errcode = '23505';
  end if;

  if p_entidade = 'local' then
    update public.locais set categoria = nome_novo
      where cidade = p_cidade and categoria = nome_antigo;
  elsif p_entidade = 'ponto' then
    update public.pontos set categoria = nome_novo
      where cidade = p_cidade and categoria = nome_antigo;
  else
    update public.eventos set categoria = nome_novo
      where cidade = p_cidade and categoria = nome_antigo;
  end if;

  update public.categorias set nome = nome_novo where id = categoria_id
    returning * into registro_categoria;
  return registro_categoria;
end $$;

revoke execute on function public.gerenciar_categoria(text, text, text, text) from public, anon;
grant execute on function public.gerenciar_categoria(text, text, text, text) to authenticated;
