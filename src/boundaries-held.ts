/** BOUNDARIES HELD IN digital-twin-ph/boundaries, READ BEFORE geoBoundaries IS ASKED (2026-11-20). The practitioner: *"Should
 *  we offer to save geoboundaries based study areas to be kind to the API?"*, then *"We may have to precalculate or precache
 *  country boundaries the way we do census tables"*. A level held there is geoBoundaries' own description and features,
 *  unchanged, cut into parts of at most 1 MB; the picker reads it at the commit this version pins, each file checked
 *  against its digest and kept on this device, so a second choice of it needs no network. A level not held is asked of
 *  geoBoundaries as before. */
import catalogue from '../examples/boundaries/catalogue.json';
import {fetchOrDeviceCopy} from './remote-table.js';

interface PinnedFile {path:string;bytes:number;sha256:string}
export interface HeldLevel {iso:string;adm:string;boundaryID:string;level:PinnedFile;parts:PinnedFile[]}
export const HELD=catalogue as {repository:string;commit:string;raw:string;levels:HeldLevel[]};

export const heldLevel=(iso:string,adm:string):HeldLevel|undefined=>HELD.levels.find(l=>l.iso===iso&&l.adm===adm);
/** Where the held level's parts are, for the study area's record of where its shapes came from. */
export const heldPartsUrl=(held:HeldLevel)=>`${HELD.raw}${held.iso}/${held.adm}/parts/`;

async function pinned(file:PinnedFile):Promise<string>{
  const got=await fetchOrDeviceCopy(HELD.raw+file.path,{fresh:false});
  if(got.digest!==file.sha256)throw new Error(`${file.path} is not the file Fieldwork pinned: its digest differs.`);
  return new TextDecoder().decode(got.bytes);
}
/** The level's description, as geoBoundaries' API gave it. */
export const heldDescription=async(held:HeldLevel):Promise<unknown>=>JSON.parse(await pinned(held.level));
/** Every part's features in one collection, the parts read in order; `progress` is told the bytes read so far. */
export async function heldShapes(held:HeldLevel,progress:(read:number,total:number)=>void):Promise<string>{
  const total=held.parts.reduce((n,p)=>n+p.bytes,0);let read=0;
  const features:unknown[]=[];
  for(const part of held.parts){
    const collection=JSON.parse(await pinned(part)) as {features?:unknown[]};
    features.push(...(collection.features??[]));
    read+=part.bytes;progress(read,total);
  }
  return JSON.stringify({type:'FeatureCollection',features});
}

/** THE WORLD'S COUNTRIES (0.210; the practitioner chose geoBoundaries' simplified ADM0 files, 2026-11-30). geoBoundaries
 *  has no world file under one licence, so the boundaries repository holds the 233 countries as two levels, the
 *  share-alike ones apart; the picker offers them as one choice and reads both. */
export const WORLD='ALL';
export const WORLD_LEVELS=['ADM0','ADM0-share-alike'] as const;
export async function heldWorld(progress:(read:number,total:number)=>void):Promise<{level:import('./boundary-source.js').BoundaryLevel;shapes:string}>{
  const levels=WORLD_LEVELS.map(adm=>heldLevel(WORLD,adm));
  if(levels.some(l=>!l))throw new Error('This version of Fieldwork does not hold the world\'s countries.');
  const held=levels as HeldLevel[];
  const described=(await Promise.all(held.map(heldDescription))).flat() as Record<string,unknown>[];
  const total=held.reduce((n,l)=>n+l.parts.reduce((m,p)=>m+p.bytes,0),0);
  let before=0;const features:unknown[]=[];
  for(const l of held){
    const shapes=JSON.parse(await heldShapes(l,read=>progress(before+read,total))) as {features:unknown[]};
    features.push(...shapes.features);before+=l.parts.reduce((m,p)=>m+p.bytes,0);
  }
  // EACH COUNTRY'S CODE FROM ITS FILE: a shapeID begins with its file's boundaryID number (84047592B… is IND-ADM0-84047592).
  const byNumber=new Map(described.map(d=>[String(d.boundaryID).split('-').at(-1)!,String(d.boundaryISO)]));
  const codes:Record<string,string>={};
  for(const f of features as {properties?:{shapeID?:string}}[]){const id=f.properties?.shapeID??'';
    const iso=byNumber.get(id.split('B')[0]!);if(iso)codes[id]=iso;}
  const shareAlike=held[1]!.parts.length?(described.filter(d=>/open database|sharealike|share-alike|share alike|by-sa/i.test(String(d.boundaryLicense)))).length:0;
  const licences=new Set(described.map(d=>String(d.boundaryLicense)));
  const years=described.map(d=>String(d.boundaryYearRepresented??'').replace(/\.0+$/,'')).filter(Boolean).sort();
  const level={iso:WORLD,level:'ADM0',boundaryID:held.map(l=>`${WORLD}/${l.adm}@${HELD.commit.slice(0,7)}`).join(' + '),
    name:"The world's countries",units:described.length,
    meanVertices:Math.round(described.reduce((n,d)=>n+Number(d.meanVertices||0),0)/(described.length||1)),
    maxVertices:Math.max(...described.map(d=>Number(d.maxVertices||0))),
    yearRepresented:years.length?`${years[0]} to ${years.at(-1)}`:'',
    licence:`each country its own, ${licences.size} licences; ${shareAlike} share-alike (ODbL or CC BY-SA), held apart`,
    licenceSource:`${HELD.repository}/blob/${HELD.commit}/ALL/ADM0/sources.csv`,
    source:'geoBoundaries (simplified), each country drawn by its own source: see sources.csv',
    canonical:'Country',geoJsonUrl:`${HELD.raw}${WORLD}/`,codes};
  return {level,shapes:JSON.stringify({type:'FeatureCollection',features})};
}

/** THE WORLD'S COUNTRIES FOR A WORLD MAP (the practitioner, 2026-12-04, after the geoBoundaries world hung Edge: "For the
 *  whole world boundaries, can we just use natural earth?"). Natural Earth's 1:50m countries, 5.1.2, held as one level:
 *  242 countries in 99,613 vertices, against 1.75 million. For drawing and joining by code on a world map, never for
 *  measuring: the level says so, and a study area made from it carries it (experiment 52, narrowed that day). */
export const WORLD_MAP_LEVEL='ADM0-natural-earth-50m';
export async function heldWorldMap(progress:(read:number,total:number)=>void):Promise<{level:import('./boundary-source.js').BoundaryLevel;shapes:string}>{
  const held=heldLevel(WORLD,WORLD_MAP_LEVEL);
  if(!held)throw new Error('This version of Fieldwork does not hold Natural Earth\'s countries.');
  const d=await heldDescription(held) as {name:string;scale:string;version:string;url:string;units:number;licence:string;
    fields:{id:string;name:string;code:string;noCode?:string};codes?:Record<string,string>};
  const shapes=await heldShapes(held,progress);
  const features=(JSON.parse(shapes) as {features:{geometry:{type:string;coordinates:unknown}}[]}).features;
  const count=(c:unknown,depth:number):number=>depth===0?1:(c as unknown[]).reduce((n:number,x)=>n+count(x,depth-1),0);
  const each=features.map(f=>count(f.geometry.coordinates,f.geometry.type==='Polygon'?2:3));
  const level={iso:WORLD,level:'ADM0',boundaryID:`${WORLD}/${WORLD_MAP_LEVEL}@${HELD.commit.slice(0,7)}`,
    name:d.name,units:d.units,meanVertices:Math.round(each.reduce((a,b)=>a+b,0)/(each.length||1)),maxVertices:Math.max(0,...each),
    yearRepresented:`Natural Earth ${d.version}`,licence:d.licence,licenceSource:`${HELD.repository}/blob/${HELD.commit}/ALL/${WORLD_MAP_LEVEL}/provenance.json`,
    source:`Natural Earth, countries at ${d.scale}, ${d.version} (${d.url}): drawn for a map of the world, never for measuring`,
    canonical:'Country',geoJsonUrl:heldPartsUrl(held),fields:d.fields,...(d.codes?{codes:d.codes}:{}),cartographic:{scale:d.scale}};
  return {level,shapes};
}
