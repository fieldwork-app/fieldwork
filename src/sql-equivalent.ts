/** THE SQL A TABLE STEP AMOUNTS TO, READ ONLY (experiment 248, question 6; the practitioner, 2026-12-09: "Show each
 *  step's SQL" first, before a SQL step). Each table step shows the query that would make the same table in SQLite from
 *  the step's input, so a practitioner can learn SQL on their own data and see that two ways to a table are the same.
 *  SHOWN IN THE STEP'S CONFIGURE DIALOG, in an As SQL tab, since 2026-12-17 (the practitioner: *"I think the AS SQL
 *  should be in Configure dialog, as a tab"*); it was printed in the Inspector's rail, about 400 wide, where a query
 *  with quoted column names wraps mid-identifier. Nothing here runs a query -- `sql-run-tab.ts` does, in that tab, and
 *  A QUERY SCROLLS SIDEWAYS, so each `pre` is `tabindex="0" role="region"` with a label: a region that scrolls and
 *  cannot be focused cannot be read without a mouse, which the gate caught on 2026-12-17 in Query tables' panel.
 *
 *  tests/sql-equivalent.test.mjs runs each one in SQLite on the step's input and compares the rows with the step's own
 *  result.
 *
 *  WHAT THE QUERY READS. The input is a table named by its step's label, with the columns of the file: a wide file is one
 *  row per record with its own columns, never one row per record per column. A key column is text, an empty cell an empty
 *  string; a number column is a number, an empty cell NULL (`sqlRowsOf`).
 *
 *  WHERE PLAIN SQL WOULD DIFFER, the query is written to match the step and a comment line in it says why. A setting
 *  this cannot write exactly is said as not shown, never approximated. */
import {wideRecords,type DataTable} from './data-table.js';
import type {ParamsByType} from './types.js';
import {sqlMarkup} from './sql-colours.js';

export interface SqlShown {sql?:string; notShown?:string;
  /** A published ruleset's contract as a query of its own (experiment 254): one row for each finding the step makes of it. */
  contractSql?:string}
/** THE AS SQL SECTION'S BODY, the same wherever a table step shows its query: the query, or why none is shown, or that
 *  the tables have not arrived. `make` runs only when they have; a step's refusal is said as its run says it.
 *
 *  `runs` says whether a **Run it** follows (`sql-run-tab.ts`, in the Configure dialogs since 2026-12-17). Where one
 *  does, this does not end "Nothing runs it": the sentence was true of the Inspector, where nothing did, and became a
 *  contradiction of the button underneath it the day the query moved into a tab. */
export function sqlSectionBody(ready:boolean,make:()=>SqlShown,esc:(v:unknown)=>string,inputs='the input',runs=false):string{
  if(!ready)return '<p class="muted">Shown once the table arrives: run the workflow.</p>';
  let shown:SqlShown;try{shown=make();}catch(e){shown={notShown:(e as Error).message};}
  const contract=shown.contractSql?`<pre class="sql-equivalent" tabindex="0" role="region" aria-label="The contract's checks as SQL">${sqlMarkup(shown.contractSql,esc)}</pre>`
    +`<small class="muted">The contract's checks as a query: one row for each finding the step makes of the table. Query tables runs it as it is.</small>`:'';
  return contract+(shown.sql?`<pre class="sql-equivalent" tabindex="0" role="region" aria-label="The SQL this step amounts to">${sqlMarkup(shown.sql,esc)}</pre>`
    +`<small class="muted">The query that makes this table in SQLite from ${inputs}, named by ${inputs==='the input'?'its step':'their steps'}.${runs?'':' Nothing runs it.'}</small>`
    :`<p class="muted">${esc(shown.notShown??'')}</p>`);
}

/** A name in a query: double quotes, a double quote doubled. */
export const ident=(name:string)=>`"${name.replace(/"/g,'""')}"`;
/** A text value in a query: single quotes, a single quote doubled. */
export const literal=(value:string)=>`'${value.replace(/'/g,"''")}'`;
const numberish=(v:string)=>v.trim()!==''&&Number.isFinite(Number(v));
/** A kept label written as a number, as Relate reads one (`isNumberLabel` in relate-table.ts). */
const isNumberLabel=(label:string)=>/^-?\d+(\.\d+)?$/.test(label.trim());

/** THE TABLE THE QUERY READS: its columns, which hold numbers, and its rows, as the file has them. */
export interface SqlTable {columns:string[]; numbers:string[]; rows:Record<string,string|number|null>[]}
/** A PLAIN NUMBER, written as a number and nothing else: not "12 kg", not "unknown". One definition, used both
 *  when deciding whether a declared numeric key really holds numbers and when Apply ruleset names a cell that does
 *  not, so the two can never disagree about what a number is. */
const plainNumber=(v:string):boolean=>/^\s*-?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?\s*$/.test(v);
export function sqlRowsOf(table:DataTable):SqlTable{
  // A KEY COLUMN DECLARED TO HOLD NUMBERS IS LOADED AS ONE (`sql-1`, PR #63's SQL audit, fixed 2026-12-17).
  // `numericKeys` is where a person said so, with the unit (experiment 181), and this function used to ignore it:
  // every key went through `String(...)` and `numbers` held the value column alone. That is not confined to a panel
  // -- `queryTables` types each column from `numbers` (src/query-tables.ts:88), so the column was created TEXT, where
  // SQLite compares '1000' below '9' and an empty cell arrives as '' instead of NULL and is counted by AVG. The
  // measured case: AVG over 1000, 9 and an empty cell gave 336.33 instead of 504.5.
  // DECLARED IS NOT THE SAME AS HOLDS. A key column counts as numeric here only where every cell that has anything in
  // it is a plain number: a column with "12 kg" or "unknown" in it does not hold numbers, whatever was declared, and
  // saying it does would be the same kind of wrong this fix is for. It also keeps Apply ruleset's refusal reachable --
  // `applyRulesetSql` returns early for a column in `numbers` (below), and the branch after it is what names the odd
  // value to the practitioner (Gemini's review of PR #45, finding 8). Nothing is coerced and nothing is dropped: an
  // untidy column is loaded as text, exactly as it was before this change.
  const numericKey=(k:string):boolean=>Object.hasOwn(table.numericKeys??{},k)
    &&table.rows.every(r=>{const v=r.key[k];return v===null||v===undefined||String(v).trim()===''||plainNumber(String(v));});
  const cell=(numeric:boolean,v:unknown):string|number|null=>{
    if(!numeric)return String(v??'');
    if(v===null||v===undefined||String(v).trim()==='')return null;
    return Number(v);
  };
  const wide=wideRecords(table);
  if(wide){
    const numericSubject=new Set(wide.subject.filter(numericKey));
    const rows=wide.records.map(r=>({...Object.fromEntries(wide.subject.map(k=>[k,cell(numericSubject.has(k),r.key[k])])),
      ...Object.fromEntries(wide.columns.map(c=>[c,r.values[c]??null]))}));
    return {columns:[...wide.subject,...wide.columns],
      numbers:[...wide.subject.filter(k=>numericSubject.has(k)),...wide.columns],rows};
  }
  const value=table.valueField;
  const numericKeyColumns=table.keys.filter(numericKey);
  const numeric=new Set(numericKeyColumns);
  const keysOf=(r:DataTable['rows'][number])=>Object.fromEntries(table.keys.map(k=>[k,cell(numeric.has(k),r.key[k])]));
  // A TABLE OF KEYS has no value column, and is read with its own columns only (PR #42 review).
  if(!value)return {columns:[...table.keys],numbers:numericKeyColumns,rows:table.rows.map(keysOf)};
  const rows=table.rows.map(r=>({...keysOf(r),[value]:r.value??null}));
  return {columns:[...table.keys,value],numbers:[...numericKeyColumns,value],rows};
}
const measureOf=(table:DataTable)=>table.wide&&table.keys.includes(table.wide.measureKey)?table.wide.measureKey:undefined;
/** A WIDE FILE'S MEASURE COLUMNS, which `file.numbers` stopped being a synonym for on 2026-12-17 (Gemini's review of
 *  PR #64, 2026-12-18). Since `sqlRowsOf` began loading a key column declared to hold numbers as a number, `numbers`
 *  holds those subject keys too -- so a wide file keyed by `year` had `year` read as one of the columns it measures.
 *  `wideRecords` is the authority on the split: everything but the measure key is subject, the rest are columns. */
const wideColumnsOf=(table:DataTable):string[]=>wideRecords(table)?.columns??[];
const wideSubjectOf=(table:DataTable):string[]=>wideRecords(table)?.subject??[];

/** SELECT ROWS BY VALUE (0.8.0). */
export function selectRowsSql(p:ParamsByType['select_rows'],table:DataTable,input:string):SqlShown{
  const from=ident(input),made=measureOf(table),file=sqlRowsOf(table);
  const subject=made?wideSubjectOf(table).filter(c=>file.columns.includes(c)):[];
  if(p.first){
    const {n,by,order}=p.first,within=(p.first.within??[]).filter(Boolean);
    // A key column holds text: ranked as a number, so 9 comes before 10.
    const v=file.numbers.includes(by)?ident(by):`CAST(${ident(by)} AS REAL)`;
    // THE RANK'S NAME IS ONE THE TABLE DOES NOT HAVE, and the file's own columns are selected by name: a column already
    // called rank was read in its place (PR #40's review, 2026-12-09); SQLite matches names whatever their case, so
    // Rank is the same name (the final review).
    const held=new Set(file.columns.map(c=>c.toLowerCase()));
    let rank='rank';for(let k=2;held.has(rank);k++)rank=`rank_${k}`;
    return {sql:[
      `-- Ties for the last place are all kept, so RANK and not ROW_NUMBER; a row with no ${by} is not ranked.`,
      `-- Fieldwork lists the groups as they first come, each by its value; this query sets no order.`,
      `SELECT ${file.columns.map(ident).join(', ')} FROM (`,
      `  SELECT *, RANK() OVER (${within.length?`PARTITION BY ${within.map(ident).join(', ')} `:''}ORDER BY ${v} ${order==='largest'?'DESC':'ASC'}) AS ${ident(rank)}`,
      `  FROM ${from}`,
      // `sql-6` (PR #63's SQL audit, 2026-12-17): a cell of only spaces is not a value. `<> ''` let "   " through,
      // and CAST('   ' AS REAL) is 0, so it ranked ahead of every real number when the smallest were asked for,
      // where `selectFirst` skips it. A number column cannot hold spaces, so it needs the NULL test alone.
      `  WHERE ${file.numbers.includes(by)?`${ident(by)} IS NOT NULL`:`${ident(by)} IS NOT NULL AND TRIM(${ident(by)}) <> ''`}`,
      `)`,
      `WHERE ${ident(rank)} <= ${n};`].join('\n')};
  }
  if(p.separator)return {notShown:'A cell listing several values is matched by any one of them; SQLite has no plain way to split a cell, so no query is shown.'};
  const column=p.keyColumn;
  // CHOOSING AMONG A WIDE FILE'S COLUMNS chooses columns, not rows.
  if(made&&column===made){
    const columns=wideColumnsOf(table);
    const named=p.values.map(v=>v.trim()).filter(Boolean),kept=p.leaveOut?columns.filter(c=>!named.includes(c)):named.filter(c=>columns.includes(c));
    return {sql:[`-- Choosing among the file's columns keeps columns, not rows.`,`SELECT ${[...subject,...kept].map(ident).join(', ')}`,`FROM ${from};`].join('\n')};
  }
  if(p.range&&(p.range.from||p.range.to)){
    const values=file.rows.map(r=>String(r[column]??'')).filter(v=>v!=='');
    // DATES ONLY WHERE THE CELLS ARE DATES; a column with no values is read by the range's own ends (PR #40's review).
    const isDate=(v:string)=>/^\d{4}-\d{2}-\d{2}/.test(v);
    const dates=values.length?values.every(isDate):[p.range.from,p.range.to].filter(Boolean).every(v=>isDate(v!)),c=ident(column);
    const ends=dates
      ?[p.range.from&&`${c} >= ${literal(p.range.from)}`,p.range.to&&`substr(${c}, 1, 10) <= ${literal(p.range.to)}`]
      :[p.range.from&&`CAST(${c} AS REAL) >= ${Number(p.range.from)}`,p.range.to&&`CAST(${c} AS REAL) <= ${Number(p.range.to)}`];
    return {sql:[
      ...(dates&&p.range.to?[`-- A day as the end takes the whole day: a date and time on ${p.range.to} is kept.`]:[]),
      `SELECT *`,`FROM ${from}`,`WHERE ${c} <> ''`,...ends.filter(Boolean).map(e=>`  AND ${e}`)].join('\n')+';'};
  }
  const named=p.values.map(v=>v.trim()).filter(Boolean),c=ident(column);
  if(!column||!named.length)return {notShown:'Not set up yet: choose what to keep in Configure\u2026'};
  const list=named.map(v=>file.numbers.includes(column)&&numberish(v)?String(Number(v)):literal(v)).join(', ');
  if(p.leaveOut)return {sql:[
    `-- An empty cell is kept: NOT IN alone would drop it, since NULL is never NOT IN a list.`,
    `SELECT *`,`FROM ${from}`,`WHERE ${c} IS NULL OR ${c} NOT IN (${list});`].join('\n')};
  return {sql:[
    `-- In the order the values are named.`,
    `SELECT *`,`FROM ${from}`,`WHERE ${c} IN (${list})`,
    `ORDER BY CASE ${c} ${named.map((v,i)=>`WHEN ${file.numbers.includes(column)&&numberish(v)?String(Number(v)):literal(v)} THEN ${i}`).join(' ')} END, rowid;`].join('\n')};
}

/** TOTAL WITHIN GROUPS (0.11.0): one row per group. A share and each row beside its group are not shown yet. The median since
 *  2026-12-10. */
export function groupTableSql(p:ParamsByType['group_table'],table:DataTable,input:string):SqlShown{
  if(p.share)return {notShown:'Shares are not shown as SQL yet.'};
  if(p.beside)return {notShown:'Each row beside its group is not shown as SQL yet.'};
  const aggregate=p.aggregate??'sum';
  const from=ident(input),made=measureOf(table),file=sqlRowsOf(table);
  const by=p.by.map(b=>b.trim()).filter(Boolean);
  if(!by.length)return {notShown:'Not set up yet: choose the columns to total within in Configure\u2026'};
  if(made&&by.includes(made))return {notShown:'Totals by a wide file\'s columns are not shown as SQL yet.'};
  // `sql-11` (PR #63's SQL audit, 2026-12-17): the step refuses to total by every key column -- every row is already
  // its own group -- and this returned a runnable query, so the Inspector offered SQL for a step that would not run.
  // The two now refuse together, in the step's own words.
  // Only where every row really is its own group: a table with repeated keys still totals, and the step allows it.
  if(!made&&table.keys.length&&table.keys.every(k=>by.includes(k))
    &&new Set(table.rows.map(r=>table.keys.map(k=>String(r.key[k]??'')).join('\u0000'))).size===table.rows.length)
    return {notShown:'Those are all of this table\'s key columns, so every row is already its own group and totalling '
      +'would change nothing. Leave out the column whose rows should be added up.'};
  if(made&&p.total&&!file.columns.includes(p.total))return {notShown:`This table has no "${p.total}" column.`};
  if(p.total&&table.numericKeys?.[p.total])return {notShown:`"${p.total}" is read in its unit, such as "4 hours"; that reading is not shown as SQL yet.`};
  // WHAT IS TOTALLED: the value column, the column chosen, or, on a wide file, each of its columns.
  const measures=aggregate==='count'?[]:p.total?[p.total]:made?wideColumnsOf(table):[table.valueField];
  const keyColumn=(m:string)=>!file.numbers.includes(m);
  const read=(m:string)=>keyColumn(m)?`CAST(NULLIF(TRIM(${ident(m)}), '') AS REAL)`:ident(m);
  const sql=(m:string)=>{const v=read(m);
    // MEDIAN IS IN THE SQLITE FIELDWORK SHIPS (2026-12-10): sql.js builds in SQLite's extension functions, and its median
    // is this step's, the middle value or the mean of the middle two, empty cells skipped. It is not in SQLite itself.
    const fn=aggregate==='sum'?'SUM':aggregate==='minimum'?'MIN':aggregate==='maximum'?'MAX':aggregate==='median'?'MEDIAN':'AVG';
    // AN EMPTY CELL MAKES ITS GROUP'S TOTAL UNKNOWN, unless empty cells are excluded: SQL's aggregates skip it silently.
    const body=aggregate==='sum'&&p.excludeMissing?`COALESCE(SUM(${v}), 0)`:`${fn}(${v})`;
    return p.excludeMissing?body:`CASE WHEN COUNT(${v}) = COUNT(*) THEN ${body} END`;};
  const selected=[...by.map(ident),
    ...(aggregate==='count'?[`COUNT(*) AS ${ident(table.record?.many??'rows')}`]:measures.map(m=>`${sql(m)} AS ${ident(m)}`))];
  // THE GROUPS IN ORDER: by their numbers where every value of a column starts with one, otherwise as they first come.
  const leading=(v:string)=>/^\s*-?\d/.test(v);
  const groupsHeld=new Set(file.rows.map(r=>by.map(b=>String(r[b]??'')).join('\u0000')));
  const numbered=by.filter(b=>[...groupsHeld].every(g=>leading(g.split('\u0000')[by.indexOf(b)]??'')));
  // THE INNER TABLE'S NAME IS NOT THE INPUT'S: a step before named "first" compared each row with itself (PR #40's review),
  // and "First" too, since SQLite matches names whatever their case (the final review).
  let alias='first';for(let k=2;alias===input.toLowerCase();k++)alias=`first_${k}`;
  // `sql-9` (PR #63's SQL audit, 2026-12-17): groups that tie on the number kept whatever order SQLite chose, which
  // it does not promise. The step sorts with a stable sort, so tied groups stay in the order they first came; the
  // trailing MIN(rowid) says that in SQL rather than leaving it to the engine.
  const order=numbered.length
    ?[...by.map(b=>numbered.includes(b)?`CAST(${ident(b)} AS REAL)`:`(SELECT MIN(rowid) FROM ${from} AS ${ident(alias)} WHERE ${ident(alias)}.${ident(b)} = ${from}.${ident(b)})`),'MIN(rowid)']
    :['MIN(rowid)'];
  return {sql:[
    ...(p.excludeMissing?[`-- Empty cells excluded: each group totals what was recorded.`]
      :aggregate==='count'?[]:[`-- A group holding an empty cell totals to nothing known, so the total is NULL there.`]),
    ...(aggregate==='sum'?[`-- Fieldwork rounds a sum to the most decimals among the values it adds.`]:[]),
    ...(aggregate==='median'?[`-- MEDIAN comes with the SQLite build Fieldwork uses (sql.js); SQLite on its own has none.`]:[]),
    `SELECT ${selected.join(',\n       ')}`,`FROM ${from}`,`GROUP BY ${by.map(ident).join(', ')}`,`ORDER BY ${order.join(', ')};`].join('\n')};
}

/** A NAME THE TABLE HAS NOT GOT, from `base`, compared in lower case since SQLite matches names whatever their case
 *  (PR #40's review). */
const freeName=(base:string,held:Iterable<string>)=>{const taken=new Set([...held].map(c=>c.toLowerCase()));
  let name=base;for(let k=2;taken.has(name.toLowerCase());k++)name=`${base}_${k}`;return name;};

/** APPEND ROWS (experiment 248, after Select rows and Total within groups): each table's rows, one after another, as
 *  `UNION ALL`, every table's columns lined up as the step lines them up. The step's own result decides the columns,
 *  so a refusal of the step is said here as it is said on a run. */
export function appendRowsSql(p:ParamsByType['append_rows'],tables:DataTable[],names:string[],
    append:typeof import('./append-rows.js').appendTables,lineUp:typeof import('./append-rows.js').lineUpOf,
    label:typeof import('./append-rows.js').appendLabel):SqlShown{
  if(tables.length<2)return {notShown:'Shown once every input has a table: run the workflow.'};
  const result=append(tables,p,names),out=sqlRowsOf(result.table);
  const source=p.nameSource?p.sourceColumn?.trim():undefined,newKey=p.newKey?.trim();
  const under=lineUp(tables,p);
  const part=freeName('part',out.columns),at=freeName('row_at',out.columns);
  // `sql-4` (PR #63's SQL audit, 2026-12-17). A WIDE FILE IS MELTED BEFORE IT IS STACKED: the step makes one row per
  // record per column, and this generator selected the wide table's OWN columns, found neither the measure nor the
  // value among them, and filled both with blanks -- 2 rows where the step made 4, every value gone. A melt is one
  // SELECT per column, UNION ALL'd, so the parts below are per table AND per column, with `col_at` keeping the
  // step's order (record first, then column) where two parts share a rowid.
  // ONLY WHERE THE STACKED TABLE IS LONG. Wide stacked on wide stays wide -- the step keeps the columns and leaves a
  // column the other has not got NULL -- so there is nothing to melt and the per-column select below is right.
  const melting=!result.table.wide;
  const meltOf=(table:DataTable):string[]|undefined=>{
    if(!table.wide||!melting)return undefined;
    const file=sqlRowsOf(table);
    return wideColumnsOf(table).filter(c=>file.columns.includes(c));
  };
  const measureAs=result.table.wide?.measureKey??tables.find(x=>x.wide)?.wide?.measureKey;
  const valueAsName=result.table.valueField;
  // Where the melted shape does not line up with the stacked table's columns, say so rather than emit a query that
  // quietly drops the values -- which is the defect this replaces.
  if(melting&&tables.some(x=>x.wide)&&!(measureAs&&out.columns.includes(measureAs)&&valueAsName&&out.columns.includes(valueAsName)))
    return {notShown:'A wide file stacked under columns renamed here is not shown as SQL yet.'};
  const at2=freeName('col_at',[...out.columns,part,at]);
  const selects=tables.flatMap((table,i)=>{const own=sqlRowsOf(table);
    const melt=meltOf(table);
    if(melt)return melt.map((m,j)=>{
      const columns=out.columns.filter(c=>c!==newKey).map(c=>{
        if(c===source)return `${literal(label(p,i))} AS ${ident(c)}`;
        if(c===measureAs)return `${literal(m)} AS ${ident(c)}`;
        if(c===valueAsName)return `${ident(m)} AS ${ident(c)}`;
        return own.columns.includes(c)?ident(c):`${out.numbers.includes(c)?'NULL':"''"} AS ${ident(c)}`;});
      return `  SELECT ${i+1} AS ${ident(part)}, rowid AS ${ident(at)}, ${j+1} AS ${ident(at2)}, ${columns.join(', ')}\n  FROM ${ident(names[i]||`table ${i+1}`)}`;});
    return [((table:DataTable)=>{
    // A WIDE FILE'S VALUE IS NOT ONE OF ITS COLUMNS: only a table read long has a value column to stack under another name.
    const valueAs=!table.wide&&p.valuesAs?.trim()&&table.valueField!==p.valuesAs.trim()?{[p.valuesAs.trim()]:table.valueField}:{};
    const columns=out.columns.filter(c=>c!==newKey).map(c=>{
      if(c===source)return `${literal(label(p,i))} AS ${ident(c)}`;
      // A COLUMN MOVED UNDER ANOTHER NAME is not also kept under its own (PR #42 review).
      const moved=under.some(m=>m.table===i&&m.column===c&&m.as!==c);
      const from=under.find(m=>m.table===i&&m.as===c)?.column??(valueAs as Record<string,string>)[c]??(own.columns.includes(c)&&!moved?c:undefined);
      if(from===undefined)return `${out.numbers.includes(c)?'NULL':"''"} AS ${ident(c)}`;
      return from===c?ident(c):`${ident(from)} AS ${ident(c)}`;});
    return `  SELECT ${i+1} AS ${ident(part)}, rowid AS ${ident(at)}, 1 AS ${ident(at2)}, ${columns.join(', ')}\n  FROM ${ident(names[i]||`table ${i+1}`)}`;})(table)];});
  const lacking=result.missing.length?[`-- A column a table has not got is empty on its rows: '' for a key, NULL for a number.`]:[];
  return {sql:[
    ...lacking,
    ...(newKey?[`-- "${newKey}" numbers the rows 1 to ${out.rows.length}, in the order they are stacked.`]:[]),
    `SELECT ${[...(newKey?[`ROW_NUMBER() OVER (ORDER BY ${ident(part)}, ${ident(at)}, ${ident(at2)}) AS ${ident(newKey)}`]:[]),...out.columns.filter(c=>c!==newKey).map(ident)].join(', ')}`,
    `FROM (`,selects.join('\n  UNION ALL\n'),`)`,
    `ORDER BY ${ident(part)}, ${ident(at)}, ${ident(at2)};`].join('\n')};
}

/** HOW SQLITE WOULD FOLD A KEY, by the query this writes, mirrored here to check it against the step's own folding on
 *  the step's own keys: SQLite's LOWER changes A to Z only and its TRIM removes spaces only, so the query is shown only
 *  where, on these keys, it folds every one as the step does. `chars` are the characters read as a space. */
const sqliteFold=(value:string,fuzzy:boolean,chars:readonly string[],passes:number)=>{
  let v=value;
  if(fuzzy){for(const c of chars)v=v.split(c).join(' ');for(let k=0;k<passes;k++)v=v.split('  ').join(' ');}
  return v.replace(/^ +| +$/g,'').replace(/[A-Z]/g,c=>c.toLowerCase());
};
const foldSql=(column:string,fuzzy:boolean,chars:readonly string[],passes:number)=>{
  let v=column;
  if(fuzzy){for(const c of chars)v=`REPLACE(${v}, ${literal(c)}, ' ')`;for(let k=0;k<passes;k++)v=`REPLACE(${v}, '  ', ' ')`;}
  return `LOWER(TRIM(${v}))`;
};

/** RELATE A COLUMN FROM ANOTHER TABLE (experiment 248): the first table's rows, each with the column brought from the
 *  second table's row whose key is the same once folded, as a `JOIN`. The step's own run decides whether it can be
 *  shown: a key the second table gives two values, or unmatched rows nobody has decided about, is said as on a run. */
export function relateTableSql(p:ParamsByType['relate_table'],left:DataTable,right:DataTable,leftName:string,rightName:string,
    relate:typeof import('./relate-table.js').relateTable,fold:(value:string,mode:'exact'|'fuzzy')=>string):SqlShown{
  if(p.within)return {notShown:'A date matched to the period that holds it is not shown as SQL yet.'};
  if(p.spelling)return {notShown:'Names matched allowing for spelling are not shown as SQL: SQLite has no such comparison.'};
  const result=relate(left,right,p);
  const fuzzy=(p.normalisation??'fuzzy')==='fuzzy';
  const keys=[p.on.trim(),...(p.alsoOn??[]).map(k=>k.trim()).filter(Boolean)].filter((k,i,all)=>all.indexOf(k)===i);
  const rightKeys=[p.rightOn?.trim()||keys[0]!,...keys.slice(1)];
  const first=sqlRowsOf(left),second=sqlRowsOf(right),out=sqlRowsOf(result.table);
  const cells=[...keys.flatMap(k=>first.rows.map(r=>String(r[k]??''))),...rightKeys.flatMap(k=>second.rows.map(r=>String(r[k]??'')))];
  // THE CHARACTERS READ AS A SPACE, those the keys hold; and enough passes to make any run of spaces one.
  const chars=fuzzy?[...new Set([...cells.join('')].filter(c=>c!==' '&&!/[\p{L}\p{N}]/u.test(c)))]:[];
  let longest=1;for(const c of cells){const spaced=chars.reduce((v,ch)=>v.split(ch).join(' '),c);for(const m of spaced.match(/ +/g)??[])longest=Math.max(longest,m.length);}
  const passes=fuzzy?Math.ceil(Math.log2(longest)):0;
  const differs=cells.find(c=>sqliteFold(c,fuzzy,chars,passes)!==fold(c,fuzzy?'fuzzy':'exact'));
  if(differs!==undefined)return {notShown:`SQLite cannot fold the key "${differs}" as this step does (its LOWER changes A to Z only, and its TRIM removes spaces only), so no query is shown.`};
  const as=p.bringAs?.trim()||p.bring.trim(),also=[...new Set((p.alsoBring??[]).map(c=>c.trim()).filter(c=>c&&c!==p.bring.trim()))];
  const bringsNumber=second.numbers.includes(p.bring.trim());
  const held=[...first.columns,...second.columns,...out.columns];
  const a=freeName('first',[...held,leftName,rightName]),b=freeName('second',[...held,leftName,rightName,a]);
  const at=freeName('row_at',held),seen=freeName('seen',held),k=keys.map((_,i)=>freeName(`key_${i+1}`,held));
  const declared=result.declared?.decision,label=declared==='keep'?result.declared!.label??'':declared==='empty'?'':undefined;
  // AN ABSENT NUMBER STAYS NULL (`sql-1`, 2026-12-17). This used to be `COALESCE(x, '')` for a brought number, which
  // matched the step while the step itself wrote '' into a numeric key column. Now that `sqlRowsOf` reads
  // `numericKeys`, the step's own cell is NULL, and '' in a REAL column is neither the same value nor the same type.
  // SQLite groups NULLs together, so the GROUP BY below is unaffected.
  const brought=ident(p.bring.trim()),broughtSql=brought;
  // WHETHER THE ROW MATCHED, not whether the cell it brought is empty (Gemini's review of PR #64, 2026-12-18). The
  // join is a LEFT JOIN wherever a label is written, so the first key is NULL exactly on the rows that found nothing.
  // COALESCE could not tell those from a row that DID match and brought an empty numeric cell -- which now arrives as
  // NULL, since `sqlRowsOf` reads `numericKeys` -- and wrote the unmatched label over a matched row's empty value,
  // where the step keeps it empty.
  const unmatched=`${b}.${ident(k[0]!)} IS NULL`;
  const pick=(c:string)=>{
    // A KEPT CATEGORY IS WRITTEN AS A NUMBER only where the step makes it one: a number brought, and a label written as a
    // number (PR #42 review: '007' on a column of text was written 007, and SQLite gave 7).
    // A number with no match is left NULL rather than coalesced to '': "kept empty" on a numeric column means no
    // number, which is what the step now records.
    if(c===as)return label===undefined||(label===''&&bringsNumber)?`${b}.${ident(as)}${label===''&&bringsNumber?` AS ${ident(as)}`:''}`
      :`CASE WHEN ${unmatched} THEN ${bringsNumber&&isNumberLabel(label)?label.trim():literal(label)} ELSE ${b}.${ident(as)} END AS ${ident(as)}`;
    // The same for a column brought beside it: a numeric one with no match is NULL, not ''.
    if(also.includes(c))return label===undefined||second.numbers.includes(c)?`${b}.${ident(c)}`
      :`CASE WHEN ${unmatched} THEN '' ELSE ${b}.${ident(c)} END AS ${ident(c)}`;
    return `${a}.${ident(c)}`;};
  return {sql:[
    ...(fuzzy?[`-- Keys compared as this step compares them: in lower case, ${chars.length?`each of ${chars.map(c=>JSON.stringify(c)).join(' ')} read as a space, a run of spaces as one, `:''}spaces at either end removed.`]
      :[`-- Keys compared as this step compares them: in lower case, spaces at either end removed.`]),
    `-- A key the second table gives once is brought once; a row whose key is empty matches nothing.`,
    ...(p.several==='each'?[`-- One row per match: a key the second table gives several values repeats the row, once for each.`]:[]),
    ...(label===undefined?[]:label===''?[`-- Rows with no match are kept, the brought column empty.`]:[`-- Rows with no match are kept, under ${JSON.stringify(label)}.`]),
    ...(bringsNumber?[`-- A key whose rows in the second table all have no "${p.bring.trim()}" brings an empty cell.`]:[]),
    `WITH ${a} AS (`,
    `  SELECT *, rowid AS ${ident(at)}, ${keys.map((c,i)=>`${foldSql(ident(c),fuzzy,chars,passes)} AS ${ident(k[i]!)}`).join(', ')}`,
    `  FROM ${ident(leftName)}`,
    `), ${b} AS (`,
    `  SELECT ${[...k.map(ident),bringsNumber?`${broughtSql} AS ${ident(as)}`:as===p.bring.trim()?brought:`${brought} AS ${ident(as)}`,...also.map(ident)].join(', ')}, MIN(${ident(at)}) AS ${ident(seen)}`,
    `  FROM (SELECT *, rowid AS ${ident(at)}, ${rightKeys.map((c,i)=>`${foldSql(ident(c),fuzzy,chars,passes)} AS ${ident(k[i]!)}`).join(', ')} FROM ${ident(rightName)})`,
    `  WHERE ${k.map(c=>`${ident(c)} <> ''`).join(' AND ')}`,
    ...(bringsNumber?[`    AND (${ident(p.bring.trim())} IS NOT NULL OR NOT EXISTS (SELECT 1 FROM ${ident(rightName)} AS ${ident('other')} WHERE ${rightKeys.map((c,i)=>`${foldSql(`${ident('other')}.${ident(c)}`,fuzzy,chars,passes)} = ${ident(k[i]!)}`).join(' AND ')} AND ${ident('other')}.${ident(p.bring.trim())} IS NOT NULL))`]:[]),
    // GROUPED BY WHAT IS BROUGHT, not by its new name: a name the second table has a column of would read that column
    // (PR #42 review).
    `  GROUP BY ${[...k.map(ident),broughtSql,...also.map(ident)].join(', ')}`,
    `)`,
    `SELECT ${out.columns.map(pick).join(', ')}`,
    `FROM ${a} ${label===undefined?'':'LEFT '}JOIN ${b} ON ${k.map(c=>`${a}.${ident(c)} = ${b}.${ident(c)}`).join(' AND ')}`,
    `ORDER BY ${a}.${ident(at)}, ${b}.${ident(seen)};`].join('\n')};
}

/** APPLY RULESET, OVER A TABLE (the practitioner, 2026-12-12: "If the input is a table should it show the SQL too?", then
 *  yes, in 0.228). Each column the rules give is a CASE: the value of the rule that matches, none where two rules that
 *  match give different values, the column's otherwise where no rule gives one. Written only where it is the step
 *  exactly: a rule that reads what another concludes, a previous row, a sort, a date, a word at the start of an item,
 *  or a wide table is said as not shown, never approximated. */
export interface RulesSql {
  fields:{attribute:string;predicate:string;kind:string}[];
  rules:{any:{all:{field:string;comparator:string;value:unknown}[]}[];then:{predicate:string;value?:string;column?:string;
    compute?:{left:unknown;operator:string;right:unknown;per?:string};datetime?:unknown;datePart?:unknown;
    countTokens?:{field:string;tokens:string};addPoints?:number|{setting:string}}[]}[];
  otherwise?:{predicate:string;value:string}[];
  order?:{by?:string};
}
/** A PUBLISHED RULESET'S TABLE CONTRACT, AS IT DECLARES IT (experiment 254). */
export interface TableContractSql {requiredKeys?:string[]; allowedUnits?:string[]; closedVocabulary?:{column:string;values:string[]}[]}
/** THE CONTRACT'S CHECKS AS ONE QUERY, made from what the ruleset declares (the practitioner, 2026-12-13: "We need the AR6
 *  ruleset also expressed in the SQL widget as a validation that it's not a hardcoded ruleset."). One row for each
 *  finding `tableContractFindings` makes: a key column it declares that the table lacks, and each value outside a set
 *  it declares, with how many rows hold it. The unit is the table's stated unit, not a value in its rows, so it is
 *  said in a comment and not checked. */
export function contractSql(title:string,contract:TableContractSql,table:DataTable,input:string):string{
  const file=sqlRowsOf(table),from=ident(input);
  const keys=contract.requiredKeys??[];
  // A COMMENT IS ONE LINE (review of PR #50): a line break in a title or a stated unit ended the comment, and what
  // followed it was SQL.
  const said=(text:string)=>text.replace(/[\r\n\u2028\u2029]+/g,' ');
  // EVERY PART NAMES ITS COLUMNS (review of PR #50): with no key column declared, the first part was a set of values,
  // and its columns were named for the literals in it.
  const parts=[...(keys.length?[`SELECT 'FieldMissing' AS kind, k.name AS "column", NULL AS value, NULL AS records\n`
      +`FROM (${keys.map(k=>`SELECT ${literal(k)} AS name`).join(' UNION ALL ')}) AS k\n`
      // THE TABLE'S KEY COLUMNS, as the step reads them (review of PR #50): its columns in the file include the value
      // column, which is not a key, and a wide table's measure is a key with no column of its own.
      +`WHERE k.name NOT IN (${(table.keys??[]).map(literal).join(', ')||'NULL'})`]:[]),
    // A SET ON A COLUMN THE TABLE LACKS is not checked, as the step does not: its absence is the finding above.
    ...(contract.closedVocabulary??[]).filter(c=>file.columns.includes(c.column)).map(c=>
      `SELECT 'ValueNotCoded' AS kind, ${literal(c.column)} AS "column", ${ident(c.column)} AS value, COUNT(*) AS records\nFROM ${from}\n`
      +`WHERE ${ident(c.column)} <> '' AND ${ident(c.column)} NOT IN (${c.values.map(literal).join(', ')})\nGROUP BY ${ident(c.column)}`)];
  const units=contract.allowedUnits??[];
  return [said(`-- ${title}'s contract: a row for each key column it declares that the table lacks, and each value outside a set it declares.`),
    ...(units.length?[said(`-- Its unit, ${units.join(' or ')}, is checked against the table's stated unit${table.unit?` ("${table.unit}")`:''}, which is not in its rows.`)]:[]),
    parts.length?parts.join('\nUNION ALL\n')+';':`SELECT NULL AS kind WHERE 0;`].join('\n');
}
export function applyRulesetSql(r:RulesSql,settings:Record<string,number|string|null|undefined>,table:DataTable,input:string,
    contract?:{title:string;table?:TableContractSql}):SqlShown{
  const withContract=(shown:SqlShown):SqlShown=>contract?.table?{...shown,contractSql:contractSql(contract.title,contract.table,table,input)}:shown;
  const not=(why:string):SqlShown=>withContract({notShown:`${why} SQL is not shown for it yet.`});
  if(wideRecords(table))return not('This table is one row per record with a column per measure, which the rules read whole.');
  if(r.order?.by)return not('These rules sort the records first.');
  const file=sqlRowsOf(table),from=ident(input);
  const local=(c:string)=>c.includes(':')?c.slice(c.indexOf(':')+1):c;
  const term=(v:unknown)=>`fwa:${String(v).trim().replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_+|_+$/g,'')||'None'}`;
  const words=(v:unknown)=>typeof v!=='string'?[]:v.split(',').map(w=>{const t=w.trim();return /^".*"$/.test(t)&&t.length>=2?t.slice(1,-1).toLowerCase():t.toLowerCase();}).filter(w=>w.trim().length>0);
  // WHAT A RULE CONCLUDES, READ BY ANOTHER (0.231; the practitioner, 2026-12-14: "This apply ruleset from sea level rise does
  // not have SQL"): the column it is written in, and whether a rule computes it, so a later layer of the query reads it.
  const columnOfThen=(t:{predicate:string;column?:string})=>t.column?.trim()||(t.predicate.includes(':')?t.predicate.slice(t.predicate.indexOf(':')+1):t.predicate);
  const concludedColumn=new Map<string,{column:string;computed:boolean}>();
  for(const x of r.rules)for(const t of x.then)if(!concludedColumn.has(t.predicate))
    concludedColumn.set(t.predicate,{column:columnOfThen(t),computed:!!(t.compute||t.countTokens||t.addPoints!==undefined)});
  for(const o of r.otherwise??[])if(!concludedColumn.has(o.predicate))concludedColumn.set(o.predicate,{column:columnOfThen(o),computed:false});
  const numericKeys=table.numericKeys??{};
  const plain=plainNumber;
  const comments:string[]=[];
  // A FIELD AS THE RULES READ IT: whether it is recorded, and its value, both never NULL in a condition.
  const read=(predicate:string):{known:string;value:string;kind:string}=>{
    // CONCLUDED BY A RULE: the column the layer inside this one gave, empty where no rule gave it a value.
    const made=concludedColumn.get(predicate);
    if(made){const c=ident(made.column);return {known:`COALESCE(${c}, '') <> ''`,value:c,kind:made.computed?'number':'term'};}
    const f=r.fields.find(x=>x.predicate===predicate);
    if(!f)throw new Error(`a rule reads ${local(predicate)}, which no column gives`);
    if(f.kind==='date'||f.kind==='datetime')throw new Error('a rule reads a date');
    const c=ident(f.attribute);
    if(!file.columns.includes(f.attribute))return {known:'0',value:'NULL',kind:f.kind};
    if(file.numbers.includes(f.attribute))return {known:`${c} IS NOT NULL`,value:c,kind:f.kind};
    if(f.kind==='number'){
      if(!(f.attribute in numericKeys))return {known:'0',value:'NULL',kind:f.kind};
      // A NUMBER KEPT AS TEXT, in a column declared numeric: read where it is a plain number.
      // SAID AS IT IS (Gemini's review of PR #45, finding 8): "unknown" is not a number written with its unit.
      const odd=file.rows.map(row=>String(row[f.attribute]??'')).find(v=>v.trim()!==''&&!plain(v));
      if(odd!==undefined)throw new Error(/^\s*[-+]?(\d+\.?\d*|\.\d+)/.test(odd)?`${f.attribute} holds a number written with its unit, "${odd}"`
        :`${f.attribute} holds "${odd}", which is not a number`);
      return {known:`TRIM(${c}) <> ''`,value:`CAST(${c} AS REAL)`,kind:f.kind};
    }
    return {known:`${c} <> ''`,value:c,kind:f.kind};
  };
  const settingOf=(v:unknown)=>typeof v==='object'&&v!==null&&'setting' in v?(v as {setting:string}).setting
    :typeof v==='string'&&/^\{\{.+\}\}$/.test(v)?v.slice(2,-2):undefined;
  const numberOf=(v:unknown):number|undefined=>{const s=settingOf(v);if(s!==undefined){const n=Number(settings[s]);return settings[s]===null||settings[s]===undefined||!Number.isFinite(n)?undefined:n;}
    return typeof v==='number'?v:undefined;};
  const condition=(c:{field:string;comparator:string;value:unknown}):string=>{
    // IS RECORDED, and IS NOT: the field's own reading.
    // WHETHER A CONCLUSION IS RECORDED is not a reading the step makes as it makes a column's: not said in SQL.
    if(c.field.endsWith('Known')&&concludedColumn.has(c.field.slice(0,-'Known'.length)))throw new Error('a rule asks whether what another rule concludes is recorded');
    if(c.field.endsWith('Known')&&!r.fields.some(f=>f.predicate===c.field)){
      const base=read(c.field.slice(0,-'Known'.length));
      if(c.comparator!=='equals'&&c.comparator!=='notEquals')throw new Error('a rule compares whether a value is recorded');
      const yes=(c.value===true||c.value==='true')===(c.comparator==='equals');
      return yes?`(${base.known})`:`NOT (${base.known})`;
    }
    const f=read(c.field);
    if(c.comparator==='startsWith'||c.comparator==='notStartsWith')throw new Error('a rule looks for a word at the start of an item');
    if(concludedColumn.has(c.field)&&f.kind==='term'){
      // A WORD ANOTHER RULE WROTE is the word as written: its value, its underscores read as spaces.
      if(c.comparator!=='equals'&&c.comparator!=='notEquals')throw new Error('a rule looks for words in what another rule concludes');
      const match=`${f.value} = ${literal(local(String(c.value)).replace(/_/g,' '))}`;
      return c.comparator==='equals'?`(${f.known} AND ${match})`:`(${f.known} AND NOT (${match}))`;
    }
    const paddedTokens=(valSql:string,attribute:string)=>{
      const unlike=file.rows.map(row=>String(row[attribute]??'')).find(v=>v.replace(/[A-Z]/g,ch=>ch.toLowerCase())!==v.toLowerCase());
      if(unlike!==undefined)throw new Error(`${attribute} holds "${unlike}", which SQLite's LOWER does not lower as the step does (it changes A to Z only)`);
      return `' ' || replace(replace(replace(replace(replace(replace(replace(lower(${valSql}), ',', ' '), ';', ' '), '/', ' '), '&', ' '), char(9), ' '), char(10), ' '), char(13), ' ') || ' '`;
    };
    if(c.comparator==='containsToken'||c.comparator==='notContainsToken'){
      if(f.kind!=='term')throw new Error('a rule looks for tokens in a number');
      const attribute=r.fields.find(x=>x.predicate===c.field)!.attribute;
      const padded=paddedTokens(f.value,attribute);
      const any=words(c.value).map(w=>`instr(${padded}, ${literal(` ${w} `)}) > 0`);
      const found=any.length?`(${any.join(' OR ')})`:'0';
      return `(${f.known} AND ${c.comparator==='containsToken'?found:`NOT ${found}`})`;
    }
    if(c.comparator==='contains'||c.comparator==='notContains'){
      if(f.kind!=='term')throw new Error('a rule looks for words in a number');
      // SQLITE'S LOWER CHANGES A TO Z ONLY (Gemini's review of PR #45, 2026-12-13): "Ébola suspect" holds "ébola" to the
      // step, which lowers every letter, and not to the query, as relateTableSql already says for a key.
      const attribute=r.fields.find(x=>x.predicate===c.field)!.attribute;
      const unlike=file.rows.map(row=>String(row[attribute]??'')).find(v=>v.replace(/[A-Z]/g,ch=>ch.toLowerCase())!==v.toLowerCase());
      if(unlike!==undefined)throw new Error(`${attribute} holds "${unlike}", which SQLite's LOWER does not lower as the step does (it changes A to Z only)`);
      const any=words(c.value).map(w=>`instr(lower(${f.value}), ${literal(w)}) > 0`);
      const found=any.length?`(${any.join(' OR ')})`:'0';
      return `(${f.known} AND ${c.comparator==='contains'?found:`NOT ${found}`})`;
    }
    let match:string;
    if(c.comparator==='equals'||c.comparator==='notEquals'){
      if(f.kind==='number'){const n=numberOf(c.value);if(n===undefined)return '0';match=`${f.value} = ${n}`;}
      else if(f.kind==='boolean'){const b=c.value===true||c.value==='true'||settingOf(c.value)!==undefined&&numberOf(c.value)===1;
        match=b?`${f.value} = 'true'`:`${f.value} <> 'true'`;}
      else{
        // A WORD IS MATCHED AS A TERM: its punctuation and spaces read as one underscore, those at its ends dropped. The
        // values of this table that read as the word are listed.
        const want=String(c.value);
        const attribute=r.fields.find(x=>x.predicate===c.field)!.attribute;
        const reading=[...new Set(file.rows.map(row=>String(row[attribute]??'')).filter(v=>v!==''&&term(v)===want))];
        if(reading.some(v=>v!==local(want)))comments.push(`-- ${local(want)} is matched as Fieldwork reads a word, ignoring punctuation and spaces at its ends: ${reading.map(literal).join(', ')}.`);
        match=reading.length?`${f.value} IN (${reading.map(literal).join(', ')})`:'0';
      }
      return c.comparator==='equals'?`(${f.known} AND ${match})`:`(${f.known} AND NOT (${match}))`;
    }
    const n=numberOf(c.value);
    if(f.kind!=='number'||n===undefined)return '0';
    const op={greaterThan:'>',notGreaterThan:'<=',lessThan:'<',notLessThan:'>='}[c.comparator];
    if(!op)throw new Error(`a rule compares by ${c.comparator}`);
    return `(${f.known} AND ${f.value} ${op} ${n})`;
  };
  const when=(rule:RulesSql['rules'][number])=>{
    const groups=rule.any.map(g=>g.all.length?g.all.map(condition).join(' AND '):'1');
    return groups.length===1?groups[0]!:`(${groups.map(g=>`(${g})`).join(' OR ')})`;
  };
  try{
    const columnOf=(t:{predicate:string;column?:string})=>t.column?.trim()||local(t.predicate);
    const order:string[]=[];
    const byColumn=new Map<string,{rule:number;then:RulesSql['rules'][number]['then'][number]}[]>();
    r.rules.forEach((rule,i)=>{for(const t of rule.then){
      if(t.datetime||t.datePart)throw new Error('a rule writes a date');
      const c=columnOf(t);
      // THE COLUMN THE TABLE MEASURES (Gemini's review of PR #45): the step keeps its number and writes the conclusion as a
      // key of the same name, two columns one query cannot name apart.
      if(c===table.valueField)throw new Error(`a rule concludes ${c}, the column the table measures`);
      if(!byColumn.has(c)){byColumn.set(c,[]);order.push(c);}byColumn.get(c)!.push({rule:i,then:t});}});
    const conditions=r.rules.map(when);
    const otherwiseOf=new Map((r.otherwise??[]).map(o=>[r.rules.flatMap(x=>x.then).find(t=>t.predicate===o.predicate&&t.column?.trim())?.column?.trim()??local(o.predicate),o]));
    for(const c of otherwiseOf.keys()){if(c===table.valueField)throw new Error(`a rule concludes ${c}, the column the table measures`);
      if(!byColumn.has(c)){byColumn.set(c,[]);order.push(c);}}
    const shown=(v:string)=>local(v).replace(/_/g,' ');
    const expression=(column:string)=>{
      const list=byColumn.get(column)!,kept=file.columns.includes(column)?ident(column):"''";
      // WHAT A COLUMN OF NUMBERS HOLDS WHEN IT HOLDS NOTHING, which is not what a column of words holds. `kept` above
      // is right for a conclusion written as a word: an existing column keeps its cell, a new one is empty. A column
      // `evaluatedTable` declares numeric -- every `compute` and every `countTokens` conclusion
      // (`src/rule-evaluation.ts:248`) -- is loaded by `sqlRowsOf` with NULL where the step's cell is empty, so `''`
      // here makes the query disagree with the step and is read as zero by a later AVG or SUM over its output.
      const nothing=file.columns.includes(column)?ident(column):'NULL';
      const fallback=otherwiseOf.has(column)?literal(shown(otherwiseOf.get(column)!.value)):kept;
      if(list.some(x=>x.then.addPoints!==undefined)){
        if(list.some(x=>x.then.addPoints===undefined)||otherwiseOf.has(column))
          throw new Error(`${column} mixes additive points with fixed or computed conclusions`);
        const terms=list.map(x=>{
          const pts=numberOf(x.then.addPoints);
          if(pts===undefined)throw new Error(`additive points for ${column} has no bound number`);
          return `(CASE WHEN ${conditions[x.rule]} THEN ${pts} ELSE 0 END)`;
        });
        return terms.length?`(${terms.join(' + ')})`:'0';
      }
      if(list.some(x=>x.then.countTokens)){
        if(list.length>1||otherwiseOf.has(column))throw new Error(`${column} is counted by more than one rule`);
        const ct=list[0]!.then.countTokens!;
        const f=read(ct.field);
        if(f.kind!=='term')throw new Error('a rule counts tokens in a number');
        const attribute=r.fields.find(x=>x.predicate===ct.field)?.attribute;
        if(!attribute)throw new Error(`a rule counts tokens in ${local(ct.field)}, which is not a table column`);
        const unlike=file.rows.map(row=>String(row[attribute]??'')).find(v=>v.replace(/[A-Z]/g,ch=>ch.toLowerCase())!==v.toLowerCase());
        if(unlike!==undefined)throw new Error(`${attribute} holds "${unlike}", which SQLite's LOWER does not lower as the step does (it changes A to Z only)`);
        const padded=`' ' || replace(replace(replace(replace(replace(replace(replace(lower(${f.value}), ',', ' '), ';', ' '), '/', ' '), '&', ' '), char(9), ' '), char(10), ' '), char(13), ' ') || ' '`;
        const targets=[...new Set(words(ct.tokens))];
        const sum=targets.length?targets.map(w=>`(CASE WHEN instr(${padded}, ${literal(` ${w} `)}) > 0 THEN 1 ELSE 0 END)`).join(' + '):'0';
        return `CASE WHEN ${conditions[list[0]!.rule]} THEN CASE WHEN ${f.known} THEN (${sum}) ELSE ${nothing} END ELSE ${nothing} END`;
      }
      if(list.some(x=>x.then.compute)){
        if(list.length>1||otherwiseOf.has(column))throw new Error(`${column} is computed by more than one rule`);
        // A COMPUTED COLUMN IS A NUMBER, so nothing in it is NULL and not an empty string (found 2026-12-17 by this
        // step's own Run it, the first time a dialog compared this query with the table the rules make). `evaluatedTable`
        // declares the column numeric, so the step's empty cell there is NULL; `''` in a column of numbers is read as
        // zero by a later AVG or SUM over the query's output. The agreement suite could not see it: its comparison maps
        // null to the empty string, and `sameRows`, which the dialog uses, does not.
        const {left,operator,right,per}=list[0]!.then.compute!;
        if(per)throw new Error('a rule takes one date and time from another');
        const side=(o:unknown):{known:string;value:string}=>{
          const n=numberOf(o);if(n!==undefined)return {known:'1',value:String(n)};
          if(settingOf(o)!==undefined)return {known:'0',value:'NULL'};
          const p=o as {field:string;previous?:boolean};
          if(p.previous)throw new Error('a rule reads the previous row');
          const f=read(p.field);if(f.kind!=='number')throw new Error('a rule computes from a value that is not a number');
          return f;};
        const a=side(left),b=side(right);
        const arithmetic=operator==='dividedBy'?`CASE WHEN ${b.value} = 0 THEN ${nothing} ELSE ${a.value} * 1.0 / ${b.value} END`
          :`${a.value} ${{minus:'-',plus:'+',times:'*'}[operator]} ${b.value}`;
        return `CASE WHEN ${conditions[list[0]!.rule]} THEN CASE WHEN ${a.known} AND ${b.known} THEN ${arithmetic} ELSE ${nothing} END ELSE ${nothing} END`;
      }
      const values=[...new Set(list.map(x=>shown(x.then.value??'')))];
      const matching=(v:string)=>list.filter(x=>shown(x.then.value??'')===v).map(x=>conditions[x.rule]);
      const any=(v:string)=>{const m=matching(v);return m.length===1?m[0]!:`(${m.join(' OR ')})`;};
      if(!values.length)return fallback;
      return 'CASE'
        +(values.length>1?`\n    WHEN ${values.map(v=>`(CASE WHEN ${any(v)} THEN 1 ELSE 0 END)`).join(' + ')} > 1 THEN ${kept}`:'')
        +values.map(v=>`\n    WHEN ${any(v)} THEN ${literal(v)}`).join('')+`\n    ELSE ${fallback}\n  END`;
    };
    const made=new Map(order.map(c=>[c,expression(c)]));
    // EACH COLUMN IN THE FIRST LAYER WHERE WHAT ITS RULES READ IS THERE: a column read from another rule's comes a layer
    // after it, the layer selecting from the one inside it.
    // A RULE READS ALL ITS OPERANDS TOGETHER, as the step fires it: it waits until every value it computes from is known
    // (evaluateAuthored), so a rule concluding a, and d from c, waits on c (checked on PR #59's re-review, 2026-12-15).
    const fieldsRead=(rule:RulesSql['rules'][number])=>[...rule.any.flatMap(g=>g.all.map(c=>c.field.replace(/Known$/,''))),
      ...rule.then.flatMap(t=>t.countTokens?[t.countTokens.field]:[]),
      ...rule.then.flatMap(t=>t.compute?[t.compute.left,t.compute.right]:[]).flatMap(o=>typeof o==='object'&&o!==null&&'field' in o?[(o as {field:string}).field]:[])];
    const reads=new Map(order.map(c=>[c,new Set((byColumn.get(c)??[]).flatMap(x=>fieldsRead(r.rules[x.rule]!))
      .map(p=>concludedColumn.get(p)?.column).filter((d):d is string=>!!d))]));
    // A COLUMN COMPUTED FROM ITSELF has no first value to compute from; the step leaves it unknown and a query would add to
    // the column's name. Not shown (PR #59's re-review, 2026-12-15), unless the table has the column to start from.
    for(const [c,from] of reads)if(from.has(c)&&!file.columns.includes(c))throw new Error(`a rule computes ${c} from what it concludes`);
    const needs=new Map([...reads].map(([c,from])=>[c,new Set([...from].filter(d=>d!==c))]));
    const layer=new Map<string,number>(),visiting=new Set<string>();
    const layerOf=(c:string):number=>{const known=layer.get(c);if(known!==undefined)return known;
      if(visiting.has(c))throw new Error('rules conclude from each other in a circle');
      visiting.add(c);const at=Math.max(-1,...[...needs.get(c)??[]].map(layerOf))+1;visiting.delete(c);layer.set(c,at);return at;};
    order.forEach(layerOf);
    const layers=Math.max(0,...layer.values())+1;
    // THE STEP'S COLUMN ORDER: the table's own, the new ones as the rules are written, and the column it measures last,
    // where the step keeps it (0.231).
    const measured=!wideRecords(table)&&table.valueField&&file.columns.includes(table.valueField)?[table.valueField]:[];
    const columns=[...file.columns.filter(c=>!measured.includes(c)),...order.filter(c=>!file.columns.includes(c)),...measured];
    let body=`FROM ${from}`;
    for(let k=0;k<layers;k++){
      // The table's own columns in every layer, so a rule's "left as it was" reads them; a new column from its layer on.
      const here=columns.filter(c=>file.columns.includes(c)||layer.get(c)!<=k);
      const select=here.map(c=>layer.get(c)===k?`${made.get(c)} AS ${ident(c)}`:ident(c));
      const query=`SELECT\n${select.map(s=>`  ${s}`).join(',\n')}\n${body}`;
      body=k<layers-1?`FROM (\n${query.split('\n').map(l=>`  ${l}`).join('\n')}\n) AS layer_${k+1}`:query;
    }
    const conflict=order.some(c=>new Set(byColumn.get(c)!.map(x=>x.then.value)).size>1);
    return withContract({sql:[
      ...(contract?.table?[`-- Before the rules, Fieldwork checks the table against ${contract.title}'s contract: the query above.`]:[]),
      ...(conflict?['-- Where two rules that match give a column different values, it is left as it was.']:[]),
      ...(layers>1?['-- A rule that reads what another rule concludes is computed in a query around the one that concludes it.']:[]),
      ...[...new Set(comments)],
      body+';'].join('\n')});
  }catch(e){return not(`Here ${(e as Error).message}.`);}
}
