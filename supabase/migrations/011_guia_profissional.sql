alter table public.conteudo_bairro
  add column if not exists bandeira text
    check (bandeira is null or char_length(bandeira) <= 500),
  add column if not exists fotos jsonb not null default '[]'::jsonb;

alter table public.locais
  add column if not exists ativo boolean not null default true,
  add column if not exists plano text not null default 'basico'
    check (plano in ('basico', 'destaque', 'premium')),
  add column if not exists foto text
    check (foto is null or (foto ~ '^https://' and char_length(foto) <= 500));

update public.locais set ativo = true where ativo is null;

create index if not exists locais_bairro_comercio_idx
  on public.locais (cidade, bairro, ativo, status)
  where tipo = 'comercio';

create function public.proteger_monetizacao_local() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and not exists (
       select 1 from public.perfis
       where id = (select auth.uid()) and papel = 'admin'
     )
     and not public.pode_editar(new.cidade)
     and tg_op = 'UPDATE'
     and (new.ativo, new.plano, new.em_destaque, new.ordem_destaque, new.rotulo_destaque)
       is distinct from
         (old.ativo, old.plano, old.em_destaque, old.ordem_destaque, old.rotulo_destaque)
  then
    raise exception 'destaque, plano e ativo são definidos por um administrador'
      using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists antes_proteger_monetizacao on public.locais;
create trigger antes_proteger_monetizacao before insert or update on public.locais
  for each row execute function public.proteger_monetizacao_local();

drop policy if exists "locais publicos" on public.locais;
create policy "locais publicos" on public.locais for select
  using (
    (status = 'aprovado' and ativo)
    or public.pode_gestionar_local(id)
  );
