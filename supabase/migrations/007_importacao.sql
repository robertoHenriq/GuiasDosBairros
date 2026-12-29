-- Importação em lote. Execute uma vez, depois da 006.
alter table public.locais
  add column if not exists origem text not null default 'manual' check (origem in ('manual', 'importado')),
  add column if not exists place_id text unique check (char_length(place_id) <= 300),
  add column if not exists facebook text check (facebook ~ '^https://(www\.)?facebook\.com/\S+$' and char_length(facebook) <= 300),
  add column if not exists nota numeric(2,1) check (nota between 0 and 5),
  add column if not exists total_avaliacoes int check (total_avaliacoes >= 0),
  add column if not exists horario_texto text check (char_length(horario_texto) <= 500);

-- Registro importado que uma pessoa edita passa a ser manual (a importação não mexe mais).
create function public.marcar_manual() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and
     (new.nome, new.categoria, new.descricao, new.endereco, new.telefone, new.whatsapp, new.lat, new.lon,
      new.site, new.instagram, new.imagem, new.abre, new.fecha)
     is distinct from
     (old.nome, old.categoria, old.descricao, old.endereco, old.telefone, old.whatsapp, old.lat, old.lon,
      old.site, old.instagram, old.imagem, old.abre, old.fecha) then
    new.origem := 'manual';
  end if;
  return new;
end $$;
create trigger marcar_manual before update on public.locais
  for each row execute function public.marcar_manual();

create function public.chave_nome(nome text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(
    translate(lower(nome), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'),
    '\m(farmacia|drogaria|restaurante|supermercado|mercadinho|mercado|oficina|lanchonete|de|da|do|e)\M', ' ', 'g'),
    '[^a-z0-9]+', '', 'g');
$$;

create function public.importar_empresas(p_cidade text, itens jsonb, aprovar boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  i jsonb; alvo public.locais; protegido boolean;
  v_lat double precision; v_lon double precision; v_place text; v_chave text;
  novas int := 0; atualizadas int := 0; protegidas int := 0; ignoradas int := 0;
begin
  for i in select * from jsonb_array_elements(itens) loop
    begin
      v_lat := (i->>'lat')::double precision; v_lon := (i->>'lon')::double precision;
      v_place := nullif(i->>'placeId', ''); v_chave := public.chave_nome(i->>'nome');
      alvo := null;
      if v_place is not null then
        select * into alvo from public.locais where place_id = v_place;
      end if;
      if alvo.id is null then -- mesmo nome a menos de 150 m
        select * into alvo from public.locais l
        where l.cidade = p_cidade and (v_place is null or l.place_id is null)
          and abs(l.lat - v_lat) < 0.002 and abs(l.lon - v_lon) < 0.002
          and sqrt(power((l.lat - v_lat) * 111320, 2) + power((l.lon - v_lon) * 111320 * cos(radians(v_lat)), 2)) < 150
          and v_chave <> '' and (public.chave_nome(l.nome) = v_chave
            or (least(char_length(v_chave), char_length(public.chave_nome(l.nome))) >= 5
                and (strpos(public.chave_nome(l.nome), v_chave) > 0 or strpos(v_chave, public.chave_nome(l.nome)) > 0)))
        order by l.origem desc, l.id limit 1; -- "manual" primeiro
      end if;

      if alvo.id is null then
        insert into public.locais (cidade, bairro, nome, categoria, endereco, telefone, lat, lon, status, origem,
          place_id, site, instagram, facebook, imagem, nota, total_avaliacoes, horario_texto)
        values (p_cidade, i->>'bairro', i->>'nome', i->>'categoria', i->>'endereco', i->>'telefone', v_lat, v_lon,
          case when aprovar then 'aprovado' else 'pendente' end, 'importado', v_place, i->>'site', i->>'instagram',
          i->>'facebook', i->>'imagem', (i->>'nota')::numeric, (i->>'avaliacoes')::numeric::int, i->>'horario');
        novas := novas + 1;
        continue;
      end if;

      protegido := alvo.origem = 'manual'
        or exists (select 1 from public.locais_planos p where p.local_id = alvo.id and p.plano_id <> 'gratuito'
                   and p.status in ('ativo', 'tolerancia'));
      if protegido then
        -- parceira: só preenche o que está vazio
        update public.locais set
          place_id = coalesce(place_id, v_place), telefone = coalesce(telefone, i->>'telefone'),
          site = coalesce(site, i->>'site'), instagram = coalesce(instagram, i->>'instagram'),
          facebook = coalesce(facebook, i->>'facebook'), imagem = coalesce(imagem, i->>'imagem'),
          nota = coalesce(nota, (i->>'nota')::numeric),
          total_avaliacoes = coalesce(total_avaliacoes, (i->>'avaliacoes')::numeric::int),
          horario_texto = coalesce(horario_texto, i->>'horario')
        where id = alvo.id;
        protegidas := protegidas + 1;
      else
        update public.locais set
          place_id = coalesce(v_place, place_id), nome = i->>'nome', endereco = i->>'endereco',
          telefone = coalesce(i->>'telefone', telefone), site = coalesce(i->>'site', site),
          instagram = coalesce(i->>'instagram', instagram), facebook = coalesce(i->>'facebook', facebook),
          imagem = coalesce(i->>'imagem', imagem), nota = coalesce((i->>'nota')::numeric, nota),
          total_avaliacoes = coalesce((i->>'avaliacoes')::numeric::int, total_avaliacoes),
          horario_texto = coalesce(i->>'horario', horario_texto)
        where id = alvo.id;
        atualizadas := atualizadas + 1;
      end if;
    exception when data_exception or integrity_constraint_violation then
      ignoradas := ignoradas + 1; -- um registro ruim não derruba o lote
    end;
  end loop;
  return jsonb_build_object('novas', novas, 'atualizadas', atualizadas, 'protegidas', protegidas, 'ignoradas', ignoradas);
end $$;
revoke execute on function public.importar_empresas(text, jsonb, boolean) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.importar_empresas(text, jsonb, boolean) to service_role';
  end if;
end $$;
