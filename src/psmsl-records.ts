/** A TIDE GAUGE'S RECORD, READ FROM PSMSL'S FILES (2026-12-10, the practitioner: "let's build the tide gauge data reader
 *  so we can download them as tables"). Neither PSMSL nor UHSLC lets a web page read its files, and neither states a
 *  licence that lets coastal-sea-level hold copies (decided 2026-11-19), so the practitioner downloads them and this reads
 *  what was downloaded: one station's annual or monthly `.rlrdata`, or PSMSL's bundle of every station.
 *
 *  THE FORMAT, as PSMSL's notes give it (psmsl.org/data/obtaining/notes.php, read 2026-12-10): semicolon-separated.
 *  Annual: year; mean sea level in mm; a missing-days flag, "Y" where one monthly value is missing from the average or
 *  the year misses at least 30 days; a three-digit flag for attention. Monthly: the year with the month as
 *  year + (month − 0.5)/12; mean sea level in mm; the days missing, 99 where the month was interpolated; the flag for
 *  attention. A year or month with no value is -99999: KEPT AS A ROW WITH AN EMPTY VALUE, so a gap is in the table and
 *  the data quality tab counts it (the practitioner: "No years in a tide gauge is itself a finding"). The flag for
 *  attention is kept as the file writes it; PSMSL's notes define 001 (treat with caution, read the station's
 *  documentation) and 010 (a mean tide level within a mean sea level series), combined as bits. */

export interface GaugeYear {psmsl_id:string; year:number; msl_mm:number|null; missing_days_flag:string; attention_flag:string}
export interface GaugeMonth {psmsl_id:string; year:number; month:number; msl_mm:number|null; missing_days:number|null; attention_flag:string}

const MISSING=-99999;
const fields=(line:string)=>line.split(';').map(s=>s.trim());

/** Which kind a file is, from its lines: annual years are whole numbers, monthly dates carry decimals. */
export function rlrKind(text:string):'annual'|'monthly'|null{
  const first=text.split(/\r?\n/).find(l=>l.trim());
  if(!first)return null;
  const f=fields(first);
  if(f.length<4)return null;
  return /^\d{4}$/.test(f[0]!)?'annual':/^\d{4}\.\d+$/.test(f[0]!)?'monthly':null;
}

export function readAnnual(text:string,id:string):GaugeYear[]{
  return text.split(/\r?\n/).filter(l=>l.trim()).map((line,i)=>{
    const f=fields(line);
    if(f.length<4||!/^\d{4}$/.test(f[0]!)||!/^-?\d+$/.test(f[1]!))throw new Error(`Line ${i+1} of PSMSL station ${id}'s annual file is not year; mean sea level; flag; flag: “${line.trim()}”.`);
    const v=Number(f[1]);
    return {psmsl_id:id,year:Number(f[0]),msl_mm:v===MISSING?null:v,missing_days_flag:f[2]!,attention_flag:f[3]!};
  });
}

export function readMonthly(text:string,id:string):GaugeMonth[]{
  return text.split(/\r?\n/).filter(l=>l.trim()).map((line,i)=>{
    const f=fields(line);
    if(f.length<4||!/^\d{4}\.\d+$/.test(f[0]!)||!/^-?\d+$/.test(f[1]!))throw new Error(`Line ${i+1} of PSMSL station ${id}'s monthly file is not date; mean sea level; days missing; flag: “${line.trim()}”.`);
    const t=Number(f[0]),year=Math.floor(t),month=Math.round((t-year)*12+0.5),v=Number(f[1]);
    // A BLANK FIELD IS NOT NONE MISSING: Number('') is 0 (PR #42 review).
    const days=f[2]!.trim()===''?NaN:Number(f[2]);
    return {psmsl_id:id,year,month,msl_mm:v===MISSING?null:v,missing_days:Number.isFinite(days)?days:null,attention_flag:f[3]!};
  });
}

/** filelist.txt of PSMSL's bundle: station ID; latitude; longitude; name; coastline code; station code; qcflag. */
export interface GaugeListed {psmsl_id:string; latitude:number; longitude:number; name:string; qcflag:string}
export function readFileList(text:string):GaugeListed[]{
  return text.split(/\r?\n/).filter(l=>l.trim()).map(line=>{const f=fields(line);
    return {psmsl_id:f[0]!,latitude:Number(f[1]),longitude:Number(f[2]),name:f[3]!,qcflag:f[6]??''};});
}

/** The station a file is, from its name: `145.rlrdata`, or `data/145.rlrdata` inside the bundle. */
export function stationOfName(name:string):string|null{
  const m=/(?:^|[\\/])(\d+)\.rlrdata$/i.exec(name);return m?m[1]!:null;
}

/** THE ROWS TABULAR DATA READS, as a CSV's would be: one row per station and year (or month), the file's columns named as
 *  PSMSL's notes name them, a year with no value an empty cell. Undefined where the file is not PSMSL's. A bundle's
 *  stations carry the name its filelist.txt gives. */
export interface PsmslRead {rows:import('./data-table.js').TableRows; kind:'annual'|'monthly'; stations:number; periods:number; empty:number}
export function psmslTableRows(files:readonly {name:string;text:string}[]):PsmslRead|undefined{
  const list=files.find(f=>/(^|[\\/])filelist\.txt$/i.test(f.name));
  const names=new Map((list?readFileList(list.text):[]).map(s=>[s.psmsl_id,s.name]));
  const records=files.map(f=>({f,id:stationOfName(f.name)})).filter((x):x is {f:{name:string;text:string};id:string}=>x.id!==null);
  if(!records.length)return undefined;
  const kinds=new Set(records.map(r=>rlrKind(r.f.text)).filter(Boolean));
  if(kinds.size!==1)throw new Error(kinds.size?'These files mix annual and monthly means: read one kind at a time.':'These files are named as PSMSL’s, but their lines are not.');
  const kind=[...kinds][0] as 'annual'|'monthly';
  const named=names.size>0;
  let empty=0,stations=0;const rows:string[][]=[];
  for(const {f,id} of records.sort((a,b)=>Number(a.id)-Number(b.id))){
    const name=names.get(id)??'';
    // A station is counted where its file holds a line: an empty one is no station (Gemini's review of PR #43, 2026-12-11).
    const before=rows.length;
    if(kind==='annual')for(const y of readAnnual(f.text,id)){if(y.msl_mm===null)empty++;
      rows.push([id,...(named?[name]:[]),String(y.year),y.msl_mm===null?'':String(y.msl_mm),y.missing_days_flag,y.attention_flag]);}
    else for(const m of readMonthly(f.text,id)){if(m.msl_mm===null)empty++;
      rows.push([id,...(named?[name]:[]),String(m.year),String(m.month),m.msl_mm===null?'':String(m.msl_mm),m.missing_days===null?'':String(m.missing_days),m.attention_flag]);}
    if(rows.length>before)stations++;
  }
  const headers=kind==='annual'?['psmsl_id',...(named?['name']:[]),'year','msl_mm','missing_days_flag','attention_flag']
    :['psmsl_id',...(named?['name']:[]),'year','month','msl_mm','missing_days','attention_flag'];
  return {rows:{headers,rows},kind,stations,periods:rows.length,empty};
}

/** A CHOSEN FILE, READ AS PSMSL'S where it is: a `.rlrdata`, or a zip holding them (PSMSL's bundle, rlr_annual.zip or
 *  rlr_monthly.zip). Undefined for any other file, which the other readers take. A zip here is read only as PSMSL's. */
export async function readPsmslFile(file:Blob&{name:string}):Promise<PsmslRead|undefined>{
  if(/\.rlrdata$/i.test(file.name))return psmslTableRows([{name:file.name,text:await file.text()}]);
  if(!/\.zip$/i.test(file.name))return undefined;
  const {unzipSync,strFromU8}=await import('fflate');
  const held=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>/(^|\/)filelist\.txt$/i.test(f.name)||/\.rlrdata$/i.test(f.name)});
  const read=psmslTableRows(Object.entries(held).map(([name,bytes])=>({name,text:strFromU8(bytes)})));
  if(!read)throw new Error(`${file.name} holds no PSMSL records. A zip is read here only as PSMSL’s bundle of tide-gauge records, rlr_annual.zip or rlr_monthly.zip.`);
  return read;
}

/** What was read, in a sentence. */
export function psmslSays(r:PsmslRead):string{
  const n=(v:number,one:string,many:string)=>`${v.toLocaleString('en')} ${v===1?one:many}`;
  return `PSMSL ${r.kind} means: ${n(r.stations,'station','stations')}, ${n(r.periods,r.kind==='annual'?'year':'month',r.kind==='annual'?'years':'months')}, `
    +`${n(r.empty,r.kind==='annual'?'year':'month',r.kind==='annual'?'years':'months')} with no value, kept as empty cells.`;
}

/** SEVERAL STATIONS' FILES, CHOSEN TOGETHER (2026-12-10), zipped here as one file, so they are read, kept and read again as
 *  the bundle is. Only PSMSL's .rlrdata files are taken several at a time. */
export async function bundleRecords(files:readonly File[]):Promise<File>{
  const other=files.filter(f=>!/\.rlrdata$/i.test(f.name));
  if(other.length)throw new Error(`Choose one file, or several of PSMSL’s .rlrdata files. Not PSMSL’s: ${other.map(f=>f.name).join(', ')}.`);
  // A NAME THAT IS NOT THE STATION'S NUMBER would be taken and then skipped, unsaid (PR #42 review).
  const unnamed=files.filter(f=>stationOfName(f.name)===null);
  if(unnamed.length)throw new Error(`PSMSL names each station’s file by its number, such as 145.rlrdata, and the station is read from that name. `
    +`Rename ${unnamed.map(f=>f.name).join(', ')} to its station’s number.`);
  const {zipSync}=await import('fflate');
  const entries=Object.fromEntries(await Promise.all(files.map(async f=>[`data/${f.name}`,new Uint8Array(await f.arrayBuffer())] as const)));
  const ids=files.map(f=>stationOfName(f.name)).sort((a,b)=>Number(a)-Number(b));
  return new File([zipSync(entries)],`psmsl-${ids.join('-')}.zip`,{type:'application/zip'});
}
