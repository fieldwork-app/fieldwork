/** THE WATER HELD INSIDE A BOUNDARY (TODO item 42; the practitioner, 2026-12-20: *"We can also probably keep a curated list
 *  of boundaries that have water polygons inside?"*, then *"Yes"* to the plan, which said Move points in a donut uses a
 *  curated unit's water without being asked and the receipt names the source). The boundaries repository holds, beside
 *  each level, which units hold lakes and which lakes are in each (`lakes.csv`), and the lakes themselves, per country,
 *  as HydroLAKES published them, in parts. Everything is read at the commit this version pins, each file checked against
 *  its digest and kept on this device. */
import {HELD} from './boundaries-held.js';
import {fetchOrDeviceCopy} from './remote-table.js';
import {parseCSV} from './input-data.js';
import type {Boundary} from './types.js';

interface PinnedFile {path:string;bytes:number;sha256:string}
interface LevelWater {source:string;provenance:PinnedFile;units:PinnedFile;lakes:PinnedFile}
interface LevelRivers {source:string;provenance:PinnedFile;units:PinnedFile;rivers:PinnedFile}
interface CountryWater {iso:string;source:string;provenance:PinnedFile;parts:PinnedFile[]}
type Level=import('./boundaries-held.js').HeldLevel&{water?:LevelWater[];rivers?:LevelRivers[]};
const catalogue=HELD as unknown as {raw:string;commit:string;levels:Level[];water?:CountryWater[]};

export interface HeldWater {
  shapes:Boundary[];
  /** Where the water came from, as the receipt and the Inspector name it. */
  source:{name:string;version:string;licence:string;minimum:string;level:string;lakes:number;commit:string;url:string};
}

/** WHETHER A BOUNDARY HAS WATER HELD, without reading any of it: the level's boundaryID, as a study area records it. */
export const heldWaterLevel=(boundaryID:string|undefined)=>
  boundaryID?catalogue.levels.find(l=>l.boundaryID===boundaryID&&l.water?.length):undefined;

async function pinned(file:PinnedFile):Promise<string>{
  const got=await fetchOrDeviceCopy(catalogue.raw+file.path,{fresh:false});
  if(got.digest!==file.sha256)throw new Error(`${file.path} is not the file Fieldwork pinned: its digest differs.`);
  return new TextDecoder().decode(got.bytes);
}

/** READ ONCE PER BOUNDARY AND UNITS, so the preview after a run draws with the water the run used. */
const read=new Map<string,HeldWater|null>();
const keyOf=(boundaryID:string,units:readonly string[])=>`${boundaryID}|${[...units].sort().join(' ')}`;
/** The water already read for these units, or undefined where it has not been read on this page. */
export const heldWaterRead=(boundaryID:string,units:readonly string[])=>read.get(keyOf(boundaryID,units));

/** THE LAKES IN THESE UNITS of the level, or every lake of the level where no unit is named. Null where the level holds
 *  none of them. */
export async function heldWater(boundaryID:string,units:readonly string[]):Promise<HeldWater|null>{
  const key=keyOf(boundaryID,units);
  if(read.has(key))return read.get(key)!;
  const level=heldWaterLevel(boundaryID);
  if(!level)return null;
  const water=level.water![0]!;
  const country=catalogue.water?.find(w=>w.iso===level.iso&&w.source===water.source);
  if(!country)throw new Error(`The lakes of ${level.iso} are listed for its ${level.adm} units but not held: this version of Fieldwork pins no parts for them.`);
  const table=parseCSV(await pinned(water.lakes),Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER);
  const col=(name:string)=>{const i=table.headers.indexOf(name);if(i<0)throw new Error(`${water.lakes.path} has no ${name} column.`);return i;};
  const [id,part,inUnits]=[col('Hylak_id'),col('part'),col('units')];
  const wanted=new Set(units);
  const lakes=new Map<string,string>();
  for(const row of table.rows){
    const holders=(row[inUnits]??'').split(';').map(x=>x.split(':')[0]!).filter(Boolean);
    if(!wanted.size||holders.some(u=>wanted.has(u)))lakes.set(String(row[id]).trim(),String(row[part]).trim());
  }
  const provenance=JSON.parse(await pinned(water.provenance)) as {source?:{name?:string;version?:string;url?:string};licence?:{stated?:string};minimum?:string};
  const source={name:provenance.source?.name??water.source,version:provenance.source?.version??'',licence:provenance.licence?.stated??'',
    minimum:provenance.minimum??'',level:`${level.iso} ${level.adm}`,lakes:lakes.size,commit:catalogue.commit,url:provenance.source?.url??''};
  if(!lakes.size){const none={shapes:[],source};read.set(key,none);return none;}
  // ONLY THE PARTS THAT HOLD THEM, in the order the catalogue pins them.
  const parts=new Set(lakes.values());
  const shapes:Boundary[]=[];
  for(const file of country.parts){
    if(!parts.has(file.path.split('/').at(-1)!))continue;
    const collection=JSON.parse(await pinned(file)) as {features?:{properties?:{Hylak_id?:unknown};geometry?:Boundary|null}[]};
    for(const f of collection.features??[])
      if(lakes.has(String(f.properties?.Hylak_id))&&(f.geometry?.type==='Polygon'||f.geometry?.type==='MultiPolygon'))shapes.push(f.geometry);
  }
  const made={shapes,source};
  read.set(key,made);
  return made;
}

/** The source in a sentence, for the receipt and the Inspector. */
export const heldWaterWords=(w:HeldWater)=>
  `${w.source.lakes.toLocaleString('en')} ${w.source.lakes===1?'lake':'lakes'} from ${w.source.name}${w.source.version?` ${w.source.version}`:''}`
  +`${w.source.licence?` (${w.source.licence})`:''}, held for ${w.source.level} in the boundaries repository at ${w.source.commit.slice(0,7)}.`
  +(w.source.minimum?` ${w.source.minimum}`:'');

/** EACH UNIT'S AREA AND THE LAKES' SHARE OF IT, as the level's `units.csv` publishes them (TODO item 42: *"the same list
 *  gives land area for rates per km²"*; the practitioner, 2026-12-26, chose them per unit, for Rate with a denominator).
 *  Both areas were measured on the WGS84 ellipsoid when the list was built; land is the unit less the lakes in it, and less
 *  its river areas not already lake where the level is held with OpenStreetMap's river areas too. */
export interface UnitArea {lakes:number;lake_km2:number;unit_km2:number;lake_share:number}
export interface UnitRiver {rivers:number;river_km2:number;river_km2_not_lake:number}
export const UNIT_AREA_COLUMNS=['lakes','lake_km2','unit_km2','lake_share','rivers','river_km2','river_km2_not_lake','land_km2'] as const;

function numbers<K extends string>(csv:string,path:string,names:readonly K[]):Map<string,Record<K,number>>{
  const table=parseCSV(csv,Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER);
  const col=(name:string)=>{const i=table.headers.indexOf(name);if(i<0)throw new Error(`${path} has no ${name} column.`);return i;};
  const id=col('shapeID'),cols=names.map(col);
  const made=new Map<string,Record<K,number>>();
  for(const row of table.rows){
    const n=(i:number)=>{const v=Number(String(row[i]??'').trim());if(!Number.isFinite(v)||String(row[i]??'').trim()==='')throw new Error(`${path}: ${table.headers[i]} of ${row[id]} is not a number.`);return v;};
    made.set(String(row[id]).trim(),Object.fromEntries(names.map((name,j)=>[name,n(cols[j]!)])) as Record<K,number>);
  }
  return made;
}
export const unitAreasFrom=(csv:string,path='units.csv'):Map<string,UnitArea>=>numbers(csv,path,['lakes','lake_km2','unit_km2','lake_share']);
export const unitRiversFrom=(csv:string,path='units.csv'):Map<string,UnitRiver>=>numbers(csv,path,['rivers','river_km2','river_km2_not_lake']);

/** THE COLUMNS FOR ONE FEATURE of a layer made of a held level's units: the files' rows as they are, and land_km2, the unit
 *  less its lakes and, where a river list is given, less its river areas not already lake. A feature merged from several
 *  units adds their areas, which do not overlap; its lake and river counts are left empty, because one across two of them
 *  is counted in each, and its share is the lakes' km² over the units'. A unit a list does not hold gets empty columns,
 *  and no land: never land with its rivers left in. Areas rounded to the lists' own three decimals. */
export function unitAreaColumns(units:readonly string[],areas:ReadonlyMap<string,UnitArea>,rivers?:ReadonlyMap<string,UnitRiver>):Record<typeof UNIT_AREA_COLUMNS[number],number|null>{
  const round=(x:number)=>Math.round(x*1000)/1000;
  // LAND IS NEVER NEGATIVE (PR #69's review). Below the lists' rounding it is 0; past it the lakes and rivers measure
  // more than the unit, which is a finding about the lists, so the unit has no land figure rather than a made-up 0.
  const land=(x:number)=>{const r=round(x);return r<0?null:r===0?0:r;};
  const empty={rivers:null,river_km2:null,river_km2_not_lake:null};
  const rows=units.map(u=>areas.get(u));
  if(!rows.length||rows.some(r=>!r))return {lakes:null,lake_km2:null,unit_km2:null,lake_share:null,...empty,land_km2:null};
  const held=rows as UnitArea[];
  const lake=held.reduce((s,r)=>s+r.lake_km2,0),unit=held.reduce((s,r)=>s+r.unit_km2,0);
  const lakes=held.length===1?{...held[0]!}
    :{lakes:null,lake_km2:round(lake),unit_km2:round(unit),lake_share:unit>0?Math.round(lake/unit*1e5)/1e5:null};
  if(!rivers)return {...lakes,...empty,land_km2:land(unit-lake)};
  const flowing=units.map(u=>rivers.get(u));
  if(flowing.some(r=>!r))return {...lakes,...empty,land_km2:null};
  const r=flowing as UnitRiver[],river=r.reduce((s,x)=>s+x.river_km2,0),notLake=r.reduce((s,x)=>s+x.river_km2_not_lake,0);
  return {...lakes,rivers:r.length===1?r[0]!.rivers:null,river_km2:round(river),river_km2_not_lake:round(notLake),land_km2:land(unit-lake-notLake)};
}

const unitAreasRead=new Map<string,Map<string,UnitArea>>(),unitRiversRead=new Map<string,Map<string,UnitRiver>>();
/** THE LEVEL'S UNIT AREAS, and its river areas where they are held, read once and checked against the pin; undefined where
 *  the level holds no water list. */
export async function heldUnitAreas(boundaryID:string):Promise<{areas:Map<string,UnitArea>;rivers?:Map<string,UnitRiver>;words:string;url:string;riverUrl?:string;commit:string}|undefined>{
  const level=heldWaterLevel(boundaryID);
  if(!level)return undefined;
  const water=level.water![0]!;
  let areas=unitAreasRead.get(boundaryID);
  if(!areas){areas=unitAreasFrom(await pinned(water.units),water.units.path);unitAreasRead.set(boundaryID,areas);}
  const provenance=JSON.parse(await pinned(water.provenance)) as {source?:{name?:string;version?:string};minimum?:string};
  const name=`${provenance.source?.name??water.source}${provenance.source?.version?` ${provenance.source.version}`:''}`;
  const lakeWords=`Unit and lake areas from ${water.units.path}, held for ${level.iso} ${level.adm} in the boundaries repository at `
    +`${catalogue.commit.slice(0,7)}; the lakes are ${name}'s.${provenance.minimum?` ${provenance.minimum}`:''}`;
  const flowing=level.rivers?.[0];
  if(!flowing)return {areas,url:catalogue.raw+water.units.path,commit:catalogue.commit,words:`${lakeWords} Rivers are not left out of land_km2.`};
  let rivers=unitRiversRead.get(boundaryID);
  if(!rivers){rivers=unitRiversFrom(await pinned(flowing.units),flowing.units.path);unitRiversRead.set(boundaryID,rivers);}
  const p=JSON.parse(await pinned(flowing.provenance)) as RiverProvenance;
  return {areas,rivers,url:catalogue.raw+water.units.path,riverUrl:catalogue.raw+flowing.units.path,commit:catalogue.commit,
    words:`${lakeWords} ${riverAreaWords(flowing.units.path,flowing.source,p)}`};
}
interface RiverProvenance {source?:{name?:string;extract?:string};licence?:{stated?:string;attribution?:string};covers?:string}
/** WHERE THE RIVER AREAS CAME FROM, for the receipt. A list of part of a country (Brazil's is Geofabrik's Sudeste) says
 *  what it covers, as its provenance states it, so a unit left with no land figure is explained where it is read. */
export function riverAreaWords(path:string,source:string,p:RiverProvenance):string{
  return `River areas from ${path}: ${p.source?.name??source}${p.source?.extract?`, extract of ${p.source.extract}`:''}`
    +`${p.licence?.stated?`, ${p.licence.stated}`:''}${p.licence?.attribution?`, ${p.licence.attribution}`:''}. land_km2 leaves out the lakes and the river areas `
    +'not already lake; a river mapped only as a line has no area and is not left out.'
    +(p.covers?` ${p.covers} A unit the list does not hold has no land_km2.`:'');
}
