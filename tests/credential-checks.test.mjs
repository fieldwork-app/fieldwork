import test from 'node:test';
import assert from 'node:assert/strict';
import {checkCredential,hasCheck} from '../build/credential-checks.js';

/** EVERY KEY CHECKED ON THE SPOT (the practitioner, 2026-11-29). One request per provider, the key sent as Fieldwork
 *  sends it, and the answer in words. The refusals are the ones measured from a browser page that day. */
const answering=(status,body)=>{const asked=[];
  const fetchFn=async(url,init)=>{asked.push({url,headers:init.headers});return new Response(body===undefined?null:JSON.stringify(body),{status});};
  return {asked,fetchFn};};
const failing=async()=>{throw new TypeError('Failed to fetch');};
const noWait=async()=>{};

test('which providers have a check, and one without is sent nothing',async()=>{
  for(const p of ['supabase','github','openalex','semantic-scholar','dhis2','esri','carto'])assert.equal(hasCheck(p),true,p);
  assert.equal(hasCheck('mapbox'),false);
  const {asked,fetchFn}=answering(200,{});
  assert.equal(await checkCredential({provider:'mapbox',origin:'https://api.mapbox.com'},'k',fetchFn),undefined);
  assert.equal(asked.length,0);
});

test('OpenAlex: the key as a bearer token, a known key accepted, an unknown one named',async()=>{
  let {asked,fetchFn}=answering(200,{});
  assert.deepEqual(await checkCredential({provider:'openalex',origin:'https://api.openalex.org'},'oa-key',fetchFn),{ok:true,said:'OpenAlex accepted this key.'});
  assert.equal(asked[0].url,'https://api.openalex.org/rate-limit');
  assert.equal(asked[0].headers.Authorization,'Bearer oa-key');
  ({fetchFn}=answering(401,{error:'Invalid or missing API key'}));
  const r=await checkCredential({provider:'openalex',origin:'https://api.openalex.org'},'wrong',fetchFn);
  assert.equal(r.ok,false);assert.match(r.said,/answered 401: it does not know this key/);
});

test('Semantic Scholar: the key in x-api-key; a passing refusal waited out; one that lasts is said to be unreadable',async()=>{
  const {asked,fetchFn}=answering(200,{data:[]});
  assert.equal((await checkCredential({provider:'semantic-scholar',origin:'https://api.semanticscholar.org'},'s2-key',fetchFn)).ok,true);
  assert.equal(asked[0].headers['x-api-key'],'s2-key');
  // Unreadable once, then answered: a passing refusal, not the key.
  let n=0;const flaky=async()=>{if(++n<2)throw new TypeError('Failed to fetch');return new Response('{}',{status:200});};
  assert.equal((await checkCredential({provider:'semantic-scholar',origin:'https://api.semanticscholar.org'},'s2-key',flaky,noWait)).ok,true);
  // Unreadable every time: said so, and that a page cannot tell which refusal it was.
  const both=await checkCredential({provider:'semantic-scholar',origin:'https://api.semanticscholar.org'},'s2-key',failing,noWait);
  assert.match(both.said,/cannot tell a refused key from too many requests/);
  const refused=await checkCredential({provider:'semantic-scholar',origin:'https://api.semanticscholar.org'},'bad',answering(403,{}).fetchFn,noWait);
  assert.match(refused.said,/answered 403: it does not accept this key/);
});

test('GitHub: who the token is for, and whether it reaches the repository it names',async()=>{
  const fetchFn=async url=>url.endsWith('/user')?new Response(JSON.stringify({login:'someone'}),{status:200})
    :new Response('{}',{status:404});
  const r=await checkCredential({provider:'github',origin:'https://api.github.com',repository:'owner/project'},'t',fetchFn);
  assert.equal(r.ok,false);assert.match(r.said,/for @someone, but answered 404 for owner\/project/);
  const bad=await checkCredential({provider:'github',origin:'https://api.github.com'},'t',answering(401,{message:'Bad credentials'}).fetchFn);
  assert.match(bad.said,/answered 401: it does not accept this token/);
});

test('DHIS2: the token as ApiToken against the origin given, and who it is for',async()=>{
  const {asked,fetchFn}=answering(200,{username:'admin'});
  const r=await checkCredential({provider:'dhis2',origin:'http://127.0.0.1:8080'},'d2pat',fetchFn);
  assert.deepEqual(r,{ok:true,said:'http://127.0.0.1:8080 accepted this token, for admin.'});
  assert.equal(asked[0].url,'http://127.0.0.1:8080/api/me?fields=username');
  assert.equal(asked[0].headers.Authorization,'ApiToken d2pat');
  assert.match((await checkCredential({provider:'dhis2',origin:'http://127.0.0.1:8080'},'d2pat',failing)).said,/CORS allowlist/);
});

test('DHIS2: only a user object is success; a sign-in page or an empty body is not, and nothing throws (PR #13 review)',async()=>{
  const html=async()=>new Response('<html><body>Sign in</body></html>',{status:200,headers:{'content-type':'text/html'}});
  const signIn=await checkCredential({provider:'dhis2',origin:'http://127.0.0.1:8080'},'d2pat',html);
  assert.equal(signIn.ok,false);assert.doesNotMatch(signIn.said,/accepted/);
  const empty=await checkCredential({provider:'dhis2',origin:'http://127.0.0.1:8080'},'d2pat',async()=>new Response('null',{status:200}));
  assert.equal(empty.ok,false);assert.doesNotMatch(empty.said,/accepted/);
});

test('Semantic Scholar: a keyed refusal the page cannot read is inconclusive, never diagnosed from a keyless answer (PR #13 review)',async()=>{
  const asked=[];
  const keyedFails=async(url,init)=>{asked.push(init.headers['x-api-key']?'key':'none');
    if(init.headers['x-api-key'])throw new TypeError('Failed to fetch');return new Response('{}',{status:200});};
  const r=await checkCredential({provider:'semantic-scholar',origin:'https://api.semanticscholar.org'},'s2-key',keyedFails,async()=>{});
  assert.equal(r.ok,false);
  assert.doesNotMatch(r.said,/refused the key|403/);
  assert.match(r.said,/cannot tell/);
  assert.ok(!asked.includes('none'),'no request without the key');
});

test('Esri: the token on the style description; a wrong one is refused in Esri\'s words (2026-11-30)',async()=>{
  const {asked,fetchFn}=answering(200,{name:'streets'});
  assert.deepEqual(await checkCredential({provider:'esri',origin:'https://static-map-tiles-api.arcgis.com'},'tok',fetchFn),{ok:true,said:'Esri accepted this key.'});
  assert.match(asked[0].url,/static-basemap-tiles-service\/v1\/arcgis\/streets\/static\?f=json&token=tok$/);
  const bad=await checkCredential({provider:'esri',origin:'https://static-map-tiles-api.arcgis.com'},'x',
    answering(401,{error:{code:498,message:'Token Invalid.'}}).fetchFn);
  assert.equal(bad.ok,false);assert.match(bad.said,/Esri answered 401, "Token Invalid\.": it does not accept this key/);
});

test('CARTO: answered, and said plainly that no answer can confirm a CARTO key (2026-11-30)',async()=>{
  const r=await checkCredential({provider:'carto',origin:'https://basemaps.cartocdn.com'},'k',answering(200).fetchFn);
  assert.equal(r.ok,false);assert.equal(r.unknown,true);
  assert.match(r.said,/answer with any key or none, so this cannot confirm the key/);
});
