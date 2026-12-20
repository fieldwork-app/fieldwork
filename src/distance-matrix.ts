import type {CandidateCondition,DistanceUnit,PointCollection,PointFeature} from './types.js';
import type {DataTable} from './data-table.js';
import {geodesicMetres} from './earth.js';
import {satisfies} from './nearest-neighbour.js';
import {MAX_TABLE_ROWS} from './data-table.js';

/** EVERY POINT TO EVERY CANDIDATE (TODO item 21's plan (a), 2026-12-20; the practitioner: "Can a donut geomask of a data
 *  set be presented visually as a displacement matrix?"): one row a pair, in the order the layers list them, points
 *  first, so a table of originals against the points a donut moved is a displacement matrix Chart draws as a heat map,
 *  each moved point's own original on its diagonal. In a straight line: the geodesic on the WGS84 ellipsoid.
 *
 *  It grows as points times candidates, and Configure says how many rows before it runs. It is a table, so it holds at
 *  most MAX_TABLE_ROWS, as every other way a table is made does (the practitioner, 2026-12-20: "If 250k is tested we can
 *  use it"; measured again on 0.235, experiment 175), refused before anything is measured. A point or candidate with no
 *  coordinates has no distance in its rows. */
const nameOf=(f:PointFeature)=>{const n=(f.properties as {name?:unknown}|undefined)?.name;
  return typeof n==='string'&&n.trim()?n.trim():String(f.id??'');};

export function everyPair(points:PointCollection,candidates:PointCollection,unit:DistanceUnit,filter?:CandidateCondition[]):
  {table:DataTable;candidateCount:number;eligibleCount:number}{
  const eligible=candidates.features.filter(f=>satisfies(f.properties,filter));
  const over=pairsOverLimit(points.features.length,eligible.length);
  if(over)throw new Error(over);
  const valueField=unit;
  const scale=unit==='kilometres'?1/1000:1;
  const rows:DataTable['rows']=[];
  for(const p of points.features)for(const c of eligible){
    const a=p.geometry?.coordinates,b=c.geometry?.coordinates;
    rows.push({key:{point:nameOf(p),candidate:nameOf(c)},value:a&&b?geodesicMetres(a,b)*scale:null});
  }
  const table:DataTable={kind:'data-table',keys:['point','candidate'],valueField,unit:unit==='kilometres'?'km':'m',rows,rowCount:rows.length,
    missingValueCount:rows.filter(r=>r.value===null).length,primaryKey:['point','candidate'],
    columns:{[valueField]:{label:valueField==='kilometres'?'Kilometres':'Metres',description:`The straight-line distance from the point to the candidate, along the geodesic on the WGS84 ellipsoid, in ${unit}`,origin:'file',confirmed:true}}};
  return {table,candidateCount:candidates.features.length,eligibleCount:eligible.length};
}

/** How many rows every point to every candidate makes, said before it runs. */
export const pairCount=(points:number,candidates:number)=>points*candidates;
/** What is said where the pairs are more than a table holds, in Configure and when the run refuses; undefined within it. */
export const pairsOverLimit=(points:number,candidates:number)=>pairCount(points,candidates)>MAX_TABLE_ROWS
  ?`${points.toLocaleString('en')} point${points===1?'':'s'} by ${candidates.toLocaleString('en')} candidate${candidates===1?'':'s'} is ${pairCount(points,candidates).toLocaleString('en')} pairs; a table holds at most ${MAX_TABLE_ROWS.toLocaleString('en')} rows. Select fewer points or candidates first.`
  :undefined;
