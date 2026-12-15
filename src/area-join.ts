import {normaliseName} from './deduplicate-points.js';
import type {DataTable} from './data-table.js';
import type {Boundary,Scalar} from './types.js';
import type {WorkflowNode} from './types.js';
import type {Receipt} from './results.js';
import type {Polygons} from './catchments.js';
import countryNames from '../ontology/country-names.json';

/** A COUNTRY'S TWO CODES (0.210): geoBoundaries names a country by ISO 3166-1 alpha-3 in shapeISO, OpenAlex by alpha-2.
 *  The ontology's country table holds both, so a column of either is matched to the country. */
const ALPHA2=new Map((countryNames.countries as {iso3:string;iso2?:string}[]).filter(c=>c.iso2).map(c=>[c.iso3,c.iso2!]));
const codes=(u:{code?:string})=>u.code?[u.code,...(ALPHA2.has(u.code)?[ALPHA2.get(u.code)!]:[])]:[];

/** Joining a table to the parts of a study area, on a key that is a name.
 *
 *  The gap this closes, recorded in the catalog entry for Snow's South London since it was
 *  published: *"Nothing joins a table to the parts of a study area, so the 32 mortality rates and
 *  the 32 named boundaries cannot colour one another."* That join is the choropleth, and the
 *  dot-density map and any chart of a measure wait behind it too.
 *
 *  **Not a new matching algorithm.** `normaliseName` already exists, for deciding that two
 *  facility records are one place, and the question here is the same question: are these two
 *  names the same subject? Measured on South London, 2026-10-25: **23 of 32** sub-districts match
 *  on the raw strings, and **32 of 32** after normalisation, because the table writes
 *  `St. George, Camberwell` where the boundaries write `St. George  Camberwell`. A join on raw
 *  keys would silently mishandle 28% of the rows.
 *
 *  **The normalisation is declared, not hidden.** `fuzzy` folds every run of non-alphanumerics to
 *  one space; `exact` only trims and lowercases. A reader of the receipt can see which was used
 *  and disagree with it.
 *
 *  **It is a keyed join and not a linkage.** Every comparison here is equality after
 *  normalisation. There is no similarity, no threshold and no review band — if two names differ
 *  by more than punctuation this says so rather than guessing, and the practitioner fixes the
 *  data or declares a synonym. The graded machinery exists next door in `deduplicate_records` and
 *  is not reached for until an example needs it. */

/** The ways a keyed join fails, as a closed set. Borrowed in shape from the record-linkage
 *  contracts this project already took `deduplicate_records`'s blocking and banding from: a join
 *  that reports only "matched N of M" tells a practitioner nothing they can act on, and each of
 *  these names a different thing to go and fix. */
export type AreaJoinCode=
  |'missing-data-key'       // a row whose key column is empty
  |'unmatched-data-key'     // a row naming a part the boundary does not have
  |'unmatched-boundary'     // a part no row names
  |'duplicate-boundary-key' // two parts of the boundary share one name
  |'ambiguous-data-key'     // two different raw keys normalise to the same key
  |'multiple-data-rows';    // the same key appears in more than one row

export interface AreaJoinDiagnostic {code:AreaJoinCode; subject:string; says:string}

/** One part of the study area, and the value the join put on it. `value` is null where nothing
 *  matched: a part is still drawn, because a boundary with no data is a fact about the data and
 *  not a reason to leave a hole in the map. */
export interface JoinedPart {
  index:number; id:string; name:string; key:string;
  value:number|null; matched:boolean;
  /** THE CLASS THIS PART BELONGS TO, where the join was told to carry one.
   *
   *  A second thing a table says about a place, and a different KIND of thing from `value`: a
   *  rate is a quantity a reader ranks, a water company is a category a reader cannot. Carried
   *  separately so a renderer cannot mistake one for the other -- colouring categories along a
   *  lightness ramp is the precise misreading the cartographic work of 2026-10-28 was done to
   *  prevent, and it is only avoidable if the two arrive under different names.
   *
   *  Added 2026-10-30 for Snow's exposure map: which company supplied each sub-district, which
   *  is the variable his natural experiment turns on and which no map could draw. */
  category?:string;
  /** True when another part of the boundary carries the same name and therefore the same value. */
  shared:boolean;
  /** ONE VALUE PER FRAME, where the join was given a frame column: `dtp1_2005` to `dtp1_2024`.
   *  `value` is then the last frame's, so a consumer reading one value is unchanged. Experiment 168. */
  frames?:Record<string,number|null>;
}

export interface AreaJoinResult {
  parts:JoinedPart[];
  diagnostics:AreaJoinDiagnostic[];
  counts:{parts:number; rows:number; matchedParts:number; matchedRows:number;
    unmatchedParts:number; unmatchedRows:number; sharedParts:number;
    /** UNITS, BY THEIR ID (2026-12-01): a country of many islands is one unit of many parts. The world's countries are
     *  233 units in 31,309 parts, and "28,236 of 31,309 parts" said nothing a reader could use. */
    units:number; matchedUnits:number};
  /** What the join was told to do, carried so the receipt can state it. */
  declared:{keyField:string; valueField:string; normalisation:'exact'|'fuzzy';
    categoryField?:string; frameField?:string;
    /** 'id' where the key column gives the parts' IDs rather than their names (Nigeria's geoboundaries_id, 2026-11-21:
     *  five LGA names are each two LGAs in two states, and matched by name both took one row's count). */
    matchedOn?:'id'|'name'|'code';
    /** True where a wide file's column to map was not chosen and its first was taken. */
    valueColumnDefaulted?:boolean;
    /** What the joined value is, in words, for the map's key: a share where every row is one, such as "% within source",
     *  else the value column and its unit (2026-11-13: GHS-POP's shares were keyed "the joined value"). */
    valueName?:string;
    /** WHETHER THE VALUE IS A COUNT (0.231 item 3), as the table says it is: a map shading it on areas says so. */
    counted?:true};
  /** The frames, in the order the table first gives them. */
  frames?:string[];
}

/** A table cell as a class name, or nothing. A number is a legitimate class label -- a year, a
 *  ward number -- so it is accepted and rendered as text rather than refused. */
const text=(value:unknown):string|undefined=>{
  if(value===null||value===undefined)return undefined;
  const said=String(value).trim();
  return said?said:undefined;
};

/** THE COLUMN NAMING THE MOST PARTS, proposed rather than asked for: a census read from Census tables carries
 *  `geoboundaries_name`, and a study area from geoBoundaries is named the same way. `rows` is how many rows name a part:
 *  more than `named` when the table is finer than the area (Nigeria's 774 LGAs name its 37 states in their
 *  `state_geoboundaries`, 2026-11-21). A tie goes to the column naming each part fewest times. None names any part:
 *  nothing proposed. */
export function proposeKeyColumn(table:DataTable,parts:readonly {name:string;id?:string;code?:string}[],columns:readonly string[],
  match:'exact'|'fuzzy'):{column:string;named:number;rows:number}|undefined{
  const fold=(value:unknown)=>normaliseName(typeof value==='number'?String(value):value,match);
  const names=new Set(parts.map(p=>fold(p.name)).filter(Boolean));
  const ids=new Set(parts.map(p=>fold((p as {id?:string}).id)).filter(Boolean));
  const coded=new Set(parts.flatMap(p=>codes(p).map(fold)).filter(Boolean));
  let best:{column:string;named:number;rows:number}|undefined;
  for(const column of columns){
    // A column of the parts' IDs counts as naming them: geoboundaries_id names each LGA once, where two share a name.
    const held=table.rows.map(r=>fold(r.key[column]));
    const byName=held.filter(x=>x&&names.has(x)),byId=held.filter(x=>x&&ids.has(x));
    const byCode=held.filter(x=>x&&coded.has(x));
    const said=[byName,byId,byCode].reduce((a,b)=>new Set(b).size>new Set(a).size?b:a);
    const named=new Set(said).size,rows=said.length;
    if(named&&(!best||named>best.named||(named===best.named&&rows<best.rows)))best={column,named,rows};
  }
  return best;
}

/** THE COLUMN A RUN JOINS ON when none was chosen: the proposal, used where it names each part once. The practitioner,
 *  2026-11-21, joining Nigeria's LGAs to its states with no column chosen, met *"The table has no column """*. */
/** ONE COLUMN OF A WIDE FILE, as the join maps one (an outside review of 0.203 to 0.210, 2026-12-02): melted, a wide file
 *  holds each part once per column, and guessing its key column from all of them called it finer than the study area.
 *  The rows of the column named, or the file's first; any other table as it is. */
export function oneColumnOf(table:DataTable,valueColumn?:string):DataTable{
  const made=table.wide&&table.keys.includes(table.wide.measureKey)?table.wide.measureKey:undefined;
  if(!made)return table;
  const columns=[...new Set(table.rows.map(r=>String(r.key[made]??'')))],keep=valueColumn?.trim()||columns[0];
  return keep!==undefined&&columns.includes(keep)?{...table,rows:table.rows.filter(r=>String(r.key[made]??'')===keep)}:table;
}
export function keyColumnForRun(table:DataTable,parts:readonly {name:string;id?:string;code?:string}[],normalisation:'exact'|'fuzzy',
  valueColumn?:string):string{
  const n=(x:number)=>x.toLocaleString('en');
  table=oneColumnOf(table,valueColumn);
  const proposed=proposeKeyColumn(table,parts,table.keys,normalisation);
  const distinct=[...new Set(parts.map(p=>p.name))];
  if(!proposed)throw new Error(`No column of the table names a part of the study area: its columns are ${table.keys.join(', ')||'none'}, `
    +`and the parts are called ${distinct.slice(0,3).join(', ')}${distinct.length>3?' and so on':''}. Choose the column naming each part in Configure….`);
  if(proposed.rows>proposed.named)throw new Error(`The table names the study area's parts in "${proposed.column}" (${n(proposed.named)} of `
    +`${n(distinct.length)}), but in ${n(proposed.rows)} rows, about ${n(Math.round(proposed.rows/proposed.named))} each, and a part carries one value: `
    +'the table is finer than the study area. Use a table with one row per part, or a study area at the table’s level.');
  return proposed.column;
}

export function joinTableToAreas(
  units:{id:string;name:string;code?:string}[], table:DataTable,
  options:{keyField:string; normalisation?:'exact'|'fuzzy'; categoryField?:string; frameField?:string; valueColumn?:string}
):AreaJoinResult{
  // ONE COLUMN OF A WIDE FILE IS MAPPED (2026-11-30, group C of the pickers): a melted table holds each part once per
  // column, so the first stored row won and every part was "more than one row". The column chosen is mapped, the
  // file's first where none is, and that is said; the value is named after it.
  const made=table.wide&&table.keys.includes(table.wide.measureKey)&&options.frameField!==table.wide.measureKey?table.wide.measureKey:undefined;
  let mapped:string|undefined,defaulted=false;
  if(made){
    const columns=[...new Set(table.rows.map(r=>String(r.key[made]??'')))];
    const asked=options.valueColumn?.trim();
    if(asked&&!columns.includes(asked))throw new Error(`The table has no column "${asked}" to map. Its columns are ${columns.join(', ')}.`);
    mapped=asked||columns[0];defaulted=!asked;
    table={...table,valueField:mapped??table.valueField,rows:table.rows.filter(r=>String(r.key[made]??'')===mapped)};
    table.rowCount=table.rows.length;
  }
  const normalisation=options.normalisation??'fuzzy';
  const keyField=options.keyField;
  const categoryField=options.categoryField?.trim()||undefined;
  const frameField=options.frameField?.trim()||undefined;
  if(frameField&&!table.keys.includes(frameField))
    throw new Error(`The table has no column "${frameField}" to take frames from. It is keyed by ${table.keys.join(', ')||'nothing'}.`);
  if(frameField&&frameField===keyField)
    throw new Error('The column a part is matched on cannot also be the frames: each part would have one frame of its own.');
  const frameOrder:string[]=[];
  if(categoryField&&!table.keys.includes(categoryField))
    throw new Error(`The table has no column "${categoryField}" to classify by. It is keyed by ${table.keys.join(', ')||'nothing'}.`);
  if(categoryField&&categoryField===keyField)
    throw new Error('The column a part is matched on cannot also be the column it is classified by: every part would be its own class.');
  if(!table.keys.includes(keyField))
    throw new Error(`The table has no column "${keyField}". It is keyed by ${table.keys.join(', ')||'nothing'}.`);
  const fold=(value:unknown)=>normaliseName(value,normalisation);
  const diagnostics:AreaJoinDiagnostic[]=[];

  // THE TABLE SIDE, folded once. Two different raw keys landing on one folded key is the hazard
  // the normalisation itself creates, so it is checked before anything is matched rather than
  // discovered as a silently overwritten row.
  const byKey=new Map<string,{raw:string;value:number|null;rows:number;category?:string;
    frames?:Record<string,number|null>}>();
  for(const row of table.rows){
    const raw=row.key[keyField];
    const key=fold(raw);
    if(!key){diagnostics.push({code:'missing-data-key',subject:String(raw??''),
      says:'A row has no value in the key column, so there is nothing to match it on.'});continue;}
    // WITH FRAMES, a key repeats once per frame by design; it is a repeat only within a frame.
    if(frameField){
      const frame=text(row.key[frameField]);
      if(!frame)continue;
      if(!frameOrder.includes(frame))frameOrder.push(frame);
      const held=byKey.get(key)??{raw:String(raw),value:null,rows:0,frames:{}};
      if(Object.hasOwn(held.frames!,frame))diagnostics.push({code:'multiple-data-rows',subject:`${raw} / ${frame}`,
        says:`"${raw}" appears in more than one row for ${frame}, and a part carries one value per frame.`});
      else held.frames![frame]=row.value;
      held.rows++;byKey.set(key,held);continue;
    }
    const held=byKey.get(key);
    if(!held){byKey.set(key,{raw:String(raw),value:row.value,rows:1,
      ...(categoryField?{category:text(row.key[categoryField])}:{})});continue;}
    held.rows++;
    if(fold(held.raw)===key&&held.raw!==String(raw))
      diagnostics.push({code:'ambiguous-data-key',subject:`${held.raw} / ${raw}`,
        says:`Two rows differ only in punctuation or spacing and normalise to "${key}", so the join cannot tell which one the boundary means.`});
    else diagnostics.push({code:'multiple-data-rows',subject:String(raw),
      says:`"${raw}" appears in more than one row, and a part of the boundary can carry one value.`});
  }

  // THE BOUNDARY SIDE. A name held by two parts is reported and both parts are given the value:
  // Streatham is two polygons in Snow's South London -- the parish and its detached part -- and a
  // rate is an intensity that is true of both. It would NOT be true of a count, which is why this
  // is reported rather than passed over.
  //
  // PARTS OF ONE UNIT ARE NOT A REPEAT. Since 0.30.0 a unit keeps every part, each carrying its unit's id: Angra dos
  // Reis is 14 polygons, its islands, and one municipality. Counting parts called all 14 a duplicate name and buried
  // the map under 30 such notices for Rio de Janeiro state (2026-11-06). Distinct units are counted; a part with no
  // id counts as its own unit, as before.
  // BY ID WHERE THE COLUMN GIVES IDS: a column that names more parts by their IDs than by their names is matched on IDs.
  // BY CODE WHERE THE COLUMN GIVES CODES (0.210): a unit's shapeISO, and for a country its alpha-2 as well.
  const codeSaid=(u:{code?:string})=>codes(u).find(c=>byKey.has(fold(c)))??u.code??'';
  const byId=units.filter(u=>u.id&&byKey.has(fold(u.id))).length,byName=units.filter(u=>byKey.has(fold(u.name))).length,
    byCode=units.filter(u=>codes(u).some(c=>byKey.has(fold(c)))).length;
  const matchedOn:'id'|'name'|'code'=byCode>Math.max(byId,byName)?'code':byId>byName?'id':'name';
  const said=(unit:{id:string;name:string;code?:string})=>matchedOn==='code'?codeSaid(unit):matchedOn==='id'?unit.id:unit.name;
  const unitsNamed=new Map<string,Set<string>>();
  units.forEach((unit,index)=>{const key=fold(said(unit));if(!key)return;
    const seen=unitsNamed.get(key)??new Set<string>();seen.add(unit.id||`part ${index}`);unitsNamed.set(key,seen);});
  for(const [key,ids] of unitsNamed)
    if(ids.size>1)diagnostics.push({code:'duplicate-boundary-key',subject:key,
      says:`${ids.size} parts of the boundary are named "${key}". Each is given the same value, which is true of a rate and is not true of a count.`});

  const used=new Set<string>(),unmatchedNamed=new Set<string>();
  const parts:JoinedPart[]=units.map((unit,index)=>{
    const key=fold(said(unit));
    const row=key?byKey.get(key):undefined;
    if(row)used.add(key);
    else if(!unmatchedNamed.has(unit.id||`part ${index}`)&&unmatchedNamed.add(unit.id||`part ${index}`))diagnostics.push({code:'unmatched-boundary',subject:unit.name,
      says:matchedOn==='code'?`No row of the table gives "${unit.name}"'s code, ${unit.code??'none'}, so this part has no value.`
        :matchedOn==='id'?`No row of the table gives "${unit.name}"'s ID, ${unit.id}, so this part has no value.`
        :`No row of the table names "${unit.name}", so this part has no value.`});
    const last=frameOrder.at(-1);
    return {index,id:unit.id,name:unit.name,key,
      value:row?(row.frames&&last!==undefined?row.frames[last]??null:row.value):null,
      matched:!!row,shared:(unitsNamed.get(key)?.size||0)>1,
      ...(frameField?{frames:Object.fromEntries(frameOrder.map(f=>[f,row?.frames?.[f]??null]))}:{}),
      // Absent rather than empty where the row names no class: an unclassified part is drawn in
      // the neutral a renderer keeps for "no data", never in the first class.
      ...(row?.category?{category:row.category}:{})};
  });

  for(const [key,row] of byKey)
    if(!used.has(key))diagnostics.push({code:'unmatched-data-key',subject:row.raw,
      says:`The table names "${row.raw}", which is not a part of this boundary.`});

  const matchedParts=parts.filter(part=>part.matched).length;
  const unitOf=(p:JoinedPart)=>p.id||`part ${p.index}`;
  const unitCount=new Set(parts.map(unitOf)).size,matchedUnits=new Set(parts.filter(p=>p.matched).map(unitOf)).size;
  return {parts,diagnostics,
    declared:{keyField,valueField:table.valueField,normalisation,matchedOn,...(mapped&&defaulted?{valueColumnDefaulted:true}:{}),
      ...(table.counts?.includes(table.valueField)?{counted:true as const}:{}),valueName:(()=>{
        const shares=table.keys.includes('statistic')?new Set(table.rows.map(r=>r.key.statistic)):undefined;
        const unit=table.unit?.trim();
        // A column named for its unit ("per 1,000 people") is not named twice.
        return shares?.size===1?[...shares][0]!:unit&&!table.valueField.includes(unit)?`${table.valueField}, ${unit}`:table.valueField;})(),
      ...(categoryField?{categoryField}:{}),...(frameField?{frameField}:{})},
    ...(frameField?{frames:frameOrder}:{}),
    counts:{parts:parts.length,rows:table.rows.length,matchedParts,
      matchedRows:used.size,unmatchedParts:parts.length-matchedParts,units:unitCount,matchedUnits,
      unmatchedRows:byKey.size-used.size,
      sharedParts:parts.filter(part=>part.shared).length}};
}

/** The joined area as polygons a map can draw: one feature per part, carrying its value.
 *
 *  `polygons` rather than an area, because a map already knows how to draw polygons and a value
 *  per feature is what a choropleth is. The parts are not dissolved — a boundary of 33 rings
 *  stays 33 features, and the two that are Streatham each carry the rate, which is the whole
 *  reason the duplicate is reported rather than merged.
 *
 *  A part with no value is still drawn. `properties` carries the joined value under the table's
 *  own field name, and `value` repeats it in a fixed place so a renderer can colour by it
 *  without being told which column to look at. */
export function joinedPolygons(boundary:Boundary|undefined,result:AreaJoinResult,label:string,
  geometries?:Boundary[],carried?:Record<string,Scalar>[]):Polygons{
  const rings=!boundary?[]:boundary.type==='MultiPolygon'?boundary.coordinates:[boundary.coordinates];
  const features=result.parts.map((part,index)=>({
    id:part.id,name:part.name,siteId:part.id,
    geometry:geometries?.[index]??{type:'Polygon' as const,coordinates:rings[index]??rings[0]},
    ...(part.value===null?{}:{value:part.value}),
    ...(part.category?{category:part.category}:{}),
    ...(part.frames?{frames:part.frames}:{}),
    // WHAT THE POLYGON ALREADY HELD STAYS, so joining a second table adds a column as a merge on a
    // GeoDataFrame does, and one record can carry coverage and zero-dose for a rule to read.
    properties:{...carried?.[index],[result.declared.valueField]:part.value,
      [result.declared.keyField]:part.name,
      ...(result.declared.categoryField&&part.category
        ?{[result.declared.categoryField]:part.category}:{})} as Record<string,Scalar>,
  }));
  const {counts}=result;
  return {features:features as unknown as Polygons['features'],sites:[],
    ...(boundary?{boundary:structuredClone(boundary)}:{}),
    // The node's own label names the layer: it is what the practitioner called this join, and
    // what they will look for when they toggle it beside the study area.
    layerName:label,
    ...(result.declared.valueName?{valueName:result.declared.valueName}:{}),
    ...(result.declared.counted?{valueCounted:true as const}:{}),
    ...(result.frames?{frames:result.frames}:{}),
    method:`Keyed join on ${result.declared.keyField}${result.declared.matchedOn==='id'?', matched to each part’s ID':result.declared.matchedOn==='code'?', matched to each part’s ISO code':''}, ${result.declared.normalisation} normalisation: `
      +`${counts.units!==undefined&&counts.units<counts.parts?`${counts.matchedUnits} of ${counts.units} units (${counts.matchedParts} of ${counts.parts} polygons)`:`${counts.matchedParts} of ${counts.parts} parts`} carry a value from ${counts.matchedRows} of ${counts.rows} rows.`,
    crs:'OGC:CRS84',
    notes:[`${label}. A part with no matching row is drawn and left empty rather than omitted.`,
      ...result.diagnostics.map(d=>`${d.code}: ${d.says}`)]};
}

/** What the join did, as facts rather than as a count.
 *
 *  A receipt saying "32 of 32 matched" is a claim a reader cannot check. This asserts the key
 *  column, the normalisation that was applied, and every condition the join met by name — so a
 *  reader can see that nine parts matched only because punctuation was folded, and disagree. */
export function areaJoinReceipt(node:WorkflowNode<'join_table_to_area'>,result:AreaJoinResult,
  runId:string,tableNodeId:string,areaNodeId:string):Receipt{
  const entity=`urn:fieldwork:run:${runId}:output:${node.id}`,activity=`${entity}:activity`;
  const quote=(v:unknown)=>JSON.stringify(String(v));
  const {counts,declared}=result;
  let facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n`
    +`<${activity}> a fw:KeyedAreaJoin, prov:Activity; `
    +`prov:used <urn:fieldwork:run:${runId}:output:${tableNodeId}>, <urn:fieldwork:run:${runId}:output:${areaNodeId}>; `
    +`fw:joinKeyField ${quote(declared.keyField)}; fw:joinValueField ${quote(declared.valueField)}; `
    +`fw:joinNormalisation ${quote(declared.normalisation)}; `
    +`fw:boundaryPartCount ${counts.parts}; fw:tableRowCount ${counts.rows}; `
    +`fw:matchedPartCount ${counts.matchedParts}; fw:matchedRowCount ${counts.matchedRows}; `
    +`fw:unmatchedPartCount ${counts.unmatchedParts}; fw:unmatchedRowCount ${counts.unmatchedRows}; `
    +`fw:sharedPartCount ${counts.sharedParts}`
    +(counts.units!==undefined?`; fw:boundaryUnitCount ${counts.units}; fw:matchedUnitCount ${counts.matchedUnits}`:'')+'.\n'
    +`<${entity}> a fw:PolygonDataset, prov:Entity; prov:wasGeneratedBy <${activity}>.\n`;
  for(const [index,diagnostic] of result.diagnostics.entries()){
    const node_=`<${entity}:finding:${index}>`;
    facts+=`${node_} a fw:JoinFinding; fw:findingCode ${quote(diagnostic.code)}; `
      +`fw:findingSubject ${quote(diagnostic.subject)}.\n<${activity}> fw:joinFinding ${node_}.\n`;
  }
  return {nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:`Keyed join of ${quote(declared.valueField)} onto the named parts of the study area, `
      +`matching ${quote(declared.keyField)} by equality after ${declared.normalisation} normalisation. `
      +`${counts.units!==undefined&&counts.units<counts.parts?`${counts.matchedUnits} of ${counts.units} units (${counts.matchedParts} of ${counts.parts} polygons)`:`${counts.matchedParts} of ${counts.parts} parts`} carry a value. `
      +(declared.valueColumnDefaulted?`${quote(declared.valueField)} is the file's first column, mapped because no column was chosen. `:'')
      +`Equality only: no similarity, no threshold, and no part is matched by resemblance.`};
}
