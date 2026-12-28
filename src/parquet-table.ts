/** A PARQUET FILE READ AS A TABLE (ds-3, 0.237: the reader already shipped for Overture's GeoParquet, wired to Tabular
 *  data rather than a new one adopted). Each cell as the file holds it, written as text the way a CSV of the same table
 *  would say it, so the dialog, Describe columns… and every step after meet it as they meet a CSV:
 *  - a DATE is year-month-day; a timestamp is year-month-day and its time, to the second or millisecond where it has
 *    one, with `Z` where the file says it is UTC and no zone where it says it is a local clock;
 *  - a DECIMAL is written at the scale the file declares (0.10 stays 0.10);
 *  - a 64-bit integer is written exactly, even past what a JavaScript number holds;
 *  - a list, a map or a struct is written as JSON, and a geometry (GeoParquet) as GeoJSON;
 *  - a missing value is empty.
 *  What was written differently from the file is said, by column. A file with more rows than a table holds is refused
 *  by its count before any row is read. */
import {parquetMetadata,parquetReadObjects,parquetSchema} from 'hyparquet';
import {compressors} from 'hyparquet-compressors';

export interface ParquetTable {headers:string[]; rows:string[][]; notes:string[]; rowGroups:number}

interface Element {name:string; type?:string; converted_type?:string; scale?:number;
  logical_type?:{type:string; isAdjustedToUTC?:boolean}}

const pad=(n:number,w=2)=>String(n).padStart(w,'0');
// FOUR DIGITS OF YEAR (PR #69's review): the year 812 was written 812-01-05, which no ISO reader takes.
export const parquetDay=(d:Date)=>`${pad(d.getUTCFullYear(),4)}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`;
const day=parquetDay;
function clock(d:Date,utc:boolean){
  const s=d.getUTCSeconds(),ms=d.getUTCMilliseconds();
  return `${day(d)}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}${s||ms?`:${pad(s)}`:''}${ms?`.${pad(ms,3)}`:''}${utc?'Z':''}`;
}
const json=(v:unknown)=>JSON.stringify(v,(_k,x)=>typeof x==='bigint'?(Number.isSafeInteger(Number(x))?Number(x):String(x)):x instanceof Date?x.toISOString():x);

export async function readParquet(bytes:Uint8Array,maxRows:number):Promise<ParquetTable>{
  const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer;
  let metadata;
  try{metadata=parquetMetadata(buffer);}catch(e){throw new Error(`This is not a Parquet file Fieldwork can read: ${(e as Error).message}`);}
  const count=Number(metadata.num_rows);
  if(count>maxRows)throw new Error(`${count.toLocaleString('en')} rows; at most ${maxRows.toLocaleString('en')} can be imported.`);
  const columns=parquetSchema(metadata).children.map(c=>({element:c.element as Element,nested:c.children.length>0}));
  const headers=columns.map(c=>c.element.name);
  const kind=columns.map(({element:e,nested})=>{
    const lt=e.logical_type?.type,ct=e.converted_type;
    if(nested)return 'json' as const;
    if(lt==='GEOMETRY'||lt==='GEOGRAPHY')return 'geometry' as const;
    if(ct==='DATE'||lt==='DATE')return 'date' as const;
    if(lt==='TIMESTAMP')return e.logical_type?.isAdjustedToUTC===false?'local' as const:'utc' as const;
    if(ct==='TIMESTAMP_MILLIS'||ct==='TIMESTAMP_MICROS'||(!ct&&e.type==='INT96'))return 'utc' as const;
    if(ct==='DECIMAL'||lt==='DECIMAL')return 'decimal' as const;
    return 'plain' as const;
  });
  const objects=await parquetReadObjects({file:buffer,metadata,compressors}) as Record<string,unknown>[];
  const rows=objects.map(o=>headers.map((h,i)=>{
    const v=o[h],k=kind[i]!;
    if(v===null||v===undefined)return '';
    if(v instanceof Date)return k==='date'?day(v):clock(v,k!=='local');
    if(k==='decimal'&&typeof v==='number')return v.toFixed(columns[i]!.element.scale??0);
    if(typeof v==='bigint'||typeof v==='number'||typeof v==='boolean')return String(v);
    if(typeof v==='string')return v;
    return json(v);
  }));
  const named=(k:string)=>headers.filter((_h,i)=>kind[i]===k);
  const say=(k:string,words:string)=>{const c=named(k);return c.length?[`${c.join(', ')} ${words}`]:[];};
  const notes=[...say('json','holds lists or groups of values, written as JSON.'),
    ...say('geometry','holds geometry, written as GeoJSON.'),
    ...say('utc','holds times the file says are UTC, written with Z.'),
    ...say('local','holds times the file says are a local clock, written with no zone.'),
    ...say('decimal','holds decimals, written at the scale the file declares.')];
  return {headers,rows,notes,rowGroups:metadata.row_groups.length};
}
