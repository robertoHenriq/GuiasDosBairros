-- Etapa 2 (parte 1): perfis, conteúdo oficial dos bairros e histórico.
-- Cole no SQL Editor do Supabase e execute uma única vez.

create table public.bairros (
  cidade text not null,
  slug text not null,
  nome text not null,
  primary key (cidade, slug)
);

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  papel text not null default 'usuario' check (papel in ('admin', 'gestor', 'lojista', 'usuario')),
  cidade text -- obrigatório para gestor: a cidade que ele pode editar
);

-- Leitura pública: não guarda quem editou (RNF15).
create table public.conteudo_bairro (
  cidade text not null,
  slug text not null,
  descricao text check (char_length(descricao) <= 1000),
  historia text check (char_length(historia) <= 20000),
  curiosidades text[] not null default '{}',
  zona text check (char_length(zona) <= 40),
  oficial boolean not null default false,
  atualizado_em timestamptz not null default now(),
  primary key (cidade, slug),
  foreign key (cidade, slug) references public.bairros (cidade, slug)
);

create table public.historico_conteudo (
  id bigint generated always as identity primary key,
  cidade text not null,
  slug text not null,
  dados jsonb not null,
  editado_por uuid,
  editado_em timestamptz not null default now()
);

create function public.pode_editar(alvo text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid())
      and (p.papel = 'admin' or (p.papel = 'gestor' and p.cidade = alvo))
  );
$$;

create function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id) values (new.id);
  return new;
end $$;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_perfil();

-- Selo de conteúdo oficial (RF14): definido pelo banco, não pelo formulário.
create function public.marcar_edicao() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.atualizado_em := now();
  new.oficial := exists (
    select 1 from public.perfis p where p.id = (select auth.uid()) and p.papel = 'gestor');
  return new;
end $$;
create trigger antes_de_salvar before insert or update on public.conteudo_bairro
  for each row execute function public.marcar_edicao();

-- Histórico de versões (RN08): cada gravação gera uma cópia.
create function public.registrar_historico() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.historico_conteudo (cidade, slug, dados, editado_por)
  values (new.cidade, new.slug, to_jsonb(new), (select auth.uid()));
  return null;
end $$;
create trigger depois_de_salvar after insert or update on public.conteudo_bairro
  for each row execute function public.registrar_historico();

alter table public.bairros enable row level security;
alter table public.perfis enable row level security;
alter table public.conteudo_bairro enable row level security;
alter table public.historico_conteudo enable row level security;

revoke all on public.bairros, public.perfis, public.conteudo_bairro, public.historico_conteudo
  from anon, authenticated;
grant select on public.bairros, public.conteudo_bairro to anon, authenticated;
grant insert, update on public.conteudo_bairro to authenticated;
grant select on public.perfis, public.historico_conteudo to authenticated;

create policy "leitura publica" on public.bairros for select using (true);
create policy "leitura publica" on public.conteudo_bairro for select using (true);
create policy "ver o proprio perfil" on public.perfis for select to authenticated
  using (id = (select auth.uid()));
create policy "editor cria" on public.conteudo_bairro for insert to authenticated
  with check (public.pode_editar(cidade));
create policy "editor altera" on public.conteudo_bairro for update to authenticated
  using (public.pode_editar(cidade)) with check (public.pode_editar(cidade));
create policy "editor ve historico" on public.historico_conteudo for select to authenticated
  using (public.pode_editar(cidade));
