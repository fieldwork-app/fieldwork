// SPIKE 3 OF EXPERIMENT 233: the five checks against a local Supabase stack. Node 22, no dependencies: global fetch,
// global WebSocket (the Phoenix channel protocol for Realtime is written out below), and child_process for two things
// that are not the API: `supabase status` for the local keys, and `docker exec … psql` as the database owner, used only
// to read the ground truth a check compares against (and, in check 4, to show what the owner can still do, rolled back).
//
// Every request a check makes goes through the API (Kong → PostgREST, GoTrue or Realtime) as a real user: the
// facilitator's JWT, anonymous players' JWTs, another mission's facilitator, an outsider with an account, and an
// anonymous outsider who redeemed nothing.
//
// THE SERVICE KEY IS NOT USED FOR SETUP. Every seed step below is one the facilitator does with their own JWT: sign up,
// create the mission, add teams, roles, evidence and the secret, make seats. The service key appears only in check 4,
// to record what it can still do to the append-only tables.
//
// Run: supabase db reset && ./enable-private-only.sh && node run-checks.mjs

import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {randomUUID, randomBytes, createHash} from 'node:crypto';

const HERE = new URL('.', import.meta.url).pathname;
const PROJECT = 'fish-spike3';
const API = 'http://127.0.0.1:54321';
const status = (() => {
  const out = execFileSync('supabase', ['status', '-o', 'json'], {cwd: HERE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']});
  return JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1));
})();
const ANON = status.ANON_KEY, SERVICE = status.SERVICE_ROLE_KEY;
const SEED = JSON.parse(readFileSync(new URL('seed-accounts.json', import.meta.url), 'utf8')).accounts;

// ── Results ────────────────────────────────────────────────────────────────────────────────────────────────────────
const results = [], notes = [], measures = [];
const check = (n, name, ok, reason) => { results.push({n, name, ok: !!ok, reason}); };
const note = (n, text) => notes.push({n, text});
const measure = (name, value) => measures.push({name, value});
const ms = t0 => Math.round((performance.now() - t0) * 10) / 10;

// ── Ground truth: psql inside the database container, as its owner ─────────────────────────────────────────────────
function sql(q) {
  const out = execFileSync('docker', ['exec', `supabase_db_${PROJECT}`, 'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-F', '\t',
    '-v', 'ON_ERROR_STOP=1', '-c', q], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  return out.split('\n').filter(Boolean).map(l => l.split('\t'));
}
function sqlTry(q) {
  try { return {ok: true, rows: sql(q)}; }
  catch (e) { return {ok: false, error: String(e.stderr || e.message).trim().split('\n').find(l => l.startsWith('ERROR')) || String(e.stderr).trim()}; }
}
const one = q => sql(q)[0]?.[0];

// ── HTTP ───────────────────────────────────────────────────────────────────────────────────────────────────────────
async function call(token, method, path, body, {key = ANON, prefer} = {}) {
  const headers = {apikey: key, 'content-type': 'application/json', 'accept-profile': 'game', 'content-profile': 'game'};
  if (token) headers.authorization = 'Bearer ' + token;
  if (prefer) headers.prefer = prefer;
  const r = await fetch(API + '/rest/v1' + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
  const text = await r.text();
  let json; try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return {status: r.status, body: json, ok: r.status < 300};
}
const rpc = (tok, fn, args) => call(tok, 'POST', '/rpc/' + fn, args);
const select = (tok, table, query = '') => call(tok, 'GET', `/${table}?select=*${query}`);
const why = r => r.ok ? `HTTP ${r.status}` : `HTTP ${r.status} ${r.body?.code ?? ''} ${(r.body?.message ?? JSON.stringify(r.body)).slice(0, 90)}`;
const refused = r => !r.ok;

async function auth(path, body) {
  const r = await fetch(API + '/auth/v1' + path, {method: 'POST', headers: {apikey: ANON, 'content-type': 'application/json'}, body: JSON.stringify(body)});
  const j = await r.json();
  if (!r.ok) throw new Error(`${path}: ${r.status} ${JSON.stringify(j)}`);
  return {token: j.access_token, id: j.user.id};
}
async function account({email, password}) {
  try { return await auth('/token?grant_type=password', {email, password}); }
  catch { return await auth('/signup', {email, password}); }     // the facilitator signs themselves up
}
const anonymous = () => auth('/signup', {});                     // a player, or an outsider, signing in anonymously

// ── Realtime: the Phoenix channel protocol (vsn 1.0.0, JSON frames) ─────────────────────────────────────────────────
class Realtime {
  constructor(token) { this.token = token; this.ref = 0; this.waiting = new Map(); this.events = []; this.listeners = new Set(); }
  async open() {
    this.ws = new WebSocket(`${API.replace('http', 'ws')}/realtime/v1/websocket?apikey=${ANON}&vsn=1.0.0`);
    this.ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.event === 'phx_reply' && this.waiting.has(m.ref)) { this.waiting.get(m.ref)(m.payload); this.waiting.delete(m.ref); return; }
      const ev = {...m, at: performance.now()};
      this.events.push(ev); for (const l of this.listeners) l(ev);
    };
    await new Promise((ok, no) => { this.ws.onopen = ok; this.ws.onerror = no; });
    this.beat = setInterval(() => this.send('phoenix', 'heartbeat', {}), 20000);
    return this;
  }
  send(topic, event, payload, joinRef) {
    const ref = String(++this.ref);
    this.ws.send(JSON.stringify({topic, event, payload, ref, join_ref: joinRef ?? ref}));
    return ref;
  }
  /** Join `realtime:<sub>`. Resolves with the join reply and, for postgres_changes, the "Subscribed" system event. */
  async join(sub, {isPrivate = true, changes = [{event: 'INSERT', schema: 'game', table: 'message'}]} = {}) {
    const topic = 'realtime:' + sub;
    const ref = this.send(topic, 'phx_join', {config: {broadcast: {ack: false, self: false}, presence: {key: '', enabled: false},
      postgres_changes: changes, private: isPrivate}, access_token: this.token});
    const reply = await Promise.race([new Promise(ok => this.waiting.set(ref, ok)), sleep(8000).then(() => ({status: 'timeout'}))]);
    const failed = reply.status !== 'ok';
    if (failed || !changes.length) return {topic, reply, subscribed: false};
    // Wait for Realtime to say the database subscription is live, or for an error on the channel.
    const sys = await this.waitFor(ev => ev.topic === topic && (ev.event === 'system' || ev.event === 'phx_error' || ev.event === 'phx_close'), 10000);
    return {topic, reply, system: sys?.payload ?? sys?.event ?? 'none', subscribed: sys?.event === 'system' && sys.payload?.status === 'ok'};
  }
  waitFor(pred, timeout) {
    const found = this.events.find(pred); if (found) return Promise.resolve(found);
    return new Promise(ok => {
      const l = ev => { if (pred(ev)) { this.listeners.delete(l); clearTimeout(t); ok(ev); } };
      const t = setTimeout(() => { this.listeners.delete(l); ok(null); }, timeout);
      this.listeners.add(l);
    });
  }
  changes() { return this.events.filter(e => e.event === 'postgres_changes').map(e => ({at: e.at, topic: e.topic,
    row: e.payload?.data?.record ?? e.payload?.data?.new ?? e.payload?.record})); }
  close() { clearInterval(this.beat); try { this.ws.close(); } catch {} }
}
const sleep = t => new Promise(ok => setTimeout(ok, t));

// ── The world: as in tests/game-model.test.mjs ──────────────────────────────────────────────────────────────────────
// Mission M: teams A and B; roles facilitator, field officer, laboratory lead; players A field, A lab, B field; evidence
// e1 (turn 1, all), e2 (turn 1, laboratory lead), e3 (turn 1, team B), e4 (turn 2, all), e5 (turn 2, laboratory lead).
// Mission N belongs to another facilitator. The outsider holds no membership.
const H = c => c.repeat(64);
const decision = (mission, turn, action = 'Check the denominator for district 4') => ({p_mission: mission, p_turn: turn, p_kind: 'decision',
  p_action: action, p_reason: 'The rise follows a change in the reporting population', p_evidence_ref: 'urn:fieldwork:run:r1:step:rate',
  p_evidence_sha256: H('c'), p_reconsider_if: 'The rate stays high once the denominator is corrected'});

const runStarted = new Date().toISOString();
const F = await account(SEED.facilitator), F2 = await account(SEED.otherFacilitator), X = await account(SEED.outsider);
const XA = await anonymous();      // an anonymous outsider: signed in, redeemed nothing

async function seedMission(fac, title, teams) {
  const mission = (await rpc(fac.token, 'create_mission', {p_title: title, p_turn_count: 3, p_repository: 'https://github.com/digital-twin-ph/example-training-mission',
    p_commit: 'a'.repeat(40), p_kernel_sha256: H('b'), p_github_login: null})).body;
  const ins = async (table, rows) => { const r = await call(fac.token, 'POST', '/' + table, rows, {prefer: 'return=representation'});
    if (!r.ok) throw new Error(`seed ${table}: ${why(r)}`); return r.body; };
  const team = Object.fromEntries((await ins('team', teams.map(name => ({mission_id: mission, name})))).map(t => [t.name, t.id]));
  const role = Object.fromEntries((await ins('role', [{mission_id: mission, key: 'field-officer', label: 'Field officer', kind: 'player'},
    {mission_id: mission, key: 'laboratory-lead', label: 'Laboratory lead', kind: 'player'}])).map(r => [r.key, r.id]));
  return {mission, team, role, ins};
}
const tSeed = performance.now();
const M = await seedMission(F, 'Country X, three turns', ['Team A', 'Team B']);
const ev = (for_turn, team_id, role_id, label, c) => ({mission_id: M.mission, for_turn, team_id, role_id, label, path: `hidden/${label}.csv`, sha256: H(c)});
const evRows = await M.ins('evidence', [ev(1, null, null, 'e1', '1'), ev(1, null, M.role['laboratory-lead'], 'e2', '2'),
  ev(1, M.team['Team B'], null, 'e3', '3'), ev(2, null, null, 'e4', '4'), ev(2, null, M.role['laboratory-lead'], 'e5', '5')]);
const E = Object.fromEntries(evRows.map(e => [e.label, e.id])), label = Object.fromEntries(evRows.map(e => [e.id, e.label]));
await M.ins('mission_secret', [{mission_id: M.mission, seed: 1729, model_parameters: {r0: 1.8}, answer_key: {hotspot: 'Kalinga ward'}}]);
const seat = async (team, role) => (await rpc(F.token, 'create_seat', {p_mission: M.mission, p_team: M.team[team], p_role: M.role[role], p_label: `${team} ${role}`})).body;
const TOK = {aField: await seat('Team A', 'field-officer'), aLab: await seat('Team A', 'laboratory-lead'),
  bField: await seat('Team B', 'field-officer'), bLab: await seat('Team B', 'laboratory-lead')};
const N = await seedMission(F2, 'Another facilitator\'s mission', ['Team N']);
await N.ins('mission_secret', [{mission_id: N.mission, seed: 42, model_parameters: {}, answer_key: {}}]);
await N.ins('evidence', [{mission_id: N.mission, for_turn: 1, team_id: null, role_id: null, label: 'n1', path: 'hidden/n1.csv', sha256: H('9')}]);
const tokN = (await rpc(F2.token, 'create_seat', {p_mission: N.mission, p_team: N.team['Team N'], p_role: N.role['field-officer']})).body;
measure('seeding two missions as their facilitators (ms)', ms(tSeed));

const TABLES = ['mission', 'mission_secret', 'team', 'role', 'membership', 'turn', 'turn_end', 'evidence', 'release', 'move', 'resolution',
  'seat', 'seat_redemption', 'message'];
const missionFilter = (table, m) => table === 'mission' ? `&id=eq.${m}` : table === 'seat_redemption' ? '' : `&mission_id=eq.${m}`;
const truthCount = (table, m) => +one(table === 'mission' ? `select count(*) from game.mission where id='${m}'`
  : table === 'seat_redemption' ? `select count(*) from game.seat_redemption r join game.seat s on s.id=r.seat_id where s.mission_id='${m}'`
  : `select count(*) from game.${table} where mission_id='${m}'`);
async function readCount(tok, table, m) {
  const r = await select(tok, table, missionFilter(table, m));
  if (!r.ok) return {n: -1, r};
  const rows = table === 'seat_redemption' ? r.body.filter(x => sql(`select 1 from game.seat where id='${x.seat_id}' and mission_id='${m}'`).length) : r.body;
  return {n: rows.length, r};
}

// ═════ CHECK 1: JOINING BY TOKEN ═══════════════════════════════════════════════════════════════════════════════════
const P = {};
for (const [who, team, role] of [['aField', 'Team A', 'field-officer'], ['aLab', 'Team A', 'laboratory-lead'], ['bField', 'Team B', 'field-officer']]) {
  const t0 = performance.now();
  const u = await anonymous();
  const r = await rpc(u.token, 'redeem_seat', {p_token: TOK[who]});
  const first = await select(u.token, 'mission');
  const joinMs = ms(t0);
  P[who] = u;
  measure(`join to first read, ${who}: anonymous sign-in + redeem_seat + first select (ms)`, joinMs);
  const mine = (await select(u.token, 'membership', `&user_id=eq.${u.id}`)).body?.[0];
  check(1, `${who}'s token gives ${team}, ${role}`, r.ok && r.body.team === team && r.body.role === role && mine?.team_id === M.team[team]
    && mine?.role_id === M.role[role] && first.body?.length === 1,
    `redeem ${why(r)} → ${r.body?.team}/${r.body?.role}; membership row team=${mine?.team_id === M.team[team] ? team : mine?.team_id}; mission rows ${first.body?.length}`);
}
{
  const before = one(`select count(*) from game.membership`);
  const wrong = [['a random token', randomBytes(32).toString('hex')], ['an empty token', ''], ['null', null],
    ['the stored hash itself', one(`select token_sha256 from game.seat limit 1`)], ['a token with one character changed', TOK.aField.slice(0, -1) + (TOK.aField.at(-1) === '0' ? '1' : '0')]];
  const u = await anonymous();
  for (const [what, tok] of wrong) {
    const r = await rpc(u.token, 'redeem_seat', {p_token: tok});
    check(1, `${what} is refused`, refused(r), why(r));
  }
  check(1, 'refused tokens create no membership', one(`select count(*) from game.membership`) === before, `memberships ${before} before and after`);
  const r = await call(null, 'POST', '/rpc/redeem_seat', {p_token: TOK.aField});
  check(1, 'redeeming without signing in is refused', refused(r), why(r));
}
{ // a player cannot choose or change their team or role
  const p = P.aField, mine = (await select(p.token, 'membership', `&user_id=eq.${p.id}`)).body[0];
  let r = await rpc(p.token, 'redeem_seat', {p_token: TOK.aField, p_team: M.team['Team B']});
  check(1, 'redeem_seat takes no team argument (sending one is refused)', refused(r), why(r));
  r = await call(p.token, 'PATCH', `/membership?id=eq.${mine.id}`, {team_id: M.team['Team B']});
  const after = one(`select team_id from game.membership where id='${mine.id}'`);
  check(1, 'a player cannot change their membership\'s team', refused(r) && after === M.team['Team A'], `${why(r)}; team still ${after === M.team['Team A'] ? 'A' : after}`);
  r = await call(p.token, 'PATCH', `/membership?id=eq.${mine.id}`, {role_id: M.role['laboratory-lead']});
  check(1, 'a player cannot change their membership\'s role', refused(r) && one(`select role_id from game.membership where id='${mine.id}'`) === M.role['field-officer'], why(r));
  const fresh = await anonymous();
  r = await call(fresh.token, 'POST', '/membership', {mission_id: M.mission, team_id: M.team['Team B'], role_id: M.role['field-officer'], role_kind: 'player', user_id: fresh.id});
  check(1, 'an anonymous user cannot insert a membership of their choosing', refused(r), why(r));
  r = await call(p.token, 'POST', '/seat', {mission_id: M.mission, team_id: M.team['Team B'], role_id: M.role['field-officer'], token_sha256: H('d')});
  check(1, 'a player cannot insert a seat', refused(r), why(r));
  r = await rpc(p.token, 'create_seat', {p_mission: M.mission, p_team: M.team['Team B'], p_role: M.role['field-officer']});
  check(1, 'a player cannot make a seat', refused(r), why(r));
  r = await select(p.token, 'seat');
  check(1, 'a player reads no seats (no token hashes)', r.ok && r.body.length === 0, `${why(r)}, ${r.body?.length} rows`);
  r = await rpc(p.token, 'create_mission', {p_title: 'mine', p_turn_count: 1, p_repository: 'https://github.com/x/y', p_commit: 'a'.repeat(40), p_kernel_sha256: H('b')});
  check(1, 'an anonymous player cannot create a mission (and so become a facilitator)', refused(r), why(r));
  r = await rpc(F2.token, 'create_seat', {p_mission: M.mission, p_team: M.team['Team A'], p_role: M.role['field-officer']});
  check(1, 'another mission\'s facilitator cannot make a seat in this mission', refused(r), why(r));
  r = await rpc(F.token, 'create_seat', {p_mission: M.mission, p_team: N.team['Team N'], p_role: M.role['field-officer']});
  check(1, 'the facilitator cannot make a seat on another mission\'s team', refused(r), why(r));
}
{ // reusing a token
  const before = +one(`select count(*) from game.seat_redemption`);
  let r = await rpc(P.aField.token, 'redeem_seat', {p_token: TOK.aField});
  check(1, 'the same user redeeming again changes nothing', r.ok && r.body.rebound === false && +one(`select count(*) from game.seat_redemption`) === before,
    `${why(r)} rebound=${r.body?.rebound}; redemptions ${before} → ${one('select count(*) from game.seat_redemption')}`);
  const membershipBefore = one(`select id from game.membership where user_id='${P.aField.id}'`);
  const device2 = await anonymous();
  r = await rpc(device2.token, 'redeem_seat', {p_token: TOK.aField});
  const oldReads = (await select(P.aField.token, 'mission')).body.length, newReads = (await select(device2.token, 'mission')).body.length;
  check(1, 'the same token on a new device moves the seat there: same membership, same team and role', r.ok && r.body.rebound === true
    && r.body.membership_id === membershipBefore && r.body.team === 'Team A' && r.body.role === 'field-officer',
    `${why(r)} rebound=${r.body?.rebound}, membership ${r.body?.membership_id === membershipBefore ? 'unchanged' : 'CHANGED'}`);
  check(1, 'the old device loses access at once; the new one reads the mission', oldReads === 0 && newReads === 1, `old device reads ${oldReads} missions, new ${newReads}`);
  check(1, 'each redemption is recorded (append-only), the rebinding marked', +one(`select count(*) from game.seat_redemption where rebound`) === 1, `${one('select count(*) from game.seat_redemption')} redemptions, ${one('select count(*) from game.seat_redemption where rebound')} rebound`);
  P.aFieldOld = P.aField; P.aField = device2;
  r = await rpc(P.aLab.token, 'redeem_seat', {p_token: TOK.bLab});
  const labTeam = one(`select team_id from game.membership where user_id='${P.aLab.id}'`);
  check(1, 'a player already holding a seat cannot take another (A lab redeeming B\'s laboratory seat)', refused(r) && labTeam === M.team['Team A'], `${why(r)}; still team ${labTeam === M.team['Team A'] ? 'A' : labTeam}`);
  r = await rpc(P.bField.token, 'redeem_seat', {p_token: tokN});
  check(1, 'a token for another mission binds only to that mission\'s seat', r.ok && r.body.mission_id === N.mission && r.body.team === 'Team N', `${why(r)} → ${r.body?.team}`);
  // undo is impossible (append-only redemptions); B field now also plays in N, which the read checks below account for.
  r = await select(P.aField.token, 'seat_redemption');
  const fr = await select(F.token, 'seat_redemption');
  check(1, 'redemptions are the facilitator\'s to read, not a player\'s', r.ok && r.body.length === 0 && fr.body.length === 4, `player ${r.body?.length}, facilitator ${fr.body?.length} (of M's 4)`);
}

// ═════ CHECK 2: WHO READS WHAT (part 1: before the start, and in turn 1) ═══════════════════════════════════════════════
const players = {aField: P.aField, aLab: P.aLab, bField: P.bField};
const ids = async (tok, table, q = `&mission_id=eq.${M.mission}`) => ((await select(tok, table, q)).body ?? []).map(r => r.id ?? r.evidence_id);
const labels = async (tok, table) => (await ids(tok, table)).map(i => label[i]).sort().join(',') || '(none)';
for (const [who, p] of Object.entries(players)) {
  check(2, `before the start, ${who} reads no evidence and no release`, (await labels(p.token, 'evidence')) === '(none)' && (await labels(p.token, 'release')) === '(none)',
    `evidence ${await labels(p.token, 'evidence')}, release ${await labels(p.token, 'release')}`);
}
let r = await rpc(F.token, 'start_mission', {p_mission: M.mission});
check(3, 'the facilitator starts the mission (turn 1 opens)', r.ok && r.body?.[0]?.opened_turn === 1 && r.body[0].replayed === false, why(r));
r = await rpc(P.aField.token, 'start_mission', {p_mission: M.mission});
check(3, 'a player cannot start the mission', refused(r), why(r));
const mA = (await rpc(P.aField.token, 'submit_move', decision(M.mission, 1, 'A: check the denominator'))).body;
const mB = (await rpc(P.bField.token, 'submit_move', decision(M.mission, 1, 'B: visit the clinic'))).body;
const mOld = await rpc(P.aFieldOld.token, 'submit_move', decision(M.mission, 1, 'from the old device'));
check(1, 'the old device can no longer make a move', refused(mOld), why(mOld));

for (const [who, p] of Object.entries(players)) {
  const seen = await select(p.token, 'mission'), roles = await select(p.token, 'role', `&mission_id=eq.${M.mission}`), turns = await select(p.token, 'turn', `&mission_id=eq.${M.mission}`);
  check(2, `${who} reads the mission, its three roles and its turn`, seen.body.filter(m => m.id === M.mission).length === 1 && roles.body.length === 3 && turns.body.length === 1,
    `mission ${seen.body.filter(m => m.id === M.mission).length}, roles ${roles.body.length}, turns ${turns.body.length}`);
}
{
  const fac = [];
  for (const table of TABLES) { const {n} = await readCount(F.token, table, M.mission); fac.push([table, n, truthCount(table, M.mission)]); }
  const off = fac.filter(([, n, t]) => n !== t);
  check(2, 'the facilitator reads every row of their own mission, in every table', off.length === 0,
    off.length ? 'short: ' + off.map(([t, n, tr]) => `${t} ${n}/${tr}`).join(', ') : fac.map(([t, n]) => `${t} ${n}`).join(', '));
  check(2, 'the facilitator reads the secret and the unreleased evidence', (await select(F.token, 'mission_secret', `&mission_id=eq.${M.mission}`)).body?.[0]?.seed === 1729
    && (await labels(F.token, 'evidence')) === 'e1,e2,e3,e4,e5', `evidence ${await labels(F.token, 'evidence')}`);
  for (const [who, u, m] of [['another mission\'s facilitator', F2, M.mission], ['an outsider with an account', X, M.mission], ['an anonymous outsider', XA, M.mission],
    ['the old device', P.aFieldOld, M.mission], ['mission M\'s facilitator', F, N.mission]]) {
    const got = [];
    for (const table of TABLES) { const {n} = await readCount(u.token, table, m); if (n !== 0) got.push(`${table} ${n}`); }
    check(2, `${who} reads nothing of mission ${m === M.mission ? 'M' : 'N'}`, got.length === 0, got.length ? 'read: ' + got.join(', ') : `0 rows in each of ${TABLES.length} tables`);
  }
  for (const u of [XA]) {
    const got = [];
    for (const table of TABLES) { const r = await select(u.token, table); if (r.body?.length) got.push(`${table} ${r.body.length}`); }
    check(2, 'an anonymous outsider reads nothing at all, unfiltered', got.length === 0, got.length ? got.join(', ') : `0 rows in each of ${TABLES.length} tables`);
  }
  const r = await call(null, 'GET', '/mission?select=*');
  check(2, 'with the publishable key and no sign-in, nothing is readable', refused(r) || r.body.length === 0, why(r));
}
{
  const team = async (p) => (await ids(p.token, 'team')).map(i => i === M.team['Team A'] ? 'A' : i === M.team['Team B'] ? 'B' : i).join(',');
  check(2, 'A field reads team A only; B field reads team B only', (await team(P.aField)) === 'A' && (await team(P.bField)) === 'B', `A field: ${await team(P.aField)}; B field: ${await team(P.bField)}`);
  const mem = async p => (await select(p.token, 'membership', `&mission_id=eq.${M.mission}`)).body;
  const aMem = await mem(P.aField), bMem = await mem(P.bField);
  check(2, 'A field reads A\'s two memberships; B field reads B\'s one', aMem.length === 2 && aMem.every(x => x.team_id === M.team['Team A']) && bMem.length === 1 && bMem[0].team_id === M.team['Team B'],
    `A field ${aMem.length}, B field ${bMem.length}`);
  check(2, 'no player reads the facilitator\'s membership', ![...aMem, ...bMem, ...await mem(P.aLab)].some(x => x.role_kind === 'facilitator'), 'none with role_kind facilitator');
  const moves = async p => (await ids(p.token, 'move')).map(i => i === mA.id ? 'mA' : i === mB.id ? 'mB' : i).join(',');
  check(2, 'A lab reads A\'s move only; B field reads B\'s only', (await moves(P.aLab)) === 'mA' && (await moves(P.bField)) === 'mB', `A lab: ${await moves(P.aLab)}; B field: ${await moves(P.bField)}`);
  const want = {aField: 'e1', aLab: 'e1,e2', bField: 'e1,e3'};
  for (const [who, p] of Object.entries(players)) {
    check(2, `evidence by team and role: ${who} reads ${want[who]}`, (await labels(p.token, 'evidence')) === want[who], `reads ${await labels(p.token, 'evidence')}`);
  }
  check(2, 'release rows follow the same rule (A lab: e1,e2)', (await labels(P.aLab.token, 'release')) === 'e1,e2', `reads ${await labels(P.aLab.token, 'release')}`);
  for (const [who, p] of Object.entries(players)) {
    const l = await labels(p.token, 'evidence');
    check(2, `nothing unreleased: ${who} reads neither e4 nor e5 in turn 1`, !l.includes('e4') && !l.includes('e5'), `reads ${l}`);
    const s = await select(p.token, 'mission_secret');
    check(2, `${who} reads no secret while in play`, s.ok && s.body.length === 0, `${s.body?.length} rows`);
  }
  const s = await select(P.bField.token, 'evidence', `&mission_id=eq.${N.mission}`);
  check(2, 'B field, also seated in N (not yet started), reads none of N\'s evidence', s.ok && s.body.length === 0, `${s.body?.length} rows`);
}

// ═════ CHECK 3: ENDING A TURN ═══════════════════════════════════════════════════════════════════════════════════════
const turnOf = () => +one(`select current_turn from game.mission where id='${M.mission}'`);
{
  for (const [who, u] of [['A field', P.aField], ['A lab', P.aLab], ['B field', P.bField], ['another mission\'s facilitator', F2], ['an outsider', X], ['an anonymous outsider', XA]]) {
    const r = await rpc(u.token, 'end_turn', {p_mission: M.mission, p_turn: 1, p_request: randomUUID()});
    check(3, `${who} cannot end a turn`, refused(r) && turnOf() === 1, `${why(r)}; turn ${turnOf()}`);
  }
  check(3, 'no turn_end was written by those refusals', one(`select count(*) from game.turn_end where mission_id='${M.mission}'`) === '0', 'turn_end rows 0');
}
const a2 = (await rpc(P.aLab.token, 'submit_move', decision(M.mission, 1, 'A: second, later decision'))).body;
await rpc(P.aField.token, 'submit_move', {p_mission: M.mission, p_turn: 1, p_kind: 'proposal', p_action: 'a proposal after it'});
const q1 = randomUUID();
let t0 = performance.now();
const end1 = await rpc(F.token, 'end_turn', {p_mission: M.mission, p_turn: 1, p_request: q1});
measure('end_turn latency, turn 1, one request (ms)', ms(t0));
t0 = performance.now();
const end1again = await rpc(F.token, 'end_turn', {p_mission: M.mission, p_turn: 1, p_request: q1});
measure('end_turn latency, the same request replayed (ms)', ms(t0));
check(3, 'the facilitator ends turn 1: ended 1, opened 2', end1.ok && end1.body[0].ended_turn === 1 && end1.body[0].opened_turn === 2 && end1.body[0].replayed === false, JSON.stringify(end1.body));
check(3, 'the same request id again answers the same, marked replayed', end1again.ok && end1again.body[0].ended_turn === 1 && end1again.body[0].opened_turn === 2 && end1again.body[0].replayed === true, JSON.stringify(end1again.body));
{
  const c = q => one(q.replace('$M', `'${M.mission}'`));
  const counts = [c(`select count(*) from game.turn_end where mission_id=$M`), c(`select count(*) from game.turn where mission_id=$M`), c(`select count(*) from game.resolution where mission_id=$M`), c(`select count(*) from game.release where evidence_id='${E.e4}'`), turnOf()];
  check(3, 'and the turn advanced once: 1 turn_end, 2 turns, 2 resolutions, e4 released once, mission at turn 2', counts.join() === '1,2,2,1,2', `turn_end ${counts[0]}, turn ${counts[1]}, resolution ${counts[2]}, e4 releases ${counts[3]}, at turn ${counts[4]}`);
  const res = Object.fromEntries(sql(`select team_id, decision_move_id from game.resolution where mission_id='${M.mission}' and turn_number=1`));
  check(3, 'each team\'s last decision in time is its resolution (A: the later decision, not the proposal; B: its one)', res[M.team['Team A']] === a2.id && res[M.team['Team B']] === mB.id,
    `A → ${res[M.team['Team A']] === a2.id ? 'a2' : res[M.team['Team A']]}, B → ${res[M.team['Team B']] === mB.id ? 'mB' : res[M.team['Team B']]}`);
  const tx = sql(`select 'turn_end', xmin::text, ended_at from game.turn_end where mission_id='${M.mission}' and turn_number=1
    union all select 'turn 2', xmin::text, opened_at from game.turn where mission_id='${M.mission}' and number=2
    union all select 'resolution', xmin::text, resolved_at from game.resolution where mission_id='${M.mission}' and turn_number=1
    union all select 'release '||e.label, r.xmin::text, released_at from game.release r join game.evidence e on e.id=r.evidence_id where r.mission_id='${M.mission}' and r.turn_number=2`);
  const xids = new Set(tx.map(r => r[1])), times = new Set(tx.map(r => r[2]));
  check(3, 'turn 2\'s evidence is released in the same transaction as turn 1\'s end', xids.size === 1 && times.size === 1 && tx.filter(r => r[0].startsWith('release')).length === 2,
    `${tx.length} rows (${tx.map(r => r[0]).join(', ')}) share ${xids.size} transaction id and ${times.size} timestamp`);
}
{
  const late = await rpc(P.aField.token, 'submit_move', decision(M.mission, 1, 'too late for turn 1'));
  check(3, 'a move after the end is kept and marked late', late.ok && late.body.late === true && (await ids(F.token, 'move')).includes(late.body.id), `${why(late)} late=${late.body?.late}`);
  const res = one(`select decision_move_id from game.resolution where mission_id='${M.mission}' and turn_number=1 and team_id='${M.team['Team A']}'`);
  check(3, 'the late move is not counted: A\'s turn 1 resolution is unchanged', res === a2.id, `A → ${res === a2.id ? 'a2' : res}`);
  check(3, 'seen_through_turn is set by the server: 1 for a turn-1 move in time, 2 for the late one', mA.seen_through_turn === 1 && late.body.seen_through_turn === 2,
    `mA ${mA.seen_through_turn}, late ${late.body.seen_through_turn}`);
  let r = await rpc(P.aField.token, 'submit_move', {...decision(M.mission, 2), p_seen_through_turn: 1});
  check(3, 'a caller cannot send seen_through_turn (no such argument)', refused(r), why(r));
  r = await call(P.aField.token, 'POST', '/move', {mission_id: M.mission, team_id: M.team['Team A'], turn_number: 2, membership_id: a2.membership_id, role_id: a2.role_id,
    user_id: P.aField.id, kind: 'proposal', action: 'forged', made_at: '2026-01-01T00:00:00Z', late: false, seen_through_turn: 1});
  check(3, 'a player cannot insert a move directly (time, lateness and snapshot are the server\'s)', refused(r), why(r));
  r = await rpc(P.bField.token, 'submit_move', {...decision(M.mission, 2), team_id: M.team['Team A']});
  check(3, 'a move\'s team comes from the membership, whatever the caller sends', refused(r) || r.body?.team_id === M.team['Team B'], `${why(r)} (PostgREST rejects the unknown argument)`);
  r = await rpc(P.aField.token, 'submit_move', decision(M.mission, 3));
  check(3, 'a move for a turn that has not opened is refused', refused(r), why(r));
  const bad = {...decision(M.mission, 2)}; delete bad.p_reconsider_if;
  r = await rpc(P.aField.token, 'submit_move', bad);
  check(3, 'a decision without what would change it is refused', refused(r), why(r));
}
// Turn 2: 20 different End turn requests at once, interleaved with 20 decisions from both teams.
{
  const requests = Array.from({length: 20}, () => randomUUID());
  const movers = [P.aField, P.aLab, P.bField];
  t0 = performance.now();
  // Sent in this order, all without waiting: seven moves, then the ends and the other thirteen moves alternating, so
  // that some moves reach the database before the end and some after it.
  const sendMove = i => rpc(movers[i % 3].token, 'submit_move', decision(M.mission, 2, `race ${i}`)).then(r => ({kind: 'move', r}));
  const sendEnd = q => rpc(F.token, 'end_turn', {p_mission: M.mission, p_turn: 2, p_request: q}).then(r => ({kind: 'end', r}));
  const sent = [];
  for (let i = 0; i < 7; i++) sent.push(sendMove(i));
  for (let i = 0; i < 20; i++) { sent.push(sendEnd(requests[i])); if (7 + i < 20) sent.push(sendMove(7 + i)); }
  const all = await Promise.all(sent);
  measure('20 concurrent end_turn + 20 concurrent submit_move, wall time (ms)', ms(t0));
  const ends = all.filter(x => x.kind === 'end'), won = ends.filter(x => x.r.ok && x.r.body[0].replayed === false);
  const stale = ends.filter(x => !x.r.ok && x.r.body?.code === '40001');
  check(3, '20 different concurrent end_turn requests: exactly one advances the turn, 19 refused as stale', won.length === 1 && stale.length === 19,
    `${won.length} advanced, ${stale.length} refused 40001, others: ${ends.filter(x => !won.includes(x) && !stale.includes(x)).map(x => why(x.r)).join('; ') || 'none'}`);
  const counts = [one(`select count(*) from game.turn_end where mission_id='${M.mission}' and turn_number=2`), turnOf(), one(`select count(*) from game.turn where mission_id='${M.mission}'`)];
  check(3, 'and the database agrees: one turn_end for turn 2, mission at turn 3, 3 turns', counts.join() === '1,3,3', `turn_end ${counts[0]}, at turn ${counts[1]}, turns ${counts[2]}`);
  const moves = all.filter(x => x.kind === 'move');
  const endedAt = one(`select ended_at from game.turn_end where mission_id='${M.mission}' and turn_number=2`);
  const rows = sql(`select id, late, made_at < '${endedAt}'::timestamptz from game.move where mission_id='${M.mission}' and action like 'race %'`);
  const inconsistent = rows.filter(([, late, before]) => (late === 't') === (before === 't'));
  check(3, 'the 20 racing moves are all stored, and each is late exactly when it was made after the end', moves.every(x => x.r.ok) && rows.length === 20 && inconsistent.length === 0,
    `${rows.length} stored, ${rows.filter(r => r[1] === 'f').length} in time, ${rows.filter(r => r[1] === 't').length} late, ${inconsistent.length} inconsistent`);
  note(3, `in the race, ${rows.filter(r => r[1] === 'f').length} of 20 moves committed before the end and ${rows.filter(r => r[1] === 't').length} after it`);
  // Expected resolution, computed by the database owner from the rows: each team's last in-time decision of turn 2.
  const expect = Object.fromEntries(sql(`select tm.id, coalesce((select mv.id::text from game.move mv where mv.mission_id=tm.mission_id and mv.team_id=tm.id
    and mv.turn_number=2 and mv.kind='decision' and mv.made_at < '${endedAt}'::timestamptz order by mv.made_at desc, mv.seq desc limit 1), '') from game.team tm where tm.mission_id='${M.mission}'`));
  const got = Object.fromEntries(sql(`select team_id, coalesce(decision_move_id::text,'') from game.resolution where mission_id='${M.mission}' and turn_number=2`));
  const lateIds = new Set(rows.filter(r => r[1] === 't').map(r => r[0]));
  check(3, 'under the race, each team\'s resolution is its last decision made before the end, never a late one',
    Object.keys(expect).every(t => expect[t] === got[t]) && !Object.values(got).some(id => lateIds.has(id)),
    `A ${expect[M.team['Team A']] === got[M.team['Team A']] ? 'matches' : 'DIFFERS'}, B ${expect[M.team['Team B']] === got[M.team['Team B']] ? 'matches' : 'DIFFERS'}`);
}
// Turn 3 (the last): the same request id 10 times at once.
{
  const q3 = randomUUID();
  const all = await Promise.all(Array.from({length: 10}, () => rpc(F.token, 'end_turn', {p_mission: M.mission, p_turn: 3, p_request: q3})));
  const first = all.filter(r => r.ok && r.body[0].replayed === false), replays = all.filter(r => r.ok && r.body[0].replayed === true);
  check(3, 'the same request id 10 times at once: one end, nine replays, all answer ended 3 / opened none', first.length === 1 && replays.length === 9
    && all.every(r => r.ok && r.body[0].ended_turn === 3 && r.body[0].opened_turn === null), `${first.length} first, ${replays.length} replayed, ${all.filter(r => !r.ok).length} refused`);
  const st = one(`select status from game.mission where id='${M.mission}'`), n3 = one(`select count(*) from game.turn_end where mission_id='${M.mission}' and turn_number=3`);
  check(3, 'the last turn\'s end opens the debrief and opens no turn', st === 'debrief' && n3 === '1' && one(`select count(*) from game.turn where mission_id='${M.mission}'`) === '3', `status ${st}, turn_end(3) ${n3}`);
  const r = await rpc(F.token, 'end_turn', {p_mission: M.mission, p_turn: 3, p_request: randomUUID()});
  check(3, 'another request after the debrief is refused', refused(r), why(r));
  const lateB = await rpc(P.bField.token, 'submit_move', decision(M.mission, 3, 'B: only decision, too late'));
  const resB = one(`select coalesce(decision_move_id::text,'none') from game.resolution where mission_id='${M.mission}' and turn_number=3 and team_id='${M.team['Team B']}'`);
  check(3, 'a team whose only decision for a turn is late has no accepted decision for it', lateB.ok && lateB.body.late === true && resB === 'none', `late=${lateB.body?.late}, B turn 3 → ${resB}`);
}

// ═════ CHECK 2: WHO READS WHAT (part 2: after turns end, and at the debrief) ═══════════════════════════════════════════
{
  const res = async p => [...new Set((await select(p.token, 'resolution', `&mission_id=eq.${M.mission}`)).body.map(o => o.team_id === M.team['Team A'] ? 'A' : 'B'))].join(',');
  check(2, 'resolutions: A field reads A\'s only; B field reads B\'s only', (await res(P.aField)) === 'A' && (await res(P.bField)) === 'B', `A field: ${await res(P.aField)}; B field: ${await res(P.bField)}`);
  const want = {aField: 'e1,e4', aLab: 'e1,e2,e4,e5', bField: 'e1,e3,e4'};
  for (const [who, p] of Object.entries(players))
    check(2, `after turn 1 ended, ${who} reads ${want[who]} (turn 2's release added by team and role)`, (await labels(p.token, 'evidence')) === want[who], `reads ${await labels(p.token, 'evidence')}`);
  for (const [who, p] of Object.entries(players)) {
    const s = await select(p.token, 'mission_secret', `&mission_id=eq.${M.mission}`);
    check(2, `at the debrief, ${who} reads the secret`, s.ok && s.body.length === 1 && s.body[0].seed === 1729, `${s.body?.length} rows`);
  }
  for (const [who, u] of [['an outsider', X], ['another mission\'s facilitator', F2], ['an anonymous outsider', XA], ['the old device', P.aFieldOld]]) {
    const s = await select(u.token, 'mission_secret');
    check(2, `at the debrief, ${who} still reads no secret of M`, s.ok && !s.body.some(x => x.mission_id === M.mission), `${s.body?.filter(x => x.mission_id === M.mission).length} rows`);
  }
  const s = await select(P.bField.token, 'mission_secret', `&mission_id=eq.${N.mission}`);
  check(2, 'B field, seated in N too, does not read N\'s secret: M\'s debrief does not open N\'s', s.ok && s.body.length === 0, `${s.body?.length} rows`);
}

// ═════ CHECK 5: CHAT ═══════════════════════════════════════════════════════════════════════════════════════════════
const chat = {};
{
  const topicA = `team:${M.team['Team A']}`, topicB = `team:${M.team['Team B']}`;
  const subs = {
    aLab: await new Realtime(P.aLab.token).open(), bField: await new Realtime(P.bField.token).open(), facilitator: await new Realtime(F.token).open(),
    outsider: await new Realtime(X.token).open(), anonOutsider: await new Realtime(XA.token).open(), bIntoA: await new Realtime(P.bField.token).open(),
    publicListener: await new Realtime(XA.token).open(), bPublic: await new Realtime(P.bField.token).open()};
  const j = {
    aLab: await subs.aLab.join(topicA), bField: await subs.bField.join(topicB), facilitator: await subs.facilitator.join(topicA),
    outsider: await subs.outsider.join(topicA), anonOutsider: await subs.anonOutsider.join(topicA), bIntoA: await subs.bIntoA.join(topicA),
    publicListener: await subs.publicListener.join('lobby', {isPrivate: false}), bPublic: await subs.bPublic.join('lobby-b', {isPrivate: false})};
  const desc = x => `${x.reply.status}${x.reply.response?.reason ? ': ' + String(x.reply.response.reason).slice(0, 80) : ''}${x.subscribed ? ', subscribed' : ''}`;
  check(5, 'A lab joins team A\'s private channel and its database subscription goes live', j.aLab.subscribed, desc(j.aLab));
  check(5, 'B field joins team B\'s private channel', j.bField.subscribed, desc(j.bField));
  check(5, 'the facilitator joins team A\'s private channel', j.facilitator.subscribed, desc(j.facilitator));
  check(5, 'B field cannot join team A\'s private channel', !j.bIntoA.subscribed && j.bIntoA.reply.status !== 'ok', desc(j.bIntoA));
  check(5, 'an outsider with an account cannot join team A\'s private channel', !j.outsider.subscribed && j.outsider.reply.status !== 'ok', desc(j.outsider));
  check(5, 'an anonymous outsider cannot join team A\'s private channel', !j.anonOutsider.subscribed && j.anonOutsider.reply.status !== 'ok', desc(j.anonOutsider));
  check(5, 'a public (not private) channel is refused: private channels only', j.publicListener.reply.status !== 'ok' && j.bPublic.reply.status !== 'ok',
    `anonymous outsider: ${desc(j.publicListener)}; B field: ${desc(j.bPublic)}`);

  const tPost = performance.now();
  const msgA = await rpc(P.aField.token, 'post_message', {p_mission: M.mission, p_body: 'Team A: the denominator in district 4 changed in week 2'});
  const gotA = await subs.aLab.waitFor(e => e.event === 'postgres_changes' && (e.payload?.data?.record ?? e.payload?.data?.new)?.id === msgA.body?.id, 10000);
  if (gotA) measure('chat: post_message to arrival at a Team A subscriber over Realtime (ms)', Math.round((gotA.at - tPost) * 10) / 10);
  const msgB = await rpc(P.bField.token, 'post_message', {p_mission: M.mission, p_body: 'Team B: the clinic visit is booked'});
  const gotBatB = await subs.bField.waitFor(e => e.event === 'postgres_changes' && (e.payload?.data?.record ?? e.payload?.data?.new)?.id === msgB.body?.id, 10000);
  await sleep(3000);       // give anything that should not arrive the time to arrive
  const has = (s, m) => s.changes().some(c => c.row?.id === m.body?.id);
  check(5, 'A field\'s message is posted, attributed from the membership', msgA.ok && msgA.body.team_id === M.team['Team A'] && msgA.body.user_id === P.aField.id, why(msgA));
  check(5, 'it arrives live at the Team A subscriber', !!gotA, gotA ? `arrived in ${Math.round(gotA.at - tPost)} ms` : 'did not arrive in 10 s');
  check(5, 'it arrives at the facilitator', has(subs.facilitator, msgA), `facilitator received ${subs.facilitator.changes().length} changes`);
  check(5, 'it never arrives at the Team B subscriber', !has(subs.bField, msgA), `B received ${subs.bField.changes().length} change(s): ${subs.bField.changes().map(c => c.row?.body?.slice(0, 20)).join(' | ')}`);
  const others = ['outsider', 'anonOutsider', 'bIntoA', 'publicListener', 'bPublic'];
  const got = k => subs[k].changes().map(c => c.row?.id === msgA.body?.id ? 'A' : c.row?.id === msgB.body?.id ? 'B' : '?').join('') || '-';
  check(5, 'nor at any refused or public subscriber; outsiders receive nothing at all', !others.some(k => has(subs[k], msgA))
    && ['outsider', 'anonOutsider', 'publicListener'].every(k => !subs[k].changes().length), others.map(k => `${k} ${got(k)}`).join(', '));
  check(5, 'B\'s own message arrives at B and never at A', !!gotBatB && !has(subs.aLab, msgB), `B got it: ${!!gotBatB}; A lab got it: ${has(subs.aLab, msgB)}`);
  for (const s of Object.values(subs)) s.close();

  const read = async u => ((await select(u.token, 'message', `&mission_id=eq.${M.mission}`)).body ?? []).map(m => m.id === msgA.body.id ? 'A' : m.id === msgB.body.id ? 'B' : '?').sort().join(',') || '(none)';
  check(5, 'it is stored: the facilitator reads both teams\' messages', (await read(F)) === 'A,B', await read(F));
  check(5, 'only Team A reads A\'s message (A field and A lab read A; B field reads B)', (await read(P.aField)) === 'A' && (await read(P.aLab)) === 'A' && (await read(P.bField)) === 'B',
    `A field ${await read(P.aField)}, A lab ${await read(P.aLab)}, B field ${await read(P.bField)}`);
  check(5, 'outsiders, another facilitator and the old device read no messages', (await read(X)) === '(none)' && (await read(XA)) === '(none)'
    && (await read(F2)) === '(none)' && (await read(P.aFieldOld)) === '(none)', 'none');
  let r = await call(P.bField.token, 'POST', '/message', {mission_id: M.mission, team_id: M.team['Team A'], membership_id: msgA.body.membership_id, role_id: msgA.body.role_id,
    user_id: P.bField.id, body: 'forged into A', posted_at: new Date().toISOString()});
  check(5, 'a player cannot insert a message into another team directly', refused(r), why(r));
  r = await rpc(X.token, 'post_message', {p_mission: M.mission, p_body: 'hello'});
  check(5, 'an outsider cannot post', refused(r), why(r));
  r = await rpc(P.aLab.token, 'post_message', {p_mission: M.mission, p_body: '   '});
  check(5, 'an empty message is refused', refused(r), why(r));
  chat.msgA = msgA.body; chat.msgB = msgB.body;
}

// ═════ CHECK 4: APPEND-ONLY ════════════════════════════════════════════════════════════════════════════════════════
{
  const APPEND = ['move', 'turn', 'turn_end', 'release', 'resolution', 'message', 'seat_redemption'];
  const where = t => t === 'seat_redemption' ? `seat_id in (select id from game.seat where mission_id='${M.mission}')` : `mission_id='${M.mission}'`;
  const filter = t => t === 'seat_redemption' ? 'id=gt.0' : `mission_id=eq.${M.mission}`;
  const fingerprint = t => one(`select count(*)||':'||coalesce(md5(string_agg(x::text, '|' order by x::text)),'') from game.${t} x where ${where(t)}`);
  const patch = {move: {action: 'changed'}, turn: {opened_at: '2000-01-01T00:00:00Z'}, turn_end: {ended_at: '2000-01-01T00:00:00Z'}, release: {released_at: '2000-01-01T00:00:00Z'},
    resolution: {decision_move_id: null}, message: {body: 'changed'}, seat_redemption: {rebound: false}};
  for (const t of APPEND) {
    const before = fingerprint(t);
    const tries = [];
    for (const [who, tok, key] of [['player', P.aField.token, ANON], ['facilitator', F.token, ANON], ['service role', SERVICE, SERVICE]]) {
      const u = await call(tok, 'PATCH', `/${t}?${filter(t)}`, patch[t], {key, prefer: 'return=representation'});
      const d = await call(tok, 'DELETE', `/${t}?${filter(t)}`, undefined, {key, prefer: 'return=representation'});
      tries.push([who, u, d]);
    }
    const after = fingerprint(t);
    const ok = tries.every(([, u, d]) => refused(u) && refused(d)) && before === after;
    check(4, `${t}: update and delete refused for a player, the facilitator and the service role; rows unchanged`, ok,
      tries.map(([w, u, d]) => `${w} ${u.status}/${d.status}${u.body?.code ? ' ' + u.body.code : ''}`).join(', ') + `; ${before === after ? 'unchanged' : 'CHANGED'} (${before.split(':')[0]} rows)`);
  }
  const svc = await call(SERVICE, 'PATCH', `/move?mission_id=eq.${M.mission}`, {action: 'x'}, {key: SERVICE});
  note(4, `the service role's update is refused by the trigger, not by a permission: ${why(svc)}`);
  // What the service role and the database owner can still do. Each in a transaction that is rolled back.
  const forge = sqlTry(`begin; set local role service_role;
    insert into game.message (mission_id, team_id, membership_id, role_id, user_id, body, posted_at)
      select mission_id, '${M.team['Team B']}', membership_id, role_id, user_id, 'forged by the service role', '2000-01-01' from game.message where id='${chat.msgA.id}';
    insert into game.move (mission_id, team_id, turn_number, membership_id, role_id, user_id, kind, action, made_at, late, seen_through_turn)
      select mission_id, team_id, 1, membership_id, role_id, user_id, 'proposal', 'backdated', '2000-01-01', false, 1 from game.move where id='${a2.id}';
    select 'forged rows inserted'; rollback;`);
  note(4, `the service role can INSERT rows the functions would never write (a message put in another team, a backdated move): ${forge.ok ? 'it did, rolled back' : 'refused: ' + forge.error}`);
  const trunc = sqlTry(`begin; set local role service_role; truncate game.message; rollback;`);
  note(4, `the service role's TRUNCATE of game.message: ${trunc.ok ? 'SUCCEEDED (rolled back)' : 'refused: ' + trunc.error}`);
  const owner = sqlTry(`begin; alter table game.move disable trigger move_append_only; update game.move set action='rewritten by the owner' where id='${a2.id}'; select 'owner rewrote a move'; rollback;`);
  note(4, `the database owner (postgres) can disable the trigger and rewrite a move: ${owner.ok ? 'it did, rolled back' : 'refused: ' + owner.error}`);
  const replica = sqlTry(`begin; set local session_replication_role = replica; delete from game.message where id='${chat.msgB.id}'; rollback;`);
  note(4, `the owner skipping triggers with session_replication_role = replica: ${replica.ok ? 'it did, rolled back' : 'refused: ' + replica.error}`);
  const intact = one(`select count(*) from game.move where action='rewritten by the owner'`) === '0' && one(`select count(*) from game.message where body like 'forged%'`) === '0';
  check(4, 'after those rolled-back demonstrations, nothing was changed', intact, intact ? 'no forged or rewritten rows' : 'ROWS CHANGED');
}

// ═════ Found: a gap in the drafted insert policies (recorded, not changed) ═════════════════════════════════════════════
{
  // membership_prepare checks only that the caller facilitates the row's mission, not that the team and role belong to
  // it. Probed last, as it writes a membership that cannot be removed.
  const r = await call(F.token, 'POST', '/membership', {mission_id: M.mission, team_id: N.team['Team N'], role_id: M.role['field-officer'], role_kind: 'player', user_id: X.id},
    {prefer: 'return=representation'});
  note(2, `found: the facilitator can insert a membership in M on another mission's team (team N), for any user id: ${r.ok ? 'ACCEPTED' : 'refused: ' + why(r)}`);
  const e = await call(F.token, 'POST', '/evidence', {mission_id: M.mission, for_turn: 1, team_id: N.team['Team N'], role_id: N.role['field-officer'], label: 'cross', path: 'hidden/x.csv', sha256: H('e')});
  note(2, `found: the facilitator can insert evidence in M aimed at another mission's team and role: ${e.ok ? 'ACCEPTED' : 'refused: ' + why(e)}`);
}

// ═════ Measurements ════════════════════════════════════════════════════════════════════════════════════════════════
const stats = execFileSync('docker', ['stats', '--no-stream', '--format', '{{.Name}}\t{{.MemUsage}}'], {encoding: 'utf8'}).split('\n').filter(l => l.includes(PROJECT));
const toMiB = s => { const [v, u] = [parseFloat(s), s.replace(/[\d.\s]/g, '')]; return v * ({B: 1 / 1048576, KiB: 1 / 1024, MiB: 1, GiB: 1024}[u] ?? NaN); };
let total = 0; for (const l of stats) { const [name, use] = l.split('\t'); const mib = toMiB(use.split('/')[0].trim()); total += mib; measure(`memory ${name.replace('_' + PROJECT, '')} (MiB)`, Math.round(mib)); }
measure('memory, all five containers (MiB)', Math.round(total));
const images = execFileSync('docker', ['images', '--format', '{{.Repository}}:{{.Tag}}\t{{.Size}}'], {encoding: 'utf8'}).split('\n').filter(l => l.includes('supabase/'));
for (const l of images) measure(`image ${l.split('\t')[0]}`, l.split('\t')[1]);

// ═════ Report ══════════════════════════════════════════════════════════════════════════════════════════════════════
console.log(`F.I.S.H. spike 3, Supabase local stack. Run ${runStarted}. Node ${process.version}. ${status.API_URL}`);
const NAMES = {1: 'Joining by token', 2: 'Who reads what', 3: 'Ending a turn', 4: 'Append-only', 5: 'Chat'};
for (const n of [1, 2, 3, 4, 5]) {
  const rs = results.filter(r => r.n === n);
  console.log(`\n── Check ${n}: ${NAMES[n]}  (${rs.filter(r => r.ok).length}/${rs.length} pass)`);
  for (const r of rs) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name} — ${r.reason}`);
  for (const x of notes.filter(x => x.n === n)) console.log(`NOTE  ${x.text}`);
}
console.log('\n── Measurements');
for (const m of measures) console.log(`  ${m.name}: ${m.value}`);
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} cases pass; ${failed} fail.`);
process.exit(failed ? 1 : 0);
