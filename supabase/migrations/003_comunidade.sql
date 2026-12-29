-- Etapas comunitarias: locais, reivindicacoes, avaliacoes, favoritos,
-- roteiros, eventos, planos, cupons e metricas.

create table public.locais (
  id bigint generated always as identity primary key,
  cidade text not null,
  bairro text not null,
  tipo text not null default 'comercio'
    check (tipo in ('comercio', 'servico_publico')),
  nome text not null check (char_length(nome) between 2 and 120),
  categoria text not null check (char_length(categoria) <= 40),
  descricao text not null default '' check (char_length(descricao) <= 2000),
  endereco text not null check (char_length(endereco) between 5 and 200),
  telefone text check (char_length(telefone) <= 30),
  whatsapp text check (whatsapp ~ '^[0-9]{10,13}$'),
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180),
  abre time,
  fecha time,
  dias int[] not null default '{0,1,2,3,4,5,6}',
  aberto_24h boolean not null default false,
  status text not null default 'pendente'
    check (status in ('pendente', 'aprovado', 'rejeitado')),
  oficial boolean not null default false,
  atualizado_em timestamptz not null default now(),
  foreign key (cidade, bairro) references public.bairros (cidade, slug)
);

create table public.locais_donos (
  local_id bigint primary key references public.locais on delete cascade,
  dono uuid not null references auth.users on delete cascade
);

create table public.reivindicacoes (
  id bigint generated always as identity primary key,
  local_id bigint not null references public.locais on delete cascade,
  usuario uuid not null references auth.users on delete cascade,
  mensagem text not null default '' check (char_length(mensagem) <= 1000),
  status text not null default 'pendente'
    check (status in ('pendente', 'aprovado', 'rejeitado')),
  criado_em timestamptz not null default now(),
  resolvido_em timestamptz
);

create table public.avaliacoes (
  id bigint generated always as identity primary key,
  local_id bigint not null references public.locais on delete cascade,
  usuario uuid not null references auth.users on delete cascade,
  nota smallint not null check (nota between 1 and 5),
  comentario text not null default '' check (char_length(comentario) <= 1000),
  status text not null default 'aprovado'
    check (status in ('pendente', 'aprovado', 'rejeitado')),
  criado_em timestamptz not null default now(),
  unique (local_id, usuario)
);

create table public.favoritos (
  id bigint generated always as identity primary key,
  usuario uuid not null references auth.users on delete cascade,
  tipo text not null check (tipo in ('bairro', 'local')),
  cidade text not null,
  slug text,
  local_id bigint references public.locais on delete cascade,
  criado_em timestamptz not null default now(),
  unique nulls not distinct (usuario, tipo, cidade, slug, local_id),
  check (
    (tipo = 'bairro' and slug is not null and local_id is null)
    or (tipo = 'local' and slug is null and local_id is not null)
  ),
  foreign key (cidade, slug) references public.bairros (cidade, slug)
);

create table public.roteiros (
  id bigint generated always as identity primary key,
  usuario uuid not null references auth.users on delete cascade,
  cidade text not null,
  nome text not null check (char_length(nome) between 2 and 120),
  criado_em timestamptz not null default now()
);

create table public.roteiro_itens (
  roteiro_id bigint not null references public.roteiros on delete cascade,
  local_id bigint not null references public.locais on delete cascade,
  ordem smallint not null check (ordem between 1 and 50),
  primary key (roteiro_id, local_id),
  unique (roteiro_id, ordem)
);

create table public.eventos (
  id bigint generated always as identity primary key,
  cidade text not null,
  bairro text not null,
  nome text not null check (char_length(nome) between 2 and 120),
  descricao text not null default '' check (char_length(descricao) <= 2000),
  inicio timestamptz not null,
  fim timestamptz,
  endereco text check (char_length(endereco) <= 200),
  lat double precision check (lat between -90 and 90),
  lon double precision check (lon between -180 and 180),
  status text not null default 'pendente'
    check (status in ('pendente', 'aprovado', 'rejeitado')),
  oficial boolean not null default false,
  criado_por uuid references auth.users on delete set null,
  atualizado_em timestamptz not null default now(),
  foreign key (cidade, bairro) references public.bairros (cidade, slug),
  check (fim is null or fim >= inicio)
);

create table public.planos (
  id text primary key,
  nome text not null,
  destaque boolean not null default false,
  pin_personalizado boolean not null default false,
  verificado boolean not null default false,
  banner boolean not null default false,
  preco_centavos integer not null default 0 check (preco_centavos >= 0)
);

create table public.locais_planos (
  local_id bigint primary key references public.locais on delete cascade,
  plano_id text not null references public.planos (id),
  status text not null default 'ativo'
    check (status in ('ativo', 'tolerancia', 'suspenso', 'cancelado')),
  inicio_em timestamptz not null default now(),
  fim_em timestamptz
);

create table public.cupons (
  id bigint generated always as identity primary key,
  local_id bigint not null references public.locais on delete cascade,
  titulo text not null check (char_length(titulo) between 2 and 120),
  codigo text not null check (char_length(codigo) between 2 and 40),
  descricao text not null default '' check (char_length(descricao) <= 1000),
  valido_ate timestamptz not null,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (local_id, codigo)
);

create table public.metricas (
  id bigint generated always as identity primary key,
  local_id bigint not null references public.locais on delete cascade,
  tipo text not null
    check (tipo in ('visualizacao', 'whatsapp', 'telefone', 'rota', 'cupom')),
  janela text,
  criado_em timestamptz not null default now()
);

create table public.historico_locais (
  id bigint generated always as identity primary key,
  local_id bigint,
  acao text not null,
  dados jsonb not null,
  editado_por uuid,
  editado_em timestamptz not null default now()
);

insert into public.planos (id, nome, preco_centavos) values
  ('gratuito', 'Gratuito', 0),
  ('destaque', 'Destaque', 0),
  ('premium', 'Premium', 0)
on conflict (id) do nothing;

update public.planos
set destaque = true,
    pin_personalizado = true,
    banner = (id = 'premium')
where id in ('destaque', 'premium');

update public.planos
set verificado = true
where id = 'premium';

create function public.pode_gestionar_local(alvo bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.locais l
    left join public.locais_donos d on d.local_id = l.id
    where l.id = alvo
      and (
        exists (
          select 1 from public.perfis p
          where p.id = (select auth.uid())
            and (p.papel = 'admin'
              or (p.papel = 'gestor' and p.cidade = l.cidade))
        )
        or d.dono = (select auth.uid())
      )
  );
$$;

create function public.pode_gestionar_evento(alvo text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid())
      and (
        p.papel = 'admin'
        or (p.papel = 'gestor' and p.cidade = alvo)
      )
  );
$$;

create function public.marcar_local() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.atualizado_em := now();
  new.oficial := exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.papel = 'gestor'
  );
  if not exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.papel in ('admin', 'gestor')
  ) then
    new.status := 'pendente';
  end if;
  if tg_op = 'UPDATE' and not exists (
    select 1
    from public.perfis p
    where p.id = (select auth.uid())
      and (
        p.papel = 'admin'
        or (p.papel = 'gestor' and p.cidade = new.cidade)
      )
  ) and not exists (
    select 1
    from public.locais_donos d
    where d.local_id = new.id
      and d.dono = (select auth.uid())
  ) then
    raise exception 'sem permissao para editar o local'
      using errcode = '42501';
  end if;
  return new;
end $$;

create trigger antes_de_salvar_local before insert or update on public.locais
  for each row execute function public.marcar_local();

create function public.auditar_local() returns trigger
language plpgsql security definer set search_path = '' as $$
declare linha public.locais;
begin
  if tg_op = 'DELETE' then linha := old; else linha := new; end if;
  insert into public.historico_locais (local_id, acao, dados, editado_por)
  values (linha.id, tg_op, to_jsonb(linha), (select auth.uid()));
  return null;
end $$;

create trigger depois_de_mudar_local after insert or update or delete on public.locais
  for each row execute function public.auditar_local();

create function public.aprovar_reivindicacao() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'aprovado' and old.status is distinct from 'aprovado' then
    insert into public.locais_donos (local_id, dono)
    values (new.local_id, new.usuario)
    on conflict (local_id) do update set dono = excluded.dono;
  end if;
  if new.status in ('aprovado', 'rejeitado') and new.resolvido_em is null then
    new.resolvido_em := now();
  end if;
  return new;
end $$;

create trigger ao_resolver_reivindicacao before update on public.reivindicacoes
  for each row execute function public.aprovar_reivindicacao();

alter table public.locais enable row level security;
alter table public.locais_donos enable row level security;
alter table public.reivindicacoes enable row level security;
alter table public.avaliacoes enable row level security;
alter table public.favoritos enable row level security;
alter table public.roteiros enable row level security;
alter table public.roteiro_itens enable row level security;
alter table public.eventos enable row level security;
alter table public.planos enable row level security;
alter table public.locais_planos enable row level security;
alter table public.cupons enable row level security;
alter table public.metricas enable row level security;
alter table public.historico_locais enable row level security;

revoke all on
  public.locais, public.locais_donos, public.reivindicacoes,
  public.avaliacoes, public.favoritos, public.roteiros,
  public.roteiro_itens, public.eventos, public.planos,
  public.locais_planos, public.cupons, public.metricas,
  public.historico_locais
  from anon, authenticated;

grant select on
  public.locais, public.planos, public.locais_planos
  to anon, authenticated;
grant select on public.eventos, public.cupons to anon, authenticated;

create policy "locais publicos" on public.locais for select
  using (
    status = 'aprovado'
    or public.pode_gestionar_local(id)
  );
create policy "planos publicos" on public.planos for select using (true);
create policy "planos locais publicos" on public.locais_planos for select using (true);
create policy "eventos publicos" on public.eventos for select
  using (status = 'aprovado');
create policy "cupons publicos" on public.cupons for select
  using (
    ativo
    and valido_ate > now()
    and exists (
      select 1
      from public.locais_planos lp
      join public.planos p on p.id = lp.plano_id
      join public.locais l on l.id = lp.local_id
      where lp.local_id = cupons.local_id
        and lp.status = 'ativo'
        and p.id in ('destaque', 'premium')
        and l.status = 'aprovado'
    )
  );

grant insert, update, delete on public.locais to authenticated;
create policy "criar local" on public.locais for insert to authenticated
  with check (
    exists (
      select 1 from public.perfis p
      where p.id = (select auth.uid())
        and (p.papel in ('admin', 'gestor', 'lojista'))
    )
  );
create policy "editar local autorizado" on public.locais for update to authenticated
  using (true)
  with check (true);
create policy "excluir local autorizado" on public.locais for delete to authenticated
  using (public.pode_gestionar_local(id));

grant select, insert, update, delete on public.locais_donos to authenticated;
create policy "dono consultavel" on public.locais_donos for select to authenticated
  using (dono = (select auth.uid()) or exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.papel = 'admin'
  ));
create policy "admin gerencia donos" on public.locais_donos for all to authenticated
  using (exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.papel = 'admin'
  ))
  with check (exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.papel = 'admin'
  ));

grant select, insert, update on public.reivindicacoes to authenticated;
create policy "usuario cria reivindicacao" on public.reivindicacoes for insert to authenticated
  with check (usuario = (select auth.uid()));
create policy "usuario ve sua reivindicacao" on public.reivindicacoes for select to authenticated
  using (
    usuario = (select auth.uid())
    or exists (
      select 1 from public.perfis p
      where p.id = (select auth.uid()) and p.papel in ('admin', 'gestor')
    )
  );
create policy "admin ou gestor resolve reivindicacao"
  on public.reivindicacoes for update to authenticated
  using (exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.papel in ('admin', 'gestor')
  ))
  with check (exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.papel in ('admin', 'gestor')
  ));

grant select, insert, update, delete on public.avaliacoes to authenticated;
create policy "avaliacoes publicas" on public.avaliacoes for select
  using (status = 'aprovado');
create policy "usuario cria avaliacao" on public.avaliacoes for insert to authenticated
  with check (usuario = (select auth.uid()));
create policy "usuario altera avaliacao" on public.avaliacoes for update to authenticated
  using (usuario = (select auth.uid()));
create policy "usuario exclui avaliacao" on public.avaliacoes for delete to authenticated
  using (
    usuario = (select auth.uid())
    or exists (
      select 1 from public.perfis p
      where p.id = (select auth.uid()) and p.papel = 'admin'
    )
  );

grant select, insert, delete on public.favoritos to authenticated;
create policy "favoritos privados" on public.favoritos for all to authenticated
  using (usuario = (select auth.uid()))
  with check (usuario = (select auth.uid()));

grant select, insert, update, delete on public.roteiros to authenticated;
create policy "roteiros privados" on public.roteiros for all to authenticated
  using (usuario = (select auth.uid()))
  with check (usuario = (select auth.uid()));

grant select, insert, update, delete on public.roteiro_itens to authenticated;
create policy "itens dos roteiros privados" on public.roteiro_itens for all to authenticated
  using (exists (
    select 1 from public.roteiros r
    where r.id = roteiro_id and r.usuario = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.roteiros r
    where r.id = roteiro_id and r.usuario = (select auth.uid())
  ));

grant select, insert, update, delete on public.eventos to authenticated;
create policy "criar evento" on public.eventos for insert to authenticated
  with check (public.pode_gestionar_evento(cidade));
create policy "editar evento" on public.eventos for update to authenticated
  using (public.pode_gestionar_evento(cidade))
  with check (public.pode_gestionar_evento(cidade));
create policy "excluir evento" on public.eventos for delete to authenticated
  using (public.pode_gestionar_evento(cidade));

grant select, insert, update, delete on public.locais_planos to authenticated;
create policy "gestor altera plano local" on public.locais_planos for all to authenticated
  using (public.pode_gestionar_local(local_id))
  with check (public.pode_gestionar_local(local_id));

grant select, insert, update, delete on public.cupons to authenticated;
create policy "gestor altera cupom" on public.cupons for all to authenticated
  using (public.pode_gestionar_local(local_id))
  with check (public.pode_gestionar_local(local_id));

grant select, insert on public.metricas to authenticated;
create policy "metricas privadas" on public.metricas for select to authenticated
  using (public.pode_gestionar_local(local_id));
create policy "registrar metrica" on public.metricas for insert to anon, authenticated
  with check (true);
grant insert on public.metricas to anon;

grant select on public.historico_locais to authenticated;
create policy "auditoria local" on public.historico_locais for select to authenticated
  using (exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.papel = 'admin'
  ));
