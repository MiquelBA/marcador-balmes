-- Reaccions (GIFs de GIPHY i missatges ràpids) que l'administrador envia a tots els mòbils.
-- Canvi additiu: columnes i funcions noves; res del que ja existeix canvia.

alter table public.matches
  add column if not exists reaction jsonb,
  add column if not exists reaction_seq int not null default 0,
  add column if not exists reaction_at timestamptz;

-- Preferits de cada equip (GIFs o missatges)
create table if not exists public.reaction_favorites (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  kind text not null check (kind in ('gif', 'text')),
  giphy_id text,
  url text,
  preview_url text,
  title text not null default '',
  text text,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists reaction_favorites_team_idx on public.reaction_favorites(team_id, position);
alter table public.reaction_favorites enable row level security;
drop policy if exists "Preferits visibles per tothom" on public.reaction_favorites;
create policy "Preferits visibles per tothom" on public.reaction_favorites for select using (true);

-- Validació d'una reacció: només GIFs de GIPHY i textos curts
create or replace function public._valid_reaction(r jsonb)
returns boolean language sql immutable set search_path = public as $$
  select case r->>'kind'
    when 'gif' then coalesce(r->>'url', '') ~ '^https://media[0-9]*\.giphy\.com/'
                    and length(coalesce(r->>'text', '')) <= 40
    when 'text' then length(coalesce(r->>'text', '')) between 1 and 40
                    and length(coalesce(r->>'emoji', '')) <= 16
    else false end
$$;

-- Enviar una reacció a tots els mòbils (com a màxim una cada 3 segons)
create or replace function public.admin_react(p_match_id uuid, p_pin text, p_reaction jsonb)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare m matches;
begin
  m := _check_pin_match(p_match_id, p_pin);
  if not _valid_reaction(p_reaction) then raise exception 'Reacció no vàlida'; end if;
  if m.reaction_at is not null and m.reaction_at > now() - interval '3 seconds' then
    raise exception 'Espera un moment abans d''enviar-ne una altra';
  end if;
  update matches set reaction = p_reaction, reaction_seq = reaction_seq + 1, reaction_at = now()
  where id = p_match_id;
end $$;

-- Afegir / treure preferits
create or replace function public.admin_add_favorite(p_team_slug text, p_pin text, p_fav jsonb)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare t uuid; new_id uuid; pos int;
begin
  select id into t from teams where slug = p_team_slug;
  if t is null then raise exception 'Equip no trobat'; end if;
  perform _check_pin_team(t, p_pin);
  if not _valid_reaction(p_fav) then raise exception 'Preferit no vàlid'; end if;
  if (select count(*) from reaction_favorites where team_id = t) >= 60 then raise exception 'Màxim 60 preferits'; end if;
  select coalesce(max(position), 0) + 1 into pos from reaction_favorites where team_id = t;
  insert into reaction_favorites(team_id, kind, giphy_id, url, preview_url, title, text, position)
  values (t, p_fav->>'kind', p_fav->>'id', p_fav->>'url', p_fav->>'preview', left(coalesce(p_fav->>'title', ''), 80),
          coalesce(nullif(p_fav->>'emoji', '') || ' ', '') || coalesce(p_fav->>'text', ''), pos)
  returning id into new_id;
  return new_id;
end $$;

create or replace function public.admin_remove_favorite(p_team_slug text, p_pin text, p_fav_id uuid)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare t uuid;
begin
  select id into t from teams where slug = p_team_slug;
  if t is null then raise exception 'Equip no trobat'; end if;
  perform _check_pin_team(t, p_pin);
  delete from reaction_favorites where id = p_fav_id and team_id = t;
end $$;

grant execute on function public.admin_react(uuid, text, jsonb) to anon, authenticated;
grant execute on function public.admin_add_favorite(text, text, jsonb) to anon, authenticated;
grant execute on function public.admin_remove_favorite(text, text, uuid) to anon, authenticated;
revoke all on function public._valid_reaction(jsonb) from public, anon, authenticated;
