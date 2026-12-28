/** `SUMMARIZE`: an aggregate within the key columns you keep.
 *
 *  The operation the Snow chain needed and nothing could do. `rate` groups and sums internally --
 *  `computeRate` accumulates a numerator and a denominator per group -- but it emits a RATE, so
 *  the totals are consumed on the way out and no other step can use them. A stratified
 *  contingency table needs those totals and no rate: 32 sub-districts summed within three water
 *  supply categories, which is how Snow's Table VIII and Table XII become a table of people by
 *  supply and outcome. Before this, that table was computed by hand and inlined into the example
 *  project with an empty digest.
 *
 *  THE KEPT COLUMNS ARE NAMED, not the dropped ones, for the reason `wideDataTable` names its
 *  value columns explicitly: a column added to a file later must not silently change an analysis
 *  somebody has already read. Name what is kept and a new column is dropped, leaving the same
 *  groups; name what is dropped and a new column silently becomes a grouping key.
 *
 *  SUM AND NOTHING ELSE UNTIL 2026-10-31, deliberately, and the reason is kept because it still
 *  decides most of the vocabulary: summing counts gives a count, while summing rates gives a
 *  number with no referent -- deaths per 1,000 in three sub-districts do not add to deaths per
 *  3,000 in one. This step cannot tell a count from a rate, so it offered the operation that is
 *  right for the counts a contingency table is made of and left the rest unbuilt rather than
 *  offering a choice it could not police.
 *
 *  WHAT CHANGED, AND WHAT DID NOT. The additivity argument does not reach `MIN` and `MAX`: a
 *  maximum of three rates IS a rate, and an extremum is meaningful on counts and rates alike.
 *  It is strictly safer than the sum this step already offered. So the two were admitted and
 *  everything else stayed out -- `AVG` has the referent problem the argument is about, `STDEVP`
 *  and `VARP` are population variants that are right on a census and wrong on a sample, and
 *  `FIRST` and `LAST` depend on a row order a long table does not promise.
 *
 *  AND THE COMMAND IS `SUMMARIZE`, not `MEANS`, which the old comment had wrong. The two are separate statistics
 *  commands: `SUMMARIZE` takes an aggregate, the groups, a result field and an output table -- it emits a DATASET --
 *  while `MEANS` takes a field, a cross-tab and options and emits a REPORT. This step emits a table, so it was always
 *  the first of the two. It has been `SUMMARIZE` restricted to `SUM` all along, under a name that did not
 *  say so. Experiment 157; the node type stays `group_table` because renaming one rewrites every
 *  saved workflow that holds it, and the naming finding is recorded rather than acted on.
 *
 *  AND COUNT, ON 2026-11-02, because a line list has nothing else to add. Oswego's 75 people are
 *  a row each with a Y or an N under every food and no count anywhere, so no sum reaches a
 *  two-by-two: the file holds no column worth adding, and writing a column of 1s into a published
 *  line list would be editing the source to suit the tool. The additivity argument does not reach
 *  COUNT, because it never reads the value: it says how many rows agree, and that means the same
 *  thing over a count, a rate or an age. What it cannot know is that a row is a subject. A wide
 *  import with two value columns has two rows per person, so the receipt says ROWS and never
 *  people, and the manual says to import one value column.
 *
 *  NO PARITY WITH ANOTHER PROGRAM IS CLAIMED by sharing the command's name, and nothing here is checked against one.
 *
 *  A NULL IS NOT A ZERO, which is the whole risk of this operation. Every long table here can
 *  hold a null, meaning the cell was empty, and summing over one quietly produces a total that
 *  is too small by an unknown amount -- a stratum whose population nobody recorded coming out
 *  smaller rather than coming out unknown. So a group holding any null totals to NULL and is
 *  reported by name, which is the same choice `deriveValue` makes about a missing operand.
 */
import type {DataTable,WideRecord} from './data-table.js';
import {wideRecords,unitNumber} from './data-table.js';
import type {Workflow} from './types.js';
import {lowest,highest} from './extremes.js';
import {clearOf,besideName} from './downstream-names.js';

/** THE AGGREGATES THIS STEP CAN POLICE, and no others.
 *
 *  A `SUMMARIZE` command can offer AVG, COUNT, FIRST, LAST, MAX, MIN, STDEV, STDEVP, SUM, VAR and VARP. Four are
 *  admitted here and the absences are an argument rather than an oversight;
 *  see the note at the head of this file. */
/** MEAN AND MEDIAN, 2026-11-14 (the practitioner: "For MERS if there are any more epi computations that can be included
 *  let's do that"): an incubation period or a serial interval is summarised by its median, which no step gave. */
export const AGGREGATES=['sum','minimum','maximum','count','mean','median'] as const;
export type Aggregate=typeof AGGREGATES[number];

export interface GroupRequest {
  /** The key columns to keep. Rows agreeing on all of them become one row. */
  by:string[];
  /** Which aggregate. `sum` is the default and is what this step did before 2026-10-31, so every
   *  saved workflow keeps its meaning without carrying the field. */
  aggregate?:Aggregate;
  /** TOTAL WHAT IS PRESENT, EXCLUDING EMPTY CELLS — declared, and never assumed.
   *
   *  The default is false and the default is this project's position: a group holding an empty
   *  cell has an unknown total rather than a smaller one. That refusal is right and it is
   *  sometimes wrong about the world, so an override exists.
   *
   *  IT EXCLUDES; IT DOES NOT ZERO. The practitioner, 2026-10-31, correcting the first version of
   *  this: *"I think the more prudent action to deal with blanks is to opt to exclude them, not
   *  assign a zero value."* For a SUM the two give the same number, which is exactly why the
   *  difference is easy to miss and worth insisting on — they make different CLAIMS. Counting a
   *  blank as zero asserts a measurement: that there were none. Excluding it asserts only that
   *  what was totalled is what was recorded. The first can be wrong about the world; the second
   *  cannot, because it says less.
   *
   *  And the difference stops being invisible the moment anything divides. A mean, a rate or a
   *  per-unit figure over an excluded group has a denominator of what remains; over a zeroed one
   *  it has a denominator that includes a unit contributing nothing. Same total, different
   *  quantity.
   *
   *  The case that produced it: Snow's Table XII leaves Dulwich's 1854 cell BLANK — verified
   *  against Project Gutenberg #72894, where it is not a zero, not a dash, but nothing printed —
   *  and Dulwich is one of four sub-districts supplied by the Lambeth Company alone. His own
   *  summary row totals those four at 37, and 10 + 15 + 12 = 37. So the figure is reachable by
   *  totalling the three that are recorded, which is what this does, rather than by deciding what
   *  the blank meant.
   *
   *  Either way it is DECLARED: the result counts what it excluded, the receipt records it, and
   *  the write-up carries the caveat automatically. */
  excludeMissing?:boolean;
  /** EACH GROUP'S SHARE OF A TOTAL, % (experiment 191). `within`: the kept columns whose groups each total 100; none,
   *  the whole table. Offered with a sum and a count, which add up to a total; never with a minimum or a maximum. */
  share?:{within:string[]};
  /** THE COLUMN SUMMARISED, when it is not the table's value column (2026-11-14): a key column holding numbers, such
   *  as days from exposure to onset computed by a rule. Its blank cells are empty cells, as the value column's are; a
   *  cell that is not a number is refused, because a median of words is not a number. The result's values are named
   *  after it, and carry no unit: the unit the table declares is its value column's. */
  total?:string;
  /** EVERY ROW KEPT, WITH ITS GROUP'S VALUE BESIDE IT (the chart gallery's joinaggregate, experiment 244; the
   *  practitioner, 2026-12-09). The rows are the input's, and a key column named by `besideName` holds the aggregate
   *  of the row's group, read as a number in the table's unit. Not with shares, which are already one per group. */
  beside?:boolean;
}
/** The column that holds a group's value beside each row, in downstream-names.ts with the other names a count is given. */
export {besideName} from './downstream-names.js';
/** THE KEY THAT TELLS A COUNT FROM ITS SHARE, in a table that carries both (experiment 191). */
export const SHARE_MEASURE='statistic';
/** The share's name in that key, which says what it is a share of. */
export const shareName=(within:readonly string[])=>within.length?`% within ${within.join(' and ')}`:'% of all';

/** A group that held an empty cell, so its total is unknown rather than smaller. */
export interface GroupGap {group:string; rowsSummed:number; rowsEmpty:number}
export interface GroupResult {
  table:DataTable; groups:number; collapsedFrom:number; dropped:string[]; gaps:GroupGap[];
  /** A wide file's columns, each totalled on its own: how many. Absent for a table read long. */
  eachColumn?:number;
  /** Which aggregate produced the values, so a receipt and a caption need not infer it. */
  aggregate:Aggregate;
  /** What the override covered: how many empty cells were left out, from how many groups, and
   *  for each of those groups how many rows did contribute. Absent when the override is off,
   *  which is how a reader tells "nothing was excluded" from "the field did not exist". */
  excluded?:{cells:number; groups:number; of:GroupGap[]};
  /** Present when shares were asked for: what they are shares of, and how many strata had no share to give. */
  shares?:{within:string[]; name:string; unknownStrata:number; zeroStrata:number};
  /** VALUES IN ANOTHER UNIT THAN THE ONE DECLARED for the column totalled (2026-12-08): not read, so their groups total
   *  to nothing known; counted by the unit each is written in. */
  otherUnits?:{column:string;unit:string;values:Record<string,number>};
  /** ROWS WITH A BLANK KEY, totalled as their own group with nothing to name it (the table stress tests, 2026-11-22). */
  blankKeys?:{rows:number; groups:number};
  /** GROUPS WHOSE NAMES DIFFER ONLY IN CAPITALS OR SPACES, totalled apart: "South" and "south " are two groups unless
   *  someone says they are one. Said, never merged (the table stress tests, 2026-11-22). */
  nearKeys?:string[][];
}

/** How many decimals a number is written with, as JavaScript writes it: 2.8 one, 7 none, 1e-7 seven. */
const decimalsOf=(v:number):number=>{
  if(!Number.isFinite(v)||Number.isInteger(v))return 0;
  const [mant,exp]=String(Math.abs(v)).split('e'),frac=(mant!.split('.')[1]??'').length;
  return Math.max(0,frac-(exp?Number(exp):0));
};
/** WHAT THE STEP DID, FOR THE READER OF A PRODUCT (0.237 item 33, the notes-audience read). The receipt's method is
 *  republished into Methods as written, and it was written for the Inspector: "90 rows totalled into 3 groups within
 *  source and statistic, each of its 1 columns on its own, dropping name and census_share", no subject, no full stop,
 *  25 of the 80 strings left to read on 2026-12-27 (notes-12). This names the step, counts the rows, says what was done
 *  to them and into how many groups, glosses a described column beside its name, and lists the columns left out as
 *  such. Every clause the old sentence had is a sentence here, and none states a number the result does not hold. */
export interface GroupMethodParams {label?:string; by:string[]; total?:string; aggregate?:Aggregate;
  /** The column the groups' values are put beside each row in, where every row is kept. */
  beside?:string}
export function groupMethod(table:DataTable,p:GroupMethodParams,r:Pick<GroupResult,'groups'|'collapsedFrom'|'dropped'|'gaps'
  |'aggregate'|'eachColumn'|'excluded'|'shares'|'otherUnits'|'blankKeys'|'nearKeys'>):string{
  const count=(k:number)=>k.toLocaleString('en');
  const plural=(k:number,word:string,words=`${word}s`)=>`${count(k)} ${k===1?word:words}`;
  const rows=(k:number)=>plural(k,table.record?.one??'row',table.record?.many??'rows');
  const and=(list:string[])=>list.length<2?list.join(''):`${list.slice(0,-1).join(', ')} and ${list.at(-1)}`;
  const column=(name:string)=>{const said=table.columns?.[name];
    const gloss=said?.label&&said.label!==name?said.label:said?.description;return gloss?`${name} (${gloss})`:name;};
  const done=r.aggregate==='sum'?'totalled':r.aggregate==='count'?'counted':`reduced to their ${r.aggregate}`;
  const were=r.collapsedFrom===1?'was':'were';
  return (`In "${p.label||'Total within groups'}", the ${rows(r.collapsedFrom)} ${were} ${done} within ${and(p.by.map(column))}`
    +`${r.eachColumn?`, each of its ${count(r.eachColumn)} value columns on its own`:''}, into ${plural(r.groups,'group')}. `
    +(r.dropped.length?`The column${r.dropped.length===1?'':'s'} ${and(r.dropped)} ${r.dropped.length===1?'is':'are'} not in the result. `
      // EACH ROW ITS OWN GROUP only where no two rows were combined (PR #69's review): a total of 100 rows into 10
      // districts drops no column and is not that.
      :r.groups===r.collapsedFrom?`Each row was its own group, with ${p.total||table.valueField} as the value. `:'')
    +(r.excluded?`${plural(r.excluded.cells,'empty cell')} ${r.excluded.cells===1?'was':'were'} left out of `
      +`${plural(r.excluded.groups,'group')}, as the step was set to do. `
      :r.gaps.length?`${plural(r.gaps.length,'group')} held an empty cell, so ${r.gaps.length===1?'its':'their'} total is unknown. `:'')
    +(r.otherUnits?`${count(Object.values(r.otherUnits.values).reduce((x,y)=>x+y,0))} values of ${r.otherUnits.column} were in another `
      +`unit than ${r.otherUnits.unit} (${Object.entries(r.otherUnits.values).map(([u,n])=>`${count(n)} ${u}`).join(', ')}), and were `
      +'neither read nor converted. ':'')
    +(r.shares?`Each group's share ${r.shares.within.length?`of the total within ${and(r.shares.within)}`:'of the whole table'} is given `
      +'as a percentage to one decimal place'
      +(r.shares.unknownStrata?`; it is unknown in ${plural(r.shares.unknownStrata,'stratum','strata')} whose total is unknown`:'')
      +(r.shares.zeroStrata?`; there is none in ${plural(r.shares.zeroStrata,'stratum','strata')} totalling zero`:'')+'. ':'')
    +(r.blankKeys?`${rows(r.blankKeys.rows)} with a blank ${p.by.join(' or ')} ${r.blankKeys.rows===1?'was':'were'} totalled as a `
      +`group of ${r.blankKeys.rows===1?'its':'their'} own. `:'')
    +(r.nearKeys?`${and(r.nearKeys.map(n=>and(n.map(x=>`“${x}”`))))} differ only in capitals or spaces, and were totalled apart. `:'')
    +(p.beside?`Every row was kept, with its group's value beside it in “${p.beside}”. `:'')).trim();
}

/** ONE ROW PER GROUP, DECLARED (2026-12-08). The groups are the key of a total's rows by construction, so a total by one
 *  column says so, and what identified the input's rows -- a task number, a source and its old key -- is dropped: it identifies
 *  nothing here. A step that keeps the rows carries the claim on (Relate does), and Table reads such a table as one
 *  record a row (experiment 243). Found where a count by bucket, related to a countries table allowing for spelling,
 *  was spread across columns headed by how each name matched. */
function ownRows<T extends {primaryKey?:string[];secondaryKeys?:string[];alternateKeys?:string[][]}>(table:T,by:readonly string[]){
  const {primaryKey:_p,secondaryKeys:_s,alternateKeys:_a,...rest}=table;
  // ONE COLUMN ONLY: a key of several columns with one of two values is read by Chart as a paired design (before and
  // after), which a total by age band and sex is not. Found the same day by tests/chart-preview.browser.mjs.
  return {...rest,...(by.length===1?{primaryKey:[...by]}:{})};
}
export function groupTable(table:DataTable,request:GroupRequest):GroupResult {
  if(request.beside)return besideRows(table,request);
  // A COUNT STAYS A COUNT (0.231 item 3): a count of rows is one, and so is a sum, least or greatest of counts; a mean,
  // a median or a share is not. Said on the table, so a map shading the column on areas can say what it is shading.
  const aggregate=request.aggregate??'sum',of=request.total&&request.total!==table.valueField?request.total:table.valueField;
  const counts=!request.share&&(aggregate==='count'||(['sum','minimum','maximum'].includes(aggregate)&&!!table.counts?.includes(of)));
  const result=groupTableOf(table,request);
  const {counts:_counts,...rest}=result.table;
  return {...result,table:counts?{...rest,counts:[rest.valueField]}:rest};
}
function groupTableOf(table:DataTable,request:GroupRequest):GroupResult {
  // A WIDE FILE'S COLUMNS ARE TOTALLED EACH ON ITS OWN (the practitioner, 2026-11-29, group C of the pickers): grouped
  // by its subject alone, a melted table added total, male and female into one number. The melt's key joins the
  // groups, so the result stays wide, a column per measure. A count counts records: one column's rows, never one row
  // per record per column.
  let made=table.wide&&table.keys.includes(table.wide.measureKey)?table.wide.measureKey:undefined;
  // ONE OF A WIDE FILE'S COLUMNS, CHOSEN TO TOTAL (the table widgets audit, 2026-12-08): its rows alone, read as a
  // table of that column. The other columns are not totalled, as a column not chosen is not on a long table.
  if(made&&request.total&&!table.keys.includes(request.total)&&(request.aggregate??'sum')!=='count'){
    const column=request.total,measureKey=made,kept=table.rows.filter(r=>String(r.key[measureKey]??'')===column);
    if(!kept.length)throw new Error(`This table has no "${column}" column to total.`);
    const {wide:_wide,...rest}=table,{total:_total,...asked}=request;
    table={...rest,keys:table.keys.filter(k=>k!==measureKey),valueField:column,rowCount:kept.length,
      rows:kept.map(r=>{const {[measureKey]:_m,...key}=r.key;return {...r,key};})};
    request=asked;made=undefined;
  }
  const records=made?wideRecords(table)?.records.length:undefined;
  if(made&&!request.total&&!request.by.map(n=>n.trim()).includes(made)){
    if((request.aggregate??'sum')==='count'){
      // EVERY RECORD, whatever columns it has (PR #14's Copilot review): one column's rows missed a record that column was
      // empty for, in a ragged file.
      const {wide:_wide,...rest}=table;
      table={...rest,keys:table.keys.filter(k=>k!==made),
        rows:wideRecords(table)!.records.map(r=>({key:r.key as Record<string,string>,value:1}))};
      table.rowCount=table.rows.length;
    }else request={...request,by:[...request.by,made]};
  }
  const apart=made&&request.by.includes(made)&&!request.total?new Set(table.rows.map(r=>String(r.key[made]??''))).size:0;
  const totalled=!!request.total&&request.total!==table.valueField&&(request.aggregate??'sum')!=='count';
  let otherUnits:GroupResult['otherUnits'];
  if(totalled){
    const unit=table.numericKeys?.[request.total!],column=request.total!;
    if(unit){const values:Record<string,number>={};
      for(const row of table.rows){const u=unitNumber(String(row.key[column]??''),unit).unit;if(u)values[u]=(values[u]??0)+1;}
      if(Object.keys(values).length)otherUnits={column,unit,values};}
    table=totalling(table,column);
  }
  const counted=groupTotals(table,request,totalled);
  // RECORDS AND GROUPS, NOT MELTED ROWS: with each column apart, a group's rows are one per column. Counted, not divided
  // (PR #14's Copilot review): a ragged file's records do not each have every column, so two records over four cells in
  // three columns were said as one record and one group.
  const subjectBy=request.by.map(n=>n.trim()).filter(n=>n&&n!==made);
  const grouped=apart?{...counted,eachColumn:apart,collapsedFrom:records??counted.collapsedFrom,
    groups:new Set(counted.table.rows.map(r=>subjectBy.map(k=>r.key[k]??'').join('\u0000'))).size,
    dropped:counted.dropped.filter(k=>k!==made)}:counted;
  // SHARES WITHIN EACH COLUMN OF A WIDE FILE (PR #14's Copilot review): its columns are totalled apart, so each is its
  // own whole; pooled, North's total was 300 of 700 where it is 300 of 350. Labelled as asked, never "within measure".
  const within=request.share?(apart&&made&&!request.share.within.includes(made)?[...request.share.within,made]:request.share.within):[];
  const shared=request.share?withShares(grouped,request.by.map(n=>n.trim()).filter(Boolean),within):grouped;
  const asked=request.share?shareName(request.share.within):'',said=request.share?shareName(within):'';
  const result=asked!==said?{...shared,table:{...shared.table,rows:shared.table.rows.map(r=>r.key[SHARE_MEASURE]===said
    ?{...r,key:{...r.key,[SHARE_MEASURE]:asked}}:r)},...(shared.shares?{shares:{...shared.shares,within:[...request.share!.within],name:asked}}:{})}:shared;
  return {...result,...(otherUnits?{otherUnits}:{}),...keyFindings(table,request.by.map(n=>n.trim()).filter(Boolean))};
}
/** EACH ROW WITH ITS GROUP'S VALUE: the groups totalled as usual, then each input row given its group's. A group whose
 *  value is unknown, because it held an empty cell, gives its rows an empty cell, never a number made up. */
function besideRows(table:DataTable,request:GroupRequest):GroupResult{
  if(request.share)throw new Error('Shares are one per group, so they are not put beside each row. Untick shares, or keep one row per group.');
  const by=request.by.map(n=>n.trim()).filter(Boolean);
  // NO COLUMN CHOSEN: one group, the whole table (the gallery's difference from the mean). Grouped by a column holding
  // one value for every row, then that column dropped.
  const ALL='\u0000all';
  const grouped=by.length?groupTable(table,{...request,beside:false})
    :groupTable({...table,keys:[...table.keys,ALL],rows:table.rows.map(r=>({...r,key:{...r.key,[ALL]:''}}))},{...request,by:[ALL],beside:false});
  const made=table.wide&&table.keys.includes(table.wide.measureKey)?table.wide.measureKey:undefined;
  const join=made&&grouped.table.keys.includes(made)&&!by.includes(made)?[...by,made]:by.length?by:[ALL];
  const valueOf=new Map(grouped.table.rows.map(r=>[join.map(k=>r.key[k]??'').join('\u0000'),r.value]));
  const aggregate=request.aggregate??'sum',name=besideName(aggregate,request.total||table.valueField||'value',by,table.record?.many);
  // A WIDE FILE GAINS COLUMNS, NOT KEYS (the review of PR #39). Its records are its subject keys; a key added to every
  // melted row, with each of a record's columns given a different group value, split each record in as many as it has
  // columns. Each column totalled gets its group's value as a new column of the record, "mean of cases within region".
  if(made&&table.wide){
    // THE RECORDS, put back together, are what gain the columns (Gemini's follow-up review of PR #39): a row added for
    // the n-th record of a subject goes back to its n-th record, so two records with the same keys each get theirs.
    const {subject,records}=wideRecords(table)!;
    const text=(v:unknown)=>v===null||v===undefined?'':String(v);
    const added:typeof table.rows=[];
    const add=(record:WideRecord,column:string,v:number|null|undefined)=>added.push({
      key:{...Object.fromEntries(subject.map(k=>[k,text(record.key[k])])),[made]:column},value:v===null||v===undefined?null:v});
    const taken=new Set(table.rows.map(r=>r.key[made]??''));
    const free=(column:string)=>{if(taken.has(column))throw new Error(`The table already has a column "${column}".`);return column;};
    // ONE VALUE PER RECORD: a count of records, or a key column totalled. Totalled over the records, one row each, as
    // the file has them; a melted row per column would count each record once for every column.
    if(aggregate==='count'||(request.total&&request.total!==made&&table.keys.includes(request.total))){
      const ofRecords:DataTable={kind:'data-table',keys:by.length?[...subject]:[...subject,ALL],valueField:table.valueField,
        rows:records.map(r=>({key:{...Object.fromEntries(subject.map(k=>[k,text(r.key[k])])),...(by.length?{}:{[ALL]:''})},value:null})),
        rowCount:records.length,missingValueCount:records.length,...(table.numericKeys?{numericKeys:table.numericKeys}:{})};
      const per=groupTable(ofRecords,{...request,by:by.length?by:[ALL],total:aggregate==='count'?undefined:request.total,beside:false});
      const at=new Map(per.table.rows.map(r=>[(by.length?by:[ALL]).map(k=>r.key[k]??'').join('\u0000'),r.value]));
      const column=free(name);
      for(const record of records)add(record,column,at.get((by.length?by:[ALL]).map(k=>k===ALL?'':text(record.key[k])).join('\u0000')));
    }else{
      // ONE VALUE PER COLUMN TOTALLED: each of the record's columns gets its group's, "mean of cases within region".
      const measures=request.total?[request.total]:[...new Set(table.rows.map(r=>r.key[made]??''))].filter(m=>m!=='');
      const columns=new Map(measures.map(m=>[m,free(besideName(aggregate,m,by))]));
      for(const record of records)for(const m of measures){
        if(!(m in record.values))continue;
        add(record,columns.get(m)!,valueOf.get(join.map(k=>k===ALL?'':k===made?m:text(record.key[k])).join('\u0000')));
      }
    }
    return {...grouped,table:{...table,rows:[...table.rows,...added],rowCount:table.rows.length+added.length,
      missingValueCount:(table.missingValueCount??0)+added.filter(r=>r.value===null).length},
      groups:grouped.groups,collapsedFrom:table.rows.length};
  }
  if(table.keys.includes(name))throw new Error(`The table already has a column "${name}".`);
  const rows=table.rows.map(row=>{const v=valueOf.get(join.map(k=>k===ALL?'':row.key[k]??'').join('\u0000'));
    return {...row,key:{...row.key,[name]:v===null||v===undefined?'':String(v)}};});
  const unit=aggregate==='count'?'rows':request.total?'':table.unit??'';
  return {...grouped,table:{...table,keys:[...table.keys,name],rows,numericKeys:{...(table.numericKeys??{}),[name]:unit}},
    groups:grouped.groups,collapsedFrom:table.rows.length};
}

/** What the key columns hold that a total hides: blank keys, and names that differ only in capitals or spaces. */
export function keyFindings(table:DataTable,by:readonly string[]):Pick<GroupResult,'blankKeys'|'nearKeys'>{
  const blank=table.rows.filter(r=>by.some(k=>(r.key[k]??'').trim()===''));
  const blankGroups=new Set(blank.map(r=>by.map(k=>r.key[k]??'').join('\u0000'))).size;
  const spelled=new Map<string,Set<string>>();
  for(const r of table.rows){const label=by.map(k=>r.key[k]??'').join(' · ');if(by.some(k=>(r.key[k]??'').trim()===''))continue;
    const norm=label.toLowerCase().replace(/\s+/g,' ').trim();(spelled.get(norm)??spelled.set(norm,new Set()).get(norm)!).add(label);}
  const near=[...spelled.values()].filter(s=>s.size>1).map(s=>[...s]);
  return {...(blank.length?{blankKeys:{rows:blank.length,groups:blankGroups}}:{}),...(near.length?{nearKeys:near}:{})};
}

/** The table with a key column as its value column: each cell read as a number, a blank as an empty cell. */
export function totalling(table:DataTable,column:string):DataTable{
  const withoutColumn=(key:Record<string,string>)=>{const {[column]:_,...rest}=key;return rest;};
  if(!table.keys.includes(column))throw new Error(`This table has no "${column}" column to total. Its columns are ${table.keys.join(', ')}.`);
  const rows=table.rows.map((row,i)=>{
    const cell=(row.key[column]??'').trim();
    // A COLUMN DECLARED IN A UNIT reads "4 hours" as 4; a value in another unit is not read, and is counted where the
    // total is made (2026-12-08).
    const unit=table.numericKeys?.[column];
    const read=unit?unitNumber(cell,unit):undefined;
    if(read?.unit)return {key:withoutColumn(row.key),value:null};
    const value=cell===''?null:read?.value??Number(cell);
    if(value!==null&&!Number.isFinite(value))throw new Error(`"${column}" holds "${cell}" in row ${i+1}, which is not a number, so it cannot be totalled.`);
    return {key:withoutColumn(row.key),value};
  });
  const {unit:_unit,wide:_wide,...rest}=table;
  return {...rest,keys:table.keys.filter(k=>k!==column),valueField:column,rows,missingValueCount:rows.filter(r=>r.value===null).length};
}

/** THE SHARES, beside the totals they are shares of: the result gains a `measure` key whose rows are the total and
 *  the share, declared wide so the view shows them as two columns. Held to one decimal place, so a stratum can sum to
 *  99.9 or 100.1. A stratum whose total is unknown, because a group in it summed over an empty cell, has every share
 *  unknown: a share of an unknown total is not a smaller share. */
export function withShares(result:GroupResult,by:readonly string[],within:readonly string[]):GroupResult{
  if(result.aggregate!=='sum'&&result.aggregate!=='count')
    throw new Error('A share needs a total, and a minimum, maximum, mean or median does not add up to one. Choose Sum or Count rows.');
  for(const w of within)if(!by.includes(w))throw new Error(`"${w}" is not a kept column, so there are no groups within it to total 100.`);
  if(within.length&&within.length===by.length)throw new Error('Every kept column is a "within" column, so each group would be 100% of itself. '
    +'Leave at least one kept column out of "within".');
  if(by.includes(SHARE_MEASURE))throw new Error(`A kept column is already called "${SHARE_MEASURE}", which the shares need for their own column.`);
  const t=result.table,stratum=(row:{key:Record<string,string>})=>within.map(w=>row.key[w]).join('\u0000');
  const totals=new Map<string,number|null>();
  for(const row of t.rows){const id=stratum(row),held=totals.get(id);
    totals.set(id,held===null||row.value===null?null:(held??0)+row.value);}
  const name=shareName(within),value=t.valueField;
  const rows=t.rows.flatMap(row=>{const total=totals.get(stratum(row));
    const share=total===null||total===undefined||row.value===null?null:total===0?null:Math.round(row.value/total*1000)/10;
    return [{key:{...row.key,[SHARE_MEASURE]:value},value:row.value},{key:{...row.key,[SHARE_MEASURE]:name},value:share}];});
  const {wide:_wide,...rest}=t;
  return {...result,table:{...rest,keys:[...t.keys,SHARE_MEASURE],rows,rowCount:rows.length,
    missingValueCount:rows.filter(r=>r.value===null).length,wide:{measureKey:SHARE_MEASURE,subjectKeys:[...t.keys],asDeclared:true}},
    shares:{within:[...within],name,unknownStrata:[...totals].filter(([,v])=>v===null).length,zeroStrata:[...totals].filter(([,v])=>v===0).length}};
}

function groupTotals(table:DataTable,request:GroupRequest,totalled=false):GroupResult {
  const by=request.by.map(name=>name.trim()).filter(Boolean);
  if(!by.length)throw new Error('Name at least one key column to total within. '
    +'Grouping by nothing would give one number, which a table cannot hold a key for.');
  if(new Set(by).size!==by.length)throw new Error('The key columns to keep must be distinct.');
  for(const name of by)
    if(!table.keys.includes(name))
      throw new Error(`This table has no "${name}" column. Its columns are ${table.keys.join(', ')}.`);
  const dropped=table.keys.filter(name=>!by.includes(name));
  // A COLUMN CHOSEN TO TOTAL CHANGES THE TABLE even where every row is its own group: that column becomes what the
  // table hands on, as a Land's count of cases does for a map (Salmonella, 2026-11-15).
  // ONLY WHERE THE ROWS ARE EACH THEIR OWN GROUP (PR #14's Copilot review): two records of one county in a wide file, or
  // two rows sharing every key, are rows to add up, and grouping by all the keys totals them.
  const repeats=()=>{const met=new Set<string>();return table.rows.some(row=>{
    const id=by.map(name=>row.key[name]??'').join('\u0000');if(met.has(id))return true;met.add(id);return false;});};
  if(!dropped.length&&!totalled&&!repeats())
    throw new Error('Those are all of this table\'s key columns, so every row is already its own '
      +'group and totalling would change nothing. Leave out the column whose rows should be added up.');

  const groups=new Map<string,{key:Record<string,string>; label:string;
    total:number; summed:number; empty:number; values:number[]}>();
  for(const row of table.rows){
    const key=Object.fromEntries(by.map(name=>[name,row.key[name]??'']));
    const id=by.map(name=>key[name]).join('\u0000');
    const group=groups.get(id)??{key,label:by.map(name=>key[name]).join(' · '),
      total:0,summed:0,empty:0,values:[]};
    // An empty cell still COUNTS as empty whichever way this is set: the override changes what
    // the total is, never what was in the table. `gaps` is what the surfaces report from.
    // An empty cell is counted as empty whichever way this is set. `summed` stays the number of
    // rows that CONTRIBUTED a value, so "3 of 4" can be said rather than inferred.
    if(row.value===null)group.empty++;
    else{group.total+=row.value;group.summed++;group.values.push(row.value);}
    groups.set(id,group);
  }
  // IN THE ORDER OF THEIR NUMBERS, where a column's every value starts with one (found 2026-11-15: Salmonella's age
  // groups read 18-35, 60-79, 36-59, 1-4, the order they first appeared). Age groups, years and bands of a measure then
  // read in order; any other column keeps the order its values first appeared in.
  const leading=(v:string)=>{const m=/^\s*(-?\d+(?:\.\d+)?)/.exec(v);return m?Number(m[1]):null;};
  const numbered=by.filter(name=>[...groups.values()].every(g=>leading(g.key[name]??'')!==null));
  // EVERY KEY IN ITS DECLARED ORDER (Copilot's review of PR #16): a numbered one by its number, any other by the order
  // its values first came in, so region then age keeps north before south and orders the ages within each.
  if(numbered.length){
    const rank=new Map<string,Map<string,number>>();
    for(const name of by){const m=new Map<string,number>();for(const g of groups.values()){const v=g.key[name]??'';if(!m.has(v))m.set(v,m.size);}rank.set(name,m);}
    const sorted=[...groups.entries()].sort(([,x],[,y])=>{
      for(const name of by){const a=x.key[name]??'',b=y.key[name]??'';
        const d=numbered.includes(name)?leading(a)!-leading(b)!:rank.get(name)!.get(a)!-rank.get(name)!.get(b)!;if(d)return d;}
      return 0;});
    groups.clear();for(const [id,g] of sorted)groups.set(id,g);
  }
  const aggregate=request.aggregate??'sum';
  /** A COUNT HAS NO EMPTY CELLS TO WORRY ABOUT. It never reads the value, so a row with a blank
   *  value is still a row, there is nothing to exclude, and the result no longer measures what
   *  the input's value column measured. */
  if(aggregate==='count'){
    const rows=[...groups.values()].map(group=>({key:group.key,value:group.summed+group.empty}));
    // A COUNT OF WORKS IS SAID AS WORKS (2026-11-30): where the table says what a row is, the count is named and
    // measured in it; otherwise it counts rows, in no unit.
    const {unit:_unit,record,...rest}=table;
    return {aggregate,table:{...ownRows(rest,by),keys:by,valueField:clearOf(record?.many??'rows',by),...(record?{unit:record.many}:{}),rows,rowCount:rows.length,
      missingValueCount:0},groups:rows.length,collapsedFrom:table.rows.length,dropped,gaps:[]};
  }
  /** AN EXTREMUM OF NOTHING IS NOT ZERO, which is where this differs from a sum. A group whose
   *  every cell was excluded has a total of 0 -- nothing added up to nothing -- and has no
   *  minimum at all, because there is no value to be the smallest. Returning 0 there would
   *  invent an observation, which is the error this whole file is about. */
  const aggregated=(group:{total:number; values:number[]}):number|null=>
    // A SUM HAS NO MORE DECIMALS THAN WHAT IT ADDS: shares held to one decimal added to 5.600000000000001 in binary
    // arithmetic (2026-11-14), a precision the table never had. Rounded to the most decimals among its values.
    aggregate==='sum'?Number(group.total.toFixed(Math.min(12,Math.max(0,highest(group.values.map(decimalsOf))))))
    :!group.values.length?null
    :aggregate==='minimum'?lowest(group.values)
    :aggregate==='maximum'?highest(group.values)
    :aggregate==='mean'?group.total/group.values.length
    // THE MEDIAN, of the values present: the middle one, or the mean of the middle two.
    :(()=>{const v=[...group.values].sort((a,b)=>a-b),m=v.length>>1;return v.length%2?v[m]!:(v[m-1]!+v[m]!)/2;})();
  const rows=[...groups.values()].map(group=>({key:group.key,
    value:group.empty&&!request.excludeMissing?null:aggregated(group)}));
  const gaps=[...groups.values()].filter(group=>group.empty)
    .map(group=>({group:group.label,rowsSummed:group.summed,rowsEmpty:group.empty}));
  const overridden=request.excludeMissing
    ?{cells:[...groups.values()].reduce((n,g)=>n+g.empty,0),
      groups:[...groups.values()].filter(g=>g.empty).length,
      of:[...groups.values()].filter(g=>g.empty)
        .map(g=>({group:g.label,rowsSummed:g.summed,rowsEmpty:g.empty}))}
    :undefined;
  return {aggregate,...(overridden?{excluded:overridden}:{}),
    // STILL WIDE when the measure is among the groups (experiment 188): totals by company and measure are one record per
    // company, each measure a number. Otherwise the subjects are gone, and so is the claim.
    // A GROUP IS NOT A WORK: what a row of the input was is not what a row of the totals is.
    table:{...ownRows((({wide:_,record:_record,...rest})=>rest)(table),by),keys:by,rows,rowCount:rows.length,
    ...(table.wide&&by.includes(table.wide.measureKey)&&by.length>1
      ?{wide:{measureKey:table.wide.measureKey,subjectKeys:by.filter(k=>k!==table.wide!.measureKey)}}:{}),
    missingValueCount:rows.filter(row=>row.value===null).length},
    groups:rows.length,collapsedFrom:table.rows.length,dropped,gaps};
}

/** Drops `missingAsZero`, which no longer decides anything.
 *
 *  An empty cell was once overridable to a zero. That was withdrawn for the rule the practitioner
 *  settled on -- *the more prudent action to deal with blanks is to opt to exclude them, not
 *  assign a zero value* -- and `excludeMissing` replaced it. The parameter stayed on workflows
 *  saved before the change, where it is inert and WORSE THAN INERT IN A PUBLISHED FILE: a reader
 *  of the JSON finds `missingAsZero: true` beside `excludeMissing: true` and has every reason to
 *  read the first one, which states the opposite of what the step does. Removed on open rather
 *  than tolerated, because the file is the thing a collaborator reads. */
export function migrateGroupTableNulls(workflow:Workflow):void{
  for(const node of workflow.nodes){
    if(!node||node.type!=='group_table'||!node.params)continue;
    if('missingAsZero' in node.params)delete (node.params as Record<string,unknown>).missingAsZero;
  }
}
