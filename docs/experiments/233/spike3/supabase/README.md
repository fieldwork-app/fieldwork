# F.I.S.H. spike 3: Supabase, self-hosted locally

_Created 2026-11-29 · Updated 2026-11-29_

Experiment 233, spike 3, 2026-11-28. The question is whether a server-backed setup that a training program could host
itself does what the game needs. This folder runs the spike 2 data model (`../../game-model.sql`) on the Supabase CLI's
local stack in Docker, with two additions (joining by token, team chat), and checks it as real users through the API.
A parallel spike does the same against PocketBase.

**Result of the final run: 127 of 127 cases pass** (check 1: 28, check 2: 42, check 3: 30, check 4: 8, check 5: 19).

## How to run it

Needs the Supabase CLI (3.4.0 here), Docker, and Node 22. Nothing is installed from npm.

```sh
cd docs/experiments/233/spike3/supabase
supabase start -x studio,storage-api,imgproxy,edge-runtime,logflare,vector,supavisor,mailpit,postgres-meta
supabase db reset          # a fresh database: applies supabase/migrations/*
./enable-private-only.sh   # Realtime: private channels only (see below); again after every reset
node run-checks.mjs        # prints PASS or FAIL per case; exits 1 if any fail
supabase stop --no-backup
```

| File | What it is |
| --- | --- |
| `supabase/config.jsonc` | The CLI's config. CLI 3.4.0 writes `config.jsonc`, not `config.toml`. |
| `supabase/migrations/20261128000001_game_model.sql` | A copy of `../../game-model.sql` with the changes listed below. |
| `supabase/migrations/20261128000002_seats_and_chat.sql` | Joining by token, team chat, and the Realtime channel policy. |
| `enable-private-only.sh` | Turns on Realtime's private-channels-only setting on the local stack. |
| `seed-accounts.json` | The three synthetic accounts and their generated passwords. Local stack only. |
| `run-checks.mjs` | The five checks. Node 22, no dependencies. |

`run-checks.mjs` seeds a fresh mission on every run. **It does not use the service key for setup.** The facilitator
signs up, creates the mission, and adds the teams, roles, evidence, secret and seats with their own JWT. The service
key is used only in check 4, to record what it can still do. Ground truth (row counts, transaction ids, fingerprints)
is read with the `psql` inside the database container, as the database owner. No check request goes that way.

## Configuration, as set

| Setting | Default | Set to | Why |
| --- | --- | --- | --- |
| `api.schemas` | `["public", "graphql_public"]` | adds `"game"` | Expose the `game` schema to PostgREST |
| `auth.enable_anonymous_sign_ins` | `false` | `true` | Players sign in anonymously, then redeem a token |
| `auth.rate_limit.anonymous_users` | **30 per hour per IP** | 1000 | One run makes about 8 anonymous sign-ins, and runs are repeated |
| `auth.rate_limit.sign_in_sign_ups` | 30 per 5 minutes per IP | 300 | The facilitator, the other facilitator and the outsider sign in on every run |
| `studio`, `storage`, `local_smtp`, `edge_runtime`, `analytics` `.enabled` | `true` | `false` | Not used. Also excluded with `-x` |
| `project_id` | `supabase` | `fish-spike3` | Container names: `supabase_*_fish-spike3` |
| Realtime private channels only | off | on, by `enable-private-only.sh` | **Not in the local config.** See below |

**Realtime's private-only setting.** CLI 3.4.0's local config has only `ip_version` and `max_header_length` for
Realtime. `private_only` appears in its schema only for a hosted project. It is a column of Realtime's tenant row,
`_realtime.tenants`. Three ways were tried:

1. SQL as `postgres` failed with `ERROR: permission denied for table tenants`.
2. SQL as the container's superuser, `supabase_admin`, changed the row. Realtime kept serving its cached tenant,
   because its health check reads the tenant every second, so the setting held in one run and not in the next. A
   restart does not help, because it re-seeds the tenant with `private_only = false` (`SEED_SELF_HOST=true`).
3. Realtime's own tenant API, `PATCH /api/tenants/realtime-dev`, called from inside the container with an admin JWT
   signed by its `API_JWT_SECRET`. This updates the row and the cache together. The script uses it.

`supabase start` and `supabase db reset` both restart Realtime, so the script must be run again after either.

A control run without the script failed exactly one case, "a public (not private) channel is refused". Even then,
Postgres Changes still filtered by row-level security. B's player on a public channel received only B's own message.
The anonymous outsider on a public channel received nothing.

## The two additions

**Joining by token** (`game.seat`, `game.seat_redemption`, `game.create_seat`, `game.redeem_seat`)

- The facilitator calls `create_seat(mission, team, role, label)`. It checks that the team and role belong to the
  mission and that the role is a player's, makes 32 random bytes (`extensions.gen_random_bytes`), stores only their
  SHA-256 (`token_sha256`, unique) and returns the token once. A plain SHA-256 is enough because the token has 256 bits
  of randomness. A slow hash protects guessable passwords, and a token cannot be guessed.
- A player signs in anonymously, then calls `redeem_seat(token)`. That is its only argument. The membership's team
  and role are copied from the seat. Players have no insert or update grant on `membership` or `seat`, and cannot
  read `seat`.
- **Rule for a second redemption (decided here, for the practitioner to confirm).** A different anonymous user who
  redeems a seat's token takes the seat. The membership's `user_id` moves to the new user, and the old device loses
  access at once. The membership id, team and role stay the same, and earlier moves keep the user id that made them.
  The token is the credential. Whoever holds it last holds the seat, so a player on a new device gets back in without
  the facilitator. Every redemption is a row in `seat_redemption` (append-only, `rebound` marked), and only the
  facilitator reads it. The same user redeeming again changes nothing. A user who already holds another seat in the
  mission is refused (`23505`).
- What this costs: a leaked token lets someone else take the seat, and the rightful player then finds themselves
  locked out. `seat_redemption` shows the facilitator that it happened. Re-issuing or revoking a seat is not built.

**Team chat** (`game.message`, `game.post_message`)

- `post_message(mission, body)` takes the team, membership, role, person and time from the caller's membership and the
  server's clock. Only players may post. The facilitator reads every team's messages but does not post. That is a
  choice made here, and could be changed.
- Read policy: the facilitator of the mission, or a player of the message's team. Append-only (update, delete and
  truncate triggers). Added to the `supabase_realtime` publication.
- Live delivery is by Postgres Changes on a **private** channel named `team:<team id>`. A policy on
  `realtime.messages` (`fish_team_channel_join`, through `game.can_join_team_channel(topic)`) lets only that team's
  players and the mission's facilitator join. Each change is also filtered by `message_read`, because Realtime
  checks row-level security as the subscriber.

## Every fix the drafted SQL needed to run: none

**`game-model.sql` ran as written.** It was first applied unchanged, as the only migration, by `supabase start`
("Applying migration 20261128000001_game_model.sql…"), with no error. It made the 11 tables with row-level security,
16 policies, 10 triggers and 11 functions. Its functions then did what they say through PostgREST and Realtime, as
real users, in every case below. No syntax error came up, no policy recursed, and no lock behaved unlike its comment.
That is one run's evidence. It is not a proof that the draft has no faults.

## What was changed from game-model.sql, and why

`diff -u ../../game-model.sql supabase/migrations/20261128000001_game_model.sql` is the whole record. These are two
changes, not fixes:

1. **`create_mission` refuses an anonymous sign-in** (`auth.jwt() ->> 'is_anonymous'`, `42501`). With anonymous
   players, the draft let any player create a mission of their own and so become a facilitator. That did not leak
   mission M, because each check is per mission, but it contradicts "only the facilitator has an account".
2. **`grant usage on schema game` and `grant all on all tables in schema game` to `service_role`.** Supabase gives the
   service role this on `public`, but not on a new schema. Without it, check 4 could not say what the service key can
   do. It bypasses row-level security, but the append-only triggers still refuse it.

Everything else (seats, redemptions, chat, the Realtime policy, the `membership.seat_id` column) is in the second
migration, so the first stays a readable diff of the draft.

### Found in the draft, and not changed (for the practitioner)

- **The facilitator's insert policies do not tie a row to its own mission.** `membership_prepare` and
  `evidence_prepare` check only `is_facilitator(mission_id)`. The run's last probe was accepted twice: a membership in M
  on mission N's team, for any user id, and evidence in M aimed at N's team and role. Neither let anyone read across
  missions here, because every read rule is scoped to the row's own mission. Still, the data can be wrong. A
  composite foreign key on `(team_id, mission_id)` and `(role_id, mission_id)`, or seats only (dropping
  `membership_prepare`), would close it.
- Error text: "Only a player membershiped in this mission can make a move" (left over from a rename).
- PostgREST answers both `55000` ("not in play", "has not opened") and `40001` (a stale end: "Turn 1 has already
  ended") with **HTTP 500**, measured after the final run on a probe mission. `40001` is Postgres's
  serialization-failure code, and some clients retry it automatically. A client should branch on the SQLSTATE in
  `code`, not on the status, and should not retry a stale end.

## What Supabase made easy, and what it made hard

Easy:
- The draft's SQL is Supabase's idiom (`auth.uid()`, row-level security, security-definer functions), and ran
  unchanged. PostgREST exposed the functions as `rpc/*` with no glue. Unknown arguments are refused (`PGRST202`), so a
  caller cannot slip in `p_team` or `p_seen_through_turn`.
- Anonymous sign-in plus a token-redeeming function gives "only the facilitator has credentials" in about 40 lines of
  SQL.
- Row-level security is enforced for Realtime's Postgres Changes too, as the subscriber, using the same policy.
- Concurrency comes from Postgres: `FOR UPDATE` and `FOR SHARE` did what the comments said, under 20 parallel requests.

Hard:
- **Private-only Realtime is not in the local config.** It needed the tenant API from inside the container, and has
  to be redone after every restart (see above). A hosted project has it as a setting. A self-hosting program would
  need the equivalent in its Realtime deployment.
- `supabase init` wrote `config.jsonc`, not `config.toml`, and the docs the brief was written from name the latter.
- The core stack is five containers and 1.8 GB of images, mostly the Postgres image (1.19 GB).
- The service role and the database owner can still write or rewrite anything (check 4). Append-only holds only
  against the API's user roles.

## Measurements (final run; range over five runs in brackets)

| What | Value |
| --- | --- |
| Join to first read: anonymous sign-in + `redeem_seat` + first select | 16 ms per player [16–25] |
| `end_turn`, one request | 2.6 ms [2.6–3.5]; replayed request 1.6 ms |
| 20 concurrent `end_turn` + 20 concurrent `submit_move`, wall time | 65 ms [65–108] |
| Chat: `post_message` to arrival at a Team A subscriber over Realtime | 201 ms [133–508] |
| Memory of the five running containers (`docker stats --no-stream`) | 557 MiB [551–578]: db 147, realtime 229, kong 104, rest 64, auth 14 |
| Images pulled (`docker images`, uncompressed) | 1.82 GB: postgres 17.12.0.002 1.19 GB, realtime v2.177.1 403 MB, kong 2.8.1 149 MB, gotrue v2.198.0 59.1 MB, postgrest v16.6 20.5 MB |
| `supabase start` with the pulls | 2 min 12 s; `supabase db reset` about 9 s |

In the race in check 3, between 0 and 3 of the 20 moves committed before the end, depending on the run. The case that
each move is late exactly when it was made after the end held every time, with 0 inconsistent. A run where all 20 were
late (the first) did not exercise the in-time branch, so the moves were then sent interleaved with the ends.

## What is not established

- **One machine**: an Apple M3 Max laptop (14 cores, 36 GB), macOS 27.2.1, Docker 28.3.2, all clients on the same
  host as the server. No network latency, and no second device.
- **Concurrency shown only up to 20** parallel `end_turn` requests with 20 parallel moves, and 10 parallel replays of
  one request. Not a class of 30 players posting and moving for an afternoon. Load and soak were not tried.
- **No TLS.** Everything is plain HTTP and WebSocket on 127.0.0.1.
- **No backups or restore.** `supabase stop --no-backup` discards the data.
- **The local stack, not the hosted service**, and not a production self-hosted deployment (Supabase's
  docker-compose). Rate limits, the Realtime tenant, keys and JWT signing differ. The local keys are the CLI's
  well-known defaults.
- Realtime's private-only is set by a local workaround (the tenant API), not by configuration.
- The token rule (the last redemption takes the seat) is a choice made in this spike, not the practitioner's.
  Revoking or re-issuing a seat is not built.
- Anonymous users accumulate in `auth.users`. Clean-up is not drafted.
- Evidence files, Supabase Storage and the PROV-O export were not run.
- That the TypeScript model and the SQL agree is shown only where the ported read cases cover them.

## Raw output of the final run

2026-11-28, Supabase CLI 3.4.0, Node v22.23.3, Docker 28.3.2, macOS 27.2.1 (Darwin 27.2.0, arm64). Images:
postgres 17.12.0.002 (PostgreSQL 17.12), gotrue v2.198.0, postgrest v16.6, realtime v2.177.1, kong 2.8.1. Command:
`supabase db reset && ./enable-private-only.sh && node run-checks.mjs`.

```text
Applying migration 20261128000001_game_model.sql...
Applying migration 20261128000002_seats_and_chat.sql...
Finished supabase db reset on branch next-batch-0.206.
realtime tenant realtime-dev private_only = true
F.I.S.H. spike 3, Supabase local stack. Run 2026-11-28T16:50:33.327Z. Node v22.23.3. http://127.0.0.1:54321

── Check 1: Joining by token  (28/28 pass)
PASS  aField's token gives Team A, field-officer — redeem HTTP 200 → Team A/field-officer; membership row team=Team A; mission rows 1
PASS  aLab's token gives Team A, laboratory-lead — redeem HTTP 200 → Team A/laboratory-lead; membership row team=Team A; mission rows 1
PASS  bField's token gives Team B, field-officer — redeem HTTP 200 → Team B/field-officer; membership row team=Team B; mission rows 1
PASS  a random token is refused — HTTP 403 42501 No seat for this token
PASS  an empty token is refused — HTTP 403 42501 No seat for this token
PASS  null is refused — HTTP 403 42501 No seat for this token
PASS  the stored hash itself is refused — HTTP 403 42501 No seat for this token
PASS  a token with one character changed is refused — HTTP 403 42501 No seat for this token
PASS  refused tokens create no membership — memberships 5 before and after
PASS  redeeming without signing in is refused — HTTP 401 42501 permission denied for schema game
PASS  redeem_seat takes no team argument (sending one is refused) — HTTP 404 PGRST202 Could not find the function game.redeem_seat(p_team, p_token) in the schema cache
PASS  a player cannot change their membership's team — HTTP 403 42501 permission denied for table membership; team still A
PASS  a player cannot change their membership's role — HTTP 403 42501 permission denied for table membership
PASS  an anonymous user cannot insert a membership of their choosing — HTTP 403 42501 new row violates row-level security policy for table "membership"
PASS  a player cannot insert a seat — HTTP 403 42501 permission denied for table seat
PASS  a player cannot make a seat — HTTP 403 42501 Only the mission's facilitator can make a seat
PASS  a player reads no seats (no token hashes) — HTTP 200, 0 rows
PASS  an anonymous player cannot create a mission (and so become a facilitator) — HTTP 403 42501 A player cannot create a mission
PASS  another mission's facilitator cannot make a seat in this mission — HTTP 403 42501 Only the mission's facilitator can make a seat
PASS  the facilitator cannot make a seat on another mission's team — HTTP 400 23514 That team is not in this mission
PASS  the same user redeeming again changes nothing — HTTP 200 rebound=false; redemptions 3 → 3
PASS  the same token on a new device moves the seat there: same membership, same team and role — HTTP 200 rebound=true, membership unchanged
PASS  the old device loses access at once; the new one reads the mission — old device reads 0 missions, new 1
PASS  each redemption is recorded (append-only), the rebinding marked — 4 redemptions, 1 rebound
PASS  a player already holding a seat cannot take another (A lab redeeming B's laboratory seat) — HTTP 409 23505 You already hold a place in this mission; still team A
PASS  a token for another mission binds only to that mission's seat — HTTP 200 → Team N
PASS  redemptions are the facilitator's to read, not a player's — player 0, facilitator 4 (of M's 4)
PASS  the old device can no longer make a move — HTTP 403 42501 Only a player membershiped in this mission can make a move

── Check 2: Who reads what  (42/42 pass)
PASS  before the start, aField reads no evidence and no release — evidence (none), release (none)
PASS  before the start, aLab reads no evidence and no release — evidence (none), release (none)
PASS  before the start, bField reads no evidence and no release — evidence (none), release (none)
PASS  aField reads the mission, its three roles and its turn — mission 1, roles 3, turns 1
PASS  aLab reads the mission, its three roles and its turn — mission 1, roles 3, turns 1
PASS  bField reads the mission, its three roles and its turn — mission 1, roles 3, turns 1
PASS  the facilitator reads every row of their own mission, in every table — mission 1, mission_secret 1, team 2, role 3, membership 4, turn 1, turn_end 0, evidence 5, release 3, move 2, resolution 0, seat 4, seat_redemption 4, message 0
PASS  the facilitator reads the secret and the unreleased evidence — evidence e1,e2,e3,e4,e5
PASS  another mission's facilitator reads nothing of mission M — 0 rows in each of 14 tables
PASS  an outsider with an account reads nothing of mission M — 0 rows in each of 14 tables
PASS  an anonymous outsider reads nothing of mission M — 0 rows in each of 14 tables
PASS  the old device reads nothing of mission M — 0 rows in each of 14 tables
PASS  mission M's facilitator reads nothing of mission N — 0 rows in each of 14 tables
PASS  an anonymous outsider reads nothing at all, unfiltered — 0 rows in each of 14 tables
PASS  with the publishable key and no sign-in, nothing is readable — HTTP 401 42501 permission denied for schema game
PASS  A field reads team A only; B field reads team B only — A field: A; B field: B
PASS  A field reads A's two memberships; B field reads B's one — A field 2, B field 1
PASS  no player reads the facilitator's membership — none with role_kind facilitator
PASS  A lab reads A's move only; B field reads B's only — A lab: mA; B field: mB
PASS  evidence by team and role: aField reads e1 — reads e1
PASS  evidence by team and role: aLab reads e1,e2 — reads e1,e2
PASS  evidence by team and role: bField reads e1,e3 — reads e1,e3
PASS  release rows follow the same rule (A lab: e1,e2) — reads e1,e2
PASS  nothing unreleased: aField reads neither e4 nor e5 in turn 1 — reads e1
PASS  aField reads no secret while in play — 0 rows
PASS  nothing unreleased: aLab reads neither e4 nor e5 in turn 1 — reads e1,e2
PASS  aLab reads no secret while in play — 0 rows
PASS  nothing unreleased: bField reads neither e4 nor e5 in turn 1 — reads e1,e3
PASS  bField reads no secret while in play — 0 rows
PASS  B field, also seated in N (not yet started), reads none of N's evidence — 0 rows
PASS  resolutions: A field reads A's only; B field reads B's only — A field: A; B field: B
PASS  after turn 1 ended, aField reads e1,e4 (turn 2's release added by team and role) — reads e1,e4
PASS  after turn 1 ended, aLab reads e1,e2,e4,e5 (turn 2's release added by team and role) — reads e1,e2,e4,e5
PASS  after turn 1 ended, bField reads e1,e3,e4 (turn 2's release added by team and role) — reads e1,e3,e4
PASS  at the debrief, aField reads the secret — 1 rows
PASS  at the debrief, aLab reads the secret — 1 rows
PASS  at the debrief, bField reads the secret — 1 rows
PASS  at the debrief, an outsider still reads no secret of M — 0 rows
PASS  at the debrief, another mission's facilitator still reads no secret of M — 0 rows
PASS  at the debrief, an anonymous outsider still reads no secret of M — 0 rows
PASS  at the debrief, the old device still reads no secret of M — 0 rows
PASS  B field, seated in N too, does not read N's secret: M's debrief does not open N's — 0 rows
NOTE  found: the facilitator can insert a membership in M on another mission's team (team N), for any user id: ACCEPTED
NOTE  found: the facilitator can insert evidence in M aimed at another mission's team and role: ACCEPTED

── Check 3: Ending a turn  (30/30 pass)
PASS  the facilitator starts the mission (turn 1 opens) — HTTP 200
PASS  a player cannot start the mission — HTTP 403 42501 Only the mission's facilitator can start it
PASS  A field cannot end a turn — HTTP 403 42501 Only the mission's facilitator can end a turn; turn 1
PASS  A lab cannot end a turn — HTTP 403 42501 Only the mission's facilitator can end a turn; turn 1
PASS  B field cannot end a turn — HTTP 403 42501 Only the mission's facilitator can end a turn; turn 1
PASS  another mission's facilitator cannot end a turn — HTTP 403 42501 Only the mission's facilitator can end a turn; turn 1
PASS  an outsider cannot end a turn — HTTP 403 42501 Only the mission's facilitator can end a turn; turn 1
PASS  an anonymous outsider cannot end a turn — HTTP 403 42501 Only the mission's facilitator can end a turn; turn 1
PASS  no turn_end was written by those refusals — turn_end rows 0
PASS  the facilitator ends turn 1: ended 1, opened 2 — [{"ended_turn":1,"opened_turn":2,"replayed":false}]
PASS  the same request id again answers the same, marked replayed — [{"ended_turn":1,"opened_turn":2,"replayed":true}]
PASS  and the turn advanced once: 1 turn_end, 2 turns, 2 resolutions, e4 released once, mission at turn 2 — turn_end 1, turn 2, resolution 2, e4 releases 1, at turn 2
PASS  each team's last decision in time is its resolution (A: the later decision, not the proposal; B: its one) — A → a2, B → mB
PASS  turn 2's evidence is released in the same transaction as turn 1's end — 6 rows (turn_end, turn 2, resolution, resolution, release e4, release e5) share 1 transaction id and 1 timestamp
PASS  a move after the end is kept and marked late — HTTP 200 late=true
PASS  the late move is not counted: A's turn 1 resolution is unchanged — A → a2
PASS  seen_through_turn is set by the server: 1 for a turn-1 move in time, 2 for the late one — mA 1, late 2
PASS  a caller cannot send seen_through_turn (no such argument) — HTTP 404 PGRST202 Could not find the function game.submit_move(p_action, p_evidence_ref, p_evidence_sha256, 
PASS  a player cannot insert a move directly (time, lateness and snapshot are the server's) — HTTP 403 42501 permission denied for table move
PASS  a move's team comes from the membership, whatever the caller sends — HTTP 404 PGRST202 Could not find the function game.submit_move(p_action, p_evidence_ref, p_evidence_sha256,  (PostgREST rejects the unknown argument)
PASS  a move for a turn that has not opened is refused — HTTP 500 55000 Turn 3 has not opened
PASS  a decision without what would change it is refused — HTTP 400 23514 new row for relation "move" violates check constraint "move_check"
PASS  20 different concurrent end_turn requests: exactly one advances the turn, 19 refused as stale — 1 advanced, 19 refused 40001, others: none
PASS  and the database agrees: one turn_end for turn 2, mission at turn 3, 3 turns — turn_end 1, at turn 3, turns 3
PASS  the 20 racing moves are all stored, and each is late exactly when it was made after the end — 20 stored, 2 in time, 18 late, 0 inconsistent
PASS  under the race, each team's resolution is its last decision made before the end, never a late one — A matches, B matches
PASS  the same request id 10 times at once: one end, nine replays, all answer ended 3 / opened none — 1 first, 9 replayed, 0 refused
PASS  the last turn's end opens the debrief and opens no turn — status debrief, turn_end(3) 1
PASS  another request after the debrief is refused — HTTP 500 55000 The mission is not in play
PASS  a team whose only decision for a turn is late has no accepted decision for it — late=true, B turn 3 → none
NOTE  in the race, 2 of 20 moves committed before the end and 18 after it

── Check 4: Append-only  (8/8 pass)
PASS  move: update and delete refused for a player, the facilitator and the service role; rows unchanged — player 403/403 42501, facilitator 403/403 42501, service role 403/403 42501; unchanged (26 rows)
PASS  turn: update and delete refused for a player, the facilitator and the service role; rows unchanged — player 403/403 42501, facilitator 403/403 42501, service role 403/403 42501; unchanged (3 rows)
PASS  turn_end: update and delete refused for a player, the facilitator and the service role; rows unchanged — player 403/403 42501, facilitator 403/403 42501, service role 403/403 42501; unchanged (3 rows)
PASS  release: update and delete refused for a player, the facilitator and the service role; rows unchanged — player 403/403 42501, facilitator 403/403 42501, service role 403/403 42501; unchanged (5 rows)
PASS  resolution: update and delete refused for a player, the facilitator and the service role; rows unchanged — player 403/403 42501, facilitator 403/403 42501, service role 403/403 42501; unchanged (6 rows)
PASS  message: update and delete refused for a player, the facilitator and the service role; rows unchanged — player 403/403 42501, facilitator 403/403 42501, service role 403/403 42501; unchanged (2 rows)
PASS  seat_redemption: update and delete refused for a player, the facilitator and the service role; rows unchanged — player 403/403 42501, facilitator 403/403 42501, service role 403/403 42501; unchanged (4 rows)
PASS  after those rolled-back demonstrations, nothing was changed — no forged or rewritten rows
NOTE  the service role's update is refused by the trigger, not by a permission: HTTP 403 42501 game.move is append-only: UPDATE refused
NOTE  the service role can INSERT rows the functions would never write (a message put in another team, a backdated move): it did, rolled back
NOTE  the service role's TRUNCATE of game.message: refused: ERROR:  game.message is append-only: TRUNCATE refused
NOTE  the database owner (postgres) can disable the trigger and rewrite a move: it did, rolled back
NOTE  the owner skipping triggers with session_replication_role = replica: it did, rolled back

── Check 5: Chat  (19/19 pass)
PASS  A lab joins team A's private channel and its database subscription goes live — ok, subscribed
PASS  B field joins team B's private channel — ok, subscribed
PASS  the facilitator joins team A's private channel — ok, subscribed
PASS  B field cannot join team A's private channel — error: Unauthorized: You do not have permissions to read from this Channel topic: team:
PASS  an outsider with an account cannot join team A's private channel — error: Unauthorized: You do not have permissions to read from this Channel topic: team:
PASS  an anonymous outsider cannot join team A's private channel — error: Unauthorized: You do not have permissions to read from this Channel topic: team:
PASS  a public (not private) channel is refused: private channels only — anonymous outsider: error: PrivateOnly: This project only allows private channels; B field: error: PrivateOnly: This project only allows private channels
PASS  A field's message is posted, attributed from the membership — HTTP 200
PASS  it arrives live at the Team A subscriber — arrived in 201 ms
PASS  it arrives at the facilitator — facilitator received 2 changes
PASS  it never arrives at the Team B subscriber — B received 1 change(s): Team B: the clinic v
PASS  nor at any refused or public subscriber; outsiders receive nothing at all — outsider -, anonOutsider -, bIntoA -, publicListener -, bPublic -
PASS  B's own message arrives at B and never at A — B got it: true; A lab got it: false
PASS  it is stored: the facilitator reads both teams' messages — A,B
PASS  only Team A reads A's message (A field and A lab read A; B field reads B) — A field A, A lab A, B field B
PASS  outsiders, another facilitator and the old device read no messages — none
PASS  a player cannot insert a message into another team directly — HTTP 403 42501 permission denied for table message
PASS  an outsider cannot post — HTTP 403 42501 Only a player in this mission can post to a team
PASS  an empty message is refused — HTTP 400 23514 new row for relation "message" violates check constraint "message_body_check"

── Measurements
  seeding two missions as their facilitators (ms): 58.9
  join to first read, aField: anonymous sign-in + redeem_seat + first select (ms): 16
  join to first read, aLab: anonymous sign-in + redeem_seat + first select (ms): 15.8
  join to first read, bField: anonymous sign-in + redeem_seat + first select (ms): 15.8
  end_turn latency, turn 1, one request (ms): 2.6
  end_turn latency, the same request replayed (ms): 1.6
  20 concurrent end_turn + 20 concurrent submit_move, wall time (ms): 65.4
  chat: post_message to arrival at a Team A subscriber over Realtime (ms): 201.4
  memory supabase_db (MiB): 147
  memory supabase_rest (MiB): 64
  memory supabase_realtime (MiB): 229
  memory supabase_auth (MiB): 14
  memory supabase_kong (MiB): 104
  memory, all five containers (MiB): 557
  image public.ecr.aws/supabase/realtime:v2.177.1: 403MB
  image public.ecr.aws/supabase/postgres:17.12.0.002: 1.19GB
  image public.ecr.aws/supabase/gotrue:v2.198.0: 59.1MB
  image public.ecr.aws/supabase/postgrest:v16.6: 20.5MB
  image public.ecr.aws/supabase/kong:2.8.1: 149MB

127/127 cases pass; 0 fail.
```
