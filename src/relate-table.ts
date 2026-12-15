/** `RELATE`: bringing a column from one table onto the rows of another, on a shared key.
 *
 *  Statistical packages commonly offer three join commands -- `MERGE`, `RELATE` and `MATCH` -- and this project had
 *  none, which the 0.12.0 release notes recorded as the reason South London's contingency table
 *  is "prepared outside the application". It was carried as one missing capability. It is not
 *  one: the three differ in what they bring across and in how they match, and the one the Snow
 *  chain needs is the narrowest of them.
 *
 *  THE SHAPE THE DATA FORCES, again, and differently from `derive-value.ts`. A `DataTable` here
 *  is long: key columns and one value. So there are two distinct things a join could do, and
 *  they are not variants of one operation.
 *
 *    - Bring a CATEGORY across. Snow's Table XII says which company supplied each of 32
 *      sub-districts; Table VIII gives each sub-district's population and deaths. The thing
 *      being brought is `water_supply`, which is not a number and can never be a value in a long
 *      table. It is a KEY COLUMN, and relating adds it to every row of the left table. The row
 *      count does not change.
 *    - Bring MEASURES across, which adds ROWS -- new values of the measure column -- and is a
 *      different operation with a different failure mode (two tables disagreeing about the same
 *      measure, rather than one table being ambiguous about a category). Not built here, and
 *      named so that this module is not later widened into it by accident.
 *
 *  So this is `RELATE` and not `MERGE`, and the widget says so.
 *
 *  WHAT IT REFUSES. A right table holding two different values of the related column for one key
 *  is ambiguous, and the ambiguity is the interesting case rather than an edge case: it is what a
 *  table looks like when the key does not identify what the practitioner thinks it identifies.
 *  Picking the first would produce a stratification that is quietly wrong in a way no total
 *  reveals. A left key the right table does not carry is reported by name and its rows are
 *  dropped, because a row with an absent category cannot be grouped by that category and
 *  inventing "unknown" for it would put a stratum in the table that the data never measured.
 */
import {normaliseName} from './deduplicate-points.js';
import {columnMatches,codesFacingNames} from './column-matches.js';
import {linkNames,linkKey,LINK_WORDS,type LinkMatch,type SpellingSettings} from './spelling-match.js';
// MachinedNote moved to notes.ts on 2026-10-28, beside the quoted note it is the sibling of.
// This file's own comment said the move would happen when a second PRODUCER appeared; a second
// READER arrived first -- the notes surface, which has to group the two kinds together -- and
// that is the same reason. This file still machines them; it no longer owns the type.
import type {MachinedNote} from './notes.js';
import {wideRecords,type DataTable} from './data-table.js';

export interface RelateRequest {
  /** The key column both tables carry. Key cells are trimmed at import (`data-table.ts`); how
   *  they are compared here is `normalisation`. */
  on:string;
  /** MORE KEY COLUMNS, matched together with `on`: a row relates only where every one agrees. Added 2026-11-05 for
   *  the NYC satellite example, where a satellite reading and a ground reading are the same observation only for the
   *  same monitor on the same day; one column could match neither alone. Experiment 179. */
  alsoOn?:string[];
  /** The right table's column to add to the left table's rows: a key column, or its value column, whose numbers then
   *  travel as written. The value column since 2026-11-05: a ground reading is a table's value, and bringing it beside
   *  a satellite reading is the comparison. */
  bring:string;
  /** THE NAME THE BROUGHT COLUMN IS WRITTEN UNDER, where it is not `bring` (experiment 200). Relating a table to itself
   *  brings a column the first table already has: Hagelloch's cases, each related to its infector's row, bring the
   *  infector's `date_of_prodrome`. Named by the person, never made up: a column renamed silently would not say what
   *  it holds. */
  bringAs?:string;
  /** MORE COLUMNS OF THE SECOND TABLE, brought from the same matched row, each under its own name (2026-12-08: a
   *  country's iso3 and iso2 took two Relate steps). A key whose rows disagree on one of them is refused as `bring` is. */
  alsoBring?:string[];
  /** HOW KEY CELLS ARE COMPARED, in the vocabulary `join_table_to_area` already uses and through
   *  the same `normaliseName`: `fuzzy` folds every run of non-alphanumerics to one space, `exact`
   *  only trims and lowercases. Defaults to `fuzzy`.
   *
   *  It was exact-and-unstated until 2026-10-28, which made the weaker join the stricter one.
   *  `join_table_to_area` exists BECAUSE sources spell names differently: 23 of Snow's 32
   *  sub-districts match the published boundaries on raw strings and 32 of 32 once punctuation is
   *  folded, every difference being a single comma. This matched on raw strings, so the same nine
   *  rows would have been dropped here and matched next door. */
  normalisation?:'exact'|'fuzzy';
  /** WHEN A KEY MATCHES SEVERAL ROWS of the second table (the practitioner, 2026-11-12, for MERS's cases and their
   *  recorded sources): `each` keeps one row per match, as a one-to-many join does, counted and said. Absent, the step
   *  stops and names the key, because choosing one value would put a value on a row the table does not support. */
  several?:'each';
  /** The key column whose values name the numeric variables, so the overlap can be reported per
   *  variable rather than as one total -- the same pivot `rate` names `measureKey`, and the same
   *  thing `derive_value` and `select_rows` ask for as their key column.
   *
   *  The practitioner, 2026-10-28: *"The visual aid should also enable the user to see the effects
   *  of each type of join on numeric variables."* Where nothing says which column holds them, the
   *  share of the one value column is reported instead, which is the same statement with one
   *  variable in it. */
  measureKey?:string;
  /** What to do with the left rows the right table has no key for, where there are any. Absent
   *  and non-empty gaps is a REFUSAL, not a default: see `relateTable`. */
  unmatched?:UnmatchedDeclaration;
  /** A DATE MATCHED TO THE PERIOD THAT CONTAINS IT (experiment 180): the left table's `date` column against the right
   *  table's `start` and `end`, among rows that agree on the equal keys. Brazil's epidemiological weeks against
   *  MODIS's 8-day periods: a week and a period are not equal keys. */
  within?:{date:string; start:string; end:string};
  /** Days added to the left date before it is matched: +3 takes a week's Sunday to its Wednesday, and −7k more is a
   *  lag of k weeks. Stated on the result, and the shifted date kept on the row. */
  shiftDays?:number;
  /** THE SECOND TABLE'S KEY COLUMN, where it is named differently from the first's: the line list's "Residential
   *  District" against the population's "district" (experiment 193). Absent means the second table names it `on`. */
  rightOn?:string;
  /** ALLOWING FOR SPELLING (experiment 193): the first key column's names matched to the second's after folding, with
   *  the words named dropped and spelling allowed to a threshold, 0.88 unless changed. A row is then related on the
   *  second table's own spelling; a name with no match, or two equally close, is unmatched and decided as any is.
   *  The other key columns are compared as `normalisation` says. */
  spelling?:SpellingSettings;
}

const DAY=86_400_000;
const isoDate=(text:string)=>/^\d{4}-\d{2}-\d{2}/.test(text)?Date.parse(text.slice(0,10)+'T00:00:00Z'):NaN;
const dateText=(ms:number)=>new Date(ms).toISOString().slice(0,10);

/** THE PERIOD STEP, before an ordinary relate: each left row's date, shifted, is matched to the right row whose
 *  start-end span contains it among those agreeing on the equal keys, and that row's start is written onto the left
 *  row under the right table's own column name. The relate then matches on the equal keys and that start as usual, so
 *  everything after it, the gap decision, the preview and the receipt, is unchanged; and the period's start, with
 *  the shifted date, stays on every row. A date inside two periods is refused by name: relating cannot choose. */
/** THE COLUMN THE MATCHED PERIOD'S START IS WRITTEN UNDER: the second table's own name, or, where the first table
 *  already has a column of that name, that name with `_matched` (experiment 182). Relating a weekly table to itself,
 *  shifted, matches its week start to its own week start; the first table's column is kept as it was. */
export const shiftedName=(leftKeys:readonly string[],date:string):string=>{
  let name=`${date}_shifted`,n=1;while(leftKeys.includes(name))name=`${date}_shifted_${++n}`;return name;};
export const matchedStart=(leftKeys:readonly string[],within:{start:string}):string=>
  leftKeys.includes(within.start)?`${within.start}_matched`:within.start;

export function alignToPeriods(left:DataTable,right:DataTable,request:RelateRequest):{left:DataTable;right:DataTable;request:RelateRequest}{
  const within=request.within;
  if(!within)return {left,right,request};
  if(request.spelling||(request.rightOn&&request.rightOn!==request.on))
    throw new Error('A date matched to a period is related on columns both tables name alike, compared as written: '
      +'turn off allowing for spelling, and name the second table\'s key column as the first\'s, to match a date to a period.');
  const {date,end}=within,shift=request.shiftDays??0;
  const start=within.start,as=matchedStart(left.keys,within);
  if(!Number.isInteger(shift)||Math.abs(shift)>3660)throw new Error('Shift the date by a whole number of days, at most ten years either way.');
  if(!left.keys.includes(date))throw new Error(`The first table has no "${date}" column. Its columns are ${left.keys.join(', ')}.`);
  for(const c of [start,end])if(!right.keys.includes(c))
    throw new Error(`The second table has no "${c}" column. Its columns are ${right.keys.join(', ')}.`);
  if(as!==start&&left.keys.includes(as))throw new Error(`The first table already has a "${as}" column, which the matched period's start would take.`);
  const equal=[request.on.trim(),...(request.alsoOn??[]).map(k=>k.trim())].filter(k=>k&&k!==start);
  // A SECOND SHIFT ON ONE TABLE is named apart from the first, so a rainfall join after a temperature join keeps both
  // shifted dates (experiment 182): data_iniSE_shifted, then data_iniSE_shifted_2.
  const shifted=shift?shiftedName(left.keys,date):null;
  const group=(row:{key:Record<string,string>})=>equal.map(k=>normaliseName(row.key[k]??'',request.normalisation??DEFAULT_NORMALISATION)).join('\u001f');
  const periods=new Map<string,{from:number;to:number;start:string}[]>();
  for(const row of right.rows){
    const from=isoDate(row.key[start]??''),to=isoDate(row.key[end]??'');
    if(!Number.isFinite(from)||!Number.isFinite(to))continue;
    const g=group(row),list=periods.get(g)??[];
    if(!list.some(p=>p.start===row.key[start]))list.push({from,to,start:row.key[start]!});
    periods.set(g,list);
  }
  const rows=left.rows.map(row=>{
    const at=isoDate(row.key[date]??'');
    const when=Number.isFinite(at)?at+shift*DAY:NaN;
    const hits=Number.isFinite(when)?(periods.get(group(row))??[]).filter(p=>p.from<=when&&when<=p.to):[];
    if(hits.length>1)throw new Error(`${dateText(when)} falls inside ${hits.length} periods of the second table for `
      +`${equal.map(k=>row.key[k]).join(' · ')||'the same keys'}: ${hits.map(h=>h.start).join(' and ')}. Relating cannot `
      +'choose between them. Keep one row per period first, for example one satellite.');
    return {...row,key:{...row.key,...(shifted?{[shifted]:Number.isFinite(when)?dateText(when):''}:{}),[as]:hits[0]?.start??''}};
  });
  const keys=[...left.keys,...(shifted?[shifted]:[]),as];
  // The second table's start column takes the same name, so the relate below matches on it.
  const renamed=as===start?right:{...right,keys:[...right.keys,as],
    rows:right.rows.map(row=>({...row,key:{...row.key,[as]:row.key[start]??''}}))};
  return {left:{...left,keys,rows},right:renamed,request:{...request,alsoOn:[...(request.alsoOn??[]).filter(k=>k!==as),as]}};
}
/** A left key the right table had no row for. Reported, never defaulted. */
export interface RelateGap {key:string; rows:number}

/** WHAT THE PRACTITIONER DECIDED about the rows that did not match.
 *
 *  Settled 2026-10-28 on the practitioner's point that the join is a decision with downstream
 *  consequences and not a detail: *"What the user decides to do after that has downstream
 *  consequences."* So where anything is unmatched this is required, and the shape is
 *  `deduplicate_records`' review decision rather than a parameter -- a judgement recorded together
 *  with a signature of the data it was made about, so editing the data or changing the comparison
 *  lapses it instead of letting a stale answer ride on changed rows.
 *
 *  `keep` needs a `label`, and the practitioner types it. The project refuses to invent a stratum
 *  nobody measured; a stratum the practitioner NAMES is declared rather than invented, and it
 *  appears in the receipt under their own words. */
export interface UnmatchedDeclaration {
  decision:'drop'|'keep'|'empty';
  /** The category the kept rows carry. Required for `keep`, and refused where it is already a
   *  value the second table measured. */
  label?:string;
  reason?:string;
  /** `gapSignature` of the gap this was decided about. */
  signature:string;
}

/** THE SHAPE OF THE JOIN, as distinct keys on each side after normalisation.
 *
 *  Keys and not rows: a long table holds several rows per subject, so counting rows would say
 *  that 9 unmatched sub-districts are 18 unmatched things. The bar a practitioner reads is about
 *  subjects; the row counts are reported beside it. */
export interface RelateOverlap {
  leftOnly:number; matched:number; rightOnly:number;
  /** The unmatched left keys by their RAW spelling, with how many rows each -- what to go and look
   *  for in the file, which a folded key is not. */
  gaps:RelateGap[];
  /** Right keys no left row names, by raw spelling. A COUNT, never a measure: these keys have no
   *  row in the left table, so there is no number to add up for them. */
  rightOnlyKeys:string[];
}

/** WHAT AN INNER JOIN DOES TO ONE NUMERIC VARIABLE.
 *
 *  `share` is the decision-relevant figure, and it is exact rather than a heuristic: for any two
 *  variables, an inner join multiplies a rate of one over the other by exactly the ratio of their
 *  shares. Measured on Snow's Table VIII against the published boundaries, 0.612/0.682 = 0.8963,
 *  and 3.109 x 0.8963 = 2.787 per 1000 to three decimals.
 *
 *  So the panel states the effect on the figure the practitioner is about to compute without
 *  guessing a threshold and without being told which variable they mean as a denominator. And
 *  where the shares differ, that difference IS the epidemiological content: had both dropped in
 *  step the ratio would be unchanged and only its precision would suffer. */
export interface MeasureShare {
  measure:string;
  /** Total over every row the left table offered, and over the rows that matched. */
  all:number; related:number;
  /** `related / all`, or null where the variable totals nothing to divide by. */
  share:number|null;
}

export interface RelateResult {
  table:DataTable; related:number; dropped:number; gaps:RelateGap[];
  /** Under one row per match: the keys that matched several rows, and the rows that added. */
  several?:{keys:number; addedRows:number};
  /** Rows kept by a `keep` declaration, carrying the practitioner's own label. */
  kept:number;
  /** Distinct values of the brought column that actually landed, in first-seen order: what a
   *  practitioner needs to see before grouping by it. */
  values:string[];
  overlap:RelateOverlap;
  shares:MeasureShare[];
  normalisation:'exact'|'fuzzy';
  /** The decision this result was computed under, where one was needed. Carried so the receipt
   *  states it: the practitioner's choice is part of how the numbers were made. */
  declared?:{decision:'drop'|'keep'|'empty'; label?:string; reason?:string};
}

const DEFAULT_NORMALISATION='fuzzy' as const;

/** A signature of the gap a declaration was made about. Covers the comparison too, because
 *  changing it changes which rows are in the gap, and a decision made about nine missing keys is
 *  not a decision about none. The device `deduplicate_records` uses, for the same reason. */
export function gapSignature(gaps:RelateGap[],normalisation:'exact'|'fuzzy'):string{
  return signatureDigest(legacyGapSignature(gaps,normalisation));
}
/** THE GAP AS IT WAS SIGNED BEFORE 0.41.0: every unmatched key written out. Sixteen years of weekly cases left 58,401
 *  keys unmatched, a 1.75 MB signature per join, and seven joins overflowed the workflow's storage, so the decisions
 *  were lost on save (experiment 182). Kept only so a decision saved in that form still holds. */
export function legacyGapSignature(gaps:RelateGap[],normalisation:'exact'|'fuzzy'):string{
  return [normalisation,...gaps.map(g=>`${g.key}\u0000${g.rows}`).sort()].join('\u001f');
}
/** A short digest of the written-out gap: two 32-bit FNV-1a hashes with different seeds, and the length. It lapses
 *  whenever the gap changes, which is all a signature is for; it proves nothing about anyone's intent. */
export function signatureDigest(text:string):string{
  let a=0x811c9dc5,b=0x01000193^0x5bd1e995;
  for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,0x01000193)>>>0;b=Math.imul(b^c,0x5bd1e995)>>>0;b=(b^(b>>>15))>>>0;}
  return `gap:${text.length}:${a.toString(16).padStart(8,'0')}${b.toString(16).padStart(8,'0')}`;
}
/** Whether a saved decision was made about this gap, in either form. */
export const decisionMatches=(saved:string|undefined,plan:{signature:string;legacySignature?:()=>string}):boolean=>
  !!saved&&(saved===plan.signature||(!saved.startsWith('gap:')&&!!plan.legacySignature&&saved===plan.legacySignature()));

/** THE SHAPE OF A JOIN, WITHOUT COMMITTING TO ONE.
 *
 *  The practitioner, 2026-10-28: *"I expect the views to show up in a Quick Look dialog modal
 *  where the user can make a decision about the type of join. The modal dialog should also show
 *  the preview of the joined tables depending on the type of join selected and a Finalize button
 *  after the selection."*
 *
 *  So the computation splits in two. This one never refuses for a missing decision -- a dialog
 *  that cannot draw the thing being decided is no help -- and `relateTable` requires the decision,
 *  because a RUN that quietly picked one would be the behaviour this whole change is about. It is
 *  the device the table import already uses: show the before, show the after, commit on a press. */
export interface RelateShape {
  overlap:RelateOverlap;
  shares:MeasureShare[];
  normalisation:'exact'|'fuzzy';
  /** What a declaration about this gap must carry to still be about it. */
  signature:string;
  /** The same gap signed as before 0.41.0, computed only when a saved decision is in that form. */
  legacySignature?:()=>string;
  /** Distinct values of the brought column that landed, in first-seen order. */
  values:string[];
  /** The table each decision would produce. `keep` is null until the practitioner has named the
   *  category, because the application will not invent one to preview either. */
  previews:{drop:DataTable; keep:DataTable|null};
  /** Why the named category cannot be used, where it cannot. */
  labelRefusal:string|null;
  /** ALLOWING FOR SPELLING: each distinct name of the first key column, as compared, and how it matched. */
  matches?:{name:string; compared:string; match:LinkMatch}[];
}

interface RelatePlan {
  /** The key columns' names joined for a sentence, "site and date"; `keys` is each of them. */
  on:string; keys:string[]; bring:string; normalisation:'exact'|'fuzzy';
  /** The name the brought column is written under: `bring`, or the request's `bringAs`. */
  as:string;
  /** The key of a row of the FIRST table: with spelling allowed, its name stands for the second table's match. */
  keyOf:(row:{key:Record<string,string>})=>string;
  /** Each distinct name of the first key column and how it matched, with spelling allowed; and the column saying so. */
  matches?:Map<string,LinkMatch>; matchColumn?:string;
  /** Whether the column brought is the second table's value, and its unit. */
  bringsValue:boolean; bringsUnit?:string;
  /** THE BROUGHT COLUMNS THE SECOND TABLE DECLARES NUMERIC, other than its value, each with its unit (2026-12-10): a
   *  column the rules computed stays a number when brought. */
  numericBrought?:Record<string,string>;
  /** The second table's columns that hold counts (0.231 item 3): a count brought is still a count. */
  rightCounts?:string[];
  lookup:Map<string,string>;
  /** THE MORE COLUMNS brought, and for each key the distinct rows it matched: the brought value with theirs. */
  also:string[]; rowsOf?:Map<string,{value:string;extra:Record<string,string>}[]>;
  /** Under `several: 'each'`, every distinct value each key matched, in the second table's order. */
  lookupAll?:Map<string,string[]>;
  fold:(value:string)=>string;
  gaps:RelateGap[];
  overlap:RelateOverlap;
  shares:MeasureShare[];
  signature:string;
  values:string[];
  matched:number;
  left:DataTable;
}

/** ONE COLUMN OF A WIDE SECOND TABLE, BROUGHT BY ITS NAME (2026-11-30, group C of the pickers): a melted second table
 *  holds each subject once per column, so matching on the subject found several rows, and the only thing to bring was
 *  the value, a mix of every column. Asked for one of the file's columns, the second table is that column: its rows,
 *  the melt's key dropped, the value named after it. A column the file does not have is refused naming the ones it has. */
function asBrought(right:DataTable,request:RelateRequest):DataTable{
  const made=right.wide&&right.keys.includes(right.wide.measureKey)?right.wide.measureKey:undefined;
  const bring=request.bring.trim();
  if(!made||!bring)return right;
  const bringWide=!right.keys.includes(bring)||bring===made;
  // AND ALSO BRING, A WIDE FILE'S COLUMNS (table-4, 0.228 item 6): each one a key column of the rows kept, from the row
  // of the same subject under that column, and a number in the table's unit.
  const alsoWide=[...new Set((request.alsoBring??[]).map(c=>c.trim()).filter(c=>c&&c!==bring&&!right.keys.includes(c)))];
  if(!bringWide&&!alsoWide.length)return right;
  const columns=[...new Set(right.rows.map(r=>String(r.key[made]??'')))];
  const keys=right.keys.filter(k=>k!==made);
  const missing=[...(bringWide?[bring]:[]),...alsoWide].find(c=>!columns.includes(c));
  if(missing!==undefined)
    throw new Error(`The second table has no "${missing}" column. Its columns are ${[...keys,...columns].join(', ')}.`);
  // EACH RECORD'S OWN COLUMNS (Gemini's review of PR #45, 2026-12-13): the file's records put back together by
  // `wideRecords`, as the rules and the SQL read them, so a subject held twice is two records, each with its own values.
  // Every value a subject had under each column was crossed with every other, which made rows the file never held.
  const whole=wideRecords(right)!,recordOf=new Map<number,number>();
  whole.records.forEach((record,at)=>record.rows.forEach(i=>recordOf.set(i,at)));
  const under=whole.records.map(record=>new Map(record.rows.map(i=>{const row=right.rows[i]!;
    return [String(row.key[made]??''),row.value===null||row.value===undefined?'':String(row.value)] as const;})));
  const kept=bringWide?right.rows.flatMap((r,i)=>String(r.key[made]??'')===bring?[{r,at:recordOf.get(i)!}]:[])
    :whole.records.map((record,at)=>({r:right.rows[record.rows[0]!]!,at}));
  const rows=kept.map(({r,at})=>{
    const key=Object.fromEntries(Object.entries(r.key).filter(([k])=>k!==made));
    for(const c of alsoWide)key[c]=under[at]!.get(c)??'';
    return {...r,key};
  });
  const {wide:_wide,...rest}=right;
  const numeric=alsoWide.length?{numericKeys:{...right.numericKeys,...Object.fromEntries(alsoWide.map(c=>[c,right.unit??'']))}}:{};
  return {...rest,...numeric,keys:[...keys,...alsoWide],...(bringWide?{valueField:bring}:{}),rows,rowCount:rows.length};
}

/** Everything both entry points need, and every refusal that does not depend on the decision. */
function planRelate(left:DataTable,right:DataTable,request:RelateRequest):RelatePlan {
  right=asBrought(right,request);
  const keys=[request.on.trim(),...(request.alsoOn??[]).map(k=>k.trim()).filter(Boolean)].filter((k,i,all)=>all.indexOf(k)===i);
  const on=keys.join(' and '),bring=request.bring.trim();
  const normalisation=request.normalisation??DEFAULT_NORMALISATION;
  // WHICH COLUMN NAMES THE VARIABLES, defaulted rather than demanded. `wideDataTable` writes
  // `measureKey||'measure'`, so every table this application melted from a wide file has a key
  // column literally called `measure` unless the practitioner renamed it. Defaulting to it means
  // the shares appear without anybody configuring anything, and the dialog and the run agree
  // because they agree here rather than each guessing.
  const measureKey=request.measureKey?.trim()
    ||(left.keys.includes('measure')?'measure':undefined);
  if(!keys[0])throw new Error('Name the column both tables share.');
  if(!bring)throw new Error('Name the column to bring across.');
  // THE SECOND TABLE'S NAMES FOR THE SAME KEYS: its own first column where it names it differently, the rest alike.
  const rightKeys=[request.rightOn?.trim()||keys[0]!,...keys.slice(1)];
  for(const key of keys)if(!left.keys.includes(key))
    throw new Error(`The first table has no "${key}" column. Its columns are ${left.keys.join(', ')}.`);
  for(const key of rightKeys)if(!right.keys.includes(key))
    throw new Error(`The second table has no "${key}" column. Its columns are ${right.keys.join(', ')}.`);
  const spelling=request.spelling;
  const matchColumn=spelling?`${keys[0]} match`:undefined;
  if(matchColumn&&(left.keys.includes(matchColumn)||left.wide&&left.rows.some(r=>r.key[left.wide!.measureKey]===matchColumn)))
    throw new Error(`The first table already has a "${matchColumn}" column, which would say how each name matched. Rename it first.`);
  const bringsValue=!right.keys.includes(bring)&&bring===right.valueField;
  if(!right.keys.includes(bring)&&!bringsValue)
    throw new Error(`The second table has no "${bring}" column. Its columns are ${[...right.keys,right.valueField].join(', ')}.`);
  // The second table's spelling of a key IS something to bring where spelling was allowed: Fabala beside Falaba.
  if(keys.includes(bring)||(!spelling&&rightKeys.includes(bring)))
    throw new Error(`"${bring}" is a column being matched on, so bringing it across would add nothing.`);
  // THE FIRST TABLE'S OWN COLUMNS, a wide file's among them (PR #14's Copilot review): its "total" is a column of the file
  // though not a key of the melt, and a "total" brought beside it was overwritten by it when the records were rebuilt.
  const leftMade=left.wide&&left.keys.includes(left.wide.measureKey)?left.wide.measureKey:undefined;
  const leftColumns=new Set([...left.keys,...(leftMade?left.rows.map(r=>String(r.key[leftMade]??'')):[])]);
  const as=request.bringAs?.trim()||bring;
  if(leftColumns.has(as))
    throw new Error(`The first table already has a "${as}" column. Relating would give its rows two `
      +'values for one key, which is a table nobody can read.'
      +(as===bring?` Name what it is brought in as, such as "${bring}_related".`:''));
  if(measureKey&&!left.keys.includes(measureKey))
    throw new Error(`The first table has no "${measureKey}" column to read variable names from. `
      +`Its columns are ${left.keys.join(', ')}.`);
  if(measureKey&&keys.includes(measureKey))
    throw new Error(`"${measureKey}" is a column being matched on, so it does not name the table's variables.`);

  const also=[...new Set((request.alsoBring??[]).map(c=>c.trim()).filter(c=>c&&c!==bring))];
  for(const column of also){
    if(!right.keys.includes(column))
      throw new Error(`The second table has no "${column}" column. Its columns are ${right.keys.join(', ')}.`);
    if(keys.includes(column)||rightKeys.includes(column))
      throw new Error(`"${column}" is a column being matched on, so bringing it across would add nothing.`);
    if(leftColumns.has(column)||column===as)
      throw new Error(`The first table already has a "${column}" column. Relating would give its rows two values for one key, `
        +'which is a table nobody can read.');
  }
  const fold=(value:string)=>normaliseName(value,normalisation);
  // ONE KEY FROM SEVERAL COLUMNS: each folded, joined by a separator no folded cell contains. Empty where any part is,
  // because a row missing its date names no observation even if it names the monitor.
  // ALLOWING FOR SPELLING: each distinct name of the first table's key matched once to the second's spellings, and
  // the row then keyed by the match, so it meets that spelling exactly. No match is an empty key: an unmatched row.
  const matches=spelling?linkNames(left.rows.map(r=>r.key[keys[0]!]??''),right.rows.map(r=>r.key[rightKeys[0]!]??''),spelling):undefined;
  const keyFrom=(row:{key:Record<string,string>},names:string[],first?:(raw:string)=>string)=>{
    const parts=names.map((k,i)=>fold(i===0&&first?first(row.key[k]??''):row.key[k]??''));
    return parts.some(p=>!p)?'':parts.join('\u001f');};
  const keyOf=(row:{key:Record<string,string>})=>keyFrom(row,keys,matches&&(raw=>matches.get(raw)?.value??''));
  const rightKeyOf=(row:{key:Record<string,string>})=>keyFrom(row,rightKeys);
  const rawOf=(row:{key:Record<string,string>})=>keys.map(k=>row.key[k]??'').join(' · ');
  const rightRawOf=(row:{key:Record<string,string>})=>rightKeys.map(k=>row.key[k]??'').join(' · ');
  const broughtOf=(row:{key:Record<string,string>;value:number|null})=>
    bringsValue?(row.value===null?undefined:String(row.value)):row.key[bring];

  // THE RIGHT TABLE'S LOOKUP, keyed by the FOLDED key, and built before anything is joined so an
  // ambiguous key is reported as ambiguity rather than as a number that came out wrong.
  //
  // The ambiguity is checked against the folded key because the folding itself can create it: two
  // spellings differing only by punctuation become one key and may carry two different categories.
  // `area-join.ts` names this case `ambiguous-data-key` and checks it in the same place, for the
  // same reason.
  const lookup=new Map<string,string>();
  const all=new Map<string,string[]>();
  const spellings=new Map<string,Set<string>>();
  const ambiguous=new Map<string,Set<string>>();
  // AN EMPTY CELL IS ONE OF A KEY'S VALUES (the table stress tests, 2026-11-22): North's "4" and North's empty cell were
  // related as 4, a choice nobody made. A key whose only values are empty still brings nothing, as before.
  const emptyFor=new Set<string>();
  for(const row of right.rows){
    const raw=rightRawOf(row),value=broughtOf(row);
    if(value===undefined){const k=rightKeyOf(row);if(k&&bringsValue&&row.value===null){emptyFor.add(k);(spellings.get(k)??spellings.set(k,new Set()).get(k)!).add(raw);}continue;}
    const key=rightKeyOf(row);
    // A row whose key cell is empty names no subject. Skipped rather than matched against every
    // other empty cell, which would relate unrelated rows to one another.
    if(!key)continue;
    (spellings.get(key)??spellings.set(key,new Set()).get(key)!).add(raw);
    const list=all.get(key)??all.set(key,[]).get(key)!;
    if(!list.includes(value))list.push(value);
    const held=lookup.get(key);
    if(held===undefined){lookup.set(key,value);continue;}
    if(held!==value)(ambiguous.get(key)??ambiguous.set(key,new Set([held])).get(key)!).add(value);
  }
  // THE MORE COLUMNS, from the same rows: each key's distinct rows, as the brought value with theirs. A key whose rows
  // agree on the brought value but not on another column is as ambiguous, and is refused naming that column.
  const rowsOf=also.length?new Map<string,{value:string;extra:Record<string,string>}[]>():undefined;
  // A KEY WHOSE ONLY ROWS HAVE AN EMPTY VALUE brings its other columns too, beside the empty cell (PR #42 review: it was
  // matched below with no rows here, and building its row threw).
  if(rowsOf)for(const row of right.rows){
    const key=rightKeyOf(row);
    const value=broughtOf(row)??(key&&emptyFor.has(key)&&!lookup.has(key)&&row.value===null?'':undefined);
    if(value===undefined||!key)continue;
    const extra=Object.fromEntries(also.map(c=>[c,row.key[c]??'']));
    const list=rowsOf.get(key)??rowsOf.set(key,[]).get(key)!;
    if(!list.some(t=>t.value===value&&also.every(c=>t.extra[c]===extra[c])))list.push({value,extra});
  }
  if(rowsOf&&request.several!=='each')for(const [key,list] of rowsOf){
    if(list.length<2||ambiguous.has(key))continue;
    const column=also.find(c=>new Set(list.map(t=>t.extra[c])).size>1)!;
    const raws=[...(spellings.get(key)??new Set([key]))];
    throw new Error(`The second table gives "${raws[0]}" more than one "${column}": `
      +`${[...new Set(list.map(t=>t.extra[column]!))].map(v=>v===''?'an empty cell':`"${v}"`).join(' and ')}. `
      +'Relating cannot choose between them. Or, under Configure…, keep one row per match.');
  }
  for(const key of emptyFor){const held=lookup.get(key);if(held!==undefined)(ambiguous.get(key)??ambiguous.set(key,new Set([held])).get(key)!).add('');}
  if(ambiguous.size&&request.several!=='each'){
    const [key,clashing]=[...ambiguous.entries()][0];
    const raws=[...(spellings.get(key)??new Set([key]))];
    throw new Error(`The second table gives "${raws[0]}" more than one "${bring}": `
      +`${[...clashing].map(v=>v===''?'an empty cell':`"${v}"`).join(' and ')}`
      +(ambiguous.size>1?`, and ${ambiguous.size-1} other ${ambiguous.size===2?'key does':'keys do'} the same`:'')
      +`. Relating cannot choose between them, and choosing would put a value on these rows that `
      +`the table does not support. `
      +`Or, under Configure…, keep one row per match. `
      +(raws.length>1
        ?`Those rows are spelled ${raws.map(v=>`"${v}"`).join(' and ')} and are one key only because `
          +`"${on}" is compared with punctuation folded; comparing it exactly would keep them apart.`
        :`Check whether "${on}" identifies one row of the second table.`));
  }

  // A ROW WITH AN EMPTY VALUE IS A ROW (2026-12-10): a key whose only rows in the second table have an empty value is
  // matched, and brings an empty cell. It was counted with the keys the second table has no row for, so the step asked
  // whether to drop it or write a category in its place, where the table holds a row whose value is unknown (PSMSL's
  // Legaspi, 522, in 1994).
  for(const key of emptyFor)if(!lookup.has(key)){lookup.set(key,'');if(!all.has(key))all.set(key,['']);}

  // WHICH KEYS MATCH, before any row is built, so the decision is made against the gap and the
  // rows are constructed once with the answer known.
  const gapRows=new Map<string,number>();
  const leftKeys=new Set<string>();
  const matchedKeys=new Set<string>();
  const values:string[]=[];
  const seen=new Set<string>();
  let matched=0;
  for(const row of left.rows){
    const raw=rawOf(row);
    const key=keyOf(row);
    leftKeys.add(key);
    const value=lookup.get(key);
    if(value===undefined){gapRows.set(raw,(gapRows.get(raw)??0)+1);continue;}
    matchedKeys.add(key);matched++;
    if(!seen.has(value)){seen.add(value);values.push(value);}
  }
  const gaps:RelateGap[]=[...gapRows.entries()].map(([key,count])=>({key,rows:count}));

  // Reported before any decision is asked for: "no key matched at all" is a different fault from
  // "nine keys did not", and telling a practitioner to decide what to do with every row of their
  // table is not the message they need.
  // WHAT EACH SIDE HOLDS, a few of each, so the person sees the two kinds of key side by side (2026-11-20: DR
  // Congo's 1984 census named KIVU and SHABA beside today's North Kivu and Haut-Katanga, and the message said only
  // that nothing matched).
  if(!matched){
    const some=(raws:Iterable<string>)=>{const all=[...new Set([...raws].filter(Boolean))];
      return all.length?all.slice(0,4).map(v=>`"${v}"`).join(', ')+(all.length>4?` and ${all.length-4} more`:''):'only empty cells';};
    const rightOnName=rightKeys.join(' and ');
    throw new Error(`No key in the first table's "${on}" column appears in the second table's "${rightOnName}", so `
      +`nothing could be related. The first table holds ${some(left.rows.map(rawOf))}; `
      +`the second holds ${some(right.rows.map(rightRawOf))}. Check that the two columns hold the same kind of key`
      +(normalisation==='exact'?', or compare them with punctuation folded.':'.'));
  }

  // WHAT THE JOIN DOES TO EACH NUMERIC VARIABLE, over the rows that MATCHED. Independent of the
  // decision, because that is the comparison the decision is made against: under `keep` the result
  // totals the whole left table again, and the share still says what dropping would have cost.
  const variableOf=(key:Record<string,string>)=>measureKey?key[measureKey]??'':left.valueField;
  const totals=new Map<string,{all:number;related:number}>();
  const add=(name:string,field:'all'|'related',value:number|null)=>{
    const held=totals.get(name)??{all:0,related:0};
    if(value!==null)held[field]+=value;
    totals.set(name,held);
  };
  for(const row of left.rows){
    add(variableOf(row.key),'all',row.value);
    if(lookup.has(keyOf(row)))add(variableOf(row.key),'related',row.value);
  }
  const shares:MeasureShare[]=[...totals.entries()].map(([measure,t])=>
    ({measure,all:t.all,related:t.related,share:t.all?t.related/t.all:null}));

  const rightOnly=[...lookup.keys()].filter(key=>!leftKeys.has(key));
  const overlap:RelateOverlap={
    leftOnly:new Set(left.rows.filter(row=>!lookup.has(keyOf(row))).map(keyOf)).size,
    matched:matchedKeys.size,
    rightOnly:rightOnly.length,
    gaps,
    rightOnlyKeys:rightOnly.map(key=>[...(spellings.get(key)??new Set([key]))][0]),
  };
  // ONE ROW PER MATCH with more columns: a row for each distinct row matched, not each distinct value.
  const each=rowsOf?new Map([...rowsOf].map(([k,list])=>[k,list.map(t=>t.value)])):all;
  return {on,keys,bring,as,normalisation,keyOf,lookup,also,...(rowsOf?{rowsOf}:{}),...(request.several==='each'?{lookupAll:each}:{}),fold,gaps,overlap,shares,...(matches?{matches,matchColumn}:{}),
    bringsValue,...(right.unit?{bringsUnit:right.unit}:{}),...(right.counts?.length?{rightCounts:right.counts}:{}),
    ...(()=>{const n=Object.fromEntries([bring,...also].filter(c=>c!==right.valueField&&right.numericKeys&&c in right.numericKeys)
      .map(c=>[c,right.numericKeys![c]!]));return Object.keys(n).length?{numericBrought:n}:{};})(),
    signature:gapSignature(gaps,normalisation),values,matched,left};
}

/** HOW A NAME MATCHED, as the match column says it: a blank name has none to match. */
export function matchWords(m:LinkMatch|undefined):string{
  if(!m)return 'no name';
  if(m.decided)return m.value?'decided':'decided none';
  return m.outcome==='spelling'&&m.score!==undefined?`${LINK_WORDS.spelling} (${m.score.toFixed(2)})`:LINK_WORDS[m.outcome];
}

/** The rows a decision produces, in the left table's own order. `label` undefined is the inner
 *  join; a label keeps the unmatched rows under it. */
function buildRows(plan:RelatePlan,label:string|undefined):DataTable {
  const {left,as,lookup,keyOf,matches,matchColumn,keys,also,rowsOf}=plan;
  const none=Object.fromEntries(also.map(c=>[c,'']));
  const how=(row:{key:Record<string,string>}):Record<string,string>=>matchColumn?{[matchColumn]:matchWords(matches!.get(row.key[keys[0]!]??''))}:{};
  const rows:DataTable['rows']=[];
  for(const row of left.rows){
    const value=lookup.get(keyOf(row));
    if(value===undefined){
      if(label===undefined)continue;
      rows.push({key:{...row.key,[as]:label,...none,...how(row)},value:row.value});
      continue;
    }
    if(rowsOf){
      const list=rowsOf.get(keyOf(row))!;
      for(const t of plan.lookupAll?list:list.slice(0,1))rows.push({key:{...row.key,[as]:t.value,...t.extra,...how(row)},value:row.value});
      continue;
    }
    // ONE ROW PER MATCH, where asked: the row repeated, once for each value its key matched.
    for(const each of plan.lookupAll?.get(keyOf(row))??[value])rows.push({key:{...row.key,[as]:each,...how(row)},value:row.value});
  }
  // THE SECOND TABLE'S VALUE, BROUGHT AS A NUMBER (2026-11-09): declared numeric with its unit, so a rate can divide by
  // it. A category is still text, and so is a value kept with a word for the unmatched. A NUMBER THE PRACTITIONER NAMES
  // (Hagelloch, experiment 200): a child nobody names as infector infected no one recorded, so a count brought from a
  // grouping by infector is 0 for them, not unknown. Typed and recorded as theirs, and the column stays a number.
  // KEPT WITH THE VALUE EMPTY (2026-12-10): the cell is empty, as a left join leaves it, and the column stays a number.
  // A COLUMN THE SECOND TABLE DECLARES NUMERIC, other than its value (2026-12-10), is brought as a number with its unit,
  // on the same terms: the first column brought carries a kept row's category, the others nothing.
  const numberLabel=label===undefined||label===''||isNumberLabel(label);
  const brought=Object.entries(plan.numericBrought??{}).filter(([c])=>c!==plan.bring||numberLabel)
    .map(([c,unit])=>[c===plan.bring?as:c,unit] as const);
  const declared={...(plan.bringsValue&&numberLabel?{[as]:plan.bringsUnit??''}:{}),...Object.fromEntries(brought)};
  const numeric=Object.keys(declared).length?{numericKeys:{...left.numericKeys,...declared}}:{};
  // A COUNT BROUGHT STAYS A COUNT (0.231 item 3), where it is brought as a number.
  const countsBrought=[...(plan.bringsValue&&numberLabel&&plan.rightCounts?.includes(plan.bring)?[as]:[]),
    ...Object.keys(plan.numericBrought??{}).filter(c=>(c!==plan.bring||numberLabel)&&plan.rightCounts?.includes(c)).map(c=>c===plan.bring?as:c)];
  const counts=[...new Set([...(left.counts??[]),...countsBrought])];
  return {...left,...numeric,...(counts.length?{counts}:{}),keys:[...left.keys,as,...also,...(matchColumn?[matchColumn]:[])],rows,rowCount:rows.length,
    missingValueCount:rows.filter(row=>row.value===null).length};
}

/** Whether a kept label is itself a number, written as one: then the unmatched rows carry that number. */
export const isNumberLabel=(label:string):boolean=>/^-?\d+(\.\d+)?$/.test(label.trim());

/** Why a named category cannot be used, or null. Shared so the dialog refuses before Finalize
 *  rather than after, and a run refuses the same way for the same reason. */
function labelRefusalFor(plan:RelatePlan,label:string|undefined):string|null {
  if(label===undefined)return null;
  if(!label.trim())
    return 'Keeping the unmatched rows needs a name for the category they carry. Nothing here will '
      +'invent one: a stratum the data never measured has to be your words, so that a reader of '
      +`the table can see that "${plan.bring}" was not observed for those rows.`;
  if(plan.values.includes(label.trim()))
    return `"${label.trim()}" is already a "${plan.bring}" the second table measured, so the `
      +`unmatched rows would join a stratum that was observed. Name them something that is not `
      +`${plan.values.map(v=>`"${v}"`).join(' or ')}.`;
  return null;
}

/** ONE RELATE, SEVERAL SHIFTS (experiment 185). The Brazil lag workflows copied one Relate per lag and lead; this
 *  brings the second table's column once per shift, as one column each, onto the first table's rows.
 *
 *  **Every row is kept.** A row with no value at a shift keeps that shift's column EMPTY, and the empty count is
 *  stated per shift. Dropping instead would make each shift drop the others' rows, and the models fitted downstream
 *  would no longer each rest on their own weeks -- which is what the separate Relates gave, and what Regression keeps
 *  by leaving out, per model, the rows whose exposure is empty. So the unmatched decision a single shift asks for is
 *  not asked here: nothing is dropped, and what is empty is counted rather than filled.
 *
 *  Bounded, as experiment 185 requires: the list is checked whole before anything is matched -- whole days, none
 *  repeated, and a period to match against. No cap on how many: 24 was chosen, not measured, and on 2026-11-07 the
 *  sixteen-year Brazil size (77,740 rows) took about 0.5 s per shift here and 0.07 s per model in Regression, linear to
 *  384 shifts (3.5 minutes, in Node), with nothing failing. A list is bounded by its days: whole, distinct, within ten
 *  years either way. Experiment 185. */
export interface ShiftColumn {column:string; shiftDays:number; matched:number; empty:number}
export const shiftColumnName=(bring:string,shiftDays:number)=>`${bring}_${shiftDays>0?'+':''}${shiftDays}d`;
/** EACH SHIFT'S COLUMN, KEPT FOR THE TWO TABLES IT CAME FROM (the gating audit, 2026-12-04): Relate's dialog plans
 *  the join again on every change, and every shift was aligned and planned again each time, so with seven shifts over
 *  sixteen years of weeks a value typed took two to four seconds. A shift already planned for the same two tables and
 *  the same request is read back; only a new one is planned. Held by the tables themselves, so it goes when they do. */
const shiftColumns=new WeakMap<DataTable,WeakMap<DataTable,Map<string,string[]>>>();
function shiftColumnFor(left:DataTable,right:DataTable,request:RelateRequest,d:number,plan:()=>string[]):string[]{
  let byRight=shiftColumns.get(left);if(!byRight)shiftColumns.set(left,byRight=new WeakMap());
  let byRequest=byRight.get(right);if(!byRequest)byRight.set(right,byRequest=new Map());
  const key=`${d}\u0000${JSON.stringify(request)}`;
  let out=byRequest.get(key);if(!out)byRequest.set(key,out=plan());
  return out;
}

export function relateAtShifts(left:DataTable,right:DataTable,request:RelateRequest,shifts:readonly number[]):
  {table:DataTable;columns:ShiftColumn[]}{
  const given=right;
  right=asBrought(right,request);
  if(!request.within)throw new Error('Several shifts need a date matched to a period: choose the date and the period first.');
  if(!shifts.length)throw new Error('Give at least one shift.');
  for(const d of shifts)if(!Number.isInteger(d)||Math.abs(d)>3660)
    throw new Error(`Each shift is a whole number of days, at most ten years either way; ${d} is not.`);
  const twice=shifts.find((d,i)=>shifts.indexOf(d)!==i);
  if(twice!==undefined)throw new Error(`The shift ${twice} days is listed twice.`);
  const bring=request.bring.trim();
  const columns:ShiftColumn[]=[];
  const values=shifts.map(d=>{
    const name=shiftColumnName(bring,d);
    if(left.keys.includes(name))throw new Error(`The first table already has a "${name}" column.`);
    const out=shiftColumnFor(left,given,request,d,()=>{
      const aligned=alignToPeriods(left,right,{...request,shiftDays:d});
      const plan=planRelate(aligned.left,aligned.right,aligned.request);
      return aligned.left.rows.map(row=>plan.lookup.get(plan.keyOf(row))??'');});
    const matched=out.filter(v=>v!=='').length;
    columns.push({column:name,shiftDays:d,matched,empty:out.length-matched});
    return out;
  });
  const keys=[...left.keys,...columns.map(c=>c.column)];
  const rows=left.rows.map((row,i)=>({...row,key:{...row.key,...Object.fromEntries(columns.map((c,j)=>[c.column,values[j]![i]!]))}}));
  return {table:{...left,keys,rows,rowCount:rows.length,
    // A RELATE AFTER A RELATE keeps the first one's shifts: the rain's beside the temperature's (found 2026-11-07,
    // when the second replaced the first's and the models lost their shift).
    columnShifts:{...left.columnShifts,...Object.fromEntries(columns.map(c=>[c.column,c.shiftDays]))}},columns};
}

export function relateShape(left:DataTable,right:DataTable,request:RelateRequest):RelateShape {
  right=asBrought(right,request);
  ({left,right,request}=alignToPeriods(left,right,request));
  const plan=planRelate(left,right,request);
  // KEPT WITH THE VALUE EMPTY (2026-12-10): every row stays, the brought cell empty, as a left join leaves it.
  const label=request.unmatched?.decision==='keep'?request.unmatched.label:request.unmatched?.decision==='empty'?'':undefined;
  const refusal=request.unmatched?.decision==='empty'?null:labelRefusalFor(plan,label);
  return {overlap:plan.overlap,shares:plan.shares,normalisation:plan.normalisation,
    signature:plan.signature,legacySignature:()=>legacyGapSignature(plan.gaps,plan.normalisation),values:plan.values,
    previews:{drop:buildRows(plan,undefined),
      keep:label!==undefined&&!refusal?buildRows(plan,label.trim()):null},
    labelRefusal:refusal,
    ...(plan.matches?{matches:[...plan.matches].map(([name,match])=>({name,compared:linkKey(name,request.spelling!.dropWords),match}))}:{})};
}

export function relateTable(left:DataTable,right:DataTable,request:RelateRequest):RelateResult {
  right=asBrought(right,request);
  ({left,right,request}=alignToPeriods(left,right,request));
  const plan=planRelate(left,right,request);
  const {gaps,signature,normalisation}=plan;

  // THE DECISION, required where anything is unmatched. Not a default: the practitioner said the
  // choice has downstream consequences, and an application that picks for them has made the choice
  // invisible at the one place it is cheap to see.
  const declared=gaps.length?request.unmatched:undefined;
  if(gaps.length&&!declared)
    throw new Error(`${gaps.length} key${gaps.length===1?'':'s'} in the first table `
      +`${gaps.length===1?'has':'have'} no row in the second: `
      +`${gaps.slice(0,4).map(g=>`"${g.key}"`).join(', ')}`
      +(gaps.length>4?`, and ${gaps.length-4} more`:'')
      +`. Under Decisions in Configure…, say whether to drop those rows, keep them under a category you name, `
      +`or keep them with the value left empty, because each gives different totals and the result cannot be read for which you got.`);
  if(declared&&!decisionMatches(declared.signature,{signature,legacySignature:()=>legacyGapSignature(gaps,normalisation)}))
    throw new Error('The data or the key comparison changed since you decided what to do with the '
      +'unmatched rows, so that decision no longer describes this gap. Open Configure… and decide '
      +'again.');

  const label=declared?.decision==='keep'?(declared.label??''):declared?.decision==='empty'?'':undefined;
  const refusal=declared?.decision==='empty'?null:labelRefusalFor(plan,label);
  if(refusal)throw new Error(refusal);

  const table=buildRows(plan,label===undefined?undefined:label.trim());
  // How many keys matched several rows, and the rows that added: said, since the table now has more rows than the first.
  const multiple=plan.lookupAll?[...new Set(left.rows.map(plan.keyOf))].map(k=>plan.lookupAll!.get(k)?.length??0).filter(n=>n>1):[];
  const several=plan.lookupAll?{keys:multiple.length,
    addedRows:left.rows.reduce((n,row)=>n+Math.max(0,(plan.lookupAll!.get(plan.keyOf(row))?.length??1)-1),0)}:undefined;
  const values=label===undefined||declared?.decision==='empty'?plan.values:[...plan.values,label.trim()];
  return {table,related:plan.matched,
    dropped:label===undefined?left.rows.length-plan.matched:0,
    kept:label===undefined?0:left.rows.length-plan.matched,
    gaps,values,overlap:plan.overlap,shares:plan.shares,normalisation,...(several?{several}:{}),
    declared:declared?{decision:declared.decision,
      ...(declared.label?{label:declared.label.trim()}:{}),
      ...(declared.reason?{reason:declared.reason}:{})}:undefined};
}

/** THE KEPT ROWS, AS THE RECEIPT SAYS THEM: under the category named, or with the value empty, which names none (PR #42
 *  review: said as kept as "undefined"). Empty when nothing was kept. */
export function keptSaid(result:Pick<RelateResult,'kept'|'declared'>):string{
  if(!result.kept)return '';
  return result.declared?.decision==='empty'
    ?`, ${result.kept} kept with the value empty at the practitioner’s declared choice`
    :`, ${result.kept} kept as “${result.declared?.label??''}” at the practitioner’s declared choice, a category the second table never measured`;
}

/** WHAT THE STEP DID, kept on the run so the step itself can show it.
 *
 *  `RelateResult` computed all four numbers from the first day and displayed none of them: the
 *  table travelled on and the counts went into the N3 receipt, which is the one surface this
 *  project has already agreed nobody reads for this purpose. So a relate whose second table was
 *  missing a third of the keys produced a table that looked complete, because the rows that left
 *  left quietly.
 *
 *  THAT IS THE DIFFERENCE FROM PANDAS, and it is why the panel leads with the count rather than
 *  the data. A left join in pandas keeps the unmatched row and writes NaN into the brought
 *  column, so the table itself tells you; this application drops the row and reports it, which
 *  is the better default for a stratification and the worse one for a reader who only looks at
 *  the result. The report is therefore not optional.
 *
 *  The labels of the two tables are NOT here. A node's label belongs to the workflow and is
 *  editable after the run; resolving it from the edges at the moment of display keeps one answer
 *  rather than two that can disagree. */
export interface RelateOutcome {
  /** The key columns for a sentence, "site and date"; `keys` names each. */
  on:string; keys:string[]; bring:string;
  /** Rows the left table brought in: `related + dropped`, stated rather than derived, because it
   *  is the denominator the other two numbers mean something against. */
  offered:number;
  related:number; dropped:number; gaps:RelateGap[]; values:string[];
  /** The left table's own columns, in its order. With `bring`, this is the whole of the result's
   *  key columns and says which table each came from -- what pandas writes as an `_x`/`_y`
   *  suffix, said in words because here only one column crosses over. */
  carried:string[];
  /** Rows kept under a declared category rather than dropped. */
  kept:number;
  /** Where a date was matched to the period containing it, and by how many days it was shifted first. */
  within?:{date:string; start:string; end:string}; shiftDays?:number;
  /** The shape of the join and what it did to each numeric variable, so the step can draw the bar
   *  and the shares without recomputing them. */
  overlap:RelateOverlap;
  shares:MeasureShare[];
  normalisation:'exact'|'fuzzy';
  declared?:{decision:'drop'|'keep'|'empty'; label?:string; reason?:string};
}

/** THE MULTIPLIER A DROP PUTS ON A RATE, exactly.
 *
 *  For any two variables, an inner join multiplies a rate of one over the other by the ratio of
 *  their retained shares. Measured on Snow's Table VIII against the published boundaries:
 *  0.612/0.682 = 0.8963, and 3.109 x 0.8963 = 2.787 per 1000 to three decimals.
 *
 *  So the panel states the effect on the figure the practitioner is about to compute without
 *  guessing a threshold and without being told which variable they mean as a denominator. Null
 *  where either share is unknown or the denominator's is zero -- there is no multiplier then, and
 *  a 1 would read as "no effect". */
export function rateMultiplier(shares:MeasureShare[],numerator:string,denominator:string):number|null{
  const of=(name:string)=>shares.find(s=>s.measure===name)?.share??null;
  const n=of(numerator),d=of(denominator);
  return n===null||d===null||d===0?null:n/d;
}

/** The outcome of a relate, as the run records it. Separate from `relateTable` so the computation
 *  returns the table it computed and nothing about how it will be displayed. */
export function relateOutcome(left:DataTable,request:RelateRequest,result:RelateResult):RelateOutcome{
  const keys=[request.on.trim(),...(request.alsoOn??[]).map(k=>k.trim()).filter(Boolean),...(request.within?[matchedStart(left.keys,request.within)]:[])]
    .filter((k,i,all)=>all.indexOf(k)===i);
  const shifted=request.within&&request.shiftDays?[shiftedName(left.keys,request.within.date)]:[];
  return {on:keys.join(' and '),keys,bring:request.bring.trim(),
    offered:left.rows.length,related:result.related,dropped:result.dropped,kept:result.kept,
    gaps:result.gaps,values:result.values,carried:[...left.keys,...shifted],
    ...(request.within?{within:request.within,shiftDays:request.shiftDays??0}:{}),
    overlap:result.overlap,shares:result.shares,normalisation:result.normalisation,
    ...(result.declared?{declared:result.declared}:{}),
    // UNDER ONE ROW PER MATCH, how many keys matched several rows and the rows that added: the sentence said them and the
    // run's record did not (experiment 208, 2026-11-12, found by the lab's MERS check).
    ...(result.several?{several:result.several}:{})};
}

const rounded=(share:number)=>`${(share*100).toFixed(1)}%`;

/** The sentences a relate is entitled to contribute to a write-up, in the practitioner's units.
 *
 *  PURPOSE (2) IS WHY THE SHARES ARE STATED AS SHARES. The identity is reversible: a rate of one
 *  variable over another is multiplied by the ratio of their retained shares, so a reader who
 *  expected one figure and is looking at another can divide and find out which join produced what
 *  they have. Stated as the general identity rather than enumerated pair by pair, because with
 *  more than two variables there are more pairs than a note can carry and the division is one
 *  step; the pair is worked explicitly where there are exactly two, which is the epidemiological
 *  case and saves the reader doing it.
 *
 *  Takes the pieces rather than a `RelateResult`, because the dialog shows the note that WOULD be
 *  machined for the decision being considered, and nothing is committed at that point. A
 *  `RelateOutcome` satisfies this structurally, so the run passes its own. */
export interface MachinedNoteInput {
  on:string; bring:string; normalisation:'exact'|'fuzzy';
  overlap:RelateOverlap; shares:MeasureShare[];
  declared?:{decision:'drop'|'keep'|'empty'; label?:string; reason?:string};
}

export function machinedNotes(view:MachinedNoteInput,tables:{left:string;right:string}):MachinedNote[]{
  const {on,bring,normalisation,overlap,shares,declared}=view;
  const compared=normalisation==='fuzzy'
    ?'comparing keys with punctuation and case folded'
    :'comparing keys exactly, after trimming';
  const notes:MachinedNote[]=[{section:'Methods',kind:'machined',
    text:`${bring} was brought from ${tables.right} onto the rows of ${tables.left}, matched on `
      +`${on}, ${compared}. ${overlap.matched} ${on} value`
      +`${overlap.matched===1?'':'s'} appeared in both tables`
      +(overlap.leftOnly?`, ${overlap.leftOnly} only in ${tables.left}`:'')
      +(overlap.rightOnly?`, ${overlap.rightOnly} only in ${tables.right}`:'')
      +(declared
        ?declared.decision==='drop'
          ?`. The rows whose ${on} was absent from ${tables.right} were excluded`
            +(declared.reason?` (${declared.reason})`:'')+'.'
          :declared.decision==='empty'?`. The rows whose ${on} was absent from ${tables.right} were retained, `
            +`${bring} left empty`+(declared.reason?` (${declared.reason})`:'')+'.'
          :`. The rows whose ${on} was absent from ${tables.right} were retained and recorded as `
            +`\u201c${declared.label}\u201d, a category ${tables.right} does not measure`
            +(declared.reason?` (${declared.reason})`:'')+'.'
        :'. No row was excluded.')}];

  if(!overlap.gaps.length||declared?.decision==='keep'||declared?.decision==='empty')return notes;

  // WHAT THE EXCLUSION COST, and only where rows actually left: a second Methods sentence, the
  // one an epidemiology paper carries as "n were excluded because ..., leaving N". A share of
  // 100% stated at all would train a reader to skip it.
  const measured=shares.filter(s=>s.share!==null) as (MeasureShare&{share:number})[];
  const partial=measured.filter(s=>s.share<1);
  if(!partial.length)return notes;
  // QUOTED INDIVIDUALLY, because a key can contain a comma and in this example every one of the
  // nine does: `St. Saviour, Southwark` in a comma-joined list reads as two keys, and the reader
  // cannot tell where one ends. Found 2026-10-28 by printing the note on the real data.
  const named=overlap.gaps.slice(0,6).map(g=>`\u201c${g.key}\u201d`).join(', ')
    +(overlap.gaps.length>6?`, and ${overlap.gaps.length-6} more`:'');
  // BOTH DIRECTIONS, because nothing here knows which variable the practitioner means as the
  // numerator and stating one would privilege it. Order of appearance is not a claim about which
  // rate matters: on Snow's table it would have offered population over deaths, 1.1157, where the
  // figure anybody is reading is the mortality rate, 0.8963.
  const pair=measured.length===2
    ?(():string=>{
        const [a,b]=measured;
        if(!a.share||!b.share)return '';
        const forward=a.share/b.share;
        if(Math.abs(forward-1)<0.0005)
          return ` A rate of either over the other is unchanged, so the exclusion costs precision `
            +'rather than moving the estimate.';
        return ` A rate of ${a.measure} over ${b.measure} computed on this table is `
          +`${forward.toFixed(4)} times its value over the whole of ${tables.left}, and a rate of `
          +`${b.measure} over ${a.measure} is ${(1/forward).toFixed(4)} times its value, because `
          +'the two do not fall in step.';
      })()
    :' A rate of any one of these variables over another, computed on this table, is multiplied by '
      +'the ratio of their retained shares.';
  notes.push({section:'Methods',kind:'machined',
    text:`${overlap.gaps.length} ${on} value${overlap.gaps.length===1?'':'s'} present in `
      +`${tables.left} had no row in ${tables.right} (${named}) and the corresponding rows are `
      +`absent from this analysis. Of the totals ${tables.left} holds, `
      +partial.map(s=>`${rounded(s.share)} of ${s.measure} (${s.related.toLocaleString()} of `
        +`${s.all.toLocaleString()})`).join(' and ')
      +` ${partial.length===1?'is':'are'} retained.${pair}`});
  return notes;
}

/** THE RECEIPT, as N3, beside the computation that earned it.
 *
 *  Built here rather than in `core.ts` for two reasons. A release declares the ontology terms its
 *  own module asserts and the gate checks that, which is the mechanical one. The other is that
 *  these facts ARE the computation's account of itself: the counts, the comparison, the
 *  practitioner's decision and what the join did to each variable.
 *
 *  WHY IT EXISTS AT ALL, which is a defect found on 2026-10-28. `receiptText` prints a computation
 *  receipt's `input`, and this widget had only ever set `method` -- so every count it computed
 *  from its first release reached the Inspector and reached the evidence not at all. A browser
 *  test asserting the practitioner's choice was in the receipt is what found it.
 *
 *  `fw:retainedShare` is the part worth machine reading. An inner join multiplies a rate of one
 *  variable over another by exactly the ratio of their retained shares, and that identity runs
 *  backwards: somebody holding a figure they did not expect can divide and name the join that
 *  produced it, outside this application, later, from the receipt alone. */
/** THE RECEIPT FOR SEVERAL SHIFTS: what was matched on, what was brought, and per shift its column, its shift and its
 *  matched and empty counts -- enough to recompute every column. */
export function relateShiftsReceiptFacts(request:RelateRequest,offered:number,columns:readonly ShiftColumn[],
  context:{runId:string; nodeId:string}):string{
  const quote=(value:string)=>JSON.stringify(value);
  const entity=`<urn:fieldwork:run:${context.runId}:output:${context.nodeId}>`;
  const keys=[request.on,...(request.alsoOn??[])].filter(Boolean);
  return `@prefix fw: <urn:fieldwork:>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`
    +`${entity} a fw:TableRelate;\n`
    +keys.map(k=>`  fw:matchedOn ${quote(k)};\n`).join('')
    +`  fw:broughtColumn ${quote(request.bring)};\n`
    +(request.bringAs?.trim()&&request.bringAs.trim()!==request.bring.trim()?`  fw:broughtAs ${quote(request.bringAs.trim())};\n`:'')
    +(request.within?`  fw:matchedWithinPeriod ${quote(`${request.within.date} between ${request.within.start} and ${request.within.end}`)};\n`:'')
    +`  fw:keyComparison ${quote((request.normalisation??DEFAULT_NORMALISATION)==='fuzzy'?'punctuation-folded':'exact')};\n`
    +`  fw:offeredRowCount "${offered}"^^xsd:integer`
    +columns.map(c=>`;\n  fw:shiftedColumn [ a fw:ShiftedColumn; fw:columnName ${quote(c.column)}; `
      +`fw:dateShiftDays "${c.shiftDays}"^^xsd:integer; fw:relatedRowCount "${c.matched}"^^xsd:integer; `
      +`fw:emptyRowCount "${c.empty}"^^xsd:integer ]`).join('')
    +'.\n';
}

export function relateReceiptFacts(
  outcome:RelateOutcome,
  notes:MachinedNote[],
  context:{runId:string; nodeId:string},
):string{
  const quote=(value:string)=>JSON.stringify(value);
  const entity=`<urn:fieldwork:run:${context.runId}:output:${context.nodeId}>`;
  return `@prefix fw: <urn:fieldwork:>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`
    +`${entity} a fw:TableRelate;\n`
    // ONE fw:matchedOn PER KEY COLUMN, as the tables spell it: rows relate where all of them agree.
    +(outcome.keys??[outcome.on]).map(k=>`  fw:matchedOn ${quote(k)};\n`).join('')
    +`  fw:broughtColumn ${quote(outcome.bring)};\n`
    // A DATE WITHIN A PERIOD: which date, which span, and the shift, so the lag a row was matched at can be recomputed.
    +(outcome.within?`  fw:matchedWithinPeriod ${quote(`${outcome.within.date} between ${outcome.within.start} and ${outcome.within.end}`)};\n`
      +`  fw:dateShiftDays "${outcome.shiftDays??0}"^^xsd:integer;\n`:'')
    +`  fw:keyComparison ${quote(outcome.normalisation==='fuzzy'?'punctuation-folded':'exact')};\n`
    +`  fw:offeredRowCount "${outcome.offered}"^^xsd:integer;\n`
    +`  fw:relatedRowCount "${outcome.related}"^^xsd:integer;\n`
    +`  fw:droppedRowCount "${outcome.dropped}"^^xsd:integer;\n`
    +`  fw:keptRowCount "${outcome.kept}"^^xsd:integer`
    +outcome.gaps.map(gap=>`;\n  fw:unmatchedKey ${quote(gap.key)}`).join('')
    +(outcome.declared
      ?`;\n  fw:unmatchedDecision ${quote(outcome.declared.decision)}`
        +(outcome.declared.label?`;\n  fw:declaredCategory ${quote(outcome.declared.label)}`:'')
        +(outcome.declared.reason?`;\n  fw:decisionReason ${quote(outcome.declared.reason)}`:'')
      :'')
    +outcome.shares.map(share=>`;\n  fw:retainedShare [ a fw:VariableShare; `
      +`fw:ofVariable ${quote(share.measure)}; `
      +`fw:offeredTotal "${share.all}"^^xsd:decimal; `
      +`fw:relatedTotal "${share.related}"^^xsd:decimal`
      +(share.share===null?'':`; fw:retainedFraction "${share.share.toFixed(6)}"^^xsd:decimal`)
      +' ]').join('')
    +notes.map(note=>`;\n  fw:machinedNote [ a fw:MachinedNote; `
      +`fw:noteSection ${quote(note.section)}; fw:noteText ${quote(note.text)} ]`).join('')
    +'.\n';
}

/** THE KEY COLUMNS TO RELATE ON, PROPOSED FROM THEIR VALUES (2026-11-22): the first of `columnMatches`, the pair sharing
 *  most values; where none shares any, codes facing names said. A proposal: the person chooses. */
export interface KeyProposal {on:string; rightOn:string; linked:number; leftDistinct:number; rightDistinct:number}
export interface KeyProposalResult {proposal?:KeyProposal; codesAndNames?:{codes:string;names:string}}
export function proposeRelateKeys(left:DataTable,right:DataTable,normalisation:'exact'|'fuzzy'='fuzzy'):KeyProposalResult{
  const best=columnMatches(left,right,normalisation)[0];
  if(best)return {proposal:{on:best.first,rightOn:best.second,linked:best.shared,leftDistinct:best.firstDistinct,rightDistinct:best.secondDistinct}};
  const codes=codesFacingNames(left,right);
  return codes?{codesAndNames:codes}:{};
}
