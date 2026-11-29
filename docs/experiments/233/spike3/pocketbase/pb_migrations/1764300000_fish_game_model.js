// F.I.S.H. game model (experiment 233, spike 3), ported from src/game-model.ts and docs/experiments/233/game-model.sql
// to PocketBase 0.40.6. One collection per table, plus `seat` (joining by token) and `message` (team chat).
//
// Every create, update and delete rule is null (superusers only), except the facilitator's preparation of team, role,
// evidence and mission_secret, as the SQL's insert policies. Everything else is written by the routes in
// pb_hooks/fish.pb.js. The read rules are the SQL's select policies, written as PocketBase filters: each @collection
// join below reads membership without membership's own rule, as the SQL's security-definer helpers do.

migrate((app) => {
  // Who the caller is in mission `m` (game.is_facilitator, game.is_member, game.player_team / player_role).
  // One alias per helper, so all the conditions in one helper bind to the same membership row.
  const F = (m) => `(@request.auth.id != "" && @collection.membership:fac.mission ?= ${m} && @collection.membership:fac.user ?= @request.auth.id && @collection.membership:fac.role_kind ?= "facilitator")`;
  const MEM = (m) => `(@request.auth.id != "" && @collection.membership:mem.mission ?= ${m} && @collection.membership:mem.user ?= @request.auth.id)`;
  const PT = (m, team) => `(@request.auth.id != "" && @collection.membership:pl.mission ?= ${m} && @collection.membership:pl.user ?= @request.auth.id && @collection.membership:pl.role_kind ?= "player" && @collection.membership:pl.team ?= ${team})`;
  // game.player_can_read_evidence, without the release test (each caller adds it).
  const PEV = (m, team, role) => `(@request.auth.id != "" && @collection.membership:pl.mission ?= ${m} && @collection.membership:pl.user ?= @request.auth.id && @collection.membership:pl.role_kind ?= "player" && (${team} = "" || @collection.membership:pl.team ?= ${team}) && (${role} = "" || @collection.membership:pl.role ?= ${role}))`;

  const HEX64 = "^[0-9a-f]{64}$";
  const rel = (name, collection, extra) => Object.assign({ name, type: "relation", collectionId: collection.id, maxSelect: 1, cascadeDelete: false }, extra || {});
  const text = (name, extra) => Object.assign({ name, type: "text" }, extra || {});
  const int = (name, extra) => Object.assign({ name, type: "number", onlyInt: true }, extra || {});
  const date = (name, extra) => Object.assign({ name, type: "date" }, extra || {});
  const save = (def) => { const c = new Collection(Object.assign({ type: "base", listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null }, def)); app.save(c); return c; };

  // The only real accounts are facilitators. A player's account is made by the join route, has no email and a random
  // password nobody is told, so it can be entered only by exchanging a seat's token.
  const users = app.findCollectionByNameOrId("users");
  users.listRule = "id = @request.auth.id";
  users.viewRule = "id = @request.auth.id";
  users.createRule = null;
  users.updateRule = null;
  users.deleteRule = null;
  users.fields.getByName("email").required = false;
  app.save(users);

  const mission = save({
    name: "mission",
    fields: [
      text("title", { required: true }),
      { name: "status", type: "select", values: ["setup", "in_play", "debrief", "closed"], maxSelect: 1, required: true },
      int("turn_count", { required: true, min: 1 }),
      int("current_turn", { min: 0 }),
      text("template_repository", { required: true, pattern: "^https://github\\.com/[^/]+/[^/]+$" }),
      text("template_commit", { required: true, pattern: "^[0-9a-f]{40}$" }),
      text("kernel_sha256", { required: true, pattern: HEX64 }),
      rel("created_by", users, { required: true }),
      date("created_at", { required: true }),
    ],
  });

  const team = save({ name: "team", fields: [rel("mission", mission, { required: true }), text("name", { required: true })],
    indexes: ["CREATE UNIQUE INDEX idx_team_mission_name ON team (mission, name)"] });

  const role = save({ name: "role", fields: [
      rel("mission", mission, { required: true }),
      text("key", { required: true, pattern: "^[a-z][a-z0-9-]*$" }),
      text("label", { required: true }),
      { name: "kind", type: "select", values: ["facilitator", "player"], maxSelect: 1, required: true },
    ], indexes: ["CREATE UNIQUE INDEX idx_role_mission_key ON role (mission, `key`)"] });

  const membership = save({ name: "membership", fields: [
      rel("mission", mission, { required: true }),
      rel("team", team),
      rel("role", role, { required: true }),
      { name: "role_kind", type: "select", values: ["facilitator", "player"], maxSelect: 1, required: true },
      rel("user", users, { required: true }),
      // Go regexp has no lookahead: the SQL's (?:[A-Za-z0-9]|-(?=[A-Za-z0-9])) rewritten as (?:-?[A-Za-z0-9]).
      text("github_login", { pattern: "^[A-Za-z0-9](?:-?[A-Za-z0-9]){0,38}$" }),
      { name: "identity_basis", type: "select", values: ["declared", "attested"], maxSelect: 1, required: true },
      date("joined_at", { required: true }),
    ], indexes: ["CREATE UNIQUE INDEX idx_membership_mission_user ON membership (mission, user)"] });

  const mission_secret = save({ name: "mission_secret", fields: [
      rel("mission", mission, { required: true }),
      int("seed"),
      { name: "model_parameters", type: "json", required: true },
      { name: "answer_key", type: "json", required: true },
    ], indexes: ["CREATE UNIQUE INDEX idx_secret_mission ON mission_secret (mission)"] });

  const turn = save({ name: "turn", fields: [rel("mission", mission, { required: true }), int("number", { required: true, min: 1 }), date("opened_at", { required: true })],
    indexes: ["CREATE UNIQUE INDEX idx_turn_mission_number ON turn (mission, number)"] });

  const turn_end = save({ name: "turn_end", fields: [
      rel("mission", mission, { required: true }),
      int("turn_number", { required: true, min: 1 }),
      date("ended_at", { required: true }),
      rel("ended_by_membership", membership, { required: true }),
      text("request_id", { required: true, min: 8, max: 64 }),
    ], indexes: [
      "CREATE UNIQUE INDEX idx_turn_end_mission_turn ON turn_end (mission, turn_number)",
      "CREATE UNIQUE INDEX idx_turn_end_mission_request ON turn_end (mission, request_id)",
    ] });

  const evidence = save({ name: "evidence", fields: [
      rel("mission", mission, { required: true }),
      int("for_turn", { required: true, min: 1 }),
      rel("team", team),
      rel("role", role),
      text("label", { required: true }),
      text("path", { required: true }),
      text("sha256", { required: true, pattern: HEX64 }),
    ] });

  const release = save({ name: "release", fields: [
      rel("mission", mission, { required: true }),
      rel("evidence", evidence, { required: true }),
      int("turn_number", { required: true, min: 1 }),
      date("released_at", { required: true }),
    ], indexes: ["CREATE UNIQUE INDEX idx_release_evidence ON release (evidence)"] });

  const move = save({ name: "move", fields: [
      int("seq", { required: true, min: 1 }),
      rel("mission", mission, { required: true }),
      rel("team", team, { required: true }),
      int("turn_number", { required: true, min: 1 }),
      rel("membership", membership, { required: true }),
      rel("role", role, { required: true }),
      rel("user", users, { required: true }),
      { name: "kind", type: "select", values: ["proposal", "decision"], maxSelect: 1, required: true },
      text("action", { required: true }),
      text("reason"),
      text("evidence_ref", { pattern: "^(urn:fieldwork:|https://)[^\\s<>\"{}|\\\\^`]+$" }),
      text("evidence_sha256", { pattern: HEX64 }),
      text("reconsider_if"),
      date("made_at", { required: true }),
      { name: "late", type: "bool" },
      int("seen_through_turn", { min: 0 }),
    ], indexes: ["CREATE UNIQUE INDEX idx_move_seq ON move (seq)"] });

  const resolution = save({ name: "resolution", fields: [
      rel("mission", mission, { required: true }),
      int("turn_number", { required: true, min: 1 }),
      rel("team", team, { required: true }),
      rel("decision_move", move),
      date("resolved_at", { required: true }),
    ], indexes: ["CREATE UNIQUE INDEX idx_resolution_key ON resolution (mission, turn_number, team)"] });

  // Not in the SQL: a seat is one person-to-be, in one team and one role. Only the token's SHA-256 is kept.
  const seat = save({ name: "seat", fields: [
      rel("mission", mission, { required: true }),
      rel("team", team, { required: true }),
      rel("role", role, { required: true }),
      text("token_sha256", { required: true, pattern: HEX64, hidden: true }),
      rel("membership", membership),
      int("exchanges", { min: 0 }),
      date("created_at", { required: true }),
      date("last_exchanged_at"),
    ], indexes: ["CREATE UNIQUE INDEX idx_seat_token ON seat (token_sha256)"] });

  // Not in the SQL: team chat. Append-only, like a move.
  const message = save({ name: "message", fields: [
      rel("mission", mission, { required: true }),
      rel("team", team, { required: true }),
      rel("membership", membership, { required: true }),
      text("body", { required: true, max: 2000 }),
      date("sent_at", { required: true }),
    ] });

  // ── The read rules: one per table, as the SQL's select policies ────────────────────────────────────────────────
  const read = (c, rule) => { c.listRule = rule; c.viewRule = rule; };
  read(mission, MEM("id"));
  read(mission_secret, `${F("mission")} || (${MEM("mission")} && (mission.status = "debrief" || mission.status = "closed"))`);
  read(team, `${F("mission")} || ${PT("mission", "id")}`);
  read(role, MEM("mission"));
  read(membership, `${F("mission")} || (team != "" && ${PT("mission", "team")})`);
  read(turn, MEM("mission"));
  read(turn_end, MEM("mission"));
  read(evidence, `${F("mission")} || (@collection.release:rel.evidence ?= id && ${PEV("mission", "team", "role")})`);
  read(release, `${F("mission")} || ${PEV("mission", "evidence.team", "evidence.role")}`);
  read(move, `${F("mission")} || ${PT("mission", "team")}`);
  read(resolution, `${F("mission")} || ${PT("mission", "team")}`);
  read(seat, F("mission"));
  read(message, `${F("mission")} || ${PT("mission", "team")}`);

  // The facilitator prepares the mission (the SQL's insert policies).
  const prepare = F("@request.body.mission");
  for (const c of [team, role, evidence, mission_secret]) c.createRule = prepare;

  for (const c of [mission, mission_secret, team, role, membership, turn, turn_end, evidence, release, move, resolution, seat, message]) app.save(c);
}, (app) => {
  for (const name of ["message", "seat", "resolution", "move", "release", "evidence", "turn_end", "turn", "mission_secret", "membership", "role", "team", "mission"]) {
    try { app.delete(app.findCollectionByNameOrId(name)); } catch (_) {}
  }
});
