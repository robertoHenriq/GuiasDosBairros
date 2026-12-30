-- Controle editorial de destaque e posição do ranking dos locais.
alter table public.locais
  add column if not exists em_destaque boolean not null default false,
  add column if not exists ordem_destaque smallint
    check (ordem_destaque is null or ordem_destaque between 1 and 999),
  add column if not exists rotulo_destaque text
    check (rotulo_destaque is null or char_length(rotulo_destaque) between 1 and 40);

alter table public.pontos
  add column if not exists em_destaque boolean not null default false,
  add column if not exists ordem_destaque smallint
    check (ordem_destaque is null or ordem_destaque between 1 and 999),
  add column if not exists rotulo_destaque text
    check (rotulo_destaque is null or char_length(rotulo_destaque) between 1 and 40);

create index if not exists locais_destaques_idx
  on public.locais (cidade, ordem_destaque, nome)
  where em_destaque and status = 'aprovado';
create index if not exists pontos_destaques_idx
  on public.pontos (cidade, bairro, ordem_destaque, nome)
  where em_destaque;

-- Alterar os controles de destaque também protege o registro contra uma importação futura.
create or replace function public.marcar_manual() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and
     (new.nome, new.categoria, new.descricao, new.endereco, new.telefone, new.whatsapp, new.lat, new.lon,
      new.site, new.instagram, new.imagem, new.abre, new.fecha, new.em_destaque, new.ordem_destaque,
      new.rotulo_destaque)
     is distinct from
     (old.nome, old.categoria, old.descricao, old.endereco, old.telefone, old.whatsapp, old.lat, old.lon,
      old.site, old.instagram, old.imagem, old.abre, old.fecha, old.em_destaque, old.ordem_destaque,
      old.rotulo_destaque) then
    new.origem := 'manual';
  end if;
  return new;
end $$;
