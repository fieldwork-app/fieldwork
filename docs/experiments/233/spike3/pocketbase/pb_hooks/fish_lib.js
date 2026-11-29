// F.I.S.H. game functions (experiment 233, spike 3): game.create_mission, start_mission, submit_move and end_turn from
// docs/experiments/233/game-model.sql, in the same steps and order as src/game-model.ts, plus the seat routes and team
// chat. Loaded with require() inside each route handler, because PocketBase runs each handler in its own VM and a
// handler cannot see the top level of the file it is written in.
//
// Each refusal answers {status, code, message}, code being the SQLSTATE the SQL raises (42501, 55000, 40001, 23514).
// Everything a function writes is written inside one $app.runInTransaction. PocketBase writes through one connection
// to SQLite, so transactions run one at a time: that stands in for the SQL's row locks (mission FOR UPDATE / FOR SHARE).

const HEX64 = /^[0-9a-f]{64}$/;
const EVIDENCE_REF = /^(urn:fieldwork:|https:\/\/)[^\s<>"{}|\\^`]+$/;
const APPEND_ONLY = ["turn", "turn_end", "release", "move", "resolution", "message"];

const nowIso = () => new Date().toISOString();
const filled = (v) => typeof v === "string" && v.trim().length > 0;

/** The caller's users-record id, or "" for a guest or a superuser (who holds no membership). */
function caller(e) {
  const a = e.auth;
  if (!a) return "";
  return a.collection().name === "users" ? a.id : "";
}

function first(app, collection, filter, params) {
  try { return app.findFirstRecordByFilter(collection, filter, params); } catch (_) { return null; }
}
function byId(app, collection, id) {
  if (!id) return null;
  try { return app.findRecordById(collection, id); } catch (_) { return null; }
}
const membershipOf = (app, missionId, userId) =>
  userId ? first(app, "membership", "mission = {:m} && user = {:u}", { m: missionId, u: userId }) : null;

/** Run `body(txApp, refuse)` in one transaction and answer with its result, or with the refusal. A refusal rolls the
 *  transaction back. The refusal is kept in this closure rather than on the thrown error, because an error thrown
 *  inside runInTransaction comes back through Go and loses its JavaScript properties. */
function transact(e, body) {
  let refused = null, out = null;
  const refuse = (status, code, message) => { refused = { status, code, message }; throw new Error("refused: " + message); };
  try {
    $app.runInTransaction((txApp) => { out = body(txApp, refuse); });
  } catch (err) {
    if (!refused) throw err;
  }
  if (refused) return e.json(refused.status, refused);
  return e.json(200, out);
}

function save(app, collectionName, data) {
  const r = new Record(app.findCollectionByNameOrId(collectionName));
  for (const k of Object.keys(data)) r.set(k, data[k]);
  app.save(r);
  return r;
}

function releaseFor(app, missionId, turn, at) {
  const items = app.findRecordsByFilter("evidence", "mission = {:m} && for_turn = {:t}", "", 0, 0, { m: missionId, t: turn });
  for (const ev of items) save(app, "release", { mission: missionId, evidence: ev.id, turn_number: turn, released_at: at });
}

// ── game.create_mission ──────────────────────────────────────────────────────────────────────────────────────────
function createMission(e) {
  const userId = caller(e);
  const b = e.requestInfo().body || {};
  return transact(e, (app, refuse) => {
    if (!userId) refuse(403, "42501", "Sign in to create a mission");
    const now = nowIso();
    const m = save(app, "mission", { title: b.title, status: "setup", turn_count: b.turnCount, current_turn: 0,
      template_repository: b.templateRepository, template_commit: b.templateCommit, kernel_sha256: b.kernelSha256,
      created_by: userId, created_at: now });
    const r = save(app, "role", { mission: m.id, key: "facilitator", label: "Facilitator", kind: "facilitator" });
    save(app, "membership", { mission: m.id, role: r.id, role_kind: "facilitator", user: userId,
      github_login: b.githubLogin || "", identity_basis: "declared", joined_at: now });
    return { id: m.id, facilitatorRole: r.id };
  });
}

// ── game.start_mission ───────────────────────────────────────────────────────────────────────────────────────────
function startMission(e) {
  const userId = caller(e), missionId = e.request.pathValue("id");
  return transact(e, (app, refuse) => {
    const s = membershipOf(app, missionId, userId);
    if (!s || s.getString("role_kind") !== "facilitator") refuse(403, "42501", "Only the mission's facilitator can start it");
    const m = byId(app, "mission", missionId);
    if (!m) refuse(409, "55000", "No such mission");
    if (m.getString("status") !== "setup") return { openedTurn: 1, replayed: true };
    const t = nowIso();
    save(app, "turn", { mission: missionId, number: 1, opened_at: t });
    releaseFor(app, missionId, 1, t);
    m.set("status", "in_play"); m.set("current_turn", 1); app.save(m);
    return { openedTurn: 1, replayed: false };
  });
}

// ── game.submit_move ─────────────────────────────────────────────────────────────────────────────────────────────
// Membership, role, team, user, time, late and seen_through_turn come from the server; anything else the caller sends
// under those names is ignored.
function submitMove(e) {
  const userId = caller(e), missionId = e.request.pathValue("id");
  const b = e.requestInfo().body || {};
  return transact(e, (app, refuse) => {
    const s = membershipOf(app, missionId, userId);
    if (!s || s.getString("role_kind") !== "player" || !s.getString("team")) refuse(403, "42501", "Only a player with a membership in this mission can make a move");
    const m = byId(app, "mission", missionId);
    if (!m) refuse(409, "55000", "No such mission");
    const status = m.getString("status");
    if (status === "setup" || status === "closed") refuse(409, "55000", "The mission is not in play");
    const turn = Number(b.turn);
    if (!first(app, "turn", "mission = {:m} && number = {:t}", { m: missionId, t: turn })) refuse(409, "55000", "Turn " + b.turn + " has not opened");
    if (b.kind !== "proposal" && b.kind !== "decision") refuse(400, "23514", "A move is a proposal or a decision");
    if (!filled(b.action)) refuse(400, "23514", "A move needs an action");
    if (b.evidenceRef !== undefined && !EVIDENCE_REF.test(b.evidenceRef)) refuse(400, "23514", "The evidence must be a Fieldwork IRI or an https address");
    if (b.evidenceSha256 !== undefined && !HEX64.test(b.evidenceSha256)) refuse(400, "23514", "The evidence digest must be a SHA-256 in hex");
    if (b.kind === "decision" && !(filled(b.reason) && b.evidenceRef && b.evidenceSha256 && filled(b.reconsiderIf)))
      refuse(400, "23514", "A decision needs its reason, its evidence with a digest, and what would make the team reconsider");
    const late = !!first(app, "turn_end", "mission = {:m} && turn_number = {:t}", { m: missionId, t: turn });
    // seq: the SQL's identity column. Moves are never deleted and transactions run one at a time, so count + 1 is
    // the next number; the unique index on seq is the backstop.
    const seq = app.countRecords("move") + 1;
    const mv = save(app, "move", { seq, mission: missionId, team: s.getString("team"), turn_number: turn, membership: s.id,
      role: s.getString("role"), user: s.getString("user"), kind: b.kind, action: b.action,
      reason: b.reason || "", evidence_ref: b.evidenceRef || "", evidence_sha256: b.evidenceSha256 || "", reconsider_if: b.reconsiderIf || "",
      made_at: nowIso(), late, seen_through_turn: m.getInt("current_turn") });
    return mv.publicExport();
  });
}

// ── game.end_turn ────────────────────────────────────────────────────────────────────────────────────────────────
function endTurn(e) {
  const userId = caller(e), missionId = e.request.pathValue("id");
  const b = e.requestInfo().body || {};
  return transact(e, (app, refuse) => {
    const s = membershipOf(app, missionId, userId);
    if (!s || s.getString("role_kind") !== "facilitator") refuse(403, "42501", "Only the mission's facilitator can end a turn");
    const m = byId(app, "mission", missionId);
    if (!m) refuse(409, "55000", "No such mission");
    const turnCount = m.getInt("turn_count");
    if (!filled(b.requestId)) refuse(400, "23514", "An End turn request needs its request id");
    const prior = first(app, "turn_end", "mission = {:m} && request_id = {:q}", { m: missionId, q: b.requestId });
    if (prior) {
      const n = prior.getInt("turn_number");
      return { endedTurn: n, openedTurn: n < turnCount ? n + 1 : null, replayed: true };
    }
    if (m.getString("status") !== "in_play") refuse(409, "55000", "The mission is not in play");
    const turn = Number(b.turn), current = m.getInt("current_turn");
    if (turn !== current) refuse(409, "40001", "Turn " + b.turn + " has already ended; the mission is at turn " + current);
    const t = nowIso();
    try {
      save(app, "turn_end", { mission: missionId, turn_number: turn, ended_at: t, ended_by_membership: s.id, request_id: b.requestId });
    } catch (err) {
      refuse(409, "40001", "Turn " + turn + " was ended by another request");
    }
    for (const team of app.findRecordsByFilter("team", "mission = {:m}", "", 0, 0, { m: missionId })) {
      const decision = app.findRecordsByFilter("move",
        "mission = {:m} && team = {:team} && turn_number = {:t} && kind = 'decision' && late = false",
        "-made_at,-seq", 1, 0, { m: missionId, team: team.id, t: turn })[0];
      save(app, "resolution", { mission: missionId, turn_number: turn, team: team.id, decision_move: decision ? decision.id : "", resolved_at: t });
    }
    if (turn < turnCount) {
      save(app, "turn", { mission: missionId, number: turn + 1, opened_at: t });
      releaseFor(app, missionId, turn + 1, t);
      m.set("current_turn", turn + 1); app.save(m);
      return { endedTurn: turn, openedTurn: turn + 1, replayed: false };
    }
    m.set("status", "debrief"); app.save(m);
    return { endedTurn: turn, openedTurn: null, replayed: false };
  });
}

// ── Seats: joining by token (not in the SQL) ─────────────────────────────────────────────────────────────────────
function createSeat(e) {
  const userId = caller(e), missionId = e.request.pathValue("id");
  const b = e.requestInfo().body || {};
  return transact(e, (app, refuse) => {
    const s = membershipOf(app, missionId, userId);
    if (!s || s.getString("role_kind") !== "facilitator") refuse(403, "42501", "Only the mission's facilitator can make a seat");
    const team = byId(app, "team", b.team), role = byId(app, "role", b.role);
    if (!team || team.getString("mission") !== missionId) refuse(400, "23514", "No such team in this mission");
    if (!role || role.getString("mission") !== missionId || role.getString("kind") !== "player") refuse(400, "23514", "No such player role in this mission");
    const token = $security.randomString(40);
    const seat = save(app, "seat", { mission: missionId, team: team.id, role: role.id, token_sha256: $security.sha256(token),
      exchanges: 0, created_at: nowIso() });
    return { seat: seat.id, token, team: team.id, role: role.id };
  });
}

// A token exchanged for a session. The first exchange makes the player's account and membership, with the seat's
// team and role. A later exchange of the same token signs the same membership in again, on the new device, and
// ends every earlier session of that seat (the account's token key is renewed): one live session per seat.
function join(e) {
  const b = e.requestInfo().body || {};
  let refused = null, userId = null;
  try {
    $app.runInTransaction((app) => {
      const refuse = (status, code, message) => { refused = { status, code, message }; throw new Error("refused"); };
      if (!filled(b.token)) refuse(401, "28000", "A seat token is needed");
      const seat = first(app, "seat", "token_sha256 = {:h}", { h: $security.sha256(b.token) });
      if (!seat) refuse(401, "28000", "No seat has this token");
      const now = nowIso();
      let user;
      if (!seat.getString("membership")) {
        user = new Record(app.findCollectionByNameOrId("users"));
        user.setRandomPassword();
        app.save(user);
        const s = save(app, "membership", { mission: seat.getString("mission"), team: seat.getString("team"), role: seat.getString("role"),
          role_kind: "player", user: user.id, identity_basis: "declared", joined_at: now });
        seat.set("membership", s.id);
      } else {
        const s = byId(app, "membership", seat.getString("membership"));
        user = byId(app, "users", s.getString("user"));
        user.refreshTokenKey();
        app.save(user);
      }
      seat.set("exchanges", seat.getInt("exchanges") + 1);
      seat.set("last_exchanged_at", now);
      app.save(seat);
      userId = user.id;
    });
  } catch (err) {
    if (!refused) throw err;
  }
  if (refused) return e.json(refused.status, refused);
  return $apis.recordAuthResponse(e, $app.findRecordById("users", userId), "");
}

// ── Team chat (not in the SQL) ───────────────────────────────────────────────────────────────────────────────────
function postMessage(e) {
  const userId = caller(e), missionId = e.request.pathValue("id");
  const b = e.requestInfo().body || {};
  return transact(e, (app, refuse) => {
    const s = membershipOf(app, missionId, userId);
    if (!s || s.getString("role_kind") !== "player" || !s.getString("team")) refuse(403, "42501", "Only a player posts to their team");
    if (!filled(b.body)) refuse(400, "23514", "A message needs a body");
    const msg = save(app, "message", { mission: missionId, team: s.getString("team"), membership: s.id, body: b.body, sent_at: nowIso() });
    return msg.publicExport();
  });
}

module.exports = { APPEND_ONLY, createMission, startMission, submitMove, endTurn, createSeat, join, postMessage };
