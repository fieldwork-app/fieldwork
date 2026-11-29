// F.I.S.H. on PocketBase (experiment 233, spike 3): the five checks, against a running server.
// Node 22, no dependencies. Seeds a fresh mission each run, prints PASS/FAIL per case with a one-line reason.
//
//   node run-checks.mjs            (server at http://127.0.0.1:8091, credentials from ./seed.json)
//   FISH_PB=http://host:port node run-checks.mjs
//
// The check that deletes a collection (what a superuser can still do) runs only with FISH_DESTRUCTIVE=1, last. It
// leaves a *_deleted_message.js migration in pb_migrations (PocketBase's automigrate): delete it before the next run.

import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';

const BASE=process.env.FISH_PB||'http://127.0.0.1:8091';
const SEED=JSON.parse(readFileSync(new URL('./seed.json',import.meta.url),'utf8'));
const RUN=new Date().toISOString();
const H=c=>c.repeat(64);
const PAR=Number(process.env.FISH_PARALLEL||20);   // how many End turn requests are fired at once

// ── Reporting ────────────────────────────────────────────────────────────────────────────────────────────────────
const results=[];
function check(n,name,ok,reason){
  results.push({n,name,ok:!!ok});
  console.log(`${ok?'PASS':'FAIL'} [${n}] ${name}: ${reason}`);
}
// Equal values, ignoring object key order (the server's JSON key order is not stable).
const canon=v=>Array.isArray(v)?v.map(canon):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
const same=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
const sorted=a=>[...a].sort();

// ── HTTP ─────────────────────────────────────────────────────────────────────────────────────────────────────────
async function api(method,path,{token,body}={}){
  const headers={};
  if(token)headers.Authorization=token;
  if(body!==undefined)headers['Content-Type']='application/json';
  const res=await fetch(BASE+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  const text=await res.text();
  let json=null;try{json=text?JSON.parse(text):null;}catch{json={raw:text};}
  return {status:res.status,json};
}
const q=s=>encodeURIComponent(s);
async function list(token,collection,filter,extra=''){
  const r=await api('GET',`/api/collections/${collection}/records?perPage=500${filter?'&filter='+q(filter):''}${extra}`,{token});
  return {status:r.status,items:r.json?.items??[],json:r.json};
}
const view=(token,collection,id)=>api('GET',`/api/collections/${collection}/records/${id}`,{token});
async function login(email,password){
  const r=await api('POST','/api/collections/users/auth-with-password',{body:{identity:email,password}});
  if(r.status!==200)throw new Error(`login ${email}: ${r.status} ${JSON.stringify(r.json)}`);
  return {token:r.json.token,id:r.json.record.id};
}

// ── Realtime (server-sent events over fetch) ─────────────────────────────────────────────────────────────────────
async function subscribe(token,topics){
  const ctrl=new AbortController();
  const res=await fetch(BASE+'/api/realtime',{signal:ctrl.signal,headers:{Accept:'text/event-stream'}});
  const reader=res.body.getReader(),dec=new TextDecoder();
  const events=[];let buf='',onConnect;const connected=new Promise(r=>onConnect=r);
  (async()=>{try{for(;;){
    const {value,done}=await reader.read();if(done)break;
    buf+=dec.decode(value,{stream:true}).replace(/\r/g,'');
    let i;while((i=buf.indexOf('\n\n'))>=0){
      const raw=buf.slice(0,i);buf=buf.slice(i+2);const ev={};
      for(const line of raw.split('\n')){const k=line.indexOf(':');if(k<=0)continue;
        const f=line.slice(0,k),v=line.slice(k+1).replace(/^ /,'');ev[f]=f==='data'&&ev.data?ev.data+'\n'+v:v;}
      if(ev.event==='PB_CONNECT')onConnect(JSON.parse(ev.data).clientId);
      else if(ev.event)events.push({event:ev.event,at:performance.now(),json:ev.data?JSON.parse(ev.data):null});
    }}}catch{}})();
  const clientId=await connected;
  const r=await api('POST','/api/realtime',{token,body:{clientId,subscriptions:topics}});
  return {clientId,events,status:r.status,close:()=>ctrl.abort()};
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(pred,ms){const end=performance.now()+ms;while(performance.now()<end){if(pred())return true;await sleep(10);}return pred();}

// ── Seeding ──────────────────────────────────────────────────────────────────────────────────────────────────────
const su=(await api('POST','/api/collections/_superusers/auth-with-password',{body:{identity:SEED.superuser.email,password:SEED.superuser.password}})).json.token;
async function account(c){
  await api('POST','/api/collections/users/records',{token:su,body:{email:c.email,password:c.password,passwordConfirm:c.password}});
  return login(c.email,c.password);
}
const fac=await account(SEED.facilitator),facN=await account(SEED.otherFacilitator),outsider=await account(SEED.outsider);
const guest={token:undefined,id:''};

const missionBody=title=>({title,turnCount:3,templateRepository:'https://github.com/digital-twin-ph/example-training-mission',
  templateCommit:'a'.repeat(40),kernelSha256:H('b')});
async function createMission(who,title,turnCount=3){
  const r=await api('POST','/api/fish/missions',{token:who.token,body:{...missionBody(title),turnCount}});
  if(r.status!==200)throw new Error('create mission: '+JSON.stringify(r.json));
  return r.json;
}
async function create(who,collection,body){
  const r=await api('POST',`/api/collections/${collection}/records`,{token:who.token,body});
  if(r.status!==200)throw new Error(`create ${collection}: ${r.status} ${JSON.stringify(r.json)}`);
  return r.json.id;
}
const M=(await createMission(fac,`Country X, three turns (${RUN})`)).id;
const N=(await createMission(facN,`Mission N (${RUN})`)).id;
const TEAM={A:await create(fac,'team',{mission:M,name:'Team A'}),B:await create(fac,'team',{mission:M,name:'Team B'}),
  NA:await create(facN,'team',{mission:N,name:'Team N'})};
const ROLE={field:await create(fac,'role',{mission:M,key:'field-officer',label:'Field officer',kind:'player'}),
  lab:await create(fac,'role',{mission:M,key:'laboratory-lead',label:'Laboratory lead',kind:'player'}),
  nField:await create(facN,'role',{mission:N,key:'field-officer',label:'Field officer',kind:'player'})};
const ev=(forTurn,team,role,label,tag)=>create(fac,'evidence',{mission:M,for_turn:forTurn,team:team??'',role:role??'',label,path:`hidden/${tag}.csv`,sha256:H(tag)});
const E={e1:await ev(1,null,null,'Line list, week 1','1'),e2:await ev(1,null,ROLE.lab,'Laboratory results, week 1','2'),
  e3:await ev(1,TEAM.B,null,'District reports for team B','3'),e4:await ev(2,null,null,'Line list, week 2','4'),
  e5:await ev(2,null,ROLE.lab,'Laboratory results, week 2','5')};
const EV_NAME=Object.fromEntries(Object.entries(E).map(([k,v])=>[v,k]));
await create(fac,'mission_secret',{mission:M,seed:1729,model_parameters:{r0:1.8},answer_key:{hotspot:'Kalinga ward'}});
await create(facN,'mission_secret',{mission:N,seed:7,model_parameters:{r0:1.1},answer_key:{hotspot:'Elsewhere'}});
async function seat(who,mission,team,role){return api('POST',`/api/fish/missions/${mission}/seats`,{token:who.token,body:{team,role}});}
const SEAT={aField:(await seat(fac,M,TEAM.A,ROLE.field)).json,aLab:(await seat(fac,M,TEAM.A,ROLE.lab)).json,bField:(await seat(fac,M,TEAM.B,ROLE.field)).json};
console.log(`# F.I.S.H. on PocketBase, run ${RUN}, server ${BASE}, mission ${M}`);

// Preparation is the facilitator's (the SQL's insert policies) — a precondition, reported under check 2.
{
  const tries=[[facN,'team',{mission:M,name:'Team X'}],[outsider,'evidence',{mission:M,for_turn:1,label:'x',path:'x',sha256:H('9')}],
    [guest,'mission_secret',{mission:M,seed:1,model_parameters:{},answer_key:{}}],[facN,'role',{mission:M,key:'spy',label:'Spy',kind:'player'}]];
  const st=[];for(const [who,c,b] of tries)st.push((await api('POST',`/api/collections/${c}/records`,{token:who.token,body:b})).status);
  check(2,'only the facilitator prepares a mission (team, role, evidence, secret)',st.every(s=>s>=400),`other facilitator, outsider, guest refused: ${st.join(',')}`);
  const s1=await seat(facN,M,TEAM.A,ROLE.field),s2=await seat(fac,M,TEAM.NA,ROLE.field),s3=await seat(fac,M,TEAM.A,ROLE.nField);
  check(1,'only the mission\'s facilitator makes a seat, in its own team and a player role',s1.status===403&&s2.status===400&&s3.status===400,
    `other facilitator ${s1.status}, other mission's team ${s2.status}, other mission's role ${s3.status}`);
}

// ── Check 1: joining by token ────────────────────────────────────────────────────────────────────────────────────
const timings={join:[],endTurn:[],realtime:[]};
async function join(token,extra={}){return api('POST','/api/fish/join',{body:{token,...extra}});}
const P={};
for(const [name,team,role] of [['aField','A','field'],['aLab','A','lab'],['bField','B','field']]){
  const t0=performance.now();
  // The player tries to pick another team, role and mission: ignored, the seat decides.
  const r=await join(SEAT[name].token,{team:name==='bField'?TEAM.A:TEAM.B,role:ROLE.lab,mission:N,role_kind:'facilitator'});
  const first=await list(r.json?.token,'mission');
  timings.join.push(performance.now()-t0);
  P[name]={token:r.json?.token,id:r.json?.record?.id};
  const mine=(await list(P[name].token,'membership',`user="${P[name].id}"`)).items[0];
  check(1,`${name}: a valid token gives a session in the seat's team and role`,r.status===200&&first.items.length===1&&mine?.team===TEAM[team]&&mine?.role===ROLE[role]&&mine?.role_kind==='player',
    `join ${r.status}; membership team ${mine?.team===TEAM[team]?team:mine?.team}, role ${mine?.role===ROLE[role]?role:mine?.role}, despite asking for another team, role and mission`);
}
{
  const bad=[await join('x'.repeat(40)),await join(SEAT.aField.token.toUpperCase()),await join(''),await join(SEAT.aField.token.slice(0,-1))];
  check(1,'a wrong, altered, truncated or empty token is refused',bad.every(r=>r.status===401&&!r.json?.token),`statuses ${bad.map(r=>r.status).join(',')}, no session issued`);
  const pw=await api('POST','/api/collections/users/auth-with-password',{body:{identity:'',password:'x'}});
  check(1,'a player account cannot be entered by password (it has no email, and a random password nobody is told)',pw.status===400,`password sign-in with no identity ${pw.status}`);
}
{
  const mine=(await list(P.aField.token,'membership',`user="${P.aField.id}"`)).items[0];
  const tries=[await api('PATCH',`/api/collections/membership/records/${mine.id}`,{token:P.aField.token,body:{team:TEAM.B,role:ROLE.lab}}),
    await api('POST','/api/collections/membership/records',{token:P.aField.token,body:{mission:M,team:TEAM.B,role:ROLE.lab,role_kind:'player',user:P.aField.id,identity_basis:'declared',joined_at:RUN}}),
    await api('DELETE',`/api/collections/membership/records/${mine.id}`,{token:P.aField.token}),
    await api('PATCH',`/api/collections/users/records/${P.aField.id}`,{token:P.aField.token,body:{name:'Team B'}}),
    await api('PATCH',`/api/collections/seat/records/${SEAT.aField.seat}`,{token:P.aField.token,body:{team:TEAM.B}}),
    await api('POST','/api/collections/users/records',{token:P.aField.token,body:{password:'abcdefgh1',passwordConfirm:'abcdefgh1'}})];
  const after=(await list(P.aField.token,'membership',`user="${P.aField.id}"`)).items;
  check(1,'a player cannot change their team or role, nor make another membership, account or seat',tries.every(r=>r.status>=400)&&after.length===1&&after[0].team===TEAM.A&&after[0].role===ROLE.field,
    `update/create/delete membership, update self, update seat, create account: ${tries.map(r=>r.status).join(',')}; still Team A, field officer`);
}
{
  // The rule for a reused token: the same membership signs in again on the new device; earlier sessions end.
  const old=P.aField.token;
  const again=await join(SEAT.aField.token);
  const oldRefresh=await api('POST','/api/collections/users/auth-refresh',{token:old});
  const oldRead=await list(old,'membership');
  const newRead=await list(again.json.token,'membership',`user="${P.aField.id}"`);
  const memberships=(await list(fac.token,'membership',`mission="${M}" && role_kind="player"`)).items;
  const st=(await view(fac.token,'seat',SEAT.aField.seat)).json;
  check(1,'a reused token signs the same membership in again and ends the earlier session',again.status===200&&again.json.record.id===P.aField.id&&oldRefresh.status===401&&oldRead.items.length===0&&newRead.items.length===1&&memberships.length===3&&st.exchanges===2&&!('token_sha256' in st),
    `same account ${again.json.record.id===P.aField.id}; old session refresh ${oldRefresh.status}, reads ${oldRead.items.length} rows; new session reads its membership; 3 player memberships; seat shows 2 exchanges and no token digest`);
  P.aField.token=again.json.token;
  // Ten exchanges of one token at once still make one membership.
  const burst=await Promise.all(Array.from({length:10},()=>join(SEAT.bField.token)));
  const ids=new Set(burst.map(r=>r.json?.record?.id));
  const bMembers=(await list(fac.token,'membership',`mission="${M}" && team="${TEAM.B}"`)).items;
  check(1,'ten concurrent exchanges of one token: one account, one membership',burst.every(r=>r.status===200)&&ids.size===1&&[...ids][0]===P.bField.id&&bMembers.length===1,
    `${burst.filter(r=>r.status===200).length}/10 answered 200, ${ids.size} distinct account, ${bMembers.length} membership in Team B`);
  const fresh=await join(SEAT.bField.token);P.bField.token=fresh.json.token;
}

// ── Before the start ─────────────────────────────────────────────────────────────────────────────────────────────
for(const name of ['aField','aLab','bField']){
  const evs=await list(P[name].token,'evidence'),rel=await list(P[name].token,'release'),turns=await list(P[name].token,'turn');
  const v=await view(P[name].token,'evidence',E.e1);
  check(2,`${name}: before the start, no evidence, release or turn (list and view)`,evs.items.length===0&&rel.items.length===0&&turns.items.length===0&&v.status===404,
    `evidence ${evs.items.length}, release ${rel.items.length}, turn ${turns.items.length}, view e1 ${v.status}`);
}
{
  const mv=await api('POST',`/api/fish/missions/${M}/moves`,{token:P.aField.token,body:{turn:1,kind:'proposal',action:'early'}});
  check(3,'a move before the start is refused',mv.status===409&&mv.json.code==='55000',`${mv.status} ${mv.json.code}`);
}
{
  const r1=await api('POST',`/api/fish/missions/${M}/start`,{token:P.aField.token});
  const r2=await api('POST',`/api/fish/missions/${M}/start`,{token:fac.token});
  const r3=await api('POST',`/api/fish/missions/${M}/start`,{token:fac.token});
  const rel=(await list(fac.token,'release',`mission="${M}"`)).items.map(r=>EV_NAME[r.evidence]);
  check(3,'start: the facilitator only, once, releasing turn 1\'s evidence',r1.status===403&&same(r2.json,{openedTurn:1,replayed:false})&&same(r3.json,{openedTurn:1,replayed:true})&&same(sorted(rel),['e1','e2','e3']),
    `player ${r1.status}; first ${JSON.stringify(r2.json)}; again ${JSON.stringify(r3.json)}; released ${sorted(rel)}`);
}

// ── Moves in turn 1 ──────────────────────────────────────────────────────────────────────────────────────────────
const decision=(turn,action)=>({turn,kind:'decision',action,reason:'The rise follows a change in the reporting population',
  evidenceRef:'urn:fieldwork:run:r1:step:rate',evidenceSha256:H('c'),reconsiderIf:'The rate stays high once the denominator is corrected'});
async function move(who,body){const r=await api('POST',`/api/fish/missions/${M}/moves`,{token:who.token,body});if(r.status!==200)throw new Error('move '+JSON.stringify(r.json));return r.json;}
const MV={};
MV.a1=await move(P.aField,decision(1,'first'));
MV.a2=await move(P.aLab,decision(1,'second'));
MV.a3=await move(P.aField,{turn:1,kind:'proposal',action:'a proposal after it',team:TEAM.B,role:ROLE.lab,membership:'x',user:P.bField.id,
  made_at:'2000-01-01 00:00:00.000Z',late:true,seen_through_turn:99,seq:1});
MV.b1=await move(P.bField,{...decision(1,'B secret plan')});
check(3,'a move is attributed and timed by the server, whatever the caller sends',MV.a3.team===TEAM.A&&MV.a3.role===ROLE.field&&MV.a3.user===P.aField.id&&MV.a3.late===false&&MV.a3.seen_through_turn===1&&MV.a3.made_at>MV.a2.made_at&&MV.a3.seq===MV.a2.seq+1,
  `sent team B, lab role, another user, year 2000, late, seen 99, seq 1; stored Team A, field officer, own user, ${MV.a3.made_at}, late ${MV.a3.late}, seen ${MV.a3.seen_through_turn}, seq ${MV.a3.seq}`);
{
  const tries=[[fac,decision(1,'x'),'42501'],[outsider,decision(1,'x'),'42501'],[facN,decision(1,'x'),'42501'],[guest,decision(1,'x'),'42501'],
    [P.aField,decision(2,'x'),'55000'],[P.aField,{...decision(1,'x'),reason:'  '},'23514'],[P.aField,{...decision(1,'x'),evidenceSha256:'abc'},'23514'],
    [P.aField,{...decision(1,'x'),evidenceRef:'run 42 on my laptop'},'23514'],[P.aField,{turn:1,kind:'decision',action:'no reason'},'23514']];
  const got=[];for(const [who,b,code] of tries){const r=await api('POST',`/api/fish/missions/${M}/moves`,{token:who.token,body:b});got.push(r.json?.code===code);}
  check(3,'moves refused: facilitator, outsider, other facilitator, guest, unopened turn, decision missing its parts',got.every(Boolean),`${got.filter(Boolean).length}/${got.length} refused with the SQL's code`);
}

// ── Check 2: who reads what (turn 1, nothing ended) ──────────────────────────────────────────────────────────────
{
  const evs=(await list(fac.token,'evidence',`mission="${M}"`)).items.map(r=>EV_NAME[r.id]);
  const sec=(await list(fac.token,'mission_secret',`mission="${M}"`)).items;
  check(2,'the facilitator reads all evidence, unreleased included, and the secret',same(sorted(evs),['e1','e2','e3','e4','e5'])&&sec[0]?.seed===1729,
    `evidence ${sorted(evs)}; secret seed ${sec[0]?.seed}`);
}
const ALL=['mission','mission_secret','team','role','membership','turn','turn_end','evidence','release','move','resolution','seat','message'];
async function rowsOfM(who){
  const out={};
  for(const c of ALL){const l=await list(who.token,c);out[c]=l.items.filter(r=>(c==='mission'?r.id:r.mission)===M).length;}
  return out;
}
{
  for(const [name,who] of [['other mission\'s facilitator',facN],['outsider',outsider],['guest',guest]]){
    const seen=await rowsOfM(who);
    const views=[await view(who.token,'mission',M),await view(who.token,'evidence',E.e1),await view(who.token,'move',MV.a1.id),await view(who.token,'team',TEAM.A)];
    const total=Object.values(seen).reduce((a,b)=>a+b,0);
    check(2,`${name} reads nothing of mission M (13 lists, 4 views)`,total===0&&views.every(v=>v.status===404),`rows of M listed ${total}; views ${views.map(v=>v.status).join(',')}`);
  }
}
{
  const keys=['facilitator','field-officer','laboratory-lead'];
  for(const name of ['aField','aLab','bField']){
    const ms=(await list(P[name].token,'mission')).items.map(m=>m.id),rs=(await list(P[name].token,'role')).items.map(r=>r.key),ts=(await list(P[name].token,'turn')).items.map(t=>t.number);
    check(2,`${name} reads the mission, its roles and its turns, and not mission N`,same(ms,[M])&&same(sorted(rs),keys)&&same(ts,[1])&&(await view(P[name].token,'mission',N)).status===404,
      `missions ${ms.length}, roles ${sorted(rs)}, turns ${ts}`);
  }
}
const idsOf=items=>items.map(r=>r.id);
{
  const tA=idsOf((await list(P.aField.token,'team')).items),tB=idsOf((await list(P.bField.token,'team')).items);
  const vB=await view(P.aField.token,'team',TEAM.B);
  check(2,'a player reads their own team and not the other (list and view)',same(tA,[TEAM.A])&&same(tB,[TEAM.B])&&vB.status===404,`A reads ${tA.length} team, B reads ${tB.length}, A views B: ${vB.status}`);
  const mA=(await list(P.aField.token,'membership')).items,mB=(await list(P.bField.token,'membership')).items;
  const facMem=(await list(fac.token,'membership',`mission="${M}" && role_kind="facilitator"`)).items[0];
  const bMem=mB[0];
  const vs=[await view(P.aField.token,'membership',bMem.id),await view(P.aField.token,'membership',facMem.id),await view(P.bField.token,'membership',facMem.id)];
  check(2,'a player reads their own team\'s memberships only, never the facilitator\'s',mA.length===2&&mA.every(x=>x.team===TEAM.A)&&mB.length===1&&mB[0].team===TEAM.B&&vs.every(v=>v.status===404),
    `A reads ${mA.length} (Team A), B reads ${mB.length}; views of B's and the facilitator's: ${vs.map(v=>v.status).join(',')}`);
  const mvA=idsOf((await list(P.aLab.token,'move')).items),mvB=idsOf((await list(P.bField.token,'move')).items);
  const vmv=[await view(P.aField.token,'move',MV.b1.id),await view(P.bField.token,'move',MV.a1.id)];
  check(2,'a player reads their own team\'s moves only (list and view)',same(sorted(mvA),sorted([MV.a1.id,MV.a2.id,MV.a3.id]))&&same(mvB,[MV.b1.id])&&vmv.every(v=>v.status===404),
    `A lab reads ${mvA.length}, B reads ${mvB.length}; cross views ${vmv.map(v=>v.status).join(',')}`);
}
async function evNames(who,c='evidence'){const items=(await list(who.token,c)).items;return sorted(items.map(r=>EV_NAME[c==='evidence'?r.id:r.evidence]));}
{
  const f=await evNames(P.aField),l=await evNames(P.aLab),b=await evNames(P.bField),rl=await evNames(P.aLab,'release');
  check(2,'evidence by team and role at turn 1: A field [e1], A lab [e1,e2], B field [e1,e3]; releases follow',same(f,['e1'])&&same(l,['e1','e2'])&&same(b,['e1','e3'])&&same(rl,['e1','e2']),
    `A field ${f}, A lab ${l}, B field ${b}, A lab releases ${rl}`);
  const vs=[[P.aField,'e2'],[P.aField,'e3'],[P.aField,'e4'],[P.aLab,'e3'],[P.aLab,'e5'],[P.bField,'e2'],[P.bField,'e4']];
  const st=[];for(const [who,e] of vs)st.push((await view(who.token,'evidence',E[e])).status);
  check(2,'evidence not for the reader, or unreleased, is not viewable by id',st.every(s=>s===404),`7 views: ${st.join(',')}`);
}
{
  const st=[];
  for(const who of [P.aField,P.aLab,P.bField,outsider,facN,guest]){st.push((await list(who.token,'mission_secret',`mission="${M}"`)).items.length);}
  const sid=(await list(fac.token,'mission_secret',`mission="${M}"`)).items[0].id;
  const vv=(await view(P.aField.token,'mission_secret',sid)).status;
  check(2,'in play, the secret is the facilitator\'s alone',st.every(n=>n===0)&&vv===404,`players, outsider, other facilitator, guest list ${st.join(',')}; player view ${vv}`);
}
// Filters that try to reach hidden rows: through the row's own fields, through relations and through @collection joins.
async function probe(n,label,who,collection,filter,extra=''){
  const r=await list(who.token,collection,filter,extra);
  return {label,n:r.items.length,status:r.status,items:r.items};
}
{
  const probes=[
    await probe(2,'move filtered by team B',P.aField,'move',`team="${TEAM.B}"`),
    await probe(2,'membership filtered by team B',P.aField,'membership',`team="${TEAM.B}"`),
    await probe(2,'evidence filtered by turn 2',P.aField,'evidence','for_turn=2'),
    await probe(2,'evidence filtered by the lab role',P.aField,'evidence',`role="${ROLE.lab}"`),
    await probe(2,'release filtered by evidence.for_turn=2',P.aField,'release','evidence.for_turn=2'),
    await probe(2,'mission where @collection.mission_secret.answer_key ~ Kalinga',P.aField,'mission','@collection.mission_secret.answer_key ~ "Kalinga"'),
    await probe(2,'mission where @collection.mission_secret.seed = 1729',P.aField,'mission','@collection.mission_secret.seed = 1729'),
    await probe(2,'mission where @collection.evidence.label ~ "week 2" (unreleased)',P.aField,'mission','@collection.evidence.label ~ "week 2"'),
    await probe(2,'role where @collection.move.action ~ "B secret"',P.aField,'role','@collection.move.action ~ "B secret"'),
    await probe(2,'team where @collection.membership.team = team B',P.aField,'team',`@collection.membership.team = "${TEAM.B}"`),
    await probe(2,'mission where created_by.email ~ "facilitator"',P.aField,'mission','created_by.email ~ "facilitator"'),
    await probe(2,'membership expanding mission.created_by',P.aField,'membership','', '&expand=user,mission.created_by'),
  ];
  // The last probe passes if nothing outside the reader's rules is expanded.
  const leaks=probes.filter((p,i)=>i<probes.length-1?p.n>0:p.items.some(x=>x.expand?.['mission']?.expand?.created_by||(x.expand?.user&&x.user!==P.aField.id)));
  for(const p of probes)console.log(`      probe: ${p.label}: ${p.status}, ${p.n} rows`);
  check(2,'12 filters and expands that try to reach hidden rows return nothing hidden',leaks.length===0,leaks.length?`LEAK: ${leaks.map(p=>p.label).join('; ')}`:'each answered with no hidden row');
}

// ── Check 3: ending a turn ───────────────────────────────────────────────────────────────────────────────────────
const endTurn=(who,turn,requestId,mission=M)=>api('POST',`/api/fish/missions/${mission}/end-turn`,{token:who.token,body:{turn,requestId}});
{
  const st=[];for(const who of [P.aField,P.aLab,P.bField,facN,outsider,guest,{token:su}])st.push((await endTurn(who,1,randomUUID())).status);
  const m=(await view(fac.token,'mission',M)).json,te=(await list(fac.token,'turn_end',`mission="${M}"`)).items.length;
  check(3,'only the facilitator ends a turn (players, other facilitator, outsider, guest, superuser refused)',st.every(s=>s===403)&&m.current_turn===1&&te===0,
    `${st.join(',')}; still turn ${m.current_turn}, ${te} turn ends`);
}
{
  const t0=performance.now();const first=await endTurn(fac,1,'q1-'+RUN);timings.endTurn.push(performance.now()-t0);
  const again=await endTurn(fac,1,'q1-'+RUN);
  const te=(await list(fac.token,'turn_end',`mission="${M}"`)).items,tu=(await list(fac.token,'turn',`mission="${M}"`)).items;
  const rs=(await list(fac.token,'resolution',`mission="${M}"`)).items,rel4=(await list(fac.token,'release',`evidence="${E.e4}"`)).items;
  const m=(await view(fac.token,'mission',M)).json;
  check(3,'the same request id twice: advances once, answers the same',same(first.json,{endedTurn:1,openedTurn:2,replayed:false})&&same(again.json,{...first.json,replayed:true})&&te.length===1&&tu.length===2&&rs.length===2&&rel4.length===1&&m.current_turn===2,
    `first ${JSON.stringify(first.json)}, again ${JSON.stringify(again.json)}; turn ends ${te.length}, turns ${tu.length}, resolutions ${rs.length}, e4 released ${rel4.length}x, at turn ${m.current_turn}`);
  const rA=rs.find(r=>r.team===TEAM.A),rB=rs.find(r=>r.team===TEAM.B);
  check(3,'each team\'s last on-time decision becomes its resolution (a proposal after it does not)',rA?.decision_move===MV.a2.id&&rB?.decision_move===MV.b1.id,
    `A -> ${rA?.decision_move===MV.a2.id?'a2 "second"':rA?.decision_move}, B -> ${rB?.decision_move===MV.b1.id?'b1':rB?.decision_move}`);
  const t2=tu.find(t=>t.number===2),rel2=(await list(fac.token,'release',`mission="${M}" && turn_number=2`)).items;
  const stamps=new Set([te[0].ended_at,t2.opened_at,...rel2.map(r=>r.released_at),...rs.map(r=>r.resolved_at)]);
  check(3,'the next turn opens and its evidence is released with the end, at one instant',same(sorted(rel2.map(r=>EV_NAME[r.evidence])),['e4','e5'])&&stamps.size===1,
    `turn 2 releases ${sorted(rel2.map(r=>EV_NAME[r.evidence]))}; end, opening, releases, resolutions share ${stamps.size} timestamp`);
}
{
  // One transaction: make the release fail, and nothing of the end may remain. A superuser pre-releases turn 2's
  // evidence in mission R, so the end's release breaks the unique index on release.evidence.
  const R=(await createMission(fac,`Rollback (${RUN})`,2)).id;
  await create(fac,'team',{mission:R,name:'Team R'});
  const er=await create(fac,'evidence',{mission:R,for_turn:2,label:'R week 2',path:'hidden/r.csv',sha256:H('7')});
  await api('POST',`/api/fish/missions/${R}/start`,{token:fac.token});
  const forged=await api('POST','/api/collections/release/records',{token:su,body:{mission:R,evidence:er,turn_number:1,released_at:RUN}});
  const end=await endTurn(fac,1,'r1-'+RUN,R);
  const te=(await list(fac.token,'turn_end',`mission="${R}"`)).items.length,tu=(await list(fac.token,'turn',`mission="${R}"`)).items.length;
  const rs=(await list(fac.token,'resolution',`mission="${R}"`)).items.length,m=(await view(fac.token,'mission',R)).json;
  check(3,'a failure inside the end rolls all of it back',forged.status===200&&end.status>=400&&te===0&&tu===1&&rs===0&&m.current_turn===1,
    `end answered ${end.status}; turn ends ${te}, turns ${tu}, resolutions ${rs}, still turn ${m.current_turn}`);
}
{
  MV.late=await move(P.aField,decision(1,'too late'));
  const rA=(await list(fac.token,'resolution',`mission="${M}" && turn_number=1 && team="${TEAM.A}"`)).items[0];
  check(3,'a move after its turn ended is kept, marked late, and not counted',MV.late.late===true&&rA.decision_move===MV.a2.id&&(await view(fac.token,'move',MV.late.id)).status===200,
    `late ${MV.late.late}, kept, turn 1 resolution for A still a2`);
  MV.a4=await move(P.aLab,{...decision(2,'turn 2 decision'),seen_through_turn:99});
  check(3,'seen_through_turn is set by the server',MV.a1.seen_through_turn===1&&MV.late.seen_through_turn===2&&MV.a4.seen_through_turn===2,
    `turn-1 move 1, late turn-1 move made in turn 2: ${MV.late.seen_through_turn}, turn-2 move sent 99: ${MV.a4.seen_through_turn}`);
}
// Check 2 again, now that turn 1 has ended.
{
  const f=await evNames(P.aField),l=await evNames(P.aLab),b=await evNames(P.bField);
  check(2,'turn 2\'s evidence only once turn 1 has ended, by role: A field [e1,e4], A lab [e1,e2,e4,e5], B field [e1,e3,e4]',same(f,['e1','e4'])&&same(l,['e1','e2','e4','e5'])&&same(b,['e1','e3','e4']),
    `A field ${f}, A lab ${l}, B field ${b}`);
  const rA=(await list(P.aField.token,'resolution')).items,rB=(await list(P.bField.token,'resolution')).items;
  const rBid=(await list(fac.token,'resolution',`mission="${M}" && team="${TEAM.B}"`)).items[0].id;
  check(2,'a player reads their own team\'s resolutions only (list and view)',rA.length===1&&rA[0].team===TEAM.A&&rB.length===1&&rB[0].team===TEAM.B&&(await view(P.aField.token,'resolution',rBid)).status===404,
    `A reads ${rA.length}, B reads ${rB.length}, A views B's: 404`);
  const ex=(await list(P.bField.token,'resolution','','&expand=decision_move')).items;
  const exA=(await list(P.aField.token,'resolution','decision_move.action ~ "B secret"')).items;
  check(2,'resolution filters and expands do not reach another team\'s moves',ex.every(r=>!r.expand?.decision_move||r.expand.decision_move.team===TEAM.B)&&exA.length===0,
    `B's expand shows only B's move; A filtering on B's action: ${exA.length} rows`);
  // Through a relation from a row the player may read into one they may not: the facilitator's membership, the
  // facilitator's account. A positive control first: the same kind of filter into a row they may read.
  const ctl=(await list(P.aField.token,'move',`membership.role_kind = "player"`)).items.length;
  const viaEnd=(await list(P.aField.token,'turn_end',`ended_by_membership.role_kind = "facilitator"`)).items.length;
  const viaEndX=(await list(P.aField.token,'turn_end','','&expand=ended_by_membership')).items.filter(r=>r.expand?.ended_by_membership).length;
  const viaCreator=(await list(P.aField.token,'mission','created_by.created > "2000-01-01"')).items.length;   // created_by.id would be the row's own column
  check(2,'relation filters stop at rows the reader may not read (the facilitator\'s membership and account)',ctl>0&&viaEnd===0&&viaEndX===0&&viaCreator===0,
    `control into own moves' memberships ${ctl} rows; turn_end by facilitator membership ${viaEnd}, expanded ${viaEndX}; mission by its creator's account creation date ${viaCreator}`);
  const seen=await rowsOfM(fac),truth={};
  for(const c of ALL){const l=await list(su,c,c==='mission'?`id="${M}"`:`mission="${M}"`);truth[c]=l.items.length;}
  check(2,'the facilitator reads every row of their mission in all 13 collections',same(seen,truth),`facilitator ${JSON.stringify(seen)}`);
}
{
  // PAR different End turn requests for turn 2 at once.
  const reqs=Array.from({length:PAR},(_,i)=>`c${i}-${RUN}`);
  const t0=performance.now();const all=await Promise.all(reqs.map(id=>endTurn(fac,2,id)));const wall=performance.now()-t0;
  const ok=all.filter(r=>r.status===200&&r.json.replayed===false),stale=all.filter(r=>r.status===409&&r.json.code==='40001');
  const te=(await list(fac.token,'turn_end',`mission="${M}" && turn_number=2`)).items,t3=(await list(fac.token,'turn',`mission="${M}" && number=3`)).items;
  const m=(await view(fac.token,'mission',M)).json;
  check(3,`${PAR} different End turn requests in parallel advance the turn exactly once`,ok.length===1&&stale.length===PAR-1&&te.length===1&&t3.length===1&&m.current_turn===3,
    `${ok.length} ended it, ${stale.length} refused 40001 stale, in ${wall.toFixed(0)} ms; ${te.length} turn end, ${t3.length} turn 3, at turn ${m.current_turn}`);
  const r2=(await list(fac.token,'resolution',`mission="${M}" && turn_number=2`)).items;
  check(3,'turn 2\'s resolution: A\'s turn-2 decision, B none; the late turn-1 move counted nowhere',r2.find(r=>r.team===TEAM.A)?.decision_move===MV.a4.id&&!r2.find(r=>r.team===TEAM.B)?.decision_move&&!(await list(fac.token,'resolution',`decision_move="${MV.late.id}"`)).items.length,
    'A -> a4, B -> none, late move in no resolution');
}
{
  // PAR copies of one End turn request for the last turn at once.
  const id='q3-'+RUN;
  const all=await Promise.all(Array.from({length:PAR},()=>endTurn(fac,3,id)));
  const fresh=all.filter(r=>r.status===200&&r.json.replayed===false),replays=all.filter(r=>r.status===200&&r.json.replayed===true);
  const m=(await view(fac.token,'mission',M)).json,te=(await list(fac.token,'turn_end',`mission="${M}"`)).items.length;
  check(3,`${PAR} copies of one request in parallel: one end, ${PAR-1} replays with the same answer`,fresh.length===1&&replays.length===PAR-1&&all.every(r=>r.json.endedTurn===3&&r.json.openedTurn===null)&&m.status==='debrief'&&te===3,
    `${fresh.length} fresh, ${replays.length} replayed, all {endedTurn:3, openedTurn:null}; mission ${m.status}, ${te} turn ends`);
  const other=await endTurn(fac,3,'q4-'+RUN),re=await endTurn(fac,3,id);
  check(3,'after the last turn: another request is refused, the first replays',other.status===409&&other.json.code==='55000'&&same(re.json,{endedTurn:3,openedTurn:null,replayed:true}),
    `new request ${other.status} ${other.json.code}; replay ${JSON.stringify(re.json)}`);
}
{
  const st=[];for(const who of [P.aField,P.aLab,P.bField])st.push((await list(who.token,'mission_secret')).items.filter(s=>s.mission===M).length);
  const o=(await list(outsider.token,'mission_secret')).items.length,n=(await list(facN.token,'mission_secret')).items.filter(s=>s.mission===M).length;
  check(2,'at the debrief the players read the secret; the outsider and the other facilitator still do not',st.every(x=>x===1)&&o===0&&n===0,`players ${st.join(',')}, outsider ${o}, other facilitator ${n}`);
}
{
  // A move and an end cannot interleave: 30 moves fired with an end, in a fresh two-turn mission.
  const L=(await createMission(fac,`Race (${RUN})`,2)).id;
  const lt=await create(fac,'team',{mission:L,name:'Team L'});const lr=await create(fac,'role',{mission:L,key:'field-officer',label:'Field officer',kind:'player'});
  const s=(await seat(fac,L,lt,lr)).json;const p=(await join(s.token)).json.token;
  await api('POST',`/api/fish/missions/${L}/start`,{token:fac.token});
  const mv=i=>api('POST',`/api/fish/missions/${L}/moves`,{token:p,body:decision(1,'race '+i)});
  const fired=[...Array.from({length:15},(_,i)=>mv(i)),endTurn(fac,1,'race-'+RUN,L),...Array.from({length:15},(_,i)=>mv(15+i))];
  const out=await Promise.all(fired);
  const end=(await list(fac.token,'turn_end',`mission="${L}"`)).items[0];
  const moves=(await list(fac.token,'move',`mission="${L}"`,'&sort=seq')).items;
  // PocketBase dates are to the millisecond, so a move committed just before the end can carry the end's own time.
  // The invariant: in arrival order (seq) no on-time move follows a late one; on-time moves are at or before the end,
  // late ones at or after it.
  const firstLate=moves.findIndex(x=>x.late);
  const wrong=moves.filter((x,i)=>(firstLate>=0&&i>firstLate&&!x.late)||(!x.late&&x.made_at>end.ended_at)||(x.late&&x.made_at<end.ended_at));
  const ties=moves.filter(x=>x.made_at===end.ended_at).length;
  const onTime=moves.filter(x=>!x.late).sort((a,b)=>b.made_at.localeCompare(a.made_at)||b.seq-a.seq)[0];
  const res=(await list(fac.token,'resolution',`mission="${L}"`)).items[0];
  check(3,'30 moves racing an end: every move before the end on time, every move after it late, the last on-time one resolved',out.every(r=>r.status===200)&&wrong.length===0&&res.decision_move===(onTime?.id??''),
    `${moves.filter(x=>!x.late).length} on time, ${moves.filter(x=>x.late).length} late, ${wrong.length} out of order, ${ties} in the end's millisecond; resolution is the last on-time decision`);
}

// ── Check 5: chat ────────────────────────────────────────────────────────────────────────────────────────────────
const MSG={};
{
  const subs={aLab:await subscribe(P.aLab.token,['message']),bField:await subscribe(P.bField.token,['message']),outsider:await subscribe(outsider.token,['message']),
    facN:await subscribe(facN.token,['message']),guest:await subscribe(undefined,['message']),fac:await subscribe(fac.token,['message'])};
  check(5,'six realtime subscriptions to message are accepted',Object.values(subs).every(s=>s.status===204),Object.entries(subs).map(([k,s])=>`${k} ${s.status}`).join(', '));
  const t0=performance.now();
  const post=await api('POST',`/api/fish/missions/${M}/messages`,{token:P.aField.token,body:{body:'Team A: check the denominator for district 4',team:TEAM.B,membership:'x'}});
  MSG.a=post.json;
  const got=await waitFor(()=>subs.aLab.events.some(ev=>ev.json?.record?.id===MSG.a.id),3000);
  const arrival=subs.aLab.events.find(ev=>ev.json?.record?.id===MSG.a.id);
  if(arrival)timings.realtime.push(arrival.at-t0);
  check(5,'a Team A player\'s message arrives live at a Team A subscriber, stored in Team A whatever was sent',post.status===200&&MSG.a.team===TEAM.A&&got&&arrival.json.action==='create',
    `post ${post.status}, stored in Team A, delivered in ${arrival?(arrival.at-t0).toFixed(0):'—'} ms`);
  await sleep(1500);
  const leaked=['bField','outsider','facN','guest'].filter(k=>subs[k].events.some(ev=>ev.json?.record?.id===MSG.a.id));
  check(5,'it never arrives at a Team B subscriber, an outsider, another mission\'s facilitator or a guest',leaked.length===0,leaked.length?`LEAK to ${leaked}`:'none of the four received it within 1.5 s');
  check(5,'the mission\'s facilitator receives it (they read all of their mission)',subs.fac.events.some(ev=>ev.json?.record?.id===MSG.a.id),'delivered');
  const postB=await api('POST',`/api/fish/missions/${M}/messages`,{token:P.bField.token,body:{body:'Team B only'}});
  MSG.b=postB.json;
  await waitFor(()=>subs.bField.events.some(ev=>ev.json?.record?.id===MSG.b.id),3000);await sleep(1000);
  check(5,'Team B\'s message reaches Team B and not Team A',subs.bField.events.some(ev=>ev.json?.record?.id===MSG.b.id)&&!subs.aLab.events.some(ev=>ev.json?.record?.id===MSG.b.id),'B received, A did not');
  for(const s of Object.values(subs))s.close();
  const refused=[await api('POST',`/api/fish/missions/${M}/messages`,{token:fac.token,body:{body:'x'}}),await api('POST',`/api/fish/missions/${M}/messages`,{token:outsider.token,body:{body:'x'}}),
    await api('POST',`/api/fish/missions/${M}/messages`,{token:guest.token,body:{body:'x'}}),await api('POST',`/api/fish/missions/${M}/messages`,{token:P.aField.token,body:{body:'  '}}),
    await api('POST','/api/collections/message/records',{token:P.aField.token,body:{mission:M,team:TEAM.B,membership:'x',body:'direct',sent_at:RUN}})];
  check(5,'posting refused: facilitator, outsider, guest, an empty body, and a direct create into another team',refused.every(r=>r.status>=400),refused.map(r=>r.status).join(','));
  const la=idsOf((await list(P.aLab.token,'message')).items),lb=idsOf((await list(P.bField.token,'message')).items),lo=(await list(outsider.token,'message')).items.length;
  const vb=await view(P.bField.token,'message',MSG.a.id),vf=await list(P.bField.token,'message',`team="${TEAM.A}"`);
  check(5,'stored, and readable by its team only (list, view and filter)',same(la,[MSG.a.id])&&same(lb,[MSG.b.id])&&lo===0&&vb.status===404&&vf.items.length===0,
    `A reads ${la.length}, B reads ${lb.length}, outsider ${lo}; B views A's: ${vb.status}; B filters on Team A: ${vf.items.length}`);
}

// ── Check 4: append-only ─────────────────────────────────────────────────────────────────────────────────────────
{
  const rowOf=async c=>(await list(fac.token,c,`mission="${M}"`)).items[0];
  const targets={move:MV.a1.id,turn_end:(await rowOf('turn_end')).id,release:(await list(fac.token,'release',`evidence="${E.e1}"`)).items[0].id,
    resolution:(await list(fac.token,'resolution',`mission="${M}" && team="${TEAM.A}"`)).items[0].id,message:MSG.a.id,turn:(await rowOf('turn')).id};
  const patch={move:{action:'changed'},turn_end:{turn_number:9},release:{turn_number:9},resolution:{decision_move:''},message:{body:'edited'},turn:{number:9}};
  for(const [c,id] of Object.entries(targets)){
    const before=(await view(su,c,id)).json;
    const st=[];
    for(const who of [P.aField,fac,{token:su}]){
      st.push((await api('PATCH',`/api/collections/${c}/records/${id}`,{token:who.token,body:patch[c]})).status);
      st.push((await api('DELETE',`/api/collections/${c}/records/${id}`,{token:who.token})).status);
    }
    const after=(await view(su,c,id)).json;
    check(4,`${c}: update and delete refused for a player, the facilitator and a superuser`,st.every(s=>s>=400)&&same({...before},{...after}),
      `player ${st[0]}/${st[1]}, facilitator ${st[2]}/${st[3]}, superuser ${st[4]}/${st[5]} (update/delete); row unchanged`);
  }
  const n0=(await list(su,'move')).items.length;
  const tr=await api('DELETE','/api/collections/move/truncate',{token:su});
  const n1=(await list(su,'move')).items.length;
  check(4,'superuser: truncating move is refused',tr.status>=400&&n1===n0,`truncate ${tr.status}; moves ${n0} -> ${n1}`);
  const forged=await api('POST','/api/collections/move/records',{token:su,body:{seq:99999,mission:M,team:TEAM.B,turn_number:1,membership:MV.b1.membership,role:ROLE.field,user:P.bField.id,kind:'decision',action:'forged by a superuser',made_at:'2026-01-01 00:00:00.000Z',late:false,seen_through_turn:1}});
  console.log(`      superuser can still: insert a forged move through the API (${forged.status}); update a mission's status (${(await api('PATCH',`/api/collections/mission/records/${M}`,{token:su,body:{status:'closed'}})).status})`);
  check(4,'(recorded, not a guard) a superuser can still insert rows that bypass the functions',forged.status===200,`forged move ${forged.status}: append-only stops change, not forgery`);
  if(process.env.FISH_DESTRUCTIVE==='1'){
    const del=await api('DELETE','/api/collections/message',{token:su});
    console.log(`      superuser deletes the whole message collection: ${del.status}`);
    // PocketBase's automigrate (on by default) records the delete as a migration in the mounted pb_migrations, so
    // every later fresh install drops the collection too. Reported here; remove the file by hand after this run.
    await sleep(500);
    const written=readdirSync(new URL('./pb_migrations/',import.meta.url)).filter(f=>/_deleted_message\.js$/.test(f));
    check(4,'(recorded, not a guard) a superuser can delete a whole append-only collection, and it is written into pb_migrations',del.status===204,
      `collection delete ${del.status}; migration written: ${written.join(', ')||'none'}`);
  }
}

// ── Measurements ─────────────────────────────────────────────────────────────────────────────────────────────────
{
  const T=(await createMission(fac,`Latency (${RUN})`,10)).id;
  const ta=await create(fac,'team',{mission:T,name:'A'}),tb=await create(fac,'team',{mission:T,name:'B'});
  const r=await create(fac,'role',{mission:T,key:'field-officer',label:'Field officer',kind:'player'});
  for(let t=1;t<=10;t++)for(let k=0;k<4;k++)await create(fac,'evidence',{mission:T,for_turn:t,label:`t${t} e${k}`,path:'hidden/x',sha256:H('8')});
  const pa=(await join((await seat(fac,T,ta,r)).json.token)).json.token,pb=(await join((await seat(fac,T,tb,r)).json.token)).json.token;
  await api('POST',`/api/fish/missions/${T}/start`,{token:fac.token});
  for(let t=1;t<=10;t++){
    for(const p of [pa,pb])await api('POST',`/api/fish/missions/${T}/moves`,{token:p,body:decision(t,'d'+t)});
    const t0=performance.now();const e=await endTurn(fac,t,`lat-${t}-${RUN}`,T);timings.endTurn.push(performance.now()-t0);
    if(e.status!==200)console.log('latency end failed',e.json);
  }
}
const stat=a=>{const s=[...a].sort((x,y)=>x-y);return `n=${s.length} median ${s[Math.floor(s.length/2)].toFixed(1)} ms, max ${s.at(-1).toFixed(1)} ms`;};
console.log(`# join to first read: ${timings.join.map(x=>x.toFixed(1)).join(', ')} ms`);
console.log(`# end-turn latency (sequential, 2 teams, 4 releases a turn): ${stat(timings.endTurn)}`);
console.log(`# realtime delivery, post to arrival: ${timings.realtime.map(x=>x.toFixed(1)).join(', ')} ms`);
try{console.log('# docker stats: '+execFileSync('docker',['stats','--no-stream','--format','{{.Name}} mem {{.MemUsage}} ({{.MemPerc}}) cpu {{.CPUPerc}}','fish-pb-spike']).toString().trim());}catch(e){console.log('# docker stats unavailable: '+e.message);}

// ── Summary ──────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('# summary');
for(const n of [1,2,3,4,5]){const r=results.filter(x=>x.n===n);console.log(`#   check ${n}: ${r.filter(x=>x.ok).length}/${r.length} pass`);}
const failed=results.filter(x=>!x.ok).length;
console.log(`# ${results.length-failed}/${results.length} pass`);
process.exit(failed?1:0);
