/** UNLOCKED THROUGH A RELOAD (2026-11-16). The practitioner, offered three ways to make a reload cost less: *"I want stay
 *  unlocked but shorten the lock time to 10 minutes."* Their decision, taken knowing the cost: while it is unlocked, an
 *  open identity and unlocked credentials are kept in this browser's IndexedDB, where anything running on this page can
 *  use them, until Lock is pressed or 15 minutes pass without use. Lengthened from 10 on 2026-11-19 (the
 *  practitioner: *"Can we also increase the identify and credentials lock out to 15 minutes?"*).
 *
 *  What is kept is never plain text in the storage panel. It is encrypted with an AES-GCM key made here and kept beside
 *  it as a CryptoKey that cannot be exported, which stops a script from copying the key out and another origin from
 *  reading it. IT DOES NOT PROTECT A COPY OF THE BROWSER'S FILES: the browser writes the key to disk beside what it
 *  decrypts, so a copy of the profile folder taken while something is kept can recover it (the independent review of
 *  2026-12-02, encryption-2; traced in the code, not demonstrated). A signing key is kept as the non-exportable
 *  CryptoKey it already is, which a copy of the profile carries too.
 *
 *  So keeping stays the default, said where it is chosen, and a SHARED COMPUTER keeps nothing (the practitioner,
 *  2026-12-02: an option *"to be checked by user if the laptop or computer is shared"*): checked, what is kept is
 *  removed and a reload asks for the passphrase again. A record past its expiry is deleted when Fieldwork starts and
 *  each minute after, not only when it is next asked for. */
import {openLocalDatabase} from './local-database.js';

const DB='fieldwork-unlocked-v1',STORE='kept',WRAP='wrap-key';
export const UNLOCKED_FOR_MS=15*60*1000;

const database=():Promise<IDBDatabase>=>openLocalDatabase(DB,STORE);
async function run<T>(mode:IDBTransactionMode,act:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
  const db=await database();
  try{return await new Promise<T>((resolve,reject)=>{const r=act(db.transaction(STORE,mode).objectStore(STORE));
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
  finally{db.close();}
}
async function wrapKey():Promise<CryptoKey>{
  const kept=await run('readonly',s=>s.get(WRAP)) as CryptoKey|undefined;
  if(kept)return kept;
  const made=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  await run('readwrite',s=>s.put(made,WRAP));return made;
}

interface Kept {iv:Uint8Array<ArrayBuffer>;data:ArrayBuffer;expiresAt:number;keptAt:number;keys?:Record<string,CryptoKey>}

/** LOCK IS SAID AT ONCE, not when the delete finishes: deleting from IndexedDB takes a moment, and a reload in that
 *  moment found the copy still there and came back unlocked (found by the test, 2026-11-16). The time of the lock is
 *  written synchronously, and a copy kept before it is never restored. */
const SHARED='fieldwork-shared-computer-v1';
/** Whether this device is marked shared: nothing is kept through a reload. */
export function sharedComputer():boolean{try{return localStorage.getItem(SHARED)==='1';}catch{return false;}}
/** Marked shared, everything kept is removed now, the key beside it included. */
export async function setSharedComputer(on:boolean):Promise<void>{
  try{if(on)localStorage.setItem(SHARED,'1');else localStorage.removeItem(SHARED);}catch{/* the choice holds for this page */}
  if(on)try{await run('readwrite',s=>s.clear());}catch{/* nothing kept */}
}
/** Every record past its expiry, deleted. */
export async function sweepExpired(now=Date.now()):Promise<void>{
  try{const names=await run('readonly',s=>s.getAllKeys());
    for(const name of names){if(name===WRAP)continue;
      const record=await run('readonly',s=>s.get(name)) as Kept|undefined;
      if(record&&record.expiresAt<=now)await run('readwrite',s=>s.delete(name));}}
  catch{/* storage refused: nothing to sweep */}
}
let sweeping=false;
/** Swept now and each minute while Fieldwork is open. */
export function startSweeping(){if(sweeping)return;sweeping=true;void sweepExpired();setInterval(()=>void sweepExpired(),60_000);}

/** THE CHOICE, as each dialog that unlocks shows it: the box, and what keeping means, plainly. */
export const sharedComputerField=(id:string,minutes:number)=>`<div class="shared-computer"><label class="checkbox-row">`
  +`<input type="checkbox" id="${id}"${sharedComputer()?' checked':''}> This computer is shared: ask for the passphrase again after every reload</label>`
  +`<p class="muted" data-shared-computer-said>Unchecked, a copy is kept in this browser while unlocked, for up to ${minutes} minutes without use, `
  +'so a reload does not lock it. Anyone who copies this browser’s files in that time could read it.</p></div>';
export function wireSharedComputer(box:HTMLInputElement|null,after:()=>void=()=>{}){
  if(box)box.checked=sharedComputer();
  box?.addEventListener('change',()=>void setSharedComputer(box.checked).then(after));
}

/** A WRITE THAT ASKS FIRST, inside its own transaction (WebKit on CI, 2026-12-04): a keep or an extension under way when
 *  the computer was marked shared, its record read or encrypted before the clear and written after it, put the copy
 *  back. Transactions on the store run in the order they were made, so one made after the mark sees it, and one made
 *  before is cleared after. */
const unlessShared=(store:IDBObjectStore,write:()=>IDBRequest):IDBRequest=>sharedComputer()?store.count():write();
const lockedKey=(name:string)=>`fieldwork-locked-${name}`;
const lockedAt=(name:string)=>{try{return Number(localStorage.getItem(lockedKey(name))??0);}catch{return 0;}};

/** Keep `value`, encrypted, and `keys` as they are, until `expiresAt`. Failing to keep is not an error: the unlock still
 *  holds for this page, as it did before. */
export async function keep(name:string,value:unknown,expiresAt:number,keys?:Record<string,CryptoKey>):Promise<void>{
  // Stamped when keeping BEGINS, so a Lock pressed while it is written is later than it, and wins.
  const keptAt=Date.now();
  if(sharedComputer())return;
  startSweeping();
  try{const iv=crypto.getRandomValues(new Uint8Array(12));
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await wrapKey(),new TextEncoder().encode(JSON.stringify(value)));
    const record:Kept={iv,data,expiresAt,keptAt,...(keys?{keys}:{})};
    await run('readwrite',s=>unlessShared(s,()=>s.put(record,name)));}
  catch{/* private browsing, or storage refused: unlocked for this page only */}
}
/** What was kept, if it has not expired. An expired record is deleted. */
export async function restore<T>(name:string,now=Date.now()):Promise<{value:T;expiresAt:number;keys?:Record<string,CryptoKey>}|null>{
  try{const record=await run('readonly',s=>s.get(name)) as Kept|undefined;
    if(!record)return null;
    if(sharedComputer()){await run('readwrite',st=>st.delete(name)).catch(()=>undefined);return null;}
    if(record.expiresAt<=now||!(record.keptAt>lockedAt(name))){await run('readwrite',st=>st.delete(name)).catch(()=>undefined);return null;}
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv},await wrapKey(),record.data);
    return {value:JSON.parse(new TextDecoder().decode(plain)) as T,expiresAt:record.expiresAt,...(record.keys?{keys:record.keys}:{})};}
  catch{await drop(name);return null;}
}
/** Moves the expiry on, after use. */
export async function extend(name:string,expiresAt:number):Promise<void>{
  try{const record=await run('readonly',s=>s.get(name)) as Kept|undefined;
    if(record)await run('readwrite',s=>unlessShared(s,()=>s.put({...record,expiresAt},name)));}
  catch{/* the record expires at its old time */}
}
export async function drop(name:string):Promise<void>{
  try{localStorage.setItem(lockedKey(name),String(Date.now()));}catch{/* the delete below still runs */}
  try{await run('readwrite',s=>s.delete(name));}catch{/* nothing kept */}
}
