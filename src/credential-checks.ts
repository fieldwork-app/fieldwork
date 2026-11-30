/** EVERY KEY CHECKED ON THE SPOT, as a Supabase key already was (the practitioner, 2026-11-29: *"Perhaps all
 *  credentials in the credentials file should have a check button like supabase."*). One request, the kind Fieldwork
 *  makes with that key, and what came back said in words.
 *
 *  The words come from answers measured from a browser page on 2026-11-29: OpenAlex answers a key it does not know with
 *  401 *"API key not found"*; GitHub with 401 *"Bad credentials"*; Semantic Scholar sends its successes with the header a
 *  browser needs and its refusals without it, a wrong key (403) and too many requests (429) alike, so a page sees only
 *  that a refused request failed, and says it cannot tell which. */
import {checkSupabase,SUPABASE_PROVIDER} from './supabase-check.js';

/** `unknown`: the service answered, and what it answered cannot say whether the key is right. */
export interface CredentialCheck {ok:boolean; said:string; unknown?:boolean}
type Fetch=typeof fetch;

/** The providers with a check. A provider not listed has no Check button: nothing is sent for it. */
export const CHECKED_PROVIDERS=[SUPABASE_PROVIDER,'github','openalex','semantic-scholar','dhis2','esri','carto'] as const;
export const hasCheck=(provider:string)=>(CHECKED_PROVIDERS as readonly string[]).includes(provider);

const ask=async(fetchFn:Fetch,url:string,headers:Record<string,string>):Promise<Response|undefined>=>{
  try{return await fetchFn(url,{headers,cache:'no-store'});}catch{return undefined;}
};
const json=async(r:Response):Promise<Record<string,unknown>>=>{try{const v=await r.json() as unknown;return v&&typeof v==='object'?v as Record<string,unknown>:{};}catch{return {};}};

export async function checkCredential(entry:{provider:string;origin:string;repository?:string},key:string,
  fetchFn:Fetch=fetch,wait:(ms:number)=>Promise<void>=ms=>new Promise(r=>setTimeout(r,ms))):Promise<CredentialCheck|undefined>{
  const {provider,origin}=entry;
  if(provider===SUPABASE_PROVIDER)return checkSupabase(origin,key,fetchFn);
  if(provider==='github'){
    const headers={Authorization:`Bearer ${key}`,Accept:'application/vnd.github+json'};
    const user=await ask(fetchFn,'https://api.github.com/user',headers);
    if(!user)return {ok:false,said:'Could not reach GitHub. Check that this computer is online.'};
    if(user.status===401)return {ok:false,said:'GitHub answered 401: it does not accept this token. It may have expired or been revoked; make a new fine-grained token for the one repository.'};
    if(!user.ok)return {ok:false,said:`GitHub answered ${user.status}.`};
    const login=String((await json(user)).login??'');
    if(!entry.repository)return {ok:true,said:`GitHub accepted this token, for @${login}. It names no repository.`};
    const repo=await ask(fetchFn,`https://api.github.com/repos/${entry.repository.split('/').map(encodeURIComponent).join('/')}`,headers);
    if(repo?.ok)return {ok:true,said:`GitHub accepted this token, for @${login}, and it can read ${entry.repository}.`};
    return {ok:false,said:`GitHub accepted this token, for @${login}, but ${repo?`answered ${repo.status} for`:'could not be reached for'} ${entry.repository}: the token may not have been given that repository.`};
  }
  if(provider==='openalex'){
    const r=await ask(fetchFn,'https://api.openalex.org/rate-limit',{Authorization:`Bearer ${key}`});
    if(!r)return {ok:false,said:'Could not reach OpenAlex. Check that this computer is online.'};
    if(r.status===401||r.status===403)return {ok:false,said:`OpenAlex answered ${r.status}: it does not know this key. Copy it again from openalex.org, Settings, API key.`};
    if(r.status===429)return {ok:false,said:'OpenAlex answered 429: this key’s budget for today is spent. It renews each day.'};
    if(!r.ok)return {ok:false,said:`OpenAlex answered ${r.status}.`};
    return {ok:true,said:'OpenAlex accepted this key.'};
  }
  if(provider==='semantic-scholar'){
    const url='https://api.semanticscholar.org/graph/v1/paper/search?query=epidemiology&limit=1&fields=title';
    // WAITED OUT FIRST, as the search waits out a 429 (one second, then two): with the practitioner's own key, two
    // requests two seconds apart were refused 429 and a third answered, so one failure says little about the key.
    let r=await ask(fetchFn,url,{'x-api-key':key});
    for(let attempt=1;(!r||r.status===429)&&attempt<=2;attempt++){await wait(1000*2**(attempt-1));r=await ask(fetchFn,url,{'x-api-key':key});}
    // A PAGE READS ONLY SEMANTIC SCHOLAR'S SUCCESSES (measured 2026-11-29): a refused key (403) and too many requests
    // (429) both come without the header a browser needs. Only an answer the page can read says which; nothing is
    // guessed from a request without the key, whose allowance is another one (PR #13 review).
    if(!r)return {ok:false,said:'No answer this page could read, three times. Semantic Scholar sends its refusals without the '
      +'header a browser needs to read them, so a page cannot tell a refused key from too many requests: wait a minute '
      +'and check again.'};
    if(r.status===401||r.status===403)return {ok:false,said:`Semantic Scholar answered ${r.status}: it does not accept this key. Copy it again from the email Semantic Scholar sent.`};
    if(r.status===429)return {ok:false,said:'Semantic Scholar answered 429: too many requests with this key. Wait a minute and check again.'};
    if(!r.ok)return {ok:false,said:`Semantic Scholar answered ${r.status}.`};
    return {ok:true,said:'Semantic Scholar accepted this key.'};
  }
  if(provider==='dhis2'){
    const base=origin.replace(/\/+$/,'');
    const r=await ask(fetchFn,`${base}/api/me?fields=username`,{Authorization:`ApiToken ${key}`,Accept:'application/json'});
    if(!r)return {ok:false,said:`Could not reach ${base}. A DHIS2 server answers a page only if its administrator lists the page’s address in the CORS allowlist (System Settings, Access).`};
    if(r.status===401||r.status===403)return {ok:false,said:`${base} answered ${r.status}: it refused this token. Make a new one in DHIS2 (your profile, Personal access tokens).`};
    if(!r.ok)return {ok:false,said:`${base} answered ${r.status}.`};
    // ONLY A USER IS SUCCESS (PR #13 review): a sign-in page answered 200, or a body that is not a user, is not.
    const body=await r.json().catch(()=>undefined) as unknown;
    const user=body&&typeof body==='object'&&typeof (body as {username?:unknown}).username==='string'?(body as {username:string}).username:'';
    if(!user)return {ok:false,said:`${base} answered ${r.status} but not with a user, so this token was not confirmed. Check `
      +'that the address is the DHIS2 server itself, not a sign-in page in front of it.'};
    return {ok:true,said:`${base} accepted this token, for ${user}.`};
  }
  if(provider==='esri'){
    // ESRI'S STYLE DESCRIPTION, WITH THE TOKEN AS FIELDWORK SENDS IT (measured 2026-11-30): a wrong token is answered 401,
    // "Token Invalid" (code 498), readable from a page; a right one, the style.
    const r=await ask(fetchFn,'https://static-map-tiles-api.arcgis.com/arcgis/rest/services/static-basemap-tiles-service/v1/arcgis/streets/static?f=json&token='
      +encodeURIComponent(key),{});
    if(!r)return {ok:false,said:'Could not reach Esri. Check that this computer is online.'};
    const body=await json(r),error=(body.error??{}) as {code?:unknown;message?:unknown};
    if(r.status===401||r.status===403||body.error)return {ok:false,said:`Esri answered ${r.status}${typeof error.message==='string'?`, "${error.message}"`:''}: `
      +'it does not accept this key. It may have expired, or not be allowed the Basemap styles service; see the Credentials manual.'};
    if(!r.ok)return {ok:false,said:`Esri answered ${r.status}.`};
    return {ok:true,said:'Esri accepted this key.'};
  }
  if(provider==='carto'){
    // CARTO'S TILES ANSWER ANY KEY, OR NONE (measured 2026-11-30: 200 for a made-up key and for no key), so no request
    // can say whether this one is right. Said so, rather than reporting an answer as acceptance.
    const r=await ask(fetchFn,`https://basemaps.cartocdn.com/rastertiles/voyager/0/0/0.png?key=${encodeURIComponent(key)}`,{});
    if(!r)return {ok:false,said:'Could not reach CARTO. Check that this computer is online.'};
    return {ok:false,unknown:true,said:`CARTO answered ${r.status}, but its basemap tiles answer with any key or none, so this `
      +'cannot confirm the key is right. A map that draws shows the tiles are reachable, not that this key was used.'};
  }
  return undefined;
}
