/** EVERY KEY CHECKED ON THE SPOT, as a Supabase key already was (the practitioner, 2026-11-29: *"Perhaps all
 *  credentials in the credentials file should have a check button like supabase."*). One request, the kind Fieldwork
 *  makes with that key, and what came back said in words.
 *
 *  The words come from answers measured from a browser page on 2026-11-29: OpenAlex answers a key it does not know with
 *  401 *"API key not found"*; GitHub with 401 *"Bad credentials"*; Semantic Scholar, to a page, answered 429 without the
 *  header a browser needs to read any answer, so the page sees only that the request failed. That last case is named
 *  as what it most likely is, never as the service being down. */
import {checkSupabase,SUPABASE_PROVIDER} from './supabase-check.js';

export interface CredentialCheck {ok:boolean; said:string}
type Fetch=typeof fetch;

/** The providers with a check. A provider not listed has no Check button: nothing is sent for it. */
export const CHECKED_PROVIDERS=[SUPABASE_PROVIDER,'github','openalex','semantic-scholar','dhis2'] as const;
export const hasCheck=(provider:string)=>(CHECKED_PROVIDERS as readonly string[]).includes(provider);

const ask=async(fetchFn:Fetch,url:string,headers:Record<string,string>):Promise<Response|undefined>=>{
  try{return await fetchFn(url,{headers,cache:'no-store'});}catch{return undefined;}
};
const json=async(r:Response):Promise<Record<string,unknown>>=>{try{return await r.json() as Record<string,unknown>;}catch{return {};}};

export async function checkCredential(entry:{provider:string;origin:string;repository?:string},key:string,
  fetchFn:Fetch=fetch):Promise<CredentialCheck|undefined>{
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
    const r=await ask(fetchFn,'https://api.semanticscholar.org/graph/v1/paper/search?query=epidemiology&limit=1&fields=title',{'x-api-key':key});
    if(!r)return {ok:false,said:'No answer this page could read. Semantic Scholar refuses requests it is receiving too many of (429) without the '
      +'header a browser needs to read the refusal, so this is most often its limit, not an outage: wait a minute and check again.'};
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
    const user=String((await json(r)).username??'');
    return {ok:true,said:`${base} accepted this token${user?`, for ${user}`:''}.`};
  }
  return undefined;
}
