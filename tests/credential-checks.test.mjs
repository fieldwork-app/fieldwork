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
  for(const p of ['supabase','github','openalex','semantic-scholar','dhis2'])assert.equal(hasCheck(p),true,p);
  assert.equal(hasCheck('carto'),false);
  const {asked,fetchFn}=answering(200,{});
  assert.equal(await checkCredential({provider:'carto',origin:'https://basemaps.cartocdn.com'},'k',fetchFn),undefined);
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

test('Semantic Scholar: the key in x-api-key; a refusal the page cannot read is told apart by asking without the key',async()=>{
  const {asked,fetchFn}=answering(200,{data:[]});
  assert.equal((await checkCredential({provider:'semantic-scholar',origin:'https://api.semanticscholar.org'},'s2-key',fetchFn)).ok,true);
  assert.equal(asked[0].headers['x-api-key'],'s2-key');
  // Refused with the key, readable without it: the key is what it refused.
  const keyOnly=async(url,init)=>{if(init.headers['x-api-key'])throw new TypeError('Failed to fetch');return new Response('{}',{status:200});};
  const r=await checkCredential({provider:'semantic-scholar',origin:'https://api.semanticscholar.org'},'s2-key',keyOnly,noWait);
  assert.equal(r.ok,false);assert.match(r.said,/answered without this key but not with it, three times, so it most likely refused the key/);
  // Unreadable once, then answered: a passing refusal, not the key.
  let n=0;const flaky=async()=>{if(++n<2)throw new TypeError('Failed to fetch');return new Response('{}',{status:200});};
  assert.equal((await checkCredential({provider:'semantic-scholar',origin:'https://api.semanticscholar.org'},'s2-key',flaky,noWait)).ok,true);
  // Unreadable both ways: either, said as either.
  const both=await checkCredential({provider:'semantic-scholar',origin:'https://api.semanticscholar.org'},'s2-key',failing,noWait);
  assert.match(both.said,/either a refused key or too many requests/);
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
