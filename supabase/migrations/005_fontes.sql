-- Rastros publicos das fontes dos pontos de interesse.
alter table public.pontos
  add column if not exists fonte text,
  add column if not exists licenca text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'pontos_fonte_tamanho' and conrelid = 'public.pontos'::regclass
  ) then
    alter table public.pontos
      add constraint pontos_fonte_tamanho check (fonte is null or char_length(fonte) <= 500);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'pontos_licenca_tamanho' and conrelid = 'public.pontos'::regclass
  ) then
    alter table public.pontos
      add constraint pontos_licenca_tamanho check (licenca is null or char_length(licenca) <= 100);
  end if;
end $$;

create unique index if not exists pontos_fonte_unica
  on public.pontos (fonte)
  where fonte is not null;
