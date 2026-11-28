-- Jocs per als pares (La Pissarra) amb rànquings. Canvi additiu.

-- Plantilla de l'equip (només nom de pila i dorsal)
create table if not exists public.roster (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  name text not null check (length(name) between 1 and 20),
  number int not null check (number between 0 and 99),
  active boolean not null default true,
  unique (team_id, number)
);
alter table public.roster enable row level security;
drop policy if exists "Plantilla visible" on public.roster;
create policy "Plantilla visible" on public.roster for select using (true);

-- Jugadors (pares) amb sobrenom; el token només el coneix el mòbil del jugador
create table if not exists public.game_players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  nickname text not null check (length(nickname) between 2 and 20),
  family text check (family is null or length(family) <= 30),
  token_hash text not null,
  created_at timestamptz not null default now(),
  unique (team_id, nickname)
);
alter table public.game_players enable row level security;   -- sense política: només via funcions

create table if not exists public.game_scores (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  player_id uuid not null references public.game_players(id) on delete cascade,
  game text not null check (game in ('pissarra')),
  score int not null check (score >= 0),
  rounds int not null check (rounds >= 0),
  duration_ms int not null check (duration_ms >= 0),
  created_at timestamptz not null default now()
);
create index if not exists game_scores_rank_idx on public.game_scores(team_id, game, created_at desc);
alter table public.game_scores enable row level security;      -- lectura via funció de rànquing

-- Registrar un jugador: torna l'id i un token secret (es guarda al mòbil)
create or replace function public.game_register(p_team_slug text, p_nickname text, p_family text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare t uuid; tok text; pid uuid; nick text := btrim(p_nickname);
begin
  select id into t from teams where slug = p_team_slug;
  if t is null then raise exception 'Equip no trobat'; end if;
  if length(nick) < 2 or length(nick) > 20 then raise exception 'El sobrenom ha de tenir entre 2 i 20 lletres'; end if;
  if exists (select 1 from game_players where team_id = t and lower(nickname) = lower(nick)) then
    raise exception 'Aquest sobrenom ja existeix. Tria''n un altre!';
  end if;
  tok := encode(gen_random_bytes(18), 'hex');
  insert into game_players(team_id, nickname, family, token_hash)
  values (t, nick, nullif(btrim(coalesce(p_family, '')), ''), crypt(tok, gen_salt('bf', 6)))
  returning id into pid;
  return jsonb_build_object('id', pid, 'token', tok, 'nickname', nick);
end $$;

-- Puntuació màxima possible a La Pissarra amb N rondes (per evitar trampes)
create or replace function public._pissarra_max(n int)
returns int language sql immutable set search_path = public as $$
  -- ronda k: (k+2) passades × (10 punts + 10 de rapidesa) + 25·k de bonus
  select coalesce(sum((k + 2) * 20 + 25 * k), 0)::int from generate_series(1, greatest(n, 0)) k
$$;

create or replace function public.game_submit(p_player uuid, p_token text, p_game text, p_score int, p_rounds int, p_duration_ms int)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare pl game_players; best_day int; rank_day int;
begin
  select * into pl from game_players where id = p_player;
  if not found or pl.token_hash <> crypt(p_token, pl.token_hash) then raise exception 'Jugador no vàlid'; end if;
  if p_game <> 'pissarra' then raise exception 'Joc no vàlid'; end if;
  if p_rounds < 0 or p_rounds > 60 or p_score < 0 or p_score > _pissarra_max(p_rounds + 1) then raise exception 'Puntuació no vàlida'; end if;
  if p_duration_ms < p_rounds * 2500 then raise exception 'Puntuació no vàlida'; end if;
  if exists (select 1 from game_scores where player_id = p_player and created_at > now() - interval '8 seconds') then
    raise exception 'Espera un moment';
  end if;
  insert into game_scores(team_id, player_id, game, score, rounds, duration_ms)
  values (pl.team_id, p_player, p_game, p_score, p_rounds, p_duration_ms);
  select max(score) into best_day from game_scores
    where player_id = p_player and game = p_game and created_at >= date_trunc('day', now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid';
  return jsonb_build_object('best_today', best_day);
end $$;

-- Rànquing: millor puntuació de cada jugador al període (setmana o històric)
create or replace function public.game_leaderboard(p_team_slug text, p_game text, p_period text, p_limit int default 20)
returns table(pos int, nickname text, family text, score int, rounds int, player_id uuid)
language sql stable security definer set search_path = public as $$
  with t as (select id from teams where slug = p_team_slug),
  since as (
    select case p_period
      when 'day' then date_trunc('day', now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid'
      when 'week' then date_trunc('week', now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid'
      else '-infinity'::timestamptz   -- històric
    end as d),
  best as (
    select distinct on (s.player_id) s.player_id, s.score, s.rounds, s.created_at
    from game_scores s, t, since
    where s.team_id = t.id and s.game = p_game and s.created_at >= since.d
    order by s.player_id, s.score desc, s.created_at asc)
  select (row_number() over (order by b.score desc, b.created_at asc))::int, p.nickname, p.family, b.score, b.rounds, b.player_id
  from best b join game_players p on p.id = b.player_id
  order by 1 limit least(greatest(p_limit, 1), 100)
$$;

grant execute on function public.game_register(text, text, text) to anon, authenticated;
grant execute on function public.game_submit(uuid, text, text, int, int, int) to anon, authenticated;
grant execute on function public.game_leaderboard(text, text, text, int) to anon, authenticated;
revoke all on function public._pissarra_max(int) from public, anon, authenticated;
