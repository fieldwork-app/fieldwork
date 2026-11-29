-- SPIKE 3 OF EXPERIMENT 233: two additions to the drafted model, joining by token and team chat. 2026-11-28.
-- Not in docs/experiments/233/game-model.sql. Run on the local Supabase stack only.

-- ── Joining by token ───────────────────────────────────────────────────────────────────────────────────────────────
-- Only the facilitator has an account with a password. The facilitator makes one seat per person-to-be: a team, a role
-- and a random token. Only the token's SHA-256 is stored; the token itself is returned once, to the facilitator, who
-- hands it to the player with the link. A player signs in anonymously and redeems the token; the team and role come
-- from the seat, never from the caller.
--
-- A SECOND REDEMPTION OF THE SAME TOKEN, by a different anonymous user, moves the seat to that user: a player on a new
-- device gets back in, and the old device loses access at once. Their moves stay attributed to the membership (and to
-- the user id that made them). Each redemption is kept in seat_redemption. A user who already holds another seat in
-- the mission cannot take this one. The same user redeeming again changes nothing.

create table game.seat (
  id           uuid primary key default gen_random_uuid(),
  mission_id   uuid not null references game.mission (id),
  team_id      uuid not null references game.team (id),
  role_id      uuid not null,
  role_kind    text not null default 'player' check (role_kind = 'player'),
  token_sha256 text not null unique check (token_sha256 ~ '^[0-9a-f]{64}$'),
  label        text,
  created_at   timestamptz not null default now(),
  foreign key (role_id, role_kind) references game.role (id, kind)
);

alter table game.membership add column seat_id uuid unique references game.seat (id);

create table game.seat_redemption (
  id          bigint generated always as identity primary key,
  seat_id     uuid not null references game.seat (id),
  user_id     uuid not null references auth.users (id),
  redeemed_at timestamptz not null default clock_timestamp(),
  rebound     boolean not null      -- the seat moved here from another user
);

create trigger seat_redemption_append_only before update or delete on game.seat_redemption for each row execute function game.refuse_change();
create trigger seat_redemption_no_truncate before truncate on game.seat_redemption for each statement execute function game.refuse_change();

alter table game.seat            enable row level security;
alter table game.seat_redemption enable row level security;
create policy seat_read on game.seat for select to authenticated using (game.is_facilitator(mission_id));
create policy seat_redemption_read on game.seat_redemption for select to authenticated
  using (exists (select 1 from game.seat st where st.id = seat_id and game.is_facilitator(st.mission_id)));
grant select on game.seat, game.seat_redemption to authenticated;

-- The facilitator makes a seat. Returns the token, once.
create function game.create_seat(p_mission uuid, p_team uuid, p_role uuid, p_label text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare tok text;
begin
  if not game.is_facilitator(p_mission) then
    raise exception 'Only the mission''s facilitator can make a seat' using errcode = '42501';
  end if;
  if not exists (select 1 from game.team where id = p_team and mission_id = p_mission) then
    raise exception 'That team is not in this mission' using errcode = '23514';
  end if;
  if not exists (select 1 from game.role where id = p_role and mission_id = p_mission and kind = 'player') then
    raise exception 'That role is not a player''s role in this mission' using errcode = '23514';
  end if;
  tok := encode(extensions.gen_random_bytes(32), 'hex');
  insert into game.seat (mission_id, team_id, role_id, token_sha256, label)
    values (p_mission, p_team, p_role, encode(sha256(convert_to(tok, 'UTF8')), 'hex'), p_label);
  return tok;
end $$;

-- A player redeems a token. Binds auth.uid() to the seat's membership, making it on first redemption.
create function game.redeem_seat(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare st game.seat; ms game.membership; uid uuid := (select auth.uid()); was_rebound boolean := false;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select * into st from game.seat where token_sha256 = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
    for update;
  if not found then raise exception 'No seat for this token' using errcode = '42501'; end if;
  select * into ms from game.membership where seat_id = st.id;
  if found and ms.user_id = uid then
    null;                                                       -- the same user again: nothing changes
  else
    if exists (select 1 from game.membership where mission_id = st.mission_id and user_id = uid) then
      raise exception 'You already hold a place in this mission' using errcode = '23505';
    end if;
    if found then
      update game.membership set user_id = uid where id = ms.id returning * into ms;
      was_rebound := true;
    else
      insert into game.membership (mission_id, team_id, role_id, role_kind, user_id, seat_id)
        values (st.mission_id, st.team_id, st.role_id, 'player', uid, st.id) returning * into ms;
    end if;
    insert into game.seat_redemption (seat_id, user_id, rebound) values (st.id, uid, was_rebound);
  end if;
  return jsonb_build_object('membership_id', ms.id, 'mission_id', ms.mission_id, 'team_id', ms.team_id,
    'team', (select name from game.team where id = ms.team_id),
    'role', (select key from game.role where id = ms.role_id), 'rebound', was_rebound);
end $$;

-- ── Team chat ──────────────────────────────────────────────────────────────────────────────────────────────────────
-- A player's message to their team. Team, membership, role, person and time come from the server. Append-only.
-- The facilitator reads every team's messages in their mission; a player reads only their own team's.

create table game.message (
  id            uuid primary key default gen_random_uuid(),
  seq           bigint generated always as identity unique,
  mission_id    uuid not null references game.mission (id),
  team_id       uuid not null references game.team (id),
  membership_id uuid not null references game.membership (id),
  role_id       uuid not null references game.role (id),
  user_id       uuid not null references auth.users (id),
  body          text not null check (length(trim(body)) between 1 and 4000),
  posted_at     timestamptz not null
);

create trigger message_append_only before update or delete on game.message for each row execute function game.refuse_change();
create trigger message_no_truncate before truncate on game.message for each statement execute function game.refuse_change();

alter table game.message enable row level security;
create policy message_read on game.message for select to authenticated
  using (game.is_facilitator(mission_id) or team_id = game.player_team(mission_id));
grant select on game.message to authenticated;

create function game.post_message(p_mission uuid, p_body text)
returns game.message language plpgsql security definer set search_path = '' as $$
declare s game.membership; msg game.message;
begin
  select * into s from game.membership where mission_id = p_mission and user_id = (select auth.uid()) and role_kind = 'player';
  if not found then raise exception 'Only a player in this mission can post to a team' using errcode = '42501'; end if;
  if exists (select 1 from game.mission where id = p_mission and status = 'closed') then
    raise exception 'The mission is closed' using errcode = '55000';
  end if;
  insert into game.message (mission_id, team_id, membership_id, role_id, user_id, body, posted_at)
    values (p_mission, s.team_id, s.id, s.role_id, s.user_id, p_body, clock_timestamp())
    returning * into msg;
  return msg;
end $$;

alter publication supabase_realtime add table game.message;

-- Realtime private channels: a channel named team:<team id> may be joined by that team's players and by the mission's
-- facilitator. Realtime checks this policy on realtime.messages when a client joins a private channel.
create function game.can_join_team_channel(p_topic text) returns boolean language plpgsql stable security definer
set search_path = '' as $$
declare t uuid;
begin
  if p_topic !~ '^team:[0-9a-f-]{36}$' then return false; end if;
  t := substr(p_topic, 6)::uuid;
  return exists (select 1 from game.membership s join game.team tm on tm.id = t
                 where s.user_id = (select auth.uid()) and s.mission_id = tm.mission_id
                   and (s.team_id = t or s.role_kind = 'facilitator'));
end $$;

create policy fish_team_channel_join on realtime.messages for select to authenticated
  using (game.can_join_team_channel((select realtime.topic())));

-- ── Grants ─────────────────────────────────────────────────────────────────────────────────────────────────────────

revoke all on function game.create_seat, game.redeem_seat, game.post_message from public, anon;
grant execute on function game.create_seat, game.redeem_seat, game.post_message to authenticated;
grant execute on function game.can_join_team_channel to authenticated;
grant all on game.seat, game.seat_redemption, game.message to service_role;
