-- Etapa 2 (parte 2): pontos turísticos e culturais editados pelo painel.
-- Execute no SQL Editor depois da 001_inicial.sql, uma única vez.

create table public.pontos (
  id bigint generated always as identity primary key,
  cidade text not null,
  bairro text not null,
  nome text not null check (char_length(nome) between 2 and 120),
  categoria text not null check (char_length(categoria) <= 40),
  tags text[] not null default '{}',
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180),
  horario text check (char_length(horario) <= 200),
  descricao text not null default '' check (char_length(descricao) <= 2000),
  oficial boolean not null default false,
  atualizado_em timestamptz not null default now(),
  foreign key (cidade, bairro) references public.bairros (cidade, slug)
);

-- Auditoria (RNF15): quem criou, alterou ou excluiu. O público não vê.
create table public.historico_pontos (
  id bigint generated always as identity primary key,
  ponto_id bigint not null,
  cidade text not null,
  acao text not null,
  dados jsonb not null,
  editado_por uuid,
  editado_em timestamptz not null default now()
);

-- Reaproveita o selo definido na 001.
create trigger antes_de_salvar before insert or update on public.pontos
  for each row execute function public.marcar_edicao();

create function public.auditar_ponto() returns trigger
language plpgsql security definer set search_path = '' as $$
declare linha public.pontos;
begin
  if tg_op = 'DELETE' then linha := old; else linha := new; end if;
  insert into public.historico_pontos (ponto_id, cidade, acao, dados, editado_por)
  values (linha.id, linha.cidade, tg_op, to_jsonb(linha), (select auth.uid()));
  return null;
end $$;
create trigger depois_de_mudar after insert or update or delete on public.pontos
  for each row execute function public.auditar_ponto();

alter table public.pontos enable row level security;
alter table public.historico_pontos enable row level security;
revoke all on public.pontos, public.historico_pontos from anon, authenticated;
grant select on public.pontos to anon, authenticated;
grant insert, update, delete on public.pontos to authenticated;
grant select on public.historico_pontos to authenticated;

create policy "leitura publica" on public.pontos for select using (true);
create policy "editor cria" on public.pontos for insert to authenticated
  with check (public.pode_editar(cidade));
create policy "editor altera" on public.pontos for update to authenticated
  using (public.pode_editar(cidade)) with check (public.pode_editar(cidade));
create policy "editor exclui" on public.pontos for delete to authenticated
  using (public.pode_editar(cidade));
create policy "editor ve historico" on public.historico_pontos for select to authenticated
  using (public.pode_editar(cidade));
