import type {DataTable,TableFinding} from './data-table.js';
import {wideRecords} from './data-table.js';
import type {Candidate,CandidateRecord,NameMatch,PairDecision} from './deduplicate-points.js';
import {jaroWinkler,normaliseName,pairSignature} from './deduplicate-points.js';

/** THE SAME WIDGET OVER A TABLE. Experiment 164; the practitioner, 2026-11-02: *"I would rather use
 *  the deduplicate widget, generalized to handle different formats, points, polygons, text columns."*
 *
 *  What carries over from points unchanged: candidates are blocked before they are compared, every
 *  comparison is reported, a pair that disagrees waits for a person, and the input is not changed.
 *
 *  What differs, and why:
 *  - ONE SOURCE. A repeated primary key is a problem inside one table.
 *  - BLOCKED BY KEY, NOT DISTANCE. Only rows sharing the blocking columns are candidates, by default
 *    the table's declared primary key: exactly the rows Data quality reported.
 *  - EVERY COMPARED COLUMN MUST AGREE TO MERGE ON ITS OWN. Rows identical on all of them are one record
 *    entered twice. Any disagreement goes to a person, who also says WHICH row to keep, because keeping
 *    the first would silently delete a case. */
export interface TableDeduplicateParams {
  blockColumns?:string[];
  /** How the identifying columns are matched (2026-12-05, a literature search's titles): exactly as written, the
   *  default, or with case and punctuation set aside, as "COVID-19 in prisons: a review" and "Covid 19 in Prisons. A
   *  Review" are one title. */
  blockMatch?:'exact'|'folded';
  compareColumns?:string[];
  nameMatch:NameMatch;
  fuzzyThreshold:number;
}
export interface TableDeduplicateResult {
  table:DataTable; candidates:Candidate[]; compared:number; blocked:number;
  matched:number; awaiting:number; merged:number; inputCount:number;
  /** Rows with nothing in any identifying column: not paired, since an empty title is not a shared one (2026-12-05). */
  unidentified:number;
  /** File row numbers, from 1, that the output does not carry. */
  removedRows:number[];
}

const cell=(table:DataTable,row:DataTable['rows'][number],column:string)=>
  column===table.valueField?(row.value===null?null:String(row.value)):row.key[column]??null;

export function deduplicateTable(table:DataTable,sourceNodeId:string,sourceLabel:string,
  params:TableDeduplicateParams,decisions:PairDecision[]=[]):TableDeduplicateResult{
  // RECORDS ARE COMPARED WHOLE ON A WIDE FILE, rebuilt whatever the rows' order and never merged by their keys (PR #14's
  // Copilot review: rows sorted by column fell back to comparing single cells, with no column left to compare, and
  // removed records that were not repeats). A record removed takes its melted rows with it; the input's other findings
  // stay for the records that stay, and repeated keys are found again.
  const whole=wideRecords(table);
  if(!whole)return deduplicateRows(table,sourceNodeId,sourceLabel,params,decisions);
  const {wide:_wide,findings,...rest}=table;
  const records:DataTable={...rest,keys:[...whole.subject,...whole.columns],valueField:'',missingValueCount:0,
    rows:whole.records.map(r=>({key:{...Object.fromEntries(Object.entries(r.key).map(([k,v])=>[k,String(v??'')])),
      ...Object.fromEntries(whole.columns.map(c=>[c,r.values[c]===undefined||r.values[c]===null?'':String(r.values[c])]))},value:null})),
    rowCount:whole.records.length};
  const r=deduplicateRows(records,sourceNodeId,sourceLabel,params,decisions);
  const gone=new Set(r.removedRows),goneRows=new Set(whole.records.flatMap((rec,i)=>gone.has(i+1)?rec.rows:[]));
  const rows=table.rows.filter((_,at)=>!goneRows.has(at));
  const kept=[...(findings??[]).filter(f=>f.kind!=='repeated-key'&&f.rows.every(n=>!gone.has(n))),
    ...(r.table.findings??[]).filter(f=>f.kind==='repeated-key')];
  return {...r,table:{...rest,wide:table.wide!,rows,rowCount:rows.length,missingValueCount:rows.filter(x=>x.value===null).length,
    ...(kept.length?{findings:kept}:{})}};
}

function deduplicateRows(table:DataTable,sourceNodeId:string,sourceLabel:string,
  params:TableDeduplicateParams,decisions:PairDecision[]=[]):TableDeduplicateResult{
  const columns=[...table.keys,...(table.valueField?[table.valueField]:[])];
  const blocking=(params.blockColumns?.length?params.blockColumns:table.primaryKey??[]).filter(c=>columns.includes(c));
  if(!blocking.length)throw new Error('Choose the columns that should identify a row, or declare a primary key '
    +'on the table. Rows are compared only when they share those columns.');
  // A COLUMN ASKED FOR AND NOT THERE IS SAID, not dropped (PR #14's Copilot review): comparing fewer columns than chosen
  // merges rows that differ in the one left out.
  const absent=(params.compareColumns??[]).find(c=>!columns.includes(c));
  if(absent!==undefined)throw new Error(`This table has no "${absent}" column to compare. Its columns are ${columns.join(', ')}. `
    +'Choose the columns to compare again.');
  const comparing=(params.compareColumns?.length?params.compareColumns:columns.filter(c=>!blocking.includes(c)))
    .filter(c=>columns.includes(c)&&!blocking.includes(c));
  const record=(at:number):CandidateRecord=>{
    const row=table.rows[at]!;
    return {sourceNodeId,sourceLabel,id:String(at+1),coordinates:[0,0],
      name:blocking.map(c=>`${c}=${cell(table,row,c)}`).join(', '),
      attributes:Object.fromEntries(columns.map(c=>[c,cell(table,row,c)]))};
  };
  const groups=new Map<string,number[]>();
  // NOTHING TO IDENTIFY A ROW BY IS NOT AN IDENTITY (2026-12-05): two works with no title were one block, so 53 untitled
  // works made 1,378 pairs. Such a row is counted and not paired.
  const identity=(row:DataTable['rows'][number])=>blocking.map(c=>{const v=cell(table,row,c)??'';
    return params.blockMatch==='folded'?normaliseName(v,'fuzzy'):v;});
  let unidentified=0;
  table.rows.forEach((row,at)=>{
    const parts=identity(row);
    if(parts.every(v=>String(v).trim()==='')){unidentified++;return;}
    const signature=parts.join('\u0000');
    (groups.get(signature)??groups.set(signature,[]).get(signature)!).push(at);
  });
  const byKey=new Map(decisions.map(d=>[d.key,d]));
  const candidates:Candidate[]=[];
  let compared=0;
  for(const members of groups.values())
    for(let i=0;i<members.length;i++)for(let j=i+1;j<members.length;j++){
      compared++;
      const a=record(members[i]!),b=record(members[j]!);
      const differs=comparing.filter(c=>{
        const left=normaliseName(a.attributes[c],params.nameMatch),right=normaliseName(b.attributes[c],params.nameMatch);
        const raw=(v:unknown)=>v===null?'':String(v);
        if(!left&&!right)return raw(a.attributes[c])!==raw(b.attributes[c]);
        return params.nameMatch==='exact'||!left||!right?left!==right:jaroWinkler(left,right)<params.fuzzyThreshold;
      });
      // BLANK ON BOTH SIDES IS NOT AGREEMENT (the table stress tests, 2026-11-22): two records with no name were merged as
      // one. A pair whose compared column is empty in both waits for a person, the column named.
      const blank=comparing.filter(c=>{const v=(x:unknown)=>x===null||String(x).trim()==='';return v(a.attributes[c])&&v(b.attributes[c]);});
      const candidate:Candidate={key:`${sourceNodeId}:${a.id}|${sourceNodeId}:${b.id}`,a,b,
        nameSimilarity:null,metres:0,nameAgrees:true,nearAgrees:true,
        score:comparing.length-differs.length-blank.length,classification:differs.length||blank.length?'review':'match',differs,...(blank.length?{blank}:{})};
      const decision=byKey.get(candidate.key);
      if(decision&&decision.signature===pairSignature(candidate)&&candidate.classification==='review'){
        candidate.decided=decision.decision;candidate.reason=decision.reason;
        if(decision.keep)candidate.keep=decision.keep;
      }
      candidates.push(candidate);
    }
  // A REMOVED ROW IS ONE A PERSON OR AN EXACT COPY ACCOUNTS FOR. An exact copy drops the later row;
  // a decided pair drops the row the person did not keep.
  const removed=new Set<number>();
  for(const c of candidates){
    if(c.classification==='match')removed.add(Math.max(Number(c.a.id),Number(c.b.id)));
    else if(c.decided==='match')removed.add(Number(c.keep==='b'?c.a.id:c.b.id));
  }
  const kept=table.rows.filter((_,at)=>!removed.has(at+1));
  const positions=table.rows.map((_,at)=>at+1).filter(n=>!removed.has(n));
  // WHAT IS STILL WRONG, in the file's row numbers so it matches Data quality on the input.
  const repeats=new Map<string,number[]>();
  kept.forEach((row,at)=>{if(identity(row).every(v=>String(v).trim()===''))return;const s=blocking.map(c=>cell(table,row,c)).join('\u0000');(repeats.get(s)??repeats.set(s,[]).get(s)!).push(positions[at]!);});
  const findings:TableFinding[]=[
    ...(table.findings??[]).filter(f=>f.kind!=='repeated-key'&&f.rows.every(n=>!removed.has(n))),
    ...[...repeats.values()].filter(r=>r.length>1).map(rows=>({kind:'repeated-key' as const,rows,
      text:`Rows ${rows.join(', ')} still repeat ${record(rows[0]!-1).name}, awaiting a decision.`}))];
  const {findings:_was,...rest}=table;
  return {table:{...rest,rows:kept,rowCount:kept.length,missingValueCount:kept.filter(r=>r.value===null).length,
      ...(findings.length?{findings}:{})},
    candidates,compared,blocked:table.rows.length*(table.rows.length-1)/2-compared,
    matched:candidates.filter(c=>c.classification==='match').length,
    awaiting:candidates.filter(c=>c.classification==='review'&&!c.decided).length,
    merged:removed.size,inputCount:table.rows.length,unidentified,removedRows:[...removed].sort((x,y)=>x-y)};
}
