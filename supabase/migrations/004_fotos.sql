-- Fotos moderadas e armazenamento publico controlado.

create table public.fotos (
  id bigint generated always as identity primary key,
  cidade text not null,
  bairro text,
  local_id bigint references public.locais on delete cascade,
  usuario uuid references auth.users on delete set null,
  arquivo text not null,
  legenda text not null default '' check (char_length(legenda) <= 300),
  credito text not null default '' check (char_length(credito) <= 300),
  status text not null default 'pendente'
    check (status in ('pendente', 'aprovado', 'rejeitado')),
  criado_em timestamptz not null default now(),
  foreign key (cidade, bairro) references public.bairros (cidade, slug),
  check (
    (bairro is not null and local_id is null)
    or (bairro is null and local_id is not null)
  )
);

create table public.historico_fotos (
  id bigint generated always as identity primary key,
  foto_id bigint,
  acao text not null,
  dados jsonb not null,
  editado_por uuid,
  editado_em timestamptz not null default now()
);

create function public.auditar_foto() returns trigger
language plpgsql security definer set search_path = '' as $$
declare linha public.fotos;
begin
  if tg_op = 'DELETE' then linha := old; else linha := new; end if;
  insert into public.historico_fotos (foto_id, acao, dados, editado_por)
  values (linha.id, tg_op, to_jsonb(linha), (select auth.uid()));
  return null;
end $$;

create trigger depois_de_mudar_foto after insert or update or delete on public.fotos
  for each row execute function public.auditar_foto();

alter table public.fotos enable row level security;
alter table public.historico_fotos enable row level security;

revoke all on public.fotos, public.historico_fotos from anon, authenticated;
grant select on public.fotos to anon, authenticated;
grant insert, update, delete on public.fotos to authenticated;
grant select on public.historico_fotos to authenticated;

create policy "fotos publicas" on public.fotos for select
  using (status = 'aprovado');

create policy "usuario envia foto" on public.fotos for insert to authenticated
  with check (
    usuario = (select auth.uid())
    and (
      (bairro is not null and public.pode_editar(cidade))
      or (local_id is not null and public.pode_gestionar_local(local_id))
    )
  );

create policy "moderador altera foto" on public.fotos for update to authenticated
  using (
    public.pode_editar(cidade)
    or (local_id is not null and public.pode_gestionar_local(local_id))
  )
  with check (
    public.pode_editar(cidade)
    or (local_id is not null and public.pode_gestionar_local(local_id))
  );

create policy "moderador exclui foto" on public.fotos for delete to authenticated
  using (
    public.pode_editar(cidade)
    or (local_id is not null and public.pode_gestionar_local(local_id))
  );

create policy "auditoria fotos" on public.historico_fotos for select to authenticated
  using (exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.papel = 'admin'
  ));

do $$
begin
  if to_regnamespace('storage') is not null then
    execute $storage$
      insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values (
        'fotos',
        'fotos',
        true,
        5242880,
        array['image/jpeg', 'image/png', 'image/webp']
      )
      on conflict (id) do update set
        public = excluded.public,
        file_size_limit = excluded.file_size_limit,
        allowed_mime_types = excluded.allowed_mime_types
    $storage$;

    execute $storage$
      create policy "fotos publicas no storage"
      on storage.objects for select
      using (bucket_id = 'fotos')
    $storage$;

    execute $storage$
      create policy "usuarios autenticados enviam fotos"
      on storage.objects for insert to authenticated
      with check (bucket_id = 'fotos')
    $storage$;
  end if;
end $$;
