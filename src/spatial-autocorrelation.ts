/** CLUSTERED BEYOND CHANCE, OVER AREAS (experiment 247). Whether neighbouring areas are more alike than chance would make
 *  them, over the whole layer (Moran's I), and which areas sit among neighbours like themselves (Anselin's local Moran).
 *  The arithmetic is the kernel's (kernel/src/moran.rs), as PySAL's esda defines it; this finds the neighbours, says
 *  what it left out and why, and writes the layer, the sentence and the receipt.
 *
 *  NEIGHBOURS BY QUEEN CONTIGUITY, as set for 0.219: two areas are neighbours when their outlines share a vertex, as
 *  libpysal's Queen reads shared coordinates. An area with none, an island, is given its nearest by centroid, and the
 *  result counts them. Parts of one unit (Angra dos Reis is 14 polygons) are one area: they carry one id.
 *
 *  RATES (the practitioner, 2026-12-08: "Rate-adjusted Moran's I"): given events and a population, each area's rate is
 *  standardised by Assunção and Reis's empirical Bayes variance first, so a small area's noisy rate does not pass for a
 *  cluster.
 *
 *  WHAT IT IS NOT. Clustered is not caused; a high-among-high area is not an outbreak; each area's label is one of many
 *  tests, and at 0.05 about one area in twenty is labelled by chance alone. The sentence says how many were tested. */
import {kernel} from './kernel.js';
import type {Receipt} from './results.js';
import type {Polygons} from './catchments.js';

export const SHUFFLES=999;
export const SIGNIFICANCE=0.05;
export const CLUSTER_WORDS={1:'High among high',2:'Low among high',3:'Low among low',4:'High among low'} as const;
export const NOT_DISTINGUISHABLE='Not distinguishable from chance';
export const LEFT_OUT='Left out: no value';
export const COLUMNS={localI:'local_moran_i',p:'local_p',cluster:'cluster'} as const;

export interface AutocorrelationOptions {
  /** 'value': one numeric column. 'rate': events and a population, standardised first. */
  measure:'value'|'rate';
  valueField?:string;eventsField?:string;populationField?:string;
  shuffles:number;seed:number}

export interface AreaFigures {id:string;name:string;localI:number;p:number;quadrant:1|2|3|4;cluster:string}
export interface AutocorrelationResult {options:AutocorrelationOptions;
  areas:number;links:number;
  /** Areas with no shared vertex, each given its nearest by centroid. */
  islands:string[];
  /** Areas left out, each with why. Never refused, always said. */
  excluded:{name:string;why:string}[];
  global:{i:number;expected:number;p:number;meanShuffled:number;sdShuffled:number;z:number};
  local:AreaFigures[];
  /** How many areas fell in each label. */
  counts:Record<string,number>}

type Ring=number[][];
type Geometry={type:'Polygon';coordinates:Ring[]}|{type:'MultiPolygon';coordinates:Ring[][]};
const polygonsOf=(g:Geometry|undefined):Ring[][]=>!g?[]:g.type==='MultiPolygon'?g.coordinates:[g.coordinates];

/** The area-weighted centroid of an area's outlines, holes taken away, in the layer's coordinates (shapely's). */
export function centroidOf(polygons:Ring[][]):[number,number]{
  let a=0,cx=0,cy=0;
  for(const rings of polygons)for(const ring of rings){
    for(let i=0;i<ring.length-1;i++){
      const [x0,y0]=ring[i]!,[x1,y1]=ring[i+1]!,cross=x0!*y1!-x1!*y0!;
      a+=cross;cx+=(x0!+x1!)*cross;cy+=(y0!+y1!)*cross;
    }
  }
  if(a===0){const all=polygons.flat(2);return [all.reduce((s,p)=>s+p[0]!,0)/all.length,all.reduce((s,p)=>s+p[1]!,0)/all.length];}
  return [cx/(3*a),cy/(3*a)];
}
const haversineKm=([x0,y0]:[number,number],[x1,y1]:[number,number])=>{
  const r=Math.PI/180,dl=(y1-y0)*r,dg=(x1-x0)*r,h=Math.sin(dl/2)**2+Math.cos(y0*r)*Math.cos(y1*r)*Math.sin(dg/2)**2;
  return 2*6371.0088*Math.asin(Math.min(1,Math.sqrt(h)));
};

/** EACH AREA'S NEIGHBOURS, by queen contiguity: a shared vertex, coordinates compared exactly as libpysal compares them.
 *  An area sharing none is given its nearest by centroid, great-circle distance, and the nearest gains it in return.
 *  Sorted, so a list is the same each run. */
export function queenNeighbours(areas:Ring[][][]):{lists:number[][];islands:number[]}{
  const byVertex=new Map<string,Set<number>>();
  areas.forEach((polygons,index)=>{for(const rings of polygons)for(const ring of rings)for(const [x,y] of ring){
    const key=`${x},${y}`;let set=byVertex.get(key);if(!set)byVertex.set(key,set=new Set());set.add(index);}});
  const lists=areas.map(()=>new Set<number>());
  for(const set of byVertex.values())if(set.size>1)for(const a of set)for(const b of set)if(a!==b)lists[a]!.add(b);
  const islands=lists.flatMap((s,i)=>s.size?[]:[i]);
  if(islands.length&&areas.length>1){
    const centres=areas.map(centroidOf);
    for(const i of islands){
      let best=-1,bestKm=Infinity;
      centres.forEach((c,j)=>{if(j===i)return;const km=haversineKm(centres[i]!,c);if(km<bestKm){bestKm=km;best=j;}});
      // Both ways, as libpysal's attach_islands joins them: the nearest gains the island as well.
      lists[i]!.add(best);lists[best]!.add(i);
    }
  }
  return {lists:lists.map(s=>[...s].sort((a,b)=>a-b)),islands};
}

const numberOf=(raw:unknown):number|undefined=>{
  const n=typeof raw==='number'?raw:typeof raw==='string'&&raw.trim()!==''?Number(raw.replace(/,/g,'')):NaN;
  return Number.isFinite(n)?n:undefined;
};

export function validateAutocorrelationOptions(o:Partial<AutocorrelationOptions>):asserts o is AutocorrelationOptions{
  if(o.measure==='rate'){
    if(!o.eventsField)throw new Error('Choose the column of events: the cases in each area.');
    if(!o.populationField)throw new Error('Choose the column of the population at risk in each area.');
    if(o.eventsField===o.populationField)throw new Error('The events and the population are two different columns.');
  }else if(!o.valueField)throw new Error('Choose the column holding each area’s value.');
  if(!Number.isInteger(o.shuffles)||o.shuffles!<0)throw new Error('The number of shuffles is a whole number, 0 or more.');
}

/** The test over a polygon layer: its areas (parts with one id are one area), their neighbours, and both statistics. */
export function spatialAutocorrelation(layer:Polygons,options:AutocorrelationOptions):AutocorrelationResult{
  validateAutocorrelationOptions(options);
  const features=(layer.features??[]) as unknown as {id?:unknown;name?:unknown;value?:number;geometry?:Geometry;properties?:Record<string,unknown>|null}[];
  const valueOf=(f:typeof features[number],field:string)=>numberOf(field===layer.valueColumn&&f.value!==undefined?f.value:f.properties?.[field]);
  // ONE AREA PER ID: the parts of a unit carry its id; a part with none is its own area.
  const byId=new Map<string,number[]>();
  features.forEach((f,i)=>{const id=f.id===undefined||f.id===null||f.id===''?`#${i}`:String(f.id);
    const list=byId.get(id);if(list)list.push(i);else byId.set(id,[i]);});
  const excluded:{name:string;why:string}[]=[],kept:{id:string;name:string;parts:number[];y:number;pop:number}[]=[];
  for(const [id,parts] of byId){
    const first=features[parts[0]!]!,name=String(first.name??id);
    if(options.measure==='rate'){
      const e=valueOf(first,options.eventsField!),b=valueOf(first,options.populationField!);
      if(e===undefined||b===undefined){excluded.push({name,why:`no ${e===undefined?options.eventsField:options.populationField}`});continue;}
      if(!(b>0)){excluded.push({name,why:`a population of ${b}, so no rate`});continue;}
      if(e<0){excluded.push({name,why:`${e} events`});continue;}
      kept.push({id,name,parts,y:e,pop:b});
    }else{
      const y=valueOf(first,options.valueField!);
      if(y===undefined){excluded.push({name,why:`no ${options.valueField}`});continue;}
      kept.push({id,name,parts,y,pop:0});
    }
  }
  if(kept.length<3)throw new Error(`Moran's I needs three areas with a value, and ${kept.length} ${kept.length===1?'has':'have'} one`
    +(excluded.length?`: ${excluded.length} left out, ${excluded.map(e=>`${e.name} (${e.why})`).join(', ')}.`:'.'));
  const {lists,islands}=queenNeighbours(kept.map(a=>a.parts.flatMap(i=>polygonsOf(features[i]!.geometry))));
  const links=lists.reduce((s,l)=>s+l.length,0),n=kept.length;
  if(!kernel.moran_prepare(n,links))throw new Error(`The kernel could not take ${n} areas and ${links} neighbour links in memory.`);
  const mem=()=>new Float64Array(kernel.memory.buffer);
  const at=(which:number)=>kernel.moran_ptr(which)/8;
  let f=mem();
  kept.forEach((a,i)=>{f[at(0)+i]=a.y;f[at(1)+i]=a.pop;});
  let start=0;f[at(2)]=0;
  lists.forEach((l,i)=>{l.forEach((j,k)=>{f[at(3)+start+k]=j;});start+=l.length;f[at(2)+i+1]=start;});
  const code=kernel.moran_run(options.measure==='rate'?1:0,options.shuffles,options.seed>>>0);
  if(code<0)throw new Error(code===-5?`Every area has the same ${options.measure==='rate'?'standardised rate':options.valueField}, so there is no pattern to test.`
    :code===-4?'The rates could not be standardised: a population is 0 or missing, or the overall rate leaves no variance.'
    :`The kernel refused the neighbours it was given (code ${code}).`);
  f=mem();
  const out=at(4),g=(k:number)=>f[out+k]!;
  const local:AreaFigures[]=kept.map((a,i)=>{const base=out+6+4*i,p=f[base+2]!,q=f[base+1]! as 1|2|3|4;
    return {id:a.id,name:a.name,localI:f[base]!,p,quadrant:q,
      cluster:options.shuffles>0&&p<SIGNIFICANCE?CLUSTER_WORDS[q]:NOT_DISTINGUISHABLE};});
  const counts:Record<string,number>={};for(const a of local)counts[a.cluster]=(counts[a.cluster]??0)+1;
  return {options,areas:n,links,islands:islands.map(i=>kept[i]!.name),excluded,
    global:{i:g(0),expected:g(1),p:g(2),meanShuffled:g(3),sdShuffled:g(4),z:g(5)},local,counts};
}

/** The layer handed on: every part as it came, each carrying its area's local I, p-value and label as columns, and the
 *  label as the category a map shades by. A part of an area left out keeps its outline and says why. */
export function autocorrelationLayer(layer:Polygons,result:AutocorrelationResult,label:string):Polygons{
  const byId=new Map(result.local.map(a=>[a.id,a]));
  const features=(layer.features as unknown as {id?:unknown;properties?:Record<string,unknown>|null}[]).map((f,i)=>{
    const id=f.id===undefined||f.id===null||f.id===''?`#${i}`:String(f.id),a=byId.get(id);
    const {value:_value,category:_category,...rest}=f as Record<string,unknown>;
    return {...rest,category:a?a.cluster:LEFT_OUT,
      properties:{...(f.properties??{}),[COLUMNS.localI]:a?a.localI:null,[COLUMNS.p]:a?a.p:null,[COLUMNS.cluster]:a?a.cluster:LEFT_OUT}};
  });
  const {valueColumn:_vc,valueName:_vn,valueUnit:_vu,frames:_fr,...kept}=layer as Polygons&Record<string,unknown>;
  return {...kept,features:features as unknown as Polygons['features'],layerName:label,
    method:autocorrelationSentence(result),notes:[...(layer.notes??[]),autocorrelationSentence(result)]} as Polygons;
}

const fixed=(x:number,d=3)=>Number.isFinite(x)?x.toFixed(d):'not computed';
const pWords=(p:number,shuffles:number)=>!Number.isFinite(p)?'not tested (no shuffles)':p<=1/(shuffles+1)+1e-12?`p ≤ ${fixed(1/(shuffles+1),3)} (none of ${shuffles} shuffles as extreme)`:`p = ${fixed(p,3)}`;

/** WHAT THE RUN FOUND, in one sentence the result section shows. */
export function autocorrelationSentence(r:AutocorrelationResult):string{
  const o=r.options,what=o.measure==='rate'?`${o.eventsField} per ${o.populationField}, standardised (Assunção and Reis)`:o.valueField;
  const labelled=Object.entries(r.counts).filter(([k])=>k!==NOT_DISTINGUISHABLE).map(([k,v])=>`${v} ${k.toLowerCase()}`);
  return `Moran's I of ${what} over ${r.areas} areas is ${fixed(r.global.i)} (${fixed(r.global.expected)} expected with no pattern), `
    +`${pWords(r.global.p,o.shuffles)}. `
    +`${labelled.length?`Locally, ${labelled.join(', ')} at p < ${SIGNIFICANCE}, of ${r.areas} areas tested one by one; about ${Math.round(r.areas*SIGNIFICANCE)} would be labelled by chance alone.`:`No area is labelled at p < ${SIGNIFICANCE}, of ${r.areas} tested.`}`
    +(r.islands.length?` ${r.islands.length} ${r.islands.length===1?'area shares':'areas share'} no border and ${r.islands.length===1?'was':'were'} given the nearest by centroid: ${r.islands.join(', ')}.`:'')
    +(r.excluded.length?` Left out: ${r.excluded.map(e=>`${e.name} (${e.why})`).join(', ')}.`:'');
}

export function autocorrelationReceipt(node:{id:string},r:AutocorrelationResult,runId:string,source:string):Receipt{
  const base=`urn:fieldwork:run:${runId}:`,entity=`<${base}output:${node.id}>`,activity=`<${base}output:${node.id}:activity>`;
  const quote=(v:string)=>JSON.stringify(v),num=(x:number)=>Number.isFinite(x)?`"${x}"^^xsd:double`:'"NaN"^^xsd:double',o=r.options;
  const facts='@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n'
    +`${activity} a fw:AutocorrelationComputation, prov:Activity; prov:used <${base}output:${source}>; `
    +(o.measure==='rate'?`fw:eventsField ${quote(o.eventsField!)}; fw:populationField ${quote(o.populationField!)}; fw:rateStandardisation "Assunção and Reis"; `
      :`fw:testedValueField ${quote(o.valueField!)}; `)
    +`fw:neighbourRule "queen contiguity, the nearest by centroid for an area with none"; fw:weightsStandardisation "row"; `
    +`fw:replications "${o.shuffles}"^^xsd:integer; fw:randomSeed "${o.seed}"^^xsd:integer.\n`
    +`${entity} a fw:AutocorrelationResult, prov:Entity; prov:wasGeneratedBy ${activity}; `
    +`fw:testedAreaCount "${r.areas}"^^xsd:integer; fw:neighbourLinkCount "${r.links}"^^xsd:integer; fw:islandCount "${r.islands.length}"^^xsd:integer; `
    +`fw:excludedAreaCount "${r.excluded.length}"^^xsd:integer; fw:moranI ${num(r.global.i)}; fw:moranExpected ${num(r.global.expected)}; `
    +`fw:permutationP ${num(r.global.p)}.\n`;
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:`Moran's I and Anselin's local Moran${o.measure==='rate'?' on rates standardised by Assunção and Reis’s empirical Bayes variance':''}, `
      +`neighbours by queen contiguity with rows standardised, an area with none given its nearest by centroid; `
      +(o.shuffles?`p-values from ${o.shuffles} shuffles (seed ${o.seed}), the layer's by shuffling every value, each area's by drawing its neighbours from the others, the nearer tail counted, as PySAL's esda does.`
        :'no shuffles, so no p-values.')} as Receipt;
}
