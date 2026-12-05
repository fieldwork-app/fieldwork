/** SHAPE AS A NETWORK (experiment 241, admitted 2026-12-04): any table as a network's nodes or its links, two tables every
 *  other step can count, select, join and chart, and the Network figure draws.
 *
 *  A table comes in one of two shapes:
 *  - LINKS: one row per link, a "from" column and a "to" column, with a weight where the table has one. Rows naming the
 *    same two nodes are one link, their weights added (1 a row without a weight column). Directed or not is declared.
 *  - MEMBERSHIP: one row per member of a group. Two members are linked when they share a group. Counted FULL, each shared
 *    group adds 1 to the pair; or FRACTIONAL, a group of n adds 1/(n-1) to each of its pairs, so each member's links from
 *    one group total 1 (Newman 2001; networkx's `collaboration_weighted_projected_graph`).
 *
 *  A node is whatever its column holds, compared as text after trimming. Where an identifier column is given with a name
 *  column beside it (an ORCID and an author's name), a row with no identifier is joined by its name or left out, as
 *  declared, and how many went each way is said. A second identifier column, where given, is tried before the name (an
 *  author by ORCID, else by OpenAlex's ID, else by name; 2026-12-04). Each node says which column it was compared by. The measures and the layout are the kernel's (kernel/src/graph.rs). */
import type {DataTable} from './data-table.js';
import {kernelHere} from './kernel-handle.js';

export interface NetworkSettings {
  shape:'links'|'membership';
  /** LINKS: the columns naming each end, and an optional weight. */
  from?:string; to?:string; weight?:string; directed?:boolean;
  /** MEMBERSHIP: the member and the group it belongs to. */
  member?:string; group?:string;
  /** Beside the member: a second identifier, for a member whose first is empty (OpenAlex's ID beside an ORCID). */
  thenBy?:string;
  /** Beside the member: a name, shown as the node's label and used for a member with no identifier. */
  name?:string;
  /** A member with no identifier: joined by its name (the default) or left out. */
  noIdentifier?:'name'|'leave-out';
  counting?:'full'|'fractional';
  gives:'nodes'|'links';
  /** Positions for the nodes, by forces from a seed (the default), or none: a nodes table only counted needs none. */
  layout?:'force'|'none';
  /** The layout's seed; the same seed and network give the same positions. */
  seed?:number;
}
export const NETWORK_DEFAULTS={counting:'full',noIdentifier:'name',layout:'force',seed:1} as const;
export const LAYOUT_ITERATIONS=100;

export interface NetworkCounts {
  rows:number; nodes:number; links:number; groups:number; components:number; largest:number; isolated:number;
  /** Rows giving no link: an end, or the group, empty. */
  rowsWithoutLink:number; selfLinks:number;
  /** Membership: members compared by identifier, by the second identifier, by name, and left out for having none or by
   *  choice. */
  byIdentifier:number; bySecond:number; byName:number; leftOut:number;
}
export interface NetworkResult {nodes:DataTable; links:DataTable; counts:NetworkCounts; sentence:string}

const n=(v:number,one:string,many=one+'s')=>`${v.toLocaleString('en')} ${v===1?one:many}`;
const cell=(row:{key:Record<string,string>},column:string|undefined)=>column?String(row.key[column]??'').trim():'';

export function shapeAsNetwork(table:DataTable,settings:NetworkSettings):NetworkResult{
  const s={...NETWORK_DEFAULTS,...settings};
  const need=s.shape==='links'?[s.from,s.to]:[s.member,s.group];
  if(need.some(c=>!c))throw new Error(s.shape==='links'
    ?'Name the columns holding each link’s two ends in this step’s Configure…'
    :'Name the member column and the group column in this step’s Configure…');
  for(const column of [...need,s.weight,s.name,s.shape==='membership'?s.thenBy:undefined])if(column&&!table.keys.includes(column))
    throw new Error(`This table has no column named ${column}. Choose another in this step’s Configure…`);
  type By='identifier'|'second'|'name';
  const index=new Map<string,number>(),ids:string[]=[],labels:string[]=[],how:By[]=[];
  const node=(id:string,label:string,by:By)=>{
    let i=index.get(id);
    if(i===undefined){i=ids.length;index.set(id,i);ids.push(id);labels.push(label||id);how.push(by);}
    return i;
  };
  const pairs=new Map<string,{s:number;t:number;weight:number;groups:number}>();
  const add=(a:number,b:number,weight:number,groups:number)=>{
    const [x,y]=s.shape==='links'&&s.directed?[a,b]:a<=b?[a,b]:[b,a];
    const key=`${x}\u0000${y}`,had=pairs.get(key);
    if(had){had.weight+=weight;had.groups+=groups;}else pairs.set(key,{s:x,t:y,weight,groups});
  };
  const counts:NetworkCounts={rows:table.rows.length,nodes:0,links:0,groups:0,components:0,largest:0,isolated:0,
    rowsWithoutLink:0,selfLinks:0,byIdentifier:0,bySecond:0,byName:0,leftOut:0};
  const memberships=new Map<number,number>();
  if(s.shape==='links'){
    for(const row of table.rows){
      const a=cell(row,s.from),b=cell(row,s.to);
      const ia=a?node(`id\u0000${a}`,a,'identifier'):undefined,ib=b?node(`id\u0000${b}`,b,'identifier'):undefined;
      if(ia===undefined||ib===undefined){counts.rowsWithoutLink++;continue;}
      const raw=s.weight?cell(row,s.weight):'';
      const weight=s.weight?Number(raw):1;
      if(s.weight&&(raw===''||!Number.isFinite(weight))){counts.rowsWithoutLink++;continue;}
      add(ia,ib,weight,1);
    }
  }else{
    const groups=new Map<string,Set<number>>();
    for(const row of table.rows){
      const id=cell(row,s.member),second=cell(row,s.thenBy),name=cell(row,s.name),group=cell(row,s.group);
      let member:number|undefined;
      if(id){member=node(`id\u0000${id}`,name||id,'identifier');}
      else if(second){member=node(`second\u0000${second}`,name||second,'second');}
      else if(name&&s.noIdentifier==='name'){member=node(`name\u0000${name}`,name,'name');}
      if(member===undefined){counts.leftOut++;continue;}
      if(!group){counts.rowsWithoutLink++;continue;}
      let members=groups.get(group);if(!members)groups.set(group,members=new Set());
      members.add(member);
    }
    counts.groups=groups.size;
    for(const members of groups.values()){
      const list=[...members];
      for(const m of list)memberships.set(m,(memberships.get(m)??0)+1);
      if(list.length<2)continue;
      const share=s.counting==='fractional'?1/(list.length-1):1;
      for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)add(list[i]!,list[j]!,share,1);
    }
    counts.byIdentifier=how.filter(h=>h==='identifier').length;
    counts.bySecond=how.filter(h=>h==='second').length;
    counts.byName=how.filter(h=>h==='name').length;
  }
  const links=[...pairs.values()];
  counts.nodes=ids.length;counts.links=links.length;counts.selfLinks=links.filter(l=>l.s===l.t).length;
  // MEASURED AND LAID OUT IN THE KERNEL.
  const kernel=kernelHere();
  if(!kernel.graph_prepare(ids.length,links.length))throw new Error('There is not enough memory for this network.');
  new Float64Array(kernel.memory.buffer,kernel.graph_ptr(0),links.length).set(links.map(l=>l.weight));
  new Uint32Array(kernel.memory.buffer,kernel.graph_ptr(6),links.length).set(links.map(l=>l.s));
  new Uint32Array(kernel.memory.buffer,kernel.graph_ptr(7),links.length).set(links.map(l=>l.t));
  const groupsFound=kernel.graph_measure()>>>0;
  if(groupsFound===4294967295)throw new Error('The network names a node it does not hold.');
  const laid=s.gives==='nodes'&&s.layout==='force';
  if(laid&&!kernel.graph_layout(s.seed>>>0,LAYOUT_ITERATIONS))throw new Error('The network names a node it does not hold.');
  const read=<T extends Float64ArrayConstructor|Uint32ArrayConstructor>(Kind:T,which:number)=>
    Array.from(new Kind(kernel.memory.buffer,kernel.graph_ptr(which),ids.length));
  const strength=read(Float64Array,1),degree=read(Uint32Array,8),inward=read(Uint32Array,9),outward=read(Uint32Array,10),
    component=read(Uint32Array,11);
  const [x,y]=laid?[read(Float64Array,2),read(Float64Array,3)]:[[],[]];
  const size=new Map<number,number>();
  for(const c of component)size.set(c,(size.get(c)??0)+1);
  counts.components=groupsFound;
  counts.largest=Math.max(0,...size.values());
  counts.isolated=degree.filter(d=>d===0).length;
  const number=(v:number)=>String(Math.round(v*1e9)/1e9);
  const directed=s.shape==='links'&&!!s.directed;
  // A node's id as its column held it, without the prefix that keeps the three ways apart. Where a second identifier
  // or a name is spelled as another node's id, it is written with its column after it, so one id is one node.
  const byColumn=(i:number)=>how[i]==='name'?s.name!:how[i]==='second'?s.thenBy!:s.member!;
  const spelled=ids.map(k=>k.slice(k.indexOf('\u0000')+1));
  const taken=new Set(spelled.filter((_,i)=>how[i]==='identifier'));
  const written=spelled.map((v,i)=>how[i]!=='identifier'&&taken.has(v)?`${v} (${byColumn(i)})`:v);
  const idOf=(i:number)=>written[i]!;
  const nodeKeys=['id',...(s.name||s.shape==='membership'?['name']:[]),...(s.shape==='membership'?['groups','compared_by']:[]),
    'degree',...(directed?['in_degree','out_degree']:[]),'strength','component','component_size',...(laid?['x','y']:[])];
  const nodes:DataTable={kind:'data-table',keys:nodeKeys,valueField:'',record:{one:'node',many:'nodes'},
    rows:ids.map((id,i)=>({key:{id:idOf(i),
      ...(nodeKeys.includes('name')?{name:labels[i]!}:{}),
      ...(s.shape==='membership'?{groups:String(memberships.get(i)??0),compared_by:byColumn(i)}:{}),
      degree:String(degree[i]),...(directed?{in_degree:String(inward[i]),out_degree:String(outward[i])}:{}),
      strength:number(strength[i]!),component:String(component[i]!+1),component_size:String(size.get(component[i]!)),
      ...(laid?{x:number(x[i]!),y:number(y[i]!)}:{})},value:null})) as DataTable['rows'],
    rowCount:ids.length,missingValueCount:0,
    numericKeys:{degree:'links',...(directed?{in_degree:'links',out_degree:'links'}:{}),strength:'',
      ...(s.shape==='membership'?{groups:'groups'}:{}),component_size:'nodes',...(laid?{x:'',y:''}:{})}};
  const linkKeys=['source','target','weight',...(s.shape==='membership'?['groups']:[])];
  const linkTable:DataTable={kind:'data-table',keys:linkKeys,valueField:'',record:{one:'link',many:'links'},
    rows:links.map(l=>({key:{source:idOf(l.s),target:idOf(l.t),weight:number(l.weight),
      ...(s.shape==='membership'?{groups:String(l.groups)}:{})},value:null})) as DataTable['rows'],
    rowCount:links.length,missingValueCount:0,
    numericKeys:{weight:'',...(s.shape==='membership'?{groups:'groups'}:{})}};
  return {nodes,links:linkTable,counts,sentence:networkSentence(s,counts)};
}

/** WHAT WAS DONE AND FOUND, every count said: the step's sentence, its receipt's method and its note. */
export function networkSentence(s:NetworkSettings,c:NetworkCounts):string{
  const settings={...NETWORK_DEFAULTS,...s};
  const how=s.shape==='links'
    ?`one ${s.directed?'directed ':''}link per pair named in ${s.from} and ${s.to}`
      +(s.weight?`, weighted by ${s.weight} added over the rows naming the pair`:', weighted by the rows naming the pair')
    :`${s.member} linked when they share a ${s.group}, counted ${settings.counting==='fractional'
      ?'fractionally (a group of n gives each of its pairs 1/(n-1))':'fully (each shared group adds 1)'}`;
  return `${n(c.nodes,'node')} and ${n(c.links,'link')} from ${n(c.rows,'row')}: ${how}`
    +`; ${n(c.components,'connected group')}, the largest of ${n(c.largest,'node')}`
    +(c.isolated?`, ${n(c.isolated,'node')} with no link`:'')
    +(s.shape==='membership'?`; ${n(c.groups,'group')}`
      +(s.name||s.thenBy?`; ${n(c.byIdentifier,'node')} compared by ${s.member}`
        +(s.thenBy?`, ${c.bySecond.toLocaleString('en')} by ${s.thenBy} where ${s.member} was empty`:'')
        +(s.name?`, ${c.byName.toLocaleString('en')} by ${s.name} where ${s.thenBy?'both were':`${s.member} was`} empty`
          +(settings.noIdentifier==='leave-out'?' (none: those rows were left out)':''):''):'')
      +(c.leftOut?`; ${n(c.leftOut,'row')} left out, with no ${[s.member,s.thenBy,s.name&&settings.noIdentifier==='name'?s.name:''].filter(Boolean).join(' or ')}`:''):'')
    +(c.rowsWithoutLink?`; ${n(c.rowsWithoutLink,'row')} giving no link (${s.shape==='links'
      ?`an end${s.weight?' or the weight':''} empty`:`no ${s.group}`})`:'')
    +(c.selfLinks?`; ${n(c.selfLinks,'link')} from a node to itself`:'')
    +(s.gives==='nodes'?settings.layout==='force'?`; positions by Fruchterman and Reingold's forces, seed ${settings.seed}, which mean nothing a reader can measure`
      :'; no positions, as asked':'')
    +'.';
}

/** The step's facts, typed fw:ShapedNetwork: what it read, how it counted, and what it found. */
export function networkFacts(subject:string,s:NetworkSettings,c:NetworkCounts):string{
  const q=(v:string)=>JSON.stringify(v),i=(v:number)=>`"${v}"^^xsd:integer`,settings={...NETWORK_DEFAULTS,...s};
  return `@prefix fw: <urn:fieldwork:>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`
    +`${subject} a fw:ShapedNetwork; fw:networkShape ${q(s.shape)}; fw:networkGives ${q(s.gives)};\n`
    +(s.shape==='links'?`  fw:fromColumn ${q(s.from!)}; fw:toColumn ${q(s.to!)}; fw:directed ${s.directed?'true':'false'};\n`
      +(s.weight?`  fw:weightColumn ${q(s.weight)};\n`:'')
      :`  fw:memberColumn ${q(s.member!)}; fw:groupColumn ${q(s.group!)}; fw:counting ${q(settings.counting)};\n`
        +(s.thenBy?`  fw:secondIdentifierColumn ${q(s.thenBy)};\n`:'')
        +(s.name?`  fw:nameColumn ${q(s.name)}; fw:noIdentifier ${q(settings.noIdentifier)};\n`:'')
        // The groups the sentence counts (0.1.1): "18,222 groups" was said and held nowhere (found 2026-12-05).
        +`  fw:groupCount ${i(c.groups)};\n`)
    +`  fw:nodeCount ${i(c.nodes)}; fw:linkCount ${i(c.links)}; fw:componentCount ${i(c.components)};\n`
    +`  fw:largestComponent ${i(c.largest)}; fw:isolatedNodes ${i(c.isolated)}; fw:rowsWithoutLink ${i(c.rowsWithoutLink)};\n`
    +`  fw:nodesByIdentifier ${i(c.byIdentifier)}; fw:nodesBySecondIdentifier ${i(c.bySecond)}; fw:nodesByName ${i(c.byName)}; fw:rowsLeftOut ${i(c.leftOut)}`
    +(s.gives==='nodes'&&settings.layout==='force'?`;\n  fw:layoutSeed ${i(settings.seed)}; fw:layoutIterations ${i(LAYOUT_ITERATIONS)}`:'')+'.\n';
}
