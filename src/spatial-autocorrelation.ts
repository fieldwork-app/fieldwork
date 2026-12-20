/** CLUSTERED BEYOND CHANCE, OVER AREAS (experiment 247). Whether neighbouring areas are more alike than chance would make
 *  them, over the whole layer (Moran's I), and which areas sit among neighbours like themselves (Anselin's local Moran).
 *  The neighbours and the arithmetic are the kernel's (kernel/src/neighbours.rs and kernel/src/moran.rs), as libpysal and
 *  PySAL's esda define them; this gathers the areas, says what it left out and why, and writes the layer, the sentence and
 *  the receipt.
 *
 *  NEIGHBOURS BY QUEEN CONTIGUITY, as set for 0.219: two areas are neighbours when their outlines share a vertex, as
 *  libpysal's Queen reads shared coordinates. An area with none, an island, is given its nearest by centroid, and the
 *  result counts them; or, where the practitioner asks, it is left out and said so (stat-9, 2026-12-19). Parts of one
 *  unit (Angra dos Reis is 14 polygons) are one area: they carry one id.
 *
 *  RATES (the practitioner, 2026-12-08: "Rate-adjusted Moran's I"): given events and a population, each area's rate is
 *  standardised by Assunção and Reis's empirical Bayes variance first, so a small area's noisy rate does not pass for a
 *  cluster.
 *
 *  WHAT IT IS NOT. Clustered is not caused; a high-among-high area is not an outbreak; each area's label is one of many
 *  tests, and at 0.05 about one area in twenty is labelled by chance alone. The sentence says how many were tested.
 *
 *  ADJUSTED FOR THE NUMBER OF AREAS, WHEN ASKED (audit finding stat-3; the practitioner, 2026-12-19, yes to the
 *  options): each area's p is adjusted over the areas tested, by Holm's step-down (the chance that any area is labelled
 *  by chance alone held at 0.05) or Benjamini and Hochberg's false discovery rate (about one label in twenty expected to
 *  be by chance), as statsmodels' multipletests computes them, and the label is read from the adjusted value, q. None
 *  stays the default: an unadjusted label says so in its sentence. */
import {notByFormula} from './moran-curve.js';
import {normalUpper} from './normal-tail.js';
import {kernel} from './kernel.js';
import {adjustedP,MULTIPLICITY_NAMES,type Multiplicity} from './multiplicity.js';
import type {Receipt} from './results.js';
import type {Polygons} from './catchments.js';

export const SHUFFLES=999;
export const SIGNIFICANCE=0.05;
export const CLUSTER_WORDS={1:'High among high',2:'Low among high',3:'Low among low',4:'High among low'} as const;
export const NOT_DISTINGUISHABLE='Not distinguishable from chance';
export const LEFT_OUT='Left out: no value';
/** An island left out has a value; it is drawn for the reason it was left out. */
export const LEFT_OUT_ALONE='Left out: no shared border';
/** EACH LABEL'S COLOUR (2026-12-09). The practitioner, of the Brazil map where "not distinguishable from chance" was a
 *  strong blue across most of the state: *"Yes to dengue's map key"*, to grey for no finding and four clearly different
 *  colours. The cluster map's convention (GeoDa's, from ColorBrewer's RdYlBu): high among high red, low among low blue,
 *  the two outliers their paler kin, no finding pale grey, and an area left out white. In this order in the key. */
export const CLUSTER_COLOURS:Readonly<Record<string,string>>={[CLUSTER_WORDS[1]]:'#d7191c',[CLUSTER_WORDS[3]]:'#2c7bb6',
  [CLUSTER_WORDS[4]]:'#fdae61',[CLUSTER_WORDS[2]]:'#abd9e9',[NOT_DISTINGUISHABLE]:'#e6e6e6',[LEFT_OUT]:'#ffffff',
  [LEFT_OUT_ALONE]:'#ffffff'};
export const COLUMNS={localI:'local_moran_i',p:'local_p',q:'local_q',cluster:'cluster'} as const;

export interface AutocorrelationOptions {
  /** 'value': one numeric column. 'rate': events and a population, standardised first. */
  measure:'value'|'rate';
  valueField?:string;eventsField?:string;populationField?:string;
  shuffles:number;seed:number;
  /** An area that shares no border: given its nearest by centroid (the default, as set for 0.219), or left out of the
   *  test and said so (stat-9, the practitioner 2026-12-19). */
  islands?:IslandRule;
  /** Each area's p adjusted over the areas tested (stat-3); none when absent. */
  multiplicity?:Multiplicity}
export type IslandRule='nearest'|'leave-out';
export const ISLAND_RULES:Readonly<Record<IslandRule,string>>={nearest:'the nearest by centroid for an area with none',
  'leave-out':'an area with none left out'};
export const LEFT_OUT_ISLAND='no shared border, and islands are left out';

/** q is p adjusted over the areas tested, as the options ask; p itself where nothing is adjusted. */
export interface AreaFigures {id:string;name:string;localI:number;p:number;q:number;quadrant:1|2|3|4;cluster:string}
export interface AutocorrelationResult {options:AutocorrelationOptions;
  areas:number;links:number;
  /** Areas with no shared vertex, each given its nearest by centroid. */
  islands:string[];
  /** Areas left out, each with why. Never refused, always said. */
  excluded:{name:string;why:string}[];
  /** The ids of the areas left out as islands, where the rule asked for it. */
  islandsLeftOut:string[];
  /** The layer's figures. z and p by formula under randomization, p two-tailed, as ArcGIS states them (NaN below four
   *  areas); the shuffles' p one-sided as esda counts it, and their z (NaN with no shuffles). */
  global:{i:number;expected:number;variance:number;z:number;p:number;pShuffled:number;meanShuffled:number;sdShuffled:number;zShuffled:number};
  local:AreaFigures[];
  /** How many areas fell in each label. */
  counts:Record<string,number>}

type Ring=number[][];
type Geometry={type:'Polygon';coordinates:Ring[]}|{type:'MultiPolygon';coordinates:Ring[][]};
const polygonsOf=(g:Geometry|undefined):Ring[][]=>!g?[]:g.type==='MultiPolygon'?g.coordinates:[g.coordinates];
/** A polygon or multipolygon with at least one ring that closes on itself: four positions or more. */
const hasOutline=(g:Geometry|undefined)=>!!g&&(g.type==='Polygon'||g.type==='MultiPolygon')
  &&polygonsOf(g).some(p=>Array.isArray(p)&&p.length>0&&Array.isArray(p[0])&&p[0].length>=4);

/** EACH AREA'S NEIGHBOURS, by queen contiguity, found in the kernel (kernel/src/neighbours.rs; the practitioner,
 *  2026-12-08: "Yes to Rust kernel"): a shared vertex, coordinates compared exactly as libpysal compares them, and an area
 *  sharing none joined to its nearest by centroid, both ways. Each list sorted, so a list is the same each run. */
export function queenNeighbours(areas:Ring[][][]):{lists:number[][];islands:number[]}{
  const rings=areas.flatMap((polygons,area)=>polygons.flatMap(rs=>rs.map(ring=>({ring,area}))));
  const vertices=rings.reduce((s,r)=>s+r.ring.length,0);
  if(!rings.length||!vertices)return {lists:areas.map(()=>[]),islands:areas.map((_,i)=>i)};
  if(!kernel.neighbours_prepare(vertices,rings.length,areas.length))
    throw new Error(`The kernel could not take ${vertices} vertices in ${areas.length} areas in memory.`);
  let f=new Float64Array(kernel.memory.buffer);
  const coords=kernel.neighbours_ptr(0)/8,starts=kernel.neighbours_ptr(1)/8,owner=kernel.neighbours_ptr(2)/8;
  let at=0;
  rings.forEach(({ring,area},i)=>{f[starts+i]=at;f[owner+i]=area;for(const [x,y] of ring){f[coords+2*at]=x!;f[coords+2*at+1]=y!;at++;}});
  f[starts+rings.length]=at;
  const links=kernel.neighbours_run();
  if(links<0)throw new Error(`The kernel could not find the neighbours (code ${links}).`);
  f=new Float64Array(kernel.memory.buffer);
  const n=areas.length,s0=kernel.neighbours_ptr(3)/8,l0=kernel.neighbours_ptr(4)/8,i0=kernel.neighbours_ptr(5)/8;
  const lists=Array.from({length:n},(_,a)=>Array.from(f.subarray(l0+f[s0+a]!,l0+f[s0+a+1]!)));
  return {lists,islands:Array.from({length:n},(_,a)=>a).filter(a=>f[i0+a]===1)};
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
  if(o.islands!==undefined&&!(o.islands in ISLAND_RULES))
    throw new Error(`An area with no shared border is given its nearest or left out, not "${String(o.islands)}": choose how islands are read.`);
  if(o.multiplicity!==undefined&&!(o.multiplicity in MULTIPLICITY_NAMES))
    throw new Error(`Each area's p is adjusted by Holm's method, by Benjamini and Hochberg's, or not at all, not "${String(o.multiplicity)}".`);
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
    // NO OUTLINE, NO NEIGHBOURS (the review of PR #39): an area without a polygon was made an island half the Earth
    // from everything, joined to one area, and given a local Moran of its own.
    if(!parts.some(i=>hasOutline(features[i]!.geometry))){excluded.push({name,why:'no outline'});continue;}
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
  // ISLANDS LEFT OUT, WHEN ASKED: found by shared vertices alone, as the kernel finds them, and taken out before the
  // neighbours are built, so no area is joined to one. Taking one out changes no other area's neighbours: it shared none.
  const islandsLeftOut:string[]=[];
  if(options.islands==='leave-out'&&kept.length){
    const {islands:alone}=queenNeighbours(kept.map(a=>a.parts.flatMap(i=>polygonsOf(features[i]!.geometry))));
    const out=new Set(alone);
    for(const i of alone){excluded.push({name:kept[i]!.name,why:LEFT_OUT_ISLAND});islandsLeftOut.push(kept[i]!.id);}
    kept.splice(0,kept.length,...kept.filter((_,i)=>!out.has(i)));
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
  const ps=kept.map((_,i)=>options.shuffles>0?f[out+8+4*i+2]!:NaN);
  const qs=adjustedP(ps,options.multiplicity??'none');
  // The adjustment is the kernel's: its memory may have grown, so the view is taken again.
  f=mem();
  const local:AreaFigures[]=kept.map((a,i)=>{const base=out+8+4*i,p=f[base+2]!,quadrant=f[base+1]! as 1|2|3|4,q=options.shuffles>0?qs[i]!:p;
    return {id:a.id,name:a.name,localI:f[base]!,p,q,quadrant,
      cluster:options.shuffles>0&&q<SIGNIFICANCE?CLUSTER_WORDS[quadrant]:NOT_DISTINGUISHABLE};});
  const counts:Record<string,number>={};for(const a of local)counts[a.cluster]=(counts[a.cluster]??0)+1;
  return {options,areas:n,links,islands:islands.map(i=>kept[i]!.name),excluded,islandsLeftOut,
    global:{i:g(0),expected:g(1),variance:g(6),z:g(7),p:Number.isFinite(g(7))?2*normalUpper(Math.abs(g(7))):NaN,
      pShuffled:g(2),meanShuffled:g(3),sdShuffled:g(4),zShuffled:g(5)},local,counts};
}

/** The layer handed on: every part as it came, each carrying its area's local I, p-value and label as columns, and the
 *  label as the category a map shades by. A part of an area left out keeps its outline and says why. */
export function autocorrelationLayer(layer:Polygons,result:AutocorrelationResult,label:string):Polygons{
  const byId=new Map(result.local.map(a=>[a.id,a])),alone=new Set(result.islandsLeftOut??[]);
  const features=(layer.features as unknown as {id?:unknown;properties?:Record<string,unknown>|null}[]).map((f,i)=>{
    const id=f.id===undefined||f.id===null||f.id===''?`#${i}`:String(f.id),a=byId.get(id);
    const {value:_value,category:_category,...rest}=f as Record<string,unknown>;
    const left=alone.has(id)?LEFT_OUT_ALONE:LEFT_OUT;
    return {...rest,category:a?a.cluster:left,
      properties:{...(f.properties??{}),[COLUMNS.localI]:a?a.localI:null,[COLUMNS.p]:a?a.p:null,
        ...(adjusted(result.options)?{[COLUMNS.q]:a?a.q:null}:{}),[COLUMNS.cluster]:a?a.cluster:left}};
  });
  const {valueColumn:_vc,valueName:_vn,valueUnit:_vu,frames:_fr,...kept}=layer as Polygons&Record<string,unknown>;
  return {...kept,features:features as unknown as Polygons['features'],layerName:label,categoryColours:CLUSTER_COLOURS,
    moran:{areas:result.areas,i:result.global.i,expected:result.global.expected,z:result.global.z,p:result.global.p,pShuffled:result.global.pShuffled,shuffles:result.options.shuffles},
    method:autocorrelationSentence(result),notes:[...(layer.notes??[]),autocorrelationSentence(result)]} as Polygons;
}

const adjusted=(o:AutocorrelationOptions)=>(o.multiplicity??'none')!=='none'&&o.shuffles>0;
const fixed=(x:number,d=3)=>Number.isFinite(x)?x.toFixed(d):'not computed';
/** The shuffles' p: at its floor, said as at most 1 / (shuffles + 1). */
export const shuffledPWords=(p:number,shuffles:number)=>!(shuffles>0)||!Number.isFinite(p)?'no shuffles'
  :p<=1/(shuffles+1)+1e-12?`p ≤ ${fixed(1/(shuffles+1),3)} from ${shuffles} shuffles, none as extreme`:`p = ${fixed(p,3)} from ${shuffles} shuffles`;
/** The layer's z and p, as ArcGIS states them, then the shuffles' p beside them (the practitioner, 2026-12-11). */
export const layerPWords=(g:AutocorrelationResult['global'],shuffles:number,areas?:number)=>
  (Number.isFinite(g.z)?`z = ${fixed(g.z,2)}, p = ${fixed(g.p,3)} (two-tailed, by formula under randomization, as ArcGIS states it)`
    :`z not computed by formula: ${notByFormula(areas)}`)
  +`; ${shuffledPWords(g.pShuffled,shuffles)}${shuffles>0&&Number.isFinite(g.pShuffled)?' (one-sided, as esda counts it)':''}`;

/** THE LOCAL LABELS, and what chance alone would give: unadjusted, about one area in twenty; adjusted, what the method
 *  holds, and where the shuffles' floor leaves no adjusted value below 0.05, that it does. */
function localWords(r:AutocorrelationResult,labelled:string[]):string{
  const o=r.options,m=r.areas;
  if(!adjusted(o))return labelled.length?`Locally, ${labelled.join(', ')} at p < ${SIGNIFICANCE}, of ${m} areas tested one by one; about ${Math.round(m*SIGNIFICANCE)} would be labelled by chance alone.`
    :`No area is labelled at p < ${SIGNIFICANCE}, of ${m} tested.`;
  const how=o.multiplicity==='holm'?`each area's p adjusted over the ${m} areas by Holm's method, so the chance that any area is labelled by chance alone is at most ${SIGNIFICANCE}`
    :`each area's p adjusted over the ${m} areas by Benjamini and Hochberg's method, so about one label in ${Math.round(1/SIGNIFICANCE)} is expected to be by chance`;
  const floor=1/(o.shuffles+1),least=o.multiplicity==='holm'?m*floor:floor;
  const blocked=!labelled.length&&least>=SIGNIFICANCE?` With ${o.shuffles} shuffles no p is below ${fixed(floor,3)}, so no adjusted value can fall below ${SIGNIFICANCE}; more shuffles would let one.`:'';
  return labelled.length?`Locally, ${labelled.join(', ')} at q < ${SIGNIFICANCE}, ${how}.`
    :`No area is labelled at q < ${SIGNIFICANCE}, ${how}.${blocked}`;
}

/** WHAT THE RUN FOUND, in one sentence the result section shows. */
export function autocorrelationSentence(r:AutocorrelationResult):string{
  const o=r.options,what=o.measure==='rate'?`${o.eventsField} per ${o.populationField}, standardised (Assunção and Reis)`:o.valueField;
  const labelled=Object.entries(r.counts).filter(([k])=>k!==NOT_DISTINGUISHABLE).map(([k,v])=>`${v} ${k.toLowerCase()}`);
  return `Moran's I of ${what} over ${r.areas} areas is ${fixed(r.global.i)} (${fixed(r.global.expected)} expected with no pattern), `
    +`${layerPWords(r.global,o.shuffles,r.areas)}. `
    +localWords(r,labelled)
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
    +`fw:neighbourRule ${quote(`queen contiguity, ${ISLAND_RULES[o.islands??'nearest']}`)}; fw:weightsStandardisation "row"; `
    +`fw:replications "${o.shuffles}"^^xsd:integer; fw:randomSeed "${o.seed}"^^xsd:integer; `
    +`fw:multipleComparisonAdjustment ${quote(adjusted(o)?MULTIPLICITY_NAMES[o.multiplicity!]:'none')}.\n`
    +`${entity} a fw:AutocorrelationResult, prov:Entity; prov:wasGeneratedBy ${activity}; `
    +`fw:testedAreaCount "${r.areas}"^^xsd:integer; fw:neighbourLinkCount "${r.links}"^^xsd:integer; fw:islandCount "${r.islands.length}"^^xsd:integer; `
    +`fw:excludedAreaCount "${r.excluded.length}"^^xsd:integer; fw:moranI ${num(r.global.i)}; fw:moranExpected ${num(r.global.expected)}; `
    +`fw:moranVariance ${num(r.global.variance)}; fw:moranZ ${num(r.global.z)}; fw:normalP ${num(r.global.p)}; fw:permutationP ${num(r.global.pShuffled)}.\n`;
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:`Moran's I and Anselin's local Moran${o.measure==='rate'?' on rates standardised by Assunção and Reis’s empirical Bayes variance':''}, `
      +`neighbours by queen contiguity with rows standardised, ${o.islands==='leave-out'?'an area with none left out':'an area with none given its nearest by centroid'}; `
      +`the layer's z and two-tailed p by formula, V[I] under randomization, as ArcGIS states them; `
      +(o.shuffles?`p-values from ${o.shuffles} shuffles (seed ${o.seed}), the layer's by shuffling every value, each area's by drawing its neighbours from the others, the nearer tail counted, as PySAL's esda does.`
        :'no shuffles, so no area has a p-value.')
      +(adjusted(o)?` Each area's p adjusted over the ${r.areas} areas by ${o.multiplicity==='holm'?"Holm's step-down method":"Benjamini and Hochberg's false discovery rate"}, as statsmodels' multipletests computes it, and labelled from the adjusted value.`:'')} as Receipt;
}
