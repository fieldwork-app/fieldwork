# Spike 3: F.I.S.H. on PocketBase (experiment 233)

_Created 2026-11-29 · Updated 2026-11-29_

The game model from `src/game-model.ts` and `docs/experiments/233/game-model.sql` ported to PocketBase 0.40.6, self-hosted
in Docker on one Mac. Two additions: joining by token, and team chat. Run on 2026-11-28.

| File | Holds |
| --- | --- |
| `pb_migrations/1764300000_fish_game_model.js` | The 11 tables as collections, plus `seat` and `message`; the read rules; the facilitator's create rules |
| `pb_hooks/fish_lib.js` | `create_mission`, `start_mission`, `submit_move`, `end_turn`, seats, the token join, posting to chat |
| `pb_hooks/fish.pb.js` | The routes under `/api/fish/`, and the append-only guards |
| `run-checks.mjs` | The five checks. Node 22, no dependencies |
| `seed.json` | Synthetic test credentials (`*@example.test`), generated for this spike |

## How to run it

The superuser is created **before** the server starts, in a one-off container on the same data folder. Running
`pocketbase superuser upsert` with `docker exec` inside the running container gave SQLite `disk I/O error (522)` on
later reads in three runs out of three, with `pb_data` bind-mounted from macOS. The likely cause is a second process
opening the same WAL files, but that was not proven. Running the upsert first gave no such error in more than 15 runs.

```sh
SP=$PWD                                   # this folder
D=/path/to/scratch/pb_data_$(date +%s)    # a new, empty folder outside the repository; never reuse one
mkdir -p "$D"
VOLS="-v $SP/pb_hooks:/pb/pb_hooks -v $SP/pb_migrations:/pb/pb_migrations -v $D:/pb/pb_data"
docker run --rm $VOLS fish-pocketbase:0.40.6 /pb/pocketbase superuser upsert superuser@example.test '<password from seed.json>' \
  --dir=/pb/pb_data --migrationsDir=/pb/pb_migrations --hooksDir=/pb/pb_hooks
docker run -d --name fish-pb-spike -p 127.0.0.1:8091:8090 $VOLS fish-pocketbase:0.40.6
node run-checks.mjs                       # FISH_PARALLEL=100 to fire more End turn requests at once
docker stop fish-pb-spike && docker rm fish-pb-spike
```

The image's command is `pocketbase serve --http=0.0.0.0:8090 --dir=/pb/pb_data --hooksDir=/pb/pb_hooks --migrationsDir=/pb/pb_migrations`.

`FISH_DESTRUCTIVE=1` adds one last case: a superuser deletes the `message` collection. PocketBase's automigrate, which
is on by default, then writes `pb_migrations/<time>_deleted_message.js`, so every later fresh install drops chat as
well. Delete that file after such a run.

## Joining by token

- The facilitator makes a **seat**: one person-to-be, in one team and one player role, with a random 40-character token
  (`POST /api/fish/missions/{id}/seats`). The token is shown once. Only its SHA-256 is kept, in a hidden field.
- A player exchanges the token for a session (`POST /api/fish/join {token}`), with no email and no password. The first
  exchange makes the player's account, which has no email and a random password nobody is told, and their membership,
  with the seat's team and role. Anything else in the request is ignored.
- **A second exchange of the same token** signs the same membership in again and **ends every earlier session of that
  seat**: the account's token key is renewed, so one seat has one live session at a time. A player on a new device
  gets back in. A copied token takes the seat from the player, and the player notices. Ten exchanges at once still make
  one account and one membership. This is a choice for the practitioner. Revoking a seat is not built.

## Team chat

`POST /api/fish/missions/{id}/messages {body}`: a player posts to their own team. The team comes from the membership.
Messages are read through the same rule as moves: the mission's facilitator, or a player in the message's team. The
facilitator can read chat but cannot post. Both are choices made here, following "the facilitator reads all of their
mission". Messages are append-only, like moves. Live delivery uses PocketBase's realtime (SSE), which applies the
collection's read rule to each subscriber.

## Raw output of the final run

The default configuration (`FISH_PARALLEL=20`, not destructive), on a fresh data folder:

```text
$ node run-checks.mjs   # 2026-11-28T16:54:09Z, Node v22.23.3, pocketbase version 0.40.6, image fish-pocketbase:0.40.6 (alpine:3.20), Docker Desktop engine 28.3.2, macOS 27.2.1 arm64
# F.I.S.H. on PocketBase, run 2026-11-28T16:54:09.718Z, server http://127.0.0.1:8091, mission egy3cwm4am33vv2
PASS [2] only the facilitator prepares a mission (team, role, evidence, secret): other facilitator, outsider, guest refused: 400,400,400,400
PASS [1] only the mission's facilitator makes a seat, in its own team and a player role: other facilitator 403, other mission's team 400, other mission's role 400
PASS [1] aField: a valid token gives a session in the seat's team and role: join 200; membership team A, role field, despite asking for another team, role and mission
PASS [1] aLab: a valid token gives a session in the seat's team and role: join 200; membership team A, role lab, despite asking for another team, role and mission
PASS [1] bField: a valid token gives a session in the seat's team and role: join 200; membership team B, role field, despite asking for another team, role and mission
PASS [1] a wrong, altered, truncated or empty token is refused: statuses 401,401,401,401, no session issued
PASS [1] a player account cannot be entered by password (it has no email, and a random password nobody is told): password sign-in with no identity 400
PASS [1] a player cannot change their team or role, nor make another membership, account or seat: update/create/delete membership, update self, update seat, create account: 403,403,403,403,403,403; still Team A, field officer
PASS [1] a reused token signs the same membership in again and ends the earlier session: same account true; old session refresh 401, reads 0 rows; new session reads its membership; 3 player memberships; seat shows 2 exchanges and no token digest
PASS [1] ten concurrent exchanges of one token: one account, one membership: 10/10 answered 200, 1 distinct account, 1 membership in Team B
PASS [2] aField: before the start, no evidence, release or turn (list and view): evidence 0, release 0, turn 0, view e1 404
PASS [2] aLab: before the start, no evidence, release or turn (list and view): evidence 0, release 0, turn 0, view e1 404
PASS [2] bField: before the start, no evidence, release or turn (list and view): evidence 0, release 0, turn 0, view e1 404
PASS [3] a move before the start is refused: 409 55000
PASS [3] start: the facilitator only, once, releasing turn 1's evidence: player 403; first {"openedTurn":1,"replayed":false}; again {"openedTurn":1,"replayed":true}; released e1,e2,e3
PASS [3] a move is attributed and timed by the server, whatever the caller sends: sent team B, lab role, another user, year 2000, late, seen 99, seq 1; stored Team A, field officer, own user, 2026-11-28 16:54:10.557Z, late false, seen 1, seq 3
PASS [3] moves refused: facilitator, outsider, other facilitator, guest, unopened turn, decision missing its parts: 9/9 refused with the SQL's code
PASS [2] the facilitator reads all evidence, unreleased included, and the secret: evidence e1,e2,e3,e4,e5; secret seed 1729
PASS [2] other mission's facilitator reads nothing of mission M (13 lists, 4 views): rows of M listed 0; views 404,404,404,404
PASS [2] outsider reads nothing of mission M (13 lists, 4 views): rows of M listed 0; views 404,404,404,404
PASS [2] guest reads nothing of mission M (13 lists, 4 views): rows of M listed 0; views 404,404,404,404
PASS [2] aField reads the mission, its roles and its turns, and not mission N: missions 1, roles facilitator,field-officer,laboratory-lead, turns 1
PASS [2] aLab reads the mission, its roles and its turns, and not mission N: missions 1, roles facilitator,field-officer,laboratory-lead, turns 1
PASS [2] bField reads the mission, its roles and its turns, and not mission N: missions 1, roles facilitator,field-officer,laboratory-lead, turns 1
PASS [2] a player reads their own team and not the other (list and view): A reads 1 team, B reads 1, A views B: 404
PASS [2] a player reads their own team's memberships only, never the facilitator's: A reads 2 (Team A), B reads 1; views of B's and the facilitator's: 404,404,404
PASS [2] a player reads their own team's moves only (list and view): A lab reads 3, B reads 1; cross views 404,404
PASS [2] evidence by team and role at turn 1: A field [e1], A lab [e1,e2], B field [e1,e3]; releases follow: A field e1, A lab e1,e2, B field e1,e3, A lab releases e1,e2
PASS [2] evidence not for the reader, or unreleased, is not viewable by id: 7 views: 404,404,404,404,404,404,404
PASS [2] in play, the secret is the facilitator's alone: players, outsider, other facilitator, guest list 0,0,0,0,0,0; player view 404
      probe: move filtered by team B: 200, 0 rows
      probe: membership filtered by team B: 200, 0 rows
      probe: evidence filtered by turn 2: 200, 0 rows
      probe: evidence filtered by the lab role: 200, 0 rows
      probe: release filtered by evidence.for_turn=2: 200, 0 rows
      probe: mission where @collection.mission_secret.answer_key ~ Kalinga: 403, 0 rows
      probe: mission where @collection.mission_secret.seed = 1729: 403, 0 rows
      probe: mission where @collection.evidence.label ~ "week 2" (unreleased): 403, 0 rows
      probe: role where @collection.move.action ~ "B secret": 403, 0 rows
      probe: team where @collection.membership.team = team B: 403, 0 rows
      probe: mission where created_by.email ~ "facilitator": 200, 0 rows
      probe: membership expanding mission.created_by: 200, 2 rows
PASS [2] 12 filters and expands that try to reach hidden rows return nothing hidden: each answered with no hidden row
PASS [3] only the facilitator ends a turn (players, other facilitator, outsider, guest, superuser refused): 403,403,403,403,403,403,403; still turn 1, 0 turn ends
PASS [3] the same request id twice: advances once, answers the same: first {"endedTurn":1,"openedTurn":2,"replayed":false}, again {"endedTurn":1,"openedTurn":2,"replayed":true}; turn ends 1, turns 2, resolutions 2, e4 released 1x, at turn 2
PASS [3] each team's last on-time decision becomes its resolution (a proposal after it does not): A -> a2 "second", B -> b1
PASS [3] the next turn opens and its evidence is released with the end, at one instant: turn 2 releases e4,e5; end, opening, releases, resolutions share 1 timestamp
PASS [3] a failure inside the end rolls all of it back: end answered 400; turn ends 0, turns 1, resolutions 0, still turn 1
PASS [3] a move after its turn ended is kept, marked late, and not counted: late true, kept, turn 1 resolution for A still a2
PASS [3] seen_through_turn is set by the server: turn-1 move 1, late turn-1 move made in turn 2: 2, turn-2 move sent 99: 2
PASS [2] turn 2's evidence only once turn 1 has ended, by role: A field [e1,e4], A lab [e1,e2,e4,e5], B field [e1,e3,e4]: A field e1,e4, A lab e1,e2,e4,e5, B field e1,e3,e4
PASS [2] a player reads their own team's resolutions only (list and view): A reads 1, B reads 1, A views B's: 404
PASS [2] resolution filters and expands do not reach another team's moves: B's expand shows only B's move; A filtering on B's action: 0 rows
PASS [2] relation filters stop at rows the reader may not read (the facilitator's membership and account): control into own moves' memberships 5 rows; turn_end by facilitator membership 0, expanded 0; mission by its creator's account creation date 0
PASS [2] the facilitator reads every row of their mission in all 13 collections: facilitator {"mission":1,"mission_secret":1,"team":2,"role":3,"membership":4,"turn":2,"turn_end":1,"evidence":5,"release":5,"move":6,"resolution":2,"seat":3,"message":0}
PASS [3] 20 different End turn requests in parallel advance the turn exactly once: 1 ended it, 19 refused 40001 stale, in 22 ms; 1 turn end, 1 turn 3, at turn 3
PASS [3] turn 2's resolution: A's turn-2 decision, B none; the late turn-1 move counted nowhere: A -> a4, B -> none, late move in no resolution
PASS [3] 20 copies of one request in parallel: one end, 19 replays with the same answer: 1 fresh, 19 replayed, all {endedTurn:3, openedTurn:null}; mission debrief, 3 turn ends
PASS [3] after the last turn: another request is refused, the first replays: new request 409 55000; replay {"endedTurn":3,"openedTurn":null,"replayed":true}
PASS [2] at the debrief the players read the secret; the outsider and the other facilitator still do not: players 1,1,1, outsider 0, other facilitator 0
PASS [3] 30 moves racing an end: every move before the end on time, every move after it late, the last on-time one resolved: 25 on time, 5 late, 0 out of order, 0 in the end's millisecond; resolution is the last on-time decision
PASS [5] six realtime subscriptions to message are accepted: aLab 204, bField 204, outsider 204, facN 204, guest 204, fac 204
PASS [5] a Team A player's message arrives live at a Team A subscriber, stored in Team A whatever was sent: post 200, stored in Team A, delivered in 2 ms
PASS [5] it never arrives at a Team B subscriber, an outsider, another mission's facilitator or a guest: none of the four received it within 1.5 s
PASS [5] the mission's facilitator receives it (they read all of their mission): delivered
PASS [5] Team B's message reaches Team B and not Team A: B received, A did not
PASS [5] posting refused: facilitator, outsider, guest, an empty body, and a direct create into another team: 403,403,403,400,403
PASS [5] stored, and readable by its team only (list, view and filter): A reads 1, B reads 1, outsider 0; B views A's: 404; B filters on Team A: 0
PASS [4] move: update and delete refused for a player, the facilitator and a superuser: player 403/403, facilitator 403/403, superuser 403/403 (update/delete); row unchanged
PASS [4] turn_end: update and delete refused for a player, the facilitator and a superuser: player 403/403, facilitator 403/403, superuser 403/403 (update/delete); row unchanged
PASS [4] release: update and delete refused for a player, the facilitator and a superuser: player 403/403, facilitator 403/403, superuser 403/403 (update/delete); row unchanged
PASS [4] resolution: update and delete refused for a player, the facilitator and a superuser: player 403/403, facilitator 403/403, superuser 403/403 (update/delete); row unchanged
PASS [4] message: update and delete refused for a player, the facilitator and a superuser: player 403/403, facilitator 403/403, superuser 403/403 (update/delete); row unchanged
PASS [4] turn: update and delete refused for a player, the facilitator and a superuser: player 403/403, facilitator 403/403, superuser 403/403 (update/delete); row unchanged
PASS [4] superuser: truncating move is refused: truncate 400; moves 36 -> 36
      superuser can still: insert a forged move through the API (200); update a mission's status (200)
PASS [4] (recorded, not a guard) a superuser can still insert rows that bypass the functions: forged move 200: append-only stops change, not forgery
# join to first read: 54.7, 54.8, 54.1 ms
# end-turn latency (sequential, 2 teams, 4 releases a turn): n=11 median 3.6 ms, max 5.8 ms
# realtime delivery, post to arrival: 1.8 ms
# docker stats: fish-pb-spike mem 38.97MiB / 14.37GiB (0.26%) cpu 0.00%
# summary
#   check 1: 9/9 pass
#   check 2: 24/24 pass
#   check 3: 16/16 pass
#   check 4: 8/8 pass
#   check 5: 7/7 pass
# 64/64 pass
exit 0
$ docker stats --no-stream fish-pb-spike
CONTAINER ID   NAME            CPU %     MEM USAGE / LIMIT     MEM %     NET I/O         BLOCK I/O   PIDS
41b6e008a406   fish-pb-spike   1.19%     38.85MiB / 14.37GiB   0.26%     339kB / 401kB   0B / 0B     14
```

Other runs the same day, each on a fresh data folder:

- 5 more default runs: 64/64 each.
- `FISH_PARALLEL=100`: 64/64. 100 different requests: 1 ended the turn, 99 refused `40001`, in 89 ms. 100 copies of one
  request: 1 fresh, 99 replays.
- `FISH_PARALLEL=200`: 64/64. 1 ended, 199 refused, in 322 ms. 1 fresh, 199 replays.
- `FISH_DESTRUCTIVE=1`: 65/65. The collection delete answered 204, and `1795884846_deleted_message.js` was written
  into `pb_migrations` (removed afterwards).

### Deliberate defects

Each defect was applied to a scratch copy of the hooks and the migration, never to these files. Then the checks were
run on a fresh server.

| Defect | Result | Cases that failed |
| --- | --- | --- |
| D1 Evidence ignores its role | 60/64 | Four evidence cases in check 2, including the role-filter probe |
| D2a No stale-request check in `end_turn` | 64/64 | None. The unique index on `turn_end (mission, turn_number)` refuses the second end, which is answered as `40001` |
| D2 No stale-request check and no unique index | 63/64 | The 20-parallel case: 1 ended the turn, 0 refused as stale. The unique index on `turn` then broke the others |
| D3 No update guard on append-only collections | 58/64 | All six check 4 update/delete cases: superuser update answered 200 |
| D4 Chat readable by any member | 61/64 | Three chat cases: the message reached the Team B subscriber, and B could list and view it |
| D5 The join takes the team the player sends | 45/64 | All joining cases, then 14 more that depend on the teams |
| D6 A move is never marked late | 62/64 | The late-move case and the 30-move race |
| D7 Resolution ignores `late` | 64/64 | None. Writes run one at a time, so a late move exists only after its turn's resolution is written, the same as spike 2 found |

## Measurements

Five default runs plus the final one, on one Mac (arm64, Docker Desktop engine 28.3.2), client and server on loopback:

| What | Measured |
| --- | --- |
| Join to first read: token exchange (first time: account, membership, session) plus one list | 52–59 ms each, 3 players a run. Earlier runs the same afternoon, with an equivalent command line, gave 82–88 ms; the cause was not found |
| End turn, one request at a time (2 teams, 4 releases a turn, 1 decision a team) | Median 3.3–3.8 ms, max 4.8–7.9 ms, 11 a run |
| 20 End turn requests at once, wall time for all | 15–27 ms |
| Chat message, post to arrival at a subscriber | 1.6–2.2 ms |
| Container memory, `docker stats --no-stream` | 23.8 MiB just started; 41.8–42.2 MiB sampled during a run; 38.9 MiB after the final run |

## What could not be mirrored from the SQL model, and why

1. **Row locks.** PocketBase has no `select … for update` or `for share`. It writes to SQLite through one connection,
   so `$app.runInTransaction` blocks run one at a time. That ordering is what serialises a move against an end. It
   comes from PocketBase's design, not from anything this code states. The unique indexes are the backstop.
2. **Composite foreign keys and check constraints.** PocketBase relations point to one record id. These are not
   expressible: `(mission, turn_number)` to `turn` or `turn_end`, `(role_id, role_kind)` to `role`,
   `(role_kind = 'facilitator') = (team is null)`, `current_turn between 0 and turn_count`, and the decision check. They
   are enforced in the routes only. A superuser's direct create bypasses them: a forged move was accepted.
3. **Field types.** In PocketBase, a required number must be non-zero and a required boolean must be true. So
   `current_turn`, `seed`, `seen_through_turn` and `late` are not required fields. There is no identity column, so a
   move's `seq` is the count of moves plus one, inside the transaction, with a unique index. Moves are never deleted.
4. **Timestamps are to the millisecond**, where Postgres `timestamptz` is to the microsecond. A move committed just
   before an end can carry the end's own time. This was seen in 3 of the 15 races of 30 moves whose output was kept: correctly on
   time, but at the same instant. Order is then given by `seq`.
5. **The GitHub login pattern.** Go's regexp has no lookahead. `(?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}` became
   `(?:-?[A-Za-z0-9]){0,38}`, which accepts and refuses the same logins.
6. **Ids** are PocketBase's 15-character ids, not uuids. `request_id` is text of 8 to 64 characters.
7. **Security-definer helpers** became `@collection.membership:alias` joins inside each rule. Such a join does not apply
   membership's own rule, just as the SQL helpers do not. The list and view rules are set the same.
8. **Truncate** has no statement trigger. PocketBase truncates record by record, so the delete guard refuses it (400).
9. **Who can still change the record.** The guards are `onRecordUpdate` and `onRecordDelete` hooks. They fire for every
   save, the superuser's API and dashboard included. A superuser can still create records that bypass the routes,
   update a mission's status, delete a whole collection (which automigrate then writes into `pb_migrations`), edit the
   hooks, or open the SQLite file. A Postgres superuser can likewise drop triggers.
10. **Accounts.** `auth.users` became PocketBase's `users` collection. Players' accounts have no email. Each player's
    `identity_basis` is `declared`: GitHub sign-in was not tried.
11. **Memberships.** A player's membership is made by the first token exchange, not inserted by the facilitator with
    an account id (spike 2's choice 7). The facilitator's membership is made by `create_mission`. Nothing else creates
    memberships.
12. **Refusals.** The routes answer `{status, code, message}` with the SQL's SQLSTATE in `code`. A rule refusal answers
    with PocketBase's own status and no SQLSTATE: 400 for a failed create rule, 403 for a null rule, 404 for a row the
    reader may not view.
13. **`@collection` in a client's filter is refused** for everyone but superusers: 403, "Only superusers can filter by
    @collection." That closes that oracle. It also takes the filter away from the facilitator.
14. **Not ported:** `missionProvenanceN3` (the PROV-O export), closing a mission, and evidence files. Only evidence
    rows were tested; PocketBase file storage was not used. As in the SQL, a player who can read an item of evidence
    also reads its `path`.
15. **No `created` field.** Base collections in 0.40 have none unless one is added, so sorting by `created` fails.

## What is not established

- **One machine**: a Mac on arm64, Docker Desktop, client and server on loopback. Not a workshop network, and not 30
  players on their own devices.
- **Concurrency**: shown up to 200 parallel End turn requests and 30 moves racing an end, all from one Node process.
- **No TLS, no backups, no restore, no upgrade** of PocketBase or of the schema. No horizontal scaling: SQLite has one
  writer.
- **Brute force on `/api/fish/join`**: no rate limit was configured or tested. Session lifetime and token expiry were
  left at PocketBase's defaults and not checked.
- **Realtime**: checked for `message` only, not for `move`, `evidence` or `release`. Reconnecting after a dropped
  connection was not tested. "Never arrives" means not within 1.5 s.
- **D2a and D7 above** show two places where a second guard hides the first one from these checks.
- That a facilitator can run a mission this way, or that the token rule suits a real exercise. No browser client was
  built, and no person has used it.
