/** WHO A SHARED PROJECT IS SEALED FOR ON GITHUB (the independent review of 2026-12-02, encryption-1).
 *
 *  Anyone who can write to the repository can put a member entry in project.json. A member's signature is checked
 *  against a key in the same entry, so it shows the entry was not altered after signing, not who signed it; a key given
 *  for someone carries no signature at all. So a key is sealed for only when something outside project.json vouches for
 *  it:
 *  - its signing key is one the member's GitHub account publishes as an SSH signing key, which only that account can do;
 *  - or the person saving confirmed its print on this device: by pasting it, by pressing Seal for this key, or by having
 *    sealed for it here before (`sealedFor`, kept from every earlier save).
 *  Any other key is named at the save and left out until it is confirmed. */
import type {ProjectMember} from './project-roles.js';
import {memberStatement} from './project-roles.js';

export interface Unconfirmed {login:string;name:string;key:string;givenBy?:string}
/** `unreadable`: members whose key in project.json is not a key (encryption-5), named at the save and left out. */
export interface Recipients {keys:string[];without:string[];unconfirmed:Unconfirmed[];unreadable:string[]}

/** The prints this device has confirmed: those it keeps, or, for a project saved before they were kept, those it last
 *  sealed for. */
export const confirmedPrints=(repository:{confirmedKeys?:string[];sealedFor?:string}|undefined):Set<string>=>
  new Set(repository?.confirmedKeys??(repository?.sealedFor?repository.sealedFor.split(','):[]));

export async function repositoryRecipients(members:readonly ProjectMember[],mine:string,confirmed:ReadonlySet<string>,check:{
  verify:(algorithm:string,publicKey:string,statement:string,signature:string)=>Promise<boolean>;
  print:(key:string)=>Promise<string>;
  /** Whether the login's GitHub account publishes this member's signing key; false when it cannot be asked. */
  published:(member:ProjectMember)=>Promise<boolean>;
  /** Whether the text is a public key one can seal for. */
  readable:(key:string)=>Promise<boolean>;
}):Promise<Recipients>{
  const keys=[mine],without:string[]=[],unconfirmed:Unconfirmed[]=[],unreadable:string[]=[];
  for(const m of members){
    const name=m.name??m.login;
    const signed=!!(m.sealKey&&m.signature&&m.publicKey&&m.algorithm)
      &&await check.verify(m.algorithm!,m.publicKey!,memberStatement(m),m.signature!);
    const key=signed?m.sealKey!:m.givenKey;
    if(!key){without.push(name);continue;}
    if(key===mine)continue;
    // NOT A KEY (the independent review, encryption-5): one entry like this stopped every encrypted save for everyone.
    if(!await check.readable(key)){unreadable.push(name);continue;}
    if(confirmed.has(await check.print(key))||(signed&&await check.published(m))){keys.push(key);continue;}
    unconfirmed.push({login:m.login,name,key,...(signed?{}:{givenBy:m.givenBy??'another member'})});
  }
  return {keys:[...new Set(keys)],without,unconfirmed,unreadable};
}
