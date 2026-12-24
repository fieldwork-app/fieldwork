/** WHAT EACH STEP COMPUTES: the table steps: relate, group, append, select, deduplicate and vocabulary mapping. Moved
 *  out of `executeWorkflow` on 2026-11-25 (code review), one function per step type, each given the run's context
 *  rather than reaching into the executor. The text of each step is as it stood in the switch; a step that ended
 *  there now returns its value. */
import {dedupPointSettings} from './unread-settings.js';
import {appendPort,appendSentence,appendTableCount,appendTables} from './append-rows.js';
import {deduplicatePoints,deduplicateReceipt,type DeduplicateResult,deduplicateTableReceipt} from './deduplicate-points.js';
import {deduplicateTable} from './deduplicate-table.js';
import {groupTable,besideName} from './group-table.js';
import {keptSaid,machinedNotes,relateAtShifts,relateOutcome,relateReceiptFacts,relateShiftsReceiptFacts,relateTable} from './relate-table.js';
import type {DisplayValue,Receipt} from './results.js';
import {rangeSentence,selectRange,selectRows,selectFirst,firstSentence} from './select-rows.js';
import type {StepContext} from './core.js';
import {TYPES,portSourceName} from './core.js';

export async function runFindLiteratureForTerms(ctx:StepContext<'find_literature_for_terms'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  // NO NETWORK HERE. The search happened in Configure…; this reads what it kept.
  const {literatureTable,worksJsonl}=await import('./literature-search.js');
  const edge=workflow.edges.find(e=>e.to===node.id&&e.port==='terms');
  if(!edge)throw new Error('Connect the table of search terms.');
  // THE STORE THE RECEIPT NAMES: the same JSON lines Configure… saves, hashed, so a file saved from the same search is
  // the file the receipt describes.
  const search=node.params.search?.items?.at(-1);
  const store=search?await (async()=>{const lines=worksJsonl(search,node.params.search?.added??[]);
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(lines)));
    return {sha256:[...digest].map(b=>b.toString(16).padStart(2,'0')).join(''),works:lines?lines.split('\n').length-1:0};})():undefined;
  const made=literatureTable(node,runId,edge.from,inputs.terms as never,store);
  receipts.push(made.receipt);return made.value as unknown as DisplayValue;
}

export async function runAppraiseWorks(ctx:StepContext<'appraise_works'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  // NO NETWORK HERE. The decisions were made in Configure…; this reads them.
  const {appraisedTable}=await import('./appraise-works.js');
  const edge=workflow.edges.find(e=>e.to===node.id&&e.port==='works');
  if(!edge)throw new Error('Connect the table of works to appraise.');
  const classEdge=workflow.edges.find(e=>e.to===node.id&&e.port==='classes');
  const made=appraisedTable(node,inputs.works as never,runId,edge.from,(inputs.classes as never)??null,classEdge?.from);
  receipts.push(made.receipt);return made.value as unknown as DisplayValue;
}

export async function runAppraisedWorksTable(ctx:StepContext<'appraised_works_table'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  const {martTable}=await import('./appraise-marts.js');
  const edge=workflow.edges.find(e=>e.to===node.id&&e.port==='works');
  if(!edge)throw new Error('Connect Appraise works.');
  const made=martTable(node,inputs.works as never,runId,edge.from);
  receipts.push(made.receipt);return made.value as unknown as DisplayValue;
}

export async function runMapTermsToVocabulary(ctx:StepContext<'map_terms_to_vocabulary'>):Promise<unknown>{
  const {inputs,node,receipts,runId,workflow}=ctx;
  let value:unknown;
  // NO NETWORK HERE. The choosing happened in Configure…; this applies what was chosen.
  const {linkTerms}=await import('./vocabulary-map.js');
  const edge=workflow.edges.find(e=>e.to===node.id&&e.port==='records');
  if(!edge)throw new Error('Connect the table whose terms are linked.');
  const made=linkTerms(inputs.records as never,node,runId,edge.from);
  value=made.value as unknown as DisplayValue;receipts.push(made.receipt);return value;
}

export async function runRelateTable(ctx:StepContext<'relate_table'>):Promise<unknown>{
  const {inputs,machined,node,receipts,relateShifts,relations,runId,workflow}=ctx;
  let value:unknown;
  // RELATE, not MERGE. Statistical packages commonly offer three join commands and this project had none, which
  // the 0.12.0 release notes recorded as the reason South London's contingency table is
  // "prepared outside the application". The one that table needs is the narrowest: a long
  // table's value column can only hold numbers, so a CATEGORY brought across is a key
  // column and the row count does not change. Bringing MEASURES across adds rows and is a
  // different operation with a different failure mode -- see src/relate-table.ts.
  const table=inputs.records as unknown as import('./data-table.js').DataTable;
  const other=inputs.related as unknown as import('./data-table.js').DataTable;
  if(table?.kind!=='data-table')throw new Error('Connect a table: this step adds a column to one.');
  if(other?.kind!=='data-table')throw new Error('Connect a second table on the "related" port: '
    +'this step brings a column across from it.');
  // SEVERAL SHIFTS (experiment 185): one column each, every row kept, the empties counted per shift.
  if((node.params.shifts?.length??0)>1){
    const {table:shifted,columns}=relateAtShifts(table,other,node.params,node.params.shifts!);
    value=shifted as unknown as DisplayValue;
    relateShifts[node.id]=columns;
    const facts=relateShiftsReceiptFacts(node.params,table.rows.length,columns,{runId,nodeId:node.id});
    receipts.push({nodeId:node.id,kind:'computation',facts,rules:'',input:facts,conclusions:[],
      method:`${node.params.bring} brought across at ${columns.length} shifts (${columns.map(c=>`${c.shiftDays} d`).join(', ')}), `
        +`every row kept; empty where unmatched: ${columns.map(c=>`${c.shiftDays} d ${c.empty}`).join(', ')}. `
        +'A model on a column leaves out the rows empty in it, and no others.'});
    return value;
  }
  const result=relateTable(table,other,node.params);
  value=result.table as unknown as DisplayValue;
  const outcome=relateOutcome(table,node.params,result);
  relations[node.id]=outcome;
  machined[node.id]=machinedNotes(outcome,
    {left:portSourceName(workflow,node.id,'records','the first table'),
     right:portSourceName(workflow,node.id,'related','the second table')});
  // THE CHOICE IS PART OF HOW THE NUMBERS WERE MADE, so it is in the receipt beside them.
  // The practitioner, 2026-10-28: *"The choice should be reflected in the receipts."* What
  // a reader needs in order to recompute this is the comparison the keys were matched
  // with, what was decided about the rows that did not match, and what the join did to
  // each numeric variable -- the shares, from which the multiplier on any rate of one
  // variable over another follows exactly.
  const decided=result.declared;
  const shareText=result.shares.map(s=>`${s.measure}: `
    +(s.share===null?'nothing to divide':`${(s.share*100).toFixed(1)}% of ${s.all.toLocaleString()} retained`))
    .join('; ');
  // THE FACTS, as N3. Built in `relate-table.ts` beside the computation, the way
  // `deduplicate-points.ts` and `area-join.ts` build theirs -- and because a release
  // declares the terms its own module asserts, which the gate checks.
  // ONE ROW PER MATCH, where asked: how many keys matched several rows and the rows it added, in the receipt.
  const relateFacts=relateReceiptFacts(outcome,machined[node.id],{runId,nodeId:node.id})
    +(result.several?`<urn:fieldwork:run:${runId}:output:${node.id}> <urn:fieldwork:oneRowPerMatch> [ `
      +`<urn:fieldwork:keysMatchingSeveral> ${result.several.keys}; <urn:fieldwork:rowsAddedForMatches> ${result.several.addedRows} ].\n`:'');
  receipts.push({nodeId:node.id,kind:'computation',
    facts:relateFacts,rules:'',input:relateFacts,conclusions:[],
    method:`${node.params.bring} brought across on ${outcome.on}`
      +`, keys compared ${result.normalisation==='fuzzy'?'with punctuation folded':'exactly'}`
      +`, ${result.related} row${result.related===1?'':'s'} related`
      +(result.dropped?`, ${result.dropped} dropped for keys the second table does not carry `
        +'at the practitioner\u2019s declared choice':'')
      +keptSaid(result)
      +(result.several?`; one row per match: ${result.several.keys} key${result.several.keys===1?'':'s'} matched several rows, adding ${result.several.addedRows} row${result.several.addedRows===1?'':'s'}`:'')
      +(shareText?`. Retained by variable \u2014 ${shareText}`:''),
    related:result.related,dropped:result.dropped,kept:result.kept,gaps:result.gaps,
    values:result.values,normalisation:result.normalisation,
    overlap:result.overlap,shares:result.shares,
    machinedNotes:machined[node.id],
    ...(decided?{declared:decided}:{})} as unknown as Receipt);
  return value;
}

/** THE STEP A TABLE'S ROWS CAME FROM, by its label (0.231 item 7): followed up the records it was given to the Tabular data
 *  or Point data that read them, where its Describe columns… says what one row is. */
function originLabel(workflow:import('./types.js').Workflow,nodeId:string):string{
  const seen=new Set<string>();let at=nodeId;
  for(;;){
    if(seen.has(at))break;seen.add(at);
    const edge=workflow.edges.find(e=>e.to===at&&e.port==='records')??workflow.edges.find(e=>e.to===at);
    const from=edge&&workflow.nodes.find(n=>n.id===edge.from);
    if(!from)break;
    if(from.type==='table_input'||from.type==='point_input')return from.params.label||'the table';
    at=from.id;
  }
  return 'the table';
}
export async function runGroupTable(ctx:StepContext<'group_table'>):Promise<unknown>{
  const {inputs,machined,node,receipts,runId,withNote,workflow}=ctx;
  let value:unknown;
  const table=inputs.records as unknown as import('./data-table.js').DataTable;
  if(table?.kind!=='data-table')throw new Error('Connect a table: this step totals the rows of one.');
  // A COUNT OF ROWS NOBODY HAS DESCRIBED (0.231 item 7) is said as rows, and where to say what one row is.
  // "STANDS FOR", NOT "IS" (2026-12-18, the notes audience audit's second pass). Written as `... is is not
  // described`: the first `is` closes the clause, the second opens the predicate, and they only meet once a label is
  // substituted -- so the Oswego example printed "What one row of The line list, every column is is not described"
  // into its Methods, twice, and a static read of this line never showed it.
  const undescribed=(node.params.aggregate??'sum')==='count'&&!table.record?` What one row of ${originLabel(workflow,node.id)} stands for is not described: say it in its Describe columns…, and the count is named for it.`:'';
  const result=groupTable(table,node.params);
  value=result.table as unknown as DisplayValue;
  // AND THE WRITE-UP CARRIES IT, automatically. The practitioner, 2026-10-31: *"Once we
  // check that override box, it automatically adds the caveat in the machined note."* An
  // assumption that reaches the receipt and not the publication is an assumption the
  // reader of the publication never meets -- which is the whole failure the override had
  // to avoid being. Machined rather than written, because nobody should have to remember.
  if(result.excluded?.cells){
    const {cells,groups,of}=result.excluded;
    // EACH AFFECTED GROUP SAYS WHAT IT COVERS, "3 of 4", rather than a bare count of what
    // was left out: a reader needs the denominator of the total they are looking at.
    const covered=of.map(g=>`${g.group} (${g.rowsSummed} of ${g.rowsSummed+g.rowsEmpty})`)
      .join('; ');
    machined[node.id]=[{kind:'machined',id:`${node.id}:excluded-missing`,section:'Methods',
      fn:'limitation',nodeId:node.id,
      text:`${cells} empty cell${cells===1?'':'s'} ${cells===1?'was':'were'} excluded when `
        +`totalling "${node.params.label||node.id}", so ${groups===1?'one total covers':
          `${groups} totals cover`} fewer rows than the group holds: ${covered}. `
        +`An excluded cell is NOT a zero — nothing here claims there were none, only that `
        +`what was totalled is what was recorded. Any figure divided by the number of rows `
        +`in ${groups===1?'that group':'those groups'} has the smaller denominator.`}];
  }
  receipts.push({nodeId:node.id,kind:'computation',
    // THE AGGREGATE IS NAMED, because "totalled" was true of every run until 2026-10-31
    // and is now one of four. A receipt that still said "totalled" over a maximum would
    // be the kind of stale sentence this project keeps finding.
    // WHAT A ROW IS, where the table says (2026-12-01): "25634 rows counted" over a table of works.
    // ONE ROW SAID AS ONE (Gemini on PR #59, carried to 0.232): "1 visits counted".
    method:`${result.collapsedFrom} ${result.collapsedFrom===1?table.record?.one??'row':table.record?.many??'rows'} ${result.aggregate==='sum'?'totalled'
      :result.aggregate==='minimum'?'reduced to their minimum'
      :result.aggregate==='maximum'?'reduced to their maximum'
      :result.aggregate==='mean'?'reduced to their mean'
      :result.aggregate==='median'?'reduced to their median'
      :'counted'} into ${result.groups} group${result.groups===1?'':'s'} within `

      +`${node.params.by.join(' and ')}`+(result.eachColumn?`, each of its ${result.eachColumn} columns on its own`:'')
      +(result.dropped.length?`, dropping ${result.dropped.join(' and ')}`
        :`, each row its own group, ${node.params.total} as the value`)
      // THE OVERRIDE IS IN THE RECEIPT'S OWN SENTENCE, not only in a field beside it. A
      // reader checking how a total was reached meets the assumption here or not at all.
      +(result.excluded
        ?`; ${result.excluded.cells} empty cell`
          +`${result.excluded.cells===1?'':'s'} excluded from `
          +`${result.excluded.groups} group`
          +`${result.excluded.groups===1?'':'s'}, as declared`
        :result.gaps.length?`; ${result.gaps.length} group`
        +`${result.gaps.length===1?'' :'s'} held an empty cell and total to nothing known`:'')
      // VALUES IN ANOTHER UNIT (2026-12-08): not read, so their groups' totals are unknown, and never converted.
      +(result.otherUnits?`; ${Object.values(result.otherUnits.values).reduce((x,y)=>x+y,0)} values of ${result.otherUnits.column} `
        +`in another unit than ${result.otherUnits.unit} (${Object.entries(result.otherUnits.values).map(([u,n])=>`${n} ${u}`).join(', ')}) `
        +'were not read and not converted':'')
      // THE SHARES, AND OF WHAT (experiment 191), in the same sentence as the totals they are shares of.
      +(result.shares?`; each group's share, ${result.shares.within.length?`of the total within ${result.shares.within.join(' and ')}`
        :'of the whole table'}, as a percentage to one decimal place`
        +(result.shares.unknownStrata?`, unknown in ${result.shares.unknownStrata} stratum${result.shares.unknownStrata===1?'':'s'} whose total is unknown`:'')
        +(result.shares.zeroStrata?`, none in ${result.shares.zeroStrata} stratum${result.shares.zeroStrata===1?'':'s'} totalling zero`:''):'')
      // WHAT THE KEYS HOLD THAT A TOTAL HIDES (the table stress tests, 2026-11-22): said, never merged or dropped.
      +(result.blankKeys?`; ${result.blankKeys.rows} row${result.blankKeys.rows===1?'':'s'} with a blank ${node.params.by.join(' or ')}, totalled as a group of ${result.blankKeys.rows===1?'its':'their'} own`:'')
      +(result.nearKeys?`; ${result.nearKeys.map(n=>n.map(x=>`“${x}”`).join(' and ')).join(', ')} differ only in capitals or spaces and were totalled apart`:'')
      // EACH ROW KEPT (experiment 244): the groups' values put beside the rows they came from.
      +(node.params.beside?`; every row kept, its group's value beside it in “${besideName(result.aggregate,node.params.total||table.valueField||'value',node.params.by,table.record?.many)}”`:'')
      +(undescribed?`.${undescribed}`:''),
    groups:result.groups,collapsedFrom:result.collapsedFrom,
    dropped:result.dropped,gaps:result.gaps,
    ...(result.blankKeys?{blankKeys:result.blankKeys}:{}),...(result.nearKeys?{nearKeys:result.nearKeys}:{})} as unknown as Receipt);
  // AFTER THE RECEIPT IS PUSHED (audit of audits, 2026-12-11): withNote writes to the last receipt, and called before this
  // step's own it found another node's and wrote nothing, so the note reached the write-up and never the receipt.
  if(machined[node.id]?.some(n=>n.id===`${node.id}:excluded-missing`))withNote(receipts,runId,node.id,machined[node.id]!);
  return value;
}

/** QUERY TABLES WITH SQL (experiment 248): the tables connected, named by their steps, and the query's rows as a table.
 *  The query is kept verbatim in the receipt, with the engine. */
export async function runQueryTables(ctx:StepContext<'query_tables'>):Promise<unknown>{
  const {inputs,node,receipts,workflow}=ctx;
  const {queryTables,queryTableCount,queryPort,SQLITE_ENGINE}=await import('./query-tables.js');
  const count=queryTableCount(node.params);
  const tables=Array.from({length:count},(_,i)=>(inputs as unknown as Record<string,unknown>)[queryPort(i)] as
    import('./data-table.js').DataTable|undefined);
  const absent=tables.flatMap((t,i)=>t?.kind==='data-table'?[]:[i+1]);
  if(absent.length)throw new Error(count===1?'Connect a table: this step queries it.'
    :`Connect a table to every port: ${absent.map(i=>`table ${i}`).join(', ')} ${absent.length===1?'has':'have'} none. Remove a port you do not need.`);
  const names=Array.from({length:count},(_,i)=>{const from=workflow.edges.find(e=>e.to===node.id&&e.port===queryPort(i))?.from;
    const up=workflow.nodes.find(x=>x.id===from);return up?String((up.params as {label?:string}).label||TYPES[up.type]?.title||up.id):`table ${i+1}`;});
  const {loadSQLite}=await import('./input-data.js');
  const result=queryTables(await loadSQLite(),tables.map((table,i)=>({table:table!,name:names[i]!})),node.params);
  receipts.push({nodeId:node.id,kind:'computation',method:result.sentence,query:node.params.query,engine:SQLITE_ENGINE,
    tables:names,rowsIn:result.rowsIn,rowsOut:result.rowsOut,newColumns:result.newColumns,unitless:result.unitless} as unknown as Receipt);
  return {...result.table,sentence:result.sentence} as unknown as DisplayValue;
}

export async function runAppendRows(ctx:StepContext<'append_rows'>):Promise<unknown>{
  const {inputs,node,receipts,workflow}=ctx;
  let value:unknown;
  const count=appendTableCount(node.params);
  const tables=Array.from({length:count},(_,i)=>(inputs as unknown as Record<string,unknown>)[appendPort(i)] as
    import('./data-table.js').DataTable|undefined);
  const absent=tables.flatMap((t,i)=>t?.kind==='data-table'?[]:[i+1]);
  if(absent.length)throw new Error(count===2?'Connect two tables: this step stacks the rows of the second under the first.'
    :`Connect a table to every port: ${absent.map(i=>`table ${i}`).join(', ')} ${absent.length===1?'has':'have'} none. `
      +'Remove a port you do not need.');
  const names=Array.from({length:count},(_,i)=>{const from=workflow.edges.find(e=>e.to===node.id&&e.port===appendPort(i))?.from;
    const up=workflow.nodes.find(x=>x.id===from);return up?String((up.params as {label?:string}).label||TYPES[up.type]?.title||up.id):'';});
  const result=appendTables(tables as import('./data-table.js').DataTable[],node.params,names);
  value={...result.table,sentence:appendSentence(result,node.params)} as unknown as DisplayValue;
  receipts.push({nodeId:node.id,kind:'computation',method:appendSentence(result,node.params),
    from:result.from,fromFirst:result.fromFirst,fromSecond:result.fromSecond,missing:result.missing} as unknown as Receipt);
  return value;
}

/** DESCRIPTIVE STATISTICS (experiment 257): each column described by its kind, the scales its sources declared read by name. */
export async function runDescriptiveStatistics(ctx:StepContext<'descriptive_statistics'>):Promise<unknown>{
  const {inputs,node,receipts,workflow}=ctx;
  const table=inputs.records as unknown as import('./data-table.js').DataTable;
  if(table?.kind!=='data-table')throw new Error('Connect a table: this step describes its columns.');
  const [{describeTable},{declaredUpstream,scalesOf}]=await Promise.all([import('./descriptive-statistics.js'),import('./column-metadata.js')]);
  const p=node.params;
  const result=describeTable(table,{...(p.columns?{columns:p.columns}:{}),...(p.by?{by:p.by}:{}),...(p.within?{within:p.within}:{}),...(p.percentiles?.length?{percentiles:p.percentiles}:{}),
    ...(p.percentOf?{percentOf:p.percentOf}:{})},scalesOf(declaredUpstream(workflow.nodes,workflow.edges,node.id)));
  // EVERY NUMBER THE SENTENCE STATES, HELD (PR #59's re-review, 2026-12-15; experiment 208's rule).
  const kinds=(k:string)=>result.described.filter(d=>d.kind===k).length;
  receipts.push({nodeId:node.id,kind:'computation',method:result.sentence,records:result.records,
    numberColumns:kinds('numbers'),categoryColumns:kinds('categories'),noBy:result.noBy,noWithin:result.noWithin,quartileType:7,
    described:result.described.map(d=>`${d.column}: ${d.kind}, ${d.read==='declared'?'as declared':'read from its values'}`),
    ...(result.design?{surveyDesign:{weight:result.design.weight??null,stratum:result.design.stratum??null,cluster:result.design.cluster??null,
      variance:'Taylor linearization, clusters with replacement, no finite population correction',lonelyStratum:'centred on the overall mean',
      proportionInterval:'Korn and Graubard',level:result.design.level,recordsLeftOut:result.design.leftOut,lonelyStrata:result.design.lonely}}:{})} as unknown as Receipt);
  return result.table as unknown as DisplayValue;
}

/** ONE ROW PER VALUE (experiment 246): the copies, the sentence of what was done, and a note on what a copy carries. */
export async function runOneRowPerValue(ctx:StepContext<'one_row_per_value'>):Promise<unknown>{
  const {inputs,machined,node,receipts,runId,withNote}=ctx;
  const table=inputs.records as unknown as import('./data-table.js').DataTable;
  if(table?.kind!=='data-table')throw new Error('Connect a table: this step copies its rows, one for each value a column lists.');
  const {oneRowPerValue}=await import('./one-row-per-value.js');
  const result=oneRowPerValue(table,{column:node.params.column??'',separator:node.params.separator??''});
  receipts.push({nodeId:node.id,kind:'computation',method:result.sentence,
    rowsIn:result.rowsIn,rowsOut:result.rowsOut,listed:result.listed,repeated:result.repeated,empty:result.empty} as unknown as Receipt);
  machined[node.id]=[{kind:'machined',id:`${node.id}:what-a-copy-carries`,section:'Methods',fn:'limitation',nodeId:node.id,
    text:`In "${node.params.label||'One row per value'}", each copy of a row carries the whole row's other values: a total `
      +`of them over the copies counts a row once for each value of ${node.params.column}. ${result.shareColumn} gives each `
      +`copy's part, so a total of ${result.shareColumn} counts each row once.`}];
  withNote(receipts,runId,node.id,machined[node.id]!);
  return result.table as unknown as DisplayValue;
}

export async function runSelectRows(ctx:StepContext<'select_rows'>):Promise<unknown>{
  const {inputs,node,receipts}=ctx;
  let value:unknown;
  const table=inputs.records as unknown as import('./data-table.js').DataTable;
  if(table?.kind!=='data-table')throw new Error('Connect a table: this step keeps rows of one.');
  // THE FIRST n BY A VALUE (experiment 244), overall or in each group.
  const first=node.params.first;
  if(first){
    const kept=selectFirst(table,first);
    receipts.push({nodeId:node.id,kind:'computation',
      method:`${firstSentence(first)} ${kept.kept} kept, ${kept.dropped} left out`
        +(kept.noValue?`, of which ${kept.noValue} had no ${first.by} to rank by`:''),
      kept:kept.kept,dropped:kept.dropped,absent:[]} as unknown as Receipt);
    return kept.table as unknown as DisplayValue;
  }
  const range=node.params.range;
  const result=range?selectRange(table,node.params.keyColumn,range.from,range.to)
    :selectRows(table,node.params.keyColumn,node.params.values,!!node.params.leaveOut,node.params.separator);
  value=result.table as unknown as DisplayValue;
  receipts.push({nodeId:node.id,kind:'computation',
    method:range?`kept ${rangeSentence(node.params.keyColumn,range.from.trim(),range.to.trim())}, both ends included`
      :node.params.leaveOut?`left out ${node.params.values.join(', ')} of ${node.params.keyColumn}, ${result.dropped} rows`
      :`kept ${node.params.values.join(', ')} of ${node.params.keyColumn}`
        +(node.params.separator&&!range?`, each cell read as a list separated by "${node.params.separator}"`:''),
    kept:result.kept,dropped:result.dropped,absent:result.absent} as unknown as Receipt);
  return value;
}

// The conversion ran when the file was saved; execution replays it offline without reprojecting again.
export async function runDeduplicatePoints(ctx:StepContext<'deduplicate_records'>):Promise<unknown>{
  const {inputs,linkages,node,pointInputs,receipts,runId,workflow}=ctx;
  let value:unknown;
  if(node.params.format==='table'){
    const table=inputs.records as unknown as import('./data-table.js').DataTable;
    if(table?.kind!=='data-table')throw new Error('Connect a table: this step compares its rows.');
    const from=workflow.edges.find(e=>e.to===node.id&&e.port==='records')?.from??node.id;
    const label=String(workflow.nodes.find(n=>n.id===from)?.params.label||'Table');
    const linked=deduplicateTable(table,from,label,{...node.params,fuzzyThreshold:dedupPointSettings(node.params).fuzzyThreshold},node.params.decisions);
    linkages[node.id]=linked as unknown as DeduplicateResult;
    value=linked.table as unknown as DisplayValue;
    receipts.push(deduplicateTableReceipt(node,linked,runId,from));
    return value;
  }
  const layers=pointInputs().layers;
  if(layers.length<2)throw new Error('Deduplication compares records ACROSS sources, so it needs at least two point layers.');
  const linked=deduplicatePoints(layers,dedupPointSettings(node.params),node.params.decisions);
  linkages[node.id]=linked;
  value={...linked.collection,sourceNodeId:node.id,sourceKind:'input-points',
    sourceInfo:{format:'deduplicated-points',
      notes:[`${linked.merged} records merged from ${linked.inputCount}`,
        `${linked.awaiting} pairs awaiting a decision`]},
    linkage:{candidates:linked.candidates,compared:linked.compared,blocked:linked.blocked,
      matched:linked.matched,awaiting:linked.awaiting,merged:linked.merged}} as unknown as DisplayValue;
  receipts.push(deduplicateReceipt(node,linked,runId,layers.map(l=>l.sourceNodeId)));
  return value;
}

/** SHAPE AS A NETWORK (experiment 241): the nodes or the links, every count in the sentence, and a note on what a link
 *  from a shared group is and is not. */
export async function runShapeTableAsNetwork(ctx:StepContext<'shape_table_as_network'>):Promise<unknown>{
  const {inputs,machined,node,receipts,runId,withNote,workflow}=ctx;
  const table=inputs.records as unknown as import('./data-table.js').DataTable;
  if(table?.kind!=='data-table')throw new Error('Connect a table: this step makes a network from its rows.');
  const {shapeAsNetwork,networkFacts,NETWORK_DEFAULTS}=await import('./network-shape.js');
  const {label:_label,...settings}=node.params;
  // COUNTED THE WAY THE DESIGN DECLARES, or stopped (experiment 261). Read from the declaration the two-by-two reads,
  // by the same walk upstream, and only for a shape that counts shared groups.
  if(settings.shape==='membership'){
    const {countingDeclaredFor,countingDisagrees}=await import('./study-design.js');
    const asked=countingDeclaredFor(workflow,node.id);
    const counted=settings.counting??NETWORK_DEFAULTS.counting;
    if(asked&&asked.counting!==counted)throw new Error(countingDisagrees(asked.counting,counted));
  }
  const made=shapeAsNetwork(table,settings);
  const facts=networkFacts(`<urn:fieldwork:run:${runId}:step:${node.id}>`,settings,made.counts);
  receipts.push({nodeId:node.id,kind:'computation',method:made.sentence,facts,rules:'',input:facts,conclusions:[]});
  if(settings.shape==='membership'){
    machined[node.id]=[{kind:'machined',id:`${node.id}:what-a-link-is`,section:'Methods',fn:'limitation',nodeId:node.id,
      text:`A link in "${node.params.label||'Shape as a network'}" joins two ${settings.member} found in one ${settings.group}. `
        +`It is co-appearance: two found together did not necessarily work or meet together.`}];
    withNote(receipts,runId,node.id,machined[node.id]!);
  }
  return (settings.gives==='links'?made.links:made.nodes) as unknown as DisplayValue;
}
