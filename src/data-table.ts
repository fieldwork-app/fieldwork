/** Long-format tabular input: rows identified by declared key fields, carrying one declared
 *  value field. A table has no geometry and no CRS; see docs/experiments/48-tabular-input.md. */
import type {Scalar} from './types.js';
import {readDateIn,type ColumnDateForm} from './date-forms.js';

/** The parsed-CSV shape this module needs, declared locally rather than imported: the type
 *  graph reaches this file from the worker type-check, which has no DOM, and the CSV reader
 *  lives in a module that uses it. Parsing stays the caller's job. */
export interface TableRows {headers:string[]; rows:string[][]; named?:{column:number;given:string;as:string}[]; encoding?:'windows-1252'}

/** RAISED FROM 2,000 ON 2026-11-02: Nigeria's 774 LGAs over three years are 2,322 rows once a wide file
 *  is read, and the source holds 19,350. A CSV file is still read up to 2,000 rows by `input-data.ts`. */
/** MEASURED, 2026-11-04 (experiment 175): 250,000 rows is the largest size at which every step the NYC plan uses
 *  worked in Chromium -- import, save, reload, a date range, panel charts, regression, export. At 500,000 the page
 *  stopped answering clicks for over 15 s during the panel chart and the regression; at 1,000,000 the tab crashed.
 *  Raised from 20,000 once tables moved out of the saved workflow. A finding, open to revision. */
export const MAX_TABLE_ROWS=250_000;
/** The file a table is read from. Rows are the measured limit; a 1,000,000-row, 42 MB file was read in 10 s. */
export const MAX_TABLE_FILE_BYTES=40_000_000;
export interface DataTableSource {filename:string; bytes:number; sha256:string; rows:number;
  /** The sheet read, for an Excel workbook (2026-11-08). */ sheet?:string;
  /** TYPED HERE, not read from anywhere (2026-11-23). A short table written or pasted in the Type or paste tab has
   *  no file behind it, and the surfaces that name a source were saying `typed.csv` -- a filename that does not
   *  exist, in a machined note and in `fw:sourceFile`. What it has instead is an author and a moment, and only the
   *  practitioner can say where the values came from, so nothing claims a source on their behalf. */
  typed?:true}
/** WHAT IS WRONG WITH A TABLE, FOUND ON READING IT. The practitioner, 2026-11-02: *"We cannot refuse an
 *  upload because of a quality problem."* A refused file cannot be looked at, so the table loads and
 *  these say what to look at. Row numbers are the file's, from 1. Experiment 164. */
export interface TableFinding {
  /** The last three are about the columns' declared meaning, not the rows (experiment 172). */
  kind:'repeated-key'|'missing-key'|'unreadable-value'|'undescribed-column'|'unconfirmed-description'|'dictionary-mismatch'|'trimmed-value'
    |'named-column'|'not-utf8'
    /** Pool estimates across studies (experiment 245): a study left out of a pool, and one appearing twice in one. */
    |'excluded-study'|'repeated-study'
    /** Regression (audit finding stat-5, 2026-12-19): a Poisson model's dispersion, listed with no threshold. */
    |'pearson-dispersion';
  rows:number[];
  column?:string;
  /** What the file holds there, as it was written. */
  value?:string;
  /** THE UNIT A VALUE IS WRITTEN IN, where it is not the column's declared unit (2026-12-08): read as unreadable, and
   *  said as a value in another unit rather than as one that is not a number. */
  unit?:string;
  /** THE DATE FORM A VALUE DOES NOT FIT (fepi-1, 0.237): said as a date not in its column's form, not as a non-number. */
  dateForm?:string;
  text:string;
}
export interface DataTable {
  kind:'data-table'; keys:string[]; valueField:string; unit?:string;
  /** THE PERIOD THESE VALUES REFER TO, carried the way `unit` is carried (experiment 230): read from what the source
   *  states, never guessed, and compared where values of different periods meet. Absent where the source stated
   *  none, which is said rather than filled in. */
  period?:import('./reference-period.js').ReferencePeriod;
  /** ONE PERIOD PER SOURCE, where a step stacked tables that referred to different ones (Append rows). The stacked
   *  table has no single period, and giving it one of them would be a claim about rows it does not cover. */
  periods?:{source:string;period:import('./reference-period.js').ReferencePeriod}[];
  /** WHAT ONE ROW IS, where the step that made the table knows it (2026-11-30, literature as data: a table of works was
   *  counted as "rows", a "value in an unstated unit"). A count of its rows is a count of these, and says so. */
  record?:{one:string;many:string};
  /** THE COLUMNS THAT HOLD COUNTS, where the step that made them knows it (0.231 item 3): a count of rows, and a sum of
   *  counts. Carried where the column is carried, so a map shading one on areas says so. */
  counts?:string[];
  /** THE WORKS WHOLE, where the table is a search's (0.210, Appraise works): every author, institution and country,
   *  which a row of columns cannot hold. A step between may keep fewer rows; a reader takes the works its rows name.
   *  `decisions` are Appraise works', where it has run. */
  literature?:{works:import('./literature-search.js').Work[];decisions?:import('./appraise-works.js').Decision[];
    classifications?:import('./appraise-works.js').Classification[];classes?:import('./appraise-works.js').ClassDef[];
    /** What the search found, for PRISMA 2020's identification boxes (0.225). */
    identification?:import('./prisma-flow.js').Identification;
    /** Every work Appraise works appraised, before Give the included works only (PR #42 review): the flow's records. */
    appraised?:string[]};
  /** The columns a person declared identify a row. Checked for uniqueness. Absent: all of `keys`. */
  primaryKey?:string[];
  /** Columns that group or link rows and may repeat. */
  secondaryKeys?:string[];
  /** OTHER COLUMN SETS THAT ARE ALSO UNIQUE, checked as the primary key is. Appending two tables under a new
   *  key keeps each row's source and old key as one of these. Experiment 166. */
  alternateKeys?:string[][];
  findings?:TableFinding[];
  /** What the columns mean, as declared on the Table input and carried with the table. Experiment 172. */
  columns?:Record<string,{label?:string;unit?:string;description?:string;origin:'practitioner'|'dictionary'|'file';confirmed:boolean;from?:string}>;
  /** What a value of the first key column means, for a table whose rows name columns of another (a regression's
   *  terms): shown beside the value, never instead of it. */
  meanings?:Record<string,string>;
  /** WHAT A COLUMN OF A SPREAD TABLE HOLDS, in words, shown beside its name and never instead of it: a two-by-two's "a"
   *  is "exposed cases" (2026-11-15, the practitioner: "the abcd labels should be human friendly"). */
  headings?:Record<string,string>;
  /** AN ESTIMATE WITH ITS INTERVAL, held as rows (experiment 181). Inside, a table holds one number per row, so a
   *  regression's ratio and its limits are three rows told apart by `column`. Declared by the step that made them,
   *  so a chart reads the interval from the declaration and never from the names. `ratio` says the estimate is a
   *  ratio, whose no-difference value is 1. */
  interval?:{column:string; estimate:string; lower:string; upper:string; level:number; ratio:boolean;
    /** THE P VALUE AMONG THESE STATISTICS, where the step reports one (2026-12-16): named here so a table writes
     *  it as a p value is written and never has to guess from a column called "p". */
    p?:string};
  /** KEY COLUMNS DECLARED TO HOLD NUMBERS, with each one's unit (experiment 181). A key column is text unless a
   *  person said otherwise; this is where they said it. */
  numericKeys?:Record<string,string>;
  /** KEY COLUMNS WHOSE DATES WERE READ IN A DECLARED FORM (fepi-1, 0.237), each with its form: the cells handed on are
   *  year-month-day, the file's as written. */
  dateForms?:Record<string,ColumnDateForm>;
  /** COLUMNS BROUGHT AT A SHIFT, and the shift in days (experiment 185): `LST_Day_1km_-14d` → −14. Written by Relate
   *  over several shifts, read by Regression to state each model's shift as a number the lag chart can place. */
  columnShifts?:Record<string,number>;
  /** A TABLE THAT ARRIVED WIDE (experiment 188): which key column holds the variable names, and which columns say
   *  whose row it is. Stated by the Tabular data step that melted it, so a step after it can rebuild one record per
   *  subject, as the file had it, without asking anyone about the long shape inside. */
  /** COLUMNS A RULE CONCLUDED (Apply ruleset): conclusions about each row, never a melted variable's name, however
   *  few values they hold (7-1-7's response verdict, NoVerdict on every MERS case, 2026-11-12). */
  concluded?:string[];
  wide?:{measureKey:string; subjectKeys:string[];
    /** THE KEYS IN THE ORDER TO READ THEM (experiment 191): set by a step whose kept columns were put in order by a
     *  person, so the view shows them so rather than by which has most values. */
    asDeclared?:true};
  /** HOW A READER ASKED TO SEE A TABLE THAT ARRIVED LONG (2026-11-25). A DISPLAY CHOICE, AND NOTHING ELSE.
   *
   *  `wide` above is provenance: this table was wide in the file, and these are the subjects it had. Computation
   *  relies on it -- `isWide` rebuilds one record per subject, and Apply ruleset then evaluates rules over those
   *  subjects rather than over rows. Writing a reader's preference into it changed what was computed: six rule
   *  inputs became three, and the measure and value fields were replaced by measure-named ones. Found in review of
   *  0.196.0, where "Always show this table wide" wrote `wide`.
   *
   *  So the preference lives here instead. Views read `wide ?? shownWide`; nothing that computes reads this. */
  shownWide?:{measureKey:string; subjectKeys:string[]};
  rows:{key:Record<string,string>; value:number|null}[];
  rowCount:number; missingValueCount:number; source?:DataTableSource;
}
export interface TableSelection {keys:string[]; valueField:string; unit?:string;
  /** A LONG READ'S VALUE NAMED (2026-11-20): the column read is `valueField`; the table calls it this. DR Congo's census read
   *  long gave "total" beside three models' "population", and only a wide read could name it. */
  valueAs?:string;
  primaryKey?:string[]; secondaryKeys?:string[]}

/** A NUMBER WRITTEN WITH ITS UNIT, "4 hours" (2026-12-08, a team planner's Effort and Duration).
 *
 *  A plain number is read as it stands. A number followed by a word is read where the word is the declared unit, in the
 *  singular or the plural and in any capitals ("1 hour", "4 Hours" in hours); in another unit it is not read, and its
 *  unit is said. Nothing is converted: "3 hours" in a column of days is not an eighth of a day here, because what a day
 *  of work is (8 hours? 24?) is not something the cell says. */
const UNIT_CELL=/^\s*(-?\d+(?:\.\d+)?)\s*([A-Za-z][A-Za-z]*)\.?\s*$/;
/** Singular and plural taken together: a trailing s is dropped from a word of three letters or more, so "hours" is "hour"
 *  but "ms" stays ms, not m (Gemini's review of PR #38, 2026-12-08). */
const foldUnit=(word:string)=>{const w=word.toLowerCase();return w.length>2?w.replace(/s$/,''):w;};
export function unitNumber(cell:string,unit?:string):{value:number|null;unit?:string}{
  const text=String(cell??'').trim();
  if(text==='')return {value:null};
  if(Number.isFinite(Number(text)))return {value:Number(text)};
  const m=UNIT_CELL.exec(text);
  if(!m)return {value:null};
  if(unit&&foldUnit(m[2]!)===foldUnit(unit))return {value:Number(m[1])};
  return {value:null,unit:m[2]!};
}
/** THE UNIT A COLUMN'S CELLS WRITE, where every cell that is not empty is a number followed by a word: the commonest
 *  word, singular and plural taken together, written as the file writes it most. Undefined where any cell is otherwise,
 *  or where no cell carries a word, so a column of names or of plain numbers proposes nothing. */
export function unitInCells(values:readonly string[]):{unit:string;read:number;others:Record<string,number>}|undefined{
  const words:string[]=[];
  for(const value of values){
    const text=String(value??'').trim();
    if(text==='')continue;
    const m=UNIT_CELL.exec(text);
    if(!m)return undefined;
    words.push(m[2]!);
  }
  if(!words.length)return undefined;
  const byFold=new Map<string,Map<string,number>>();
  for(const w of words){const f=foldUnit(w),forms=byFold.get(f)??new Map<string,number>();forms.set(w,(forms.get(w)??0)+1);byFold.set(f,forms);}
  const size=(forms:Map<string,number>)=>[...forms.values()].reduce((a,b)=>a+b,0);
  const [fold,forms]=[...byFold].sort((a,b)=>size(b[1])-size(a[1]))[0]!;
  const unit=[...forms].sort((a,b)=>b[1]-a[1])[0]![0];
  const others:Record<string,number>={};
  for(const w of words)if(foldUnit(w)!==fold)others[w]=(others[w]??0)+1;
  return {unit,read:size(forms),others};
}
/** A UNIT THE PRACTITIONER CONFIRMED, CARRIED TO THE TABLE: each kept text column whose declared unit is confirmed is
 *  numeric in that unit, and its cells stay as written. A cell in another unit is a finding, naming the units and the
 *  rows; it is not read and not converted. An unconfirmed unit, proposed from the cells, does nothing until accepted. */
export function declaredUnits(table:DataTable,columns?:Record<string,{unit?:string;confirmed:boolean}>):{table:DataTable;findings:TableFinding[]}{
  const numericKeys:Record<string,string>={...(table.numericKeys??{})},findings:TableFinding[]=[];
  for(const [column,meta] of Object.entries(columns??{})){
    const unit=meta.unit?.trim();
    if(!unit||!meta.confirmed||!table.keys.includes(column)||column===table.wide?.measureKey)continue;
    numericKeys[column]=unit;
    // ONE FINDING A VALUE, as every unreadable value is one, each naming its unit.
    table.rows.forEach((row,i)=>{const raw=String(row.key[column]??''),read=unitNumber(raw,unit);
      if(read.unit)findings.push({kind:'unreadable-value',column,rows:[i+1],value:raw,unit:read.unit,
        text:`${JSON.stringify(raw)} in ${column} is in ${read.unit}, not ${unit}: not read, and not converted.`});});
  }
  return {table:Object.keys(numericKeys).length?{...table,numericKeys}:table,findings};
}

/** A DATE FORM THE PRACTITIONER CONFIRMED, READ FOR THE STEPS AFTER (fepi-1, 0.237): each kept key column whose declared
 *  form is confirmed hands on its dates as year-month-day, so every step that reads dates reads them. A cell that does
 *  not fit the form is a finding and is handed on as written, so a step after it counts it as undated, as before; a
 *  blank stays blank. The rows the step holds are not changed: Quick look and Edit records show the file's cells. */
export function declaredDates(table:DataTable,columns?:Record<string,{dateForm?:ColumnDateForm;confirmed:boolean}>):{table:DataTable;findings:TableFinding[]}{
  const declared=Object.entries(columns??{}).filter(([column,meta])=>meta.dateForm&&meta.confirmed&&table.keys.includes(column))
    .map(([column,meta])=>[column,meta.dateForm!] as const);
  if(!declared.length)return {table,findings:[]};
  const findings:TableFinding[]=[],unread=new Map<string,{column:string;value:string;why:string;rows:number[]}>();
  const rows=table.rows.map((row,i)=>{
    const key={...row.key};
    for(const [column,form] of declared){
      const raw=key[column],read=readDateIn(raw,form);
      if('iso' in read)key[column]=read.iso;
      else if('unreadable' in read){
        // ONE FINDING A VALUE, its rows gathered, as every unreadable value is.
        const value=String(raw),at=`${column}\u0000${value}`,held=unread.get(at);
        if(held)held.rows.push(i+1);else unread.set(at,{column,value,why:read.unreadable,rows:[i+1]});
      }
    }
    return {...row,key};
  });
  for(const {column,value,rows:at,why} of unread.values())
    findings.push({kind:'unreadable-value',column,rows:at,value,dateForm:declared.find(([c])=>c===column)![1],
      // The reason as the reader says it, without the value it begins with.
      text:`${JSON.stringify(value)} in ${column} ${why.replace(/^"[^"]*"\s*/,'')}: handed on as written, not read as a date.`});
  return {table:{...table,rows,dateForms:Object.fromEntries(declared)},findings};
}

/** Rows sharing the columns that should identify one, gathered into one finding per value. */
export function repeatedKeys(rows:readonly Record<string,string>[],columns:readonly string[]):TableFinding[]{
  const groups=new Map<string,number[]>();
  rows.forEach((row,position)=>{
    const signature=columns.map(name=>row[name]).join('\u0000');
    (groups.get(signature)??groups.set(signature,[]).get(signature)!).push(position+1);
  });
  const named=(at:number)=>columns.map(name=>`${name}=${rows[at]![name]}`).join(', ');
  return [...groups.values()].filter(found=>found.length>1).map(found=>({kind:'repeated-key',rows:found,
    value:named(found[0]!-1),text:`Rows ${found.length>10?`${found.slice(0,10).join(', ')} and ${(found.length-10).toLocaleString('en')} more`:found.join(', ')} repeat ${named(found[0]!-1)}.`}));
}
const declaredKeys=(selection:TableSelection,keys:readonly string[])=>{
  const inKeys=(names?:string[])=>(names??[]).map(trimmed).filter(name=>keys.includes(name));
  const primaryKey=inKeys(selection.primaryKey),secondaryKeys=inKeys(selection.secondaryKeys);
  return {...(primaryKey.length?{primaryKey}:{}),...(secondaryKeys.length?{secondaryKeys}:{})};
};
/** THE COLUMNS THAT MUST HOLD A VALUE (2026-12-09): a declared primary key and any secondary keys, or, with none
 *  declared, every key column. The practitioner, of a Planner export read as a list: *"Yes for Planner the Task number
 *  is the primary key."* Read as a list, its 25 columns were all keys, and every empty Notes cell was a finding. */
const identifying=(selection:TableSelection|WideSelection,keys:readonly string[])=>{
  const d=declaredKeys(selection,keys);
  return d.primaryKey?[...d.primaryKey,...(d.secondaryKeys??[])]:[...keys];
};
const summed=(findings:TableFinding[])=>findings.length?{findings}:{};
/** One sentence for the Inspector and the write-up, or nothing. */
export function findingsSummary(table:Pick<DataTable,'findings'>):string{
  const held=table.findings??[];
  const count=(kind:TableFinding['kind'])=>held.filter(f=>f.kind===kind).length;
  // EACH PHRASE WITH ITS OWN PLURAL: "4 column whose values were read…" was the string replacements' miss (2026-11-23).
  const parts:[number,string,string][]=[[count('repeated-key'),'repeated key value','repeated key values'],
    [held.filter(f=>f.kind==='unreadable-value'&&!f.unit&&!f.dateForm).length,'value that is not a number','values that are not a number'],
    [held.filter(f=>f.kind==='unreadable-value'&&f.dateForm).length,'date not in its column\u2019s declared form','dates not in their column\u2019s declared form'],
    [held.filter(f=>f.kind==='unreadable-value'&&f.unit).length,'value in another unit than its column\u2019s','values in another unit than their column\u2019s'],
    [count('trimmed-value'),'column whose values were read without spaces around them','columns whose values were read without spaces around them'],
    [count('named-column'),'column named here','columns named here'],[count('not-utf8'),'file read as Windows-1252','files read as Windows-1252']];
  // ROWS COUNTED AS ROWS (2026-12-09): one finding is written per empty key CELL, and the phrase said rows. A list's 25
  // columns, all keys, gave "21930 rows with no key value" for 2,670 rows. The rows are counted, and the cells beside.
  const missing=held.filter(f=>f.kind==='missing-key'),rows=new Set(missing.flatMap(f=>f.rows)).size;
  const said=parts.filter(([n])=>n).map(([n,one,many])=>`${n} ${n===1?one:many}`);
  if(rows)said.splice(parts[0]![0]?1:0,0,`${rows} ${rows===1?'row':'rows'} with an empty key column`
    +(missing.length>rows?` (${missing.length} empty cells)`:''));
  return said.join(', ');
}

const trimmed=(value:string)=>value.trim();
/** WHAT READING THE FILE CHANGED BEFORE ANY ROW: a column named here, and text read as Windows-1252 (2026-11-23). */
function fileFindings(table:TableRows):TableFinding[]{
  return [...(table.named??[]).map(n=>({kind:'named-column' as const,rows:[],column:n.as,
      text:n.given?`Column ${n.column} has the name ${JSON.stringify(n.given)}, as an earlier column does; it is read as ${JSON.stringify(n.as)}.`
        :`Column ${n.column} has no name in the file; it is read as ${JSON.stringify(n.as)}.`})),
    ...(table.encoding==='windows-1252'?[{kind:'not-utf8' as const,rows:[],
      text:'The file is not UTF-8. It is read as Windows-1252, as Excel on Windows writes it: check that accented names read as they should.'}]:[])];
}
/** KEY VALUES READ WITHOUT THE SPACES AROUND THEM, said (the practitioner, 2026-11-12: "Trim, and say so"). Trimming
 *  keeps "Family member" and "Family member " one group, as MERS's contacts need; one finding per column counts the
 *  values it changed and names the first, so the change is on the Data quality tab and in the receipt, not silent. */
function trimFindings(rows:readonly (readonly string[])[],keys:readonly string[],index:(name:string)=>number):TableFinding[]{
  return keys.flatMap(name=>{
    const at=rows.flatMap((row,position)=>{const raw=row[index(name)]??'';return raw.trim()&&raw!==raw.trim()?[position+1]:[];});
    if(!at.length)return [];
    const first=rows[at[0]!-1]![index(name)]!;
    return [{kind:'trimmed-value' as const,rows:at,column:name,value:first,
      text:`${at.length===1?'1 value':`${at.length} values`} in ${JSON.stringify(name)} had spaces around ${at.length===1?'it':'them'}, read without: `
        +`${JSON.stringify(first)} at row ${at[0]} is ${JSON.stringify(first.trim())}.`}];
  });
}

/** Builds a table from a parsed CSV and an explicit column selection. Nothing is inferred:
 *  the caller names the key fields and the value field, and an absent column is an error
 *  rather than a silently empty column. */
export function dataTable(table:TableRows,selection:TableSelection):DataTable {
  const headers=table.headers.map(trimmed);
  const keys=selection.keys.map(trimmed).filter(Boolean);
  const valueField=trimmed(selection.valueField);
  if(!keys.length)throw new Error('Choose at least one key column. A table without a key cannot identify its rows.');
  if(new Set(keys).size!==keys.length)throw new Error('Key columns must be distinct.');
  if(!valueField)throw new Error('Choose the column holding the value.');
  if(keys.includes(valueField))throw new Error('The value column cannot also be a key column.');
  const named=trimmed(selection.valueAs??"")||valueField;
  if(keys.includes(named))throw new Error(`${JSON.stringify(named)} is a key column, so the value cannot be named it.`);
  for(const name of [...keys,valueField]){
    if(!headers.includes(name))throw new Error(`The file has no column named ${JSON.stringify(name)}.`);
  }
  if(!table.rows.length)throw new Error('The selected file contains no rows.');
  if(table.rows.length>MAX_TABLE_ROWS)throw new Error(`Tabular input supports at most ${MAX_TABLE_ROWS.toLocaleString()} rows.`);
  const index=(name:string)=>headers.indexOf(name),held=identifying(selection,keys);
  const findings:TableFinding[]=[];
  let missingValueCount=0;
  const rows=table.rows.map((row,position)=>{
    const key=Object.fromEntries(keys.map(name=>[name,trimmed(row[index(name)]??'')]));
    for(const name of held)if(!key[name])findings.push({kind:'missing-key',rows:[position+1],column:name,
      text:`Row ${position+1} has no value in key column ${JSON.stringify(name)}.`});
    const raw=trimmed(row[index(valueField)]??'');
    if(!raw){missingValueCount++;return {key,value:null};}
    const value=Number(raw);
    if(!Number.isFinite(value)){
      missingValueCount++;
      findings.push({kind:'unreadable-value',rows:[position+1],column:valueField,value:raw,
        text:`Row ${position+1} has a nonnumeric value ${JSON.stringify(raw)} in ${JSON.stringify(valueField)}. It is kept as unknown.`});
      return {key,value:null};
    }
    return {key,value};
  });
  findings.push(...fileFindings(table),...trimFindings(table.rows,keys,index));
  const declared=declaredKeys(selection,keys);
  findings.push(...repeatedKeys(rows.map(row=>row.key),declared.primaryKey??keys));
  return {kind:'data-table',keys,valueField:named,...declared,...summed(findings),...(selection.unit?{unit:trimmed(selection.unit)}:{}),
    rows,rowCount:rows.length,missingValueCount};
}

/** A wide file, which is how a table arrives.
 *
 *  THE DEFAULT, by the practitioner's instruction, 2026-10-26: *"We have to assume wide in as
 *  default, that's the epidemiology mindset."* One row per subject and a column per variable is
 *  what a case line list, a surveillance export and a published table all look like -- Snow's
 *  Table IX is `supplier, houses, deaths, deaths_per_10000_houses` -- and until now this
 *  application refused that shape outright, telling the reader a repeated key was "the signature
 *  of a wide table". Every long table it holds had therefore been melted by hand somewhere else,
 *  including the ones its own worked examples ship.
 *
 *  The internal table stays long, and that is not a compromise. `rate.fromTable` already turns a
 *  long table back into wide RECORDS -- subject keys, one property per measure -- which is how
 *  `rate` reads a numerator and a denominator from one subject. So the two shapes already round
 *  trip; what was missing was this direction, at the door.
 *
 *  `measureKey` names the column that will hold the variable names, and `valueField` the column
 *  that will hold their values. Both are the practitioner's words, because every downstream step
 *  names them: a Rate takes its measure key, and a derived value names two of its values. */
export interface WideSelection {
  keys:string[]; valueFields:string[]; measureKey:string; valueField:string; unit?:string;
  primaryKey?:string[]; secondaryKeys?:string[];
  /** WHAT A VALUE COLUMN IS CALLED IN THE ANALYSIS, where that is not what the file calls it.
   *  Keyed by column name; a column absent here keeps its own.
   *
   *  A published file's header is a machine name and an analysis has its own vocabulary. Snow's
   *  Table VIII ships `deaths_southwark_vauxhall` and the South London workflows say "deaths
   *  Southwark and Vauxhall"; four of its six table inputs were melted by hand for that reason
   *  alone and could not be converted on run, because a melt forced the file's names onto every
   *  downstream step at once -- a Rate's measure key, a derived value's two operands, a selection's
   *  values.
   *
   *  NOT INFERRED FROM THE COLUMN NAME. Replacing underscores with spaces gives "deaths 1849"
   *  correctly and "deaths pump wells" where the analysis says "deaths pump-wells", and the
   *  difference is not something a rule can know. A guess that is usually right is worse here than
   *  a name the author states, because the wrong ones are the quiet ones -- and an inferred name
   *  would change under the author when a publisher reformatted a header. */
  measureNames?:Record<string,string>;
}
export function wideDataTable(table:TableRows,selection:WideSelection):DataTable {
  const headers=table.headers.map(trimmed);
  const keys=selection.keys.map(trimmed).filter(Boolean);
  const measureKey=trimmed(selection.measureKey)||'measure';
  const valueField=trimmed(selection.valueField)||'value';
  // Named explicitly rather than "everything else", so that adding a column to a file does not
  // silently add a variable to an analysis somebody has already read.
  const valueFields=selection.valueFields.map(trimmed).filter(Boolean);
  if(!keys.length)throw new Error('Choose at least one column identifying the subject of a row. '
    +'A wide table has one row per subject, and something has to say which subject.');
  if(new Set(keys).size!==keys.length)throw new Error('Key columns must be distinct.');
  if(new Set(valueFields).size!==valueFields.length)throw new Error('Value columns must be distinct.');
  for(const name of valueFields)
    if(keys.includes(name))throw new Error(`${JSON.stringify(name)} cannot be both a key column and a value column.`);
  if(keys.includes(measureKey))throw new Error(`${JSON.stringify(measureKey)} is already a key column, `
    +'so it cannot also name the column holding the variable names.');
  for(const name of [...keys,...valueFields])
    if(!headers.includes(name))throw new Error(`The file has no column named ${JSON.stringify(name)}.`);
  // A rename is checked against the SELECTION, not the file: renaming a column that is not being
  // melted does nothing, and silently doing nothing is how a typo survives a review.
  const renames=selection.measureNames??{};
  const measureOf=(column:string)=>trimmed(renames[column]??'')||column;
  for(const column of Object.keys(renames)){
    if(!valueFields.includes(trimmed(column)))
      throw new Error(`${JSON.stringify(column)} is named as a measure but is not one of the value `
        +'columns being melted, so the name would have no effect.');
    if(!trimmed(renames[column]))
      throw new Error(`${JSON.stringify(column)} is given an empty measure name. Leave it out to `
        +'keep the column\'s own name.');
  }
  // Two columns under one measure would merge two variables into one set of rows, and the melt
  // would report a plausible row count for a table that had quietly lost a variable.
  const measures=valueFields.map(measureOf);
  if(new Set(measures).size!==measures.length){
    // `Set.add` returns the set, so `!seen.add(name)` is never true: the first version of this
    // named the clash as `undefined` and the message said so. Found by its own test.
    const seenNames=new Set<string>();
    const clash=measures.find(name=>seenNames.has(name)||(seenNames.add(name),false));
    throw new Error(`Two value columns would both be called ${JSON.stringify(clash)}. Each measure `
      +'names one variable, so two columns cannot share a name.');
  }
  if(!table.rows.length)throw new Error('The selected file contains no rows.');
  // A LIST HAS NO VALUE COLUMN (2026-11-29): a table of search terms is concept and term, and refusing it refused the
  // file. Each row is one subject, nothing is melted, no measure column is added and no value is absent.
  if(!valueFields.length){
    const at=(name:string)=>headers.indexOf(name);
    const subjects=table.rows.map(row=>Object.fromEntries(keys.map(name=>[name,trimmed(row[at(name)]??'')])));
    const listFindings:TableFinding[]=[],held=identifying(selection,keys);
    subjects.forEach((key,position)=>{for(const name of held)if(!key[name])listFindings.push({kind:'missing-key',
      rows:[position+1],column:name,text:`Row ${position+1} has no value in key column ${JSON.stringify(name)}.`});});
    listFindings.push(...fileFindings(table),...trimFindings(table.rows,keys,at));
    const declared=declaredKeys(selection,keys);
    listFindings.push(...repeatedKeys(subjects,declared.primaryKey??keys));
    // NO VALUE FIELD AT ALL (PR #12 review): a name here, even "value", is shown by every view as an empty column.
    return {kind:'data-table',keys,valueField:'',...declared,...summed(listFindings),
      rows:subjects.map(key=>({key,value:null})),rowCount:subjects.length,missingValueCount:0};
  }
  const melted=table.rows.length*valueFields.length;
  if(melted>MAX_TABLE_ROWS)throw new Error(`${table.rows.length.toLocaleString()} rows across `
    +`${valueFields.length} value columns is ${melted.toLocaleString()} values, and tabular input `
    +`supports at most ${MAX_TABLE_ROWS.toLocaleString()}. Choose fewer value columns.`);

  const index=(name:string)=>headers.indexOf(name);
  const findings:TableFinding[]=[],subjects:Record<string,string>[]=[],held=identifying(selection,keys);
  const rows:DataTable['rows']=[];
  let missingValueCount=0;
  table.rows.forEach((row,position)=>{
    const key=Object.fromEntries(keys.map(name=>[name,trimmed(row[index(name)]??'')]));
    subjects.push(key);
    for(const name of held)if(!key[name])findings.push({kind:'missing-key',rows:[position+1],column:name,
      text:`Row ${position+1} has no value in key column ${JSON.stringify(name)}.`});
    for(const name of valueFields){
      const raw=trimmed(row[index(name)]??'');
      if(!raw){missingValueCount++;rows.push({key:{...key,[measureKey]:measureOf(name)},value:null});continue;}
      const value=Number(raw);
      if(!Number.isFinite(value)){
        missingValueCount++;
        findings.push({kind:'unreadable-value',rows:[position+1],column:name,value:raw,
          text:`Row ${position+1} has a nonnumeric value ${JSON.stringify(raw)} in ${JSON.stringify(name)}. It is kept as unknown.`});
        rows.push({key:{...key,[measureKey]:measureOf(name)},value:null});continue;
      }
      rows.push({key:{...key,[measureKey]:measureOf(name)},value});
    }
  });
  // In a wide file one row IS one subject, so a repeat is a duplicate record rather than the long
  // shape: the opposite diagnosis from the long reader's, and why these are two readers.
  findings.push(...fileFindings(table),...trimFindings(table.rows,keys,index));
  const declared=declaredKeys(selection,keys);
  findings.push(...repeatedKeys(subjects,declared.primaryKey??keys));
  return {kind:'data-table',keys:[...keys,measureKey],valueField,
    ...(selection.unit?{unit:trimmed(selection.unit)}:{}),...declared,...summed(findings),
    rows,rowCount:rows.length,missingValueCount};
}

/** Distinct values per key, in first-seen order: what a reader needs to understand the shape
 *  of a table before reading its rows. */
export function keyDomains(table:DataTable):Record<string,Scalar[]> {
  return Object.fromEntries(table.keys.map(name=>[name,[...new Set(table.rows.map(row=>row.key[name]))]]));
}

/** Run evidence for one import. Records the declared key and value fields, whether a unit was
 *  stated, and how many values were absent, so a reader can tell shape from meaning. */
/** The distinct values of each declared column, sorted, with the column that has none named.
 *
 *  P3 of experiment 115. The extract widget derived this in the middle of the graph -- operation
 *  5 of five, annotated onto a value in transit -- and it belongs at the input, where a
 *  practitioner can still act on what it tells them.
 *
 *  Sorted with `localeCompare` so the order is the one a reader would put them in, and stable
 *  across runs: a distinct set whose order changed between runs would make two identical
 *  extracts look different. */
export function distinctValues(table:DataTable,columns:readonly string[]):Record<string,string[]>{
  const out:Record<string,string[]>={};
  for(const column of columns){
    if(!table.keys.includes(column))
      throw new Error(`"${column}" is not a key column of this table, so it has no distinct values to take. `
        +`Its key columns are: ${table.keys.join(', ')}.`);
    const seen=new Set<string>();
    for(const row of table.rows){
      const value=row.key[column];
      if(value!==undefined&&value!==null&&String(value).trim())seen.add(String(value));
    }
    out[column]=[...seen].sort((a,b)=>a.localeCompare(b));
  }
  return out;
}

export function tableReceipt(node:{id:string;params:{label:string;unit?:string;distinctValuesFor?:string[];
  wide?:{keys:string[];valueFields:string[];measureKey:string;
    measureNames?:Record<string,string>}}},table:DataTable,runId:string){
  const entity=`<urn:fieldwork:run:${runId}:table:${node.id}>`,activity=`<urn:fieldwork:run:${runId}:tableinput:${node.id}>`;
  const quote=(value:string)=>JSON.stringify(value);
  const facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n@prefix dcat: <http://www.w3.org/ns/dcat#>.\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`
    +`${activity} a fw:TabularInput, prov:Activity; prov:generated ${entity}`
    +(table.source?(table.source.typed
      // A table nobody published has no source file to cite. The digest still stands: it is the rows as read.
      ?`; fw:enteredByHand true; fw:sourceDigest ${quote(table.source.sha256)}`
      :`; fw:sourceFile ${quote(table.source.filename)}; fw:sourceDigest ${quote(table.source.sha256)}`):'')+`.\n`
    +`${entity} a fw:DataTable, dcat:Dataset, prov:Entity; prov:wasGeneratedBy ${activity}; `
    +table.keys.map(name=>`fw:keyField ${quote(name)}`).join('; ')+'; '
    +`fw:valueField ${quote(table.valueField)}; fw:valueUnitStatus ${quote(table.unit?'stated':'unstated')}`
    +(table.unit?`; fw:valueUnit ${quote(table.unit)}`:'')
    +`; fw:tableRowCount "${table.rowCount}"^^xsd:integer; fw:tableMissingValueCount "${table.missingValueCount}"^^xsd:integer`
    // THE COUNT ITS READER COUNTS, beside the row count and never in place of it (2026-11-23).
    +(table.wide?.subjectKeys.length?`; fw:tableRecordCount "${recordsOf(table).count}"^^xsd:integer`:'')+'.\n'
    // THE SHAPE THE FILE WAS IN, and the columns taken from it.
    //
    // A wide file is MELTED on the way in, which is something done to the data the practitioner
    // supplied: one row per subject becomes one row per subject per variable, and the variables
    // are NAMED rather than taken as whatever was left over. A receipt that recorded only the
    // long result would describe a table the file does not contain and say nothing about the
    // columns that were and were not taken. `fw:readAs` is asserted either way, because "this
    // file was already long" is as much a fact about the reading as the melt is.
    +`${activity} fw:readAs ${quote(node.params.wide?'wide':'long')}`
    +(node.params.wide
      ?'; '+node.params.wide.keys.map(name=>`fw:subjectKeyField ${quote(name)}`).join('; ')
        +'; '+node.params.wide.valueFields.map(name=>`fw:meltedValueField ${quote(name)}`).join('; ')
        +`; fw:measureKeyField ${quote(node.params.wide.measureKey)}`
        +`; fw:meltedValueFieldCount "${node.params.wide.valueFields.length}"^^xsd:integer`
        // A RENAME IS RECORDED, NOT JUST APPLIED. "population" in this analysis is
        // `population_1851` in the file, and a reader who cannot see that cannot check the
        // numbers against the source. One statement per renamed column, naming both.
        +Object.entries(node.params.wide.measureNames??{})
          .map(([column,measure])=>`; fw:measureRenaming [ fw:fromColumn ${quote(column)}; `
            +`fw:toMeasure ${quote(measure)} ]`).join('')
      :'')
    +`.\n`;
  const declared=node.params.distinctValuesFor??[];
  const distinct=declared.length?distinctValues(table,declared):undefined;
  const distinctFacts=distinct
    ?Object.entries(distinct).map(([column,values])=>
      `${entity} fw:distinctValuesOf [ fw:boundAttribute ${quote(column)}; `
      +`fw:distinctValueCount "${values.length}"^^xsd:integer; `
      +values.map(v=>`fw:distinctValue ${quote(v)}`).join('; ')+' ].\n').join('')
    :'';
  return {value:distinct?{...table,distinct}:table,
    receipt:{nodeId:node.id,kind:'computation' as const,facts:facts+distinctFacts,rules:'',
      input:facts+distinctFacts,conclusions:[]}};
}

/** WHAT A COUNT OF THIS TABLE MEANS TO WHOEVER READS IT (direction `tables-are-presented-wide`, 2026-11-23). A table
 *  that arrived wide holds one row per subject per variable, and its reader counts records: the African Bat Database's
 *  18,409 records were reported as 92,045 rows, five per record, on the Inspector, in the write-up's prose and in the
 *  receipt. The practitioner: *"And could be a dangerous interpretation."* It is, because an epidemiologist reads the
 *  row count of a line list as a count of cases, and the number is true of the long table the application holds and
 *  false of the thing it is taken for. Counted from the subject keys the melt declared, never inferred. */
export function recordsOf(table:Pick<DataTable,'wide'|'rows'|'rowCount'>&{keys?:string[]}):{count:number; noun:'record'|'row'}{
  const measureKey=table.wide?.measureKey;
  if(!measureKey||!table.rows.length)return {count:table.rowCount,noun:'row'};
  // ONE ROW PER RECORD, NOT PER DISTINCT SUBJECT. The melt emits one row per record per variable, so the rows carrying
  // any one variable's name are the records. Counting distinct subject keys instead collapsed the 84 bat records that
  // repeat every column, reporting 18,325 for 18,409 -- a smaller misstatement of the same kind as the one this counts
  // against, and two identical rows of a line list are two records.
  // EVERY RECORD, WHATEVER COLUMNS IT HAS (PR #14's Copilot review): counting the first column's rows missed a record
  // that column was empty for, in a ragged file, so the grid showed two records under a label saying one.
  if(table.keys?.includes(measureKey)){const whole=wideRecords(table as Parameters<typeof wideRecords>[0]);
    if(whole?.records.length)return {count:whole.records.length,noun:'record'};}
  const first=String(table.rows[0]!.key[measureKey]??'');
  const count=table.rows.filter(row=>String(row.key[measureKey]??'')===first).length;
  return count?{count,noun:'record'}:{count:table.rowCount,noun:'row'};
}
/** A WIDE FILE'S RECORDS, PUT BACK TOGETHER (PR #14's Copilot review, 2026-11-30): whatever order the melted rows are in,
 *  and never merging two records that share every key. A row joins the first record with its keys whose column is
 *  still empty; a filled column starts another record, as the table frame does (`declaredFrame`). Records in the order
 *  they first appear, each with the melted rows it came from. Undefined for a table that was not melted. */
export interface WideRecord {key:Record<string,unknown>;values:Record<string,number|null>;rows:number[]}
export function wideRecords(table:{keys:string[];wide?:{measureKey?:string};rows:{key:Record<string,unknown>;value:unknown}[]}):
  {subject:string[];columns:string[];records:WideRecord[]}|undefined{
  const made=table.wide?.measureKey&&table.keys.includes(table.wide.measureKey)?table.wide.measureKey:undefined;
  if(!made)return undefined;
  const subject=table.keys.filter(k=>k!==made),columns:string[]=[],records:WideRecord[]=[];
  // THE N-TH ROW OF A COLUMN FOR ONE SUBJECT GOES TO THAT SUBJECT'S N-TH RECORD, which is the first record still lacking
  // that column; counted, not searched for (PR #14's Copilot review: the search made a file whose key repeats take time
  // in the square of its rows, 4.4 s for 40,000).
  const open=new Map<string,{records:WideRecord[];filled:Map<string,number>}>(),seenColumns=new Set<string>();
  table.rows.forEach((row,i)=>{
    const column=String(row.key[made]??''),id=subject.map(k=>String(row.key[k]??'')).join('\u0000');
    if(!seenColumns.has(column)){seenColumns.add(column);columns.push(column);}
    let held=open.get(id);if(!held){held={records:[],filled:new Map()};open.set(id,held);}
    const at=held.filled.get(column)??0;held.filled.set(column,at+1);
    let record=held.records[at];
    if(!record){record={key:Object.fromEntries(subject.map(k=>[k,row.key[k]])),values:Object.create(null) as Record<string,number|null>,rows:[]};held.records.push(record);records.push(record);}
    record.values[column]=typeof row.value==='number'?row.value:row.value===null||row.value===undefined?null:Number(row.value);
    record.rows.push(i);
  });
  return {subject,columns,records};
}
/** THE KEY COLUMNS AS THE FILE HAD THEM (2026-11-30, the column pickers): a melted table's keys less the key the melt
 *  made, which holds the file's column names and is not a column of the file. A table read long keeps all its keys. */
export function fileKeyColumns(table:Pick<DataTable,'keys'|'wide'>):string[]{
  const made=table.wide?.measureKey;
  return made?table.keys.filter(k=>k!==made):[...table.keys];
}
/** That count said: "18,409 records" for a melted table, "92,045 rows" for one the file already held long. */
export const recordsSaid=(table:Pick<DataTable,'wide'|'rows'|'rowCount'|'record'>&{keys?:string[]}):string=>{
  const {count,noun}=recordsOf(table);
  // WHAT ONE RECORD IS, wide or long (Gemini on PR #59, carried to 0.232): a melted table's records are its file's rows,
  // which Describe columns… named, and were said as "records" over it.
  if(table.record)return `${count.toLocaleString('en-US')} ${count===1?table.record.one:table.record.many}`;
  return `${count.toLocaleString('en-US')} ${noun}${count===1?'':'s'}`;
};

/** THE WIDE MARK, as the Tabular data step that melted the table states it (experiment 188): one function, so the run
 *  and the Inspector's previews read the same subjects. */
export function declaredWide(table:DataTable,wide?:{keys:string[];measureKey?:string}):DataTable{
  const measureKey=wide?.measureKey||'measure';
  return wide&&table.keys.includes(measureKey)
    ?{...table,wide:{measureKey,subjectKeys:wide.keys.filter(k=>table.keys.includes(k))}}:table;
}

/** A TABLE WHOSE ROWS ARE NOT KEPT, only where it was read from (2026-12-11): the file's name, whichever of the two
 *  places it was saved in, and what to do. One sentence for the run's refusal and the Inspector's Result, which had
 *  said "No table imported yet" beside a Settings line naming the file (Gemini's review of PR #43, 2026-12-11). */
export function rowsNotKeptFrom(p:{convertOnRun?:boolean;remote?:unknown;source?:{filename?:string};data?:{source?:{filename?:string}}}):string|undefined{
  if(p.convertOnRun||p.remote)return undefined;
  return p.data?.source?.filename||p.source?.filename||undefined;
}
export const rowsNotKeptSaid=(from:string)=>`This table's rows are not kept in the project, only where they were read `
  +`from: ${from}. Choose ${from.includes(', ')?'those files':'that file'} again in Configure…`;
