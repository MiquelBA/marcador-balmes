-- 005: Planxa el dorsal! (substitueix 004; additiu) (additiu: no canvia res del marcador ni de la Pissarra)
alter table public.game_scores drop constraint if exists game_scores_game_check;
alter table public.game_scores add constraint game_scores_game_check check (game in ('pissarra', 'crush', 'planxa'));

create or replace function public.game_submit(p_player uuid, p_token text, p_game text, p_score int, p_rounds int, p_duration_ms int)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare pl game_players; best_day int;
begin
  select * into pl from game_players where id = p_player;
  if not found or pl.token_hash <> crypt(p_token, pl.token_hash) then raise exception 'Jugador no vàlid'; end if;
  if p_game = 'pissarra' then
    if p_rounds < 0 or p_rounds > 60 or p_score < 0 or p_score > _pissarra_max(p_rounds + 1) then raise exception 'Puntuació no vàlida'; end if;
    if p_duration_ms < p_rounds * 2500 then raise exception 'Puntuació no vàlida'; end if;
  elsif p_game = 'crush' then
    -- rounds = moviments fets. Límits generosos però impossibles de fer trampa a mà.
    if p_duration_ms < 15000 or p_duration_ms > 30 * 60000 then raise exception 'Puntuació no vàlida'; end if;
    if p_rounds < 0 or p_rounds > p_duration_ms / 400 then raise exception 'Puntuació no vàlida'; end if;
    if p_score < 0 or p_score > p_rounds * 4000 or p_score > (p_duration_ms / 1000) * 1500 then raise exception 'Puntuació no vàlida'; end if;
  elsif p_game = 'planxa' then
    -- rounds = equips completats; cada equip necessita com a mínim ~1,5 s (5 tocs)
    if p_duration_ms < 5000 or p_duration_ms > 30 * 60000 then raise exception 'Puntuació no vàlida'; end if;
    if p_rounds < 0 or p_rounds * 1500 > p_duration_ms then raise exception 'Puntuació no vàlida'; end if;
    if p_score < 0 or p_score > (p_rounds + 1) * 4000 then raise exception 'Puntuació no vàlida'; end if;
  else
    raise exception 'Joc no vàlid';
  end if;
  if exists (select 1 from game_scores where player_id = p_player and created_at > now() - interval '8 seconds') then
    raise exception 'Espera un moment';
  end if;
  insert into game_scores(team_id, player_id, game, score, rounds, duration_ms)
  values (pl.team_id, p_player, p_game, p_score, p_rounds, p_duration_ms);
  select max(score) into best_day from game_scores
    where player_id = p_player and game = p_game and created_at >= date_trunc('day', now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid';
  return jsonb_build_object('best_today', best_day);
end $$;
