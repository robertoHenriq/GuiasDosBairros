-- Correções de permissão sobre a 003/004 e campos do guia comercial.
-- Execute uma única vez no SQL Editor, depois das migrações 001 a 005.

-- ========== Campos do guia comercial ==========
alter table public.locais
  add column if not exists site text check (site ~ '^https://[^\s]+$' and char_length(site) <= 300),
  add column if not exists instagram text check (instagram ~ '^https://(www\.)?instagram\.com/[A-Za-z0-9_.]{1,30}/?$'),
  add column if not exists imagem text check (imagem ~ '^https://[^\s]+$' and char_length(imagem) <= 500);

-- ========== Planos: só o administrador define (antes o dono se dava "premium") ==========
drop policy "gestor altera plano local" on public.locais_planos;
create policy "admin define planos" on public.locais_planos for all to authenticated
  using (exists (select 1 from public.perfis p where p.id = (select auth.uid()) and p.papel = 'admin'))
  with check (exists (select 1 from public.perfis p where p.id = (select auth.uid()) and p.papel = 'admin'));

-- ========== Locais: gestor de outra cidade não toma nem aprova o local ==========
create or replace function public.marcar_local() returns trigger
language plpgsql security definer set search_path = '' as $$
declare quem uuid := (select auth.uid()); editor boolean;
begin
  new.atualizado_em := now();
  if quem is null then return new; end if; -- SQL Editor: vale o que foi informado
  editor := public.pode_editar(case when tg_op = 'UPDATE' then old.cidade else new.cidade end);
  if tg_op = 'UPDATE' then
    if not editor and not exists (select 1 from public.locais_donos d where d.local_id = old.id and d.dono = quem) then
      raise exception 'sem permissao para editar o local' using errcode = '42501';
    end if;
    if not exists (select 1 from public.perfis p where p.id = quem and p.papel = 'admin') then
      new.cidade := old.cidade;
    end if;
  end if;
  new.oficial := editor and exists (select 1 from public.perfis p where p.id = quem and p.papel = 'gestor');
  if not editor then new.status := 'pendente'; end if;
  return new;
end $$;

-- ========== Reivindicações: só o editor da cidade do local ==========
drop policy "usuario cria reivindicacao" on public.reivindicacoes;
drop policy "usuario ve sua reivindicacao" on public.reivindicacoes;
drop policy "admin ou gestor resolve reivindicacao" on public.reivindicacoes;
create function public.editor_do_local(alvo bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.locais l where l.id = alvo and public.pode_editar(l.cidade));
$$;
create policy "usuario cria reivindicacao" on public.reivindicacoes for insert to authenticated
  with check (usuario = (select auth.uid()) and status = 'pendente');
create policy "usuario ve sua reivindicacao" on public.reivindicacoes for select to authenticated
  using (usuario = (select auth.uid()) or public.editor_do_local(local_id));
create policy "editor resolve reivindicacao" on public.reivindicacoes for update to authenticated
  using (public.editor_do_local(local_id)) with check (public.editor_do_local(local_id));

-- ========== Avaliações: autor não desfaz moderação; dono não se avalia ==========
create function public.proteger_avaliacao() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;
  if tg_op = 'UPDATE' then
    if not public.editor_do_local(old.local_id) then
      new.status := old.status; new.local_id := old.local_id; new.usuario := old.usuario;
    end if;
  else
    if exists (select 1 from public.locais_donos d where d.local_id = new.local_id and d.dono = (select auth.uid())) then
      raise exception 'O dono não avalia o próprio negócio.' using errcode = '42501';
    end if;
    new.status := 'aprovado';
  end if;
  return new;
end $$;
create trigger antes_de_salvar before insert or update on public.avaliacoes
  for each row execute function public.proteger_avaliacao();
drop policy "usuario exclui avaliacao" on public.avaliacoes;
create policy "usuario exclui avaliacao" on public.avaliacoes for delete to authenticated
  using ((usuario = (select auth.uid()) and status <> 'rejeitado') or public.editor_do_local(local_id));

-- ========== Fotos: só o editor aprova ==========
create function public.editor_da_foto(alvo_cidade text, alvo_local bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select case when alvo_local is null then public.pode_editar(alvo_cidade)
              else public.editor_do_local(alvo_local) end;
$$;
create function public.proteger_foto() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;
  if not public.editor_da_foto(new.cidade, new.local_id) then new.status := 'pendente'; end if;
  return new;
end $$;
create trigger antes_de_salvar before insert or update on public.fotos
  for each row execute function public.proteger_foto();

create function public.pode_enviar_arquivo() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis p where p.id = (select auth.uid()) and p.papel in ('admin', 'gestor'))
      or exists (select 1 from public.locais_donos d where d.dono = (select auth.uid()));
$$;
do $$
begin
  if to_regnamespace('storage') is not null then
    execute 'drop policy if exists "usuarios autenticados enviam fotos" on storage.objects';
    execute $p$create policy "editores e donos enviam fotos" on storage.objects for insert to authenticated
      with check (bucket_id = 'fotos' and public.pode_enviar_arquivo())$p$;
  end if;
end $$;
