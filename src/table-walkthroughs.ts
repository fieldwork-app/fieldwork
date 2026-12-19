/** APPEND ROWS, SELECT ROWS AND TOTAL WITHIN GROUPS, SHOWN ON MADE-UP EXAMPLES (experiment 223), as Relate's is in
 *  `relate-walkthrough.ts`. Small tables fixed here, never read from a port; each step's sentence is computed apart from
 *  the step, and the last step is the table the step's own function makes from the same rows, or its words where it
 *  stops. `expected` is what the sentences said would land, which a unit test holds to that table. */
import type {DataTable} from './data-table.js';
import {appendTables} from './append-rows.js';
import {selectRows,selectRange,selectFirst} from './select-rows.js';
import {groupTable,type Aggregate} from './group-table.js';
import type {Walkthrough,WalkStep} from './table-walkthrough.js';
import {walkQuery} from './table-walkthrough.js';
import {selectRowsSql,groupTableSql,appendRowsSql} from './sql-equivalent.js';
import {lineUpOf,appendLabel} from './append-rows.js';
import type {ParamsByType} from './types.js';

const made=(keys:string[],valueField:string,rows:[Record<string,string>,number|null][]):DataTable=>
  ({kind:'data-table',keys,valueField,rows:rows.map(([key,value])=>({key,value})),rowCount:rows.length,
    missingValueCount:rows.filter(r=>r[1]===null).length});
const cell=(v:number|null|undefined)=>v===null||v===undefined?'':String(v);
const said=(v:number|null)=>v===null?'empty':String(v);
type Walk=Walkthrough&{expected:string[][]|null};
const outcomeOf=(make:()=>DataTable,columns:string[]):{rows:string[][]}|{refusal:string}=>{
  try{const t=make();return {rows:t.rows.map(r=>columns.map(c=>c===t.valueField?cell(r.value):r.key[c]??''))};}
  catch(error){return {refusal:error instanceof Error?error.message:String(error)};}};
const finalStep=(outcome:{rows:string[][]}|{refusal:string},what:string):WalkStep=>'refusal' in outcome
  ?{text:`With these choices the step stops: ${outcome.refusal}`,marks:[],final:true}
  :{text:`The result: ${outcome.rows.length} row${outcome.rows.length===1?'':'s'}${what}. This is the table the next step would read.`,
    marks:[],final:true,result:outcome.rows};

// ── APPEND ROWS ────────────────────────────────────────────────────────────────────────────────────────────────────
export const APPEND_FIRST=made(['district'],'cases',[[{district:'Alpha'},4],[{district:'Beta'},2]]);
export const APPEND_SECOND=made(['district','sex'],'cases',[[{district:'Alpha',sex:'F'},1],[{district:'Gamma',sex:'M'},3]]);
export interface AppendWalkSettings {nameSource:boolean; sourceColumn:string; labels:string[]}
/** THE EXAMPLE'S OWN NAMES for the column saying where each row came from, and its labels (2026-11-19): the person's are
 *  about their own tables, and on these made-up ones they would mean nothing. The choice to name the source is followed. */
export const EXAMPLE_SOURCE={column:'week',labels:['Week 1','Week 2']} as const;
export function appendOutcome(s:AppendWalkSettings){
  const params=s.nameSource?{nameSource:true,sourceColumn:EXAMPLE_SOURCE.column,labels:[...EXAMPLE_SOURCE.labels]}:{};
  let columns=['district','sex','cases'];
  try{const {table}=appendTables([APPEND_FIRST,APPEND_SECOND],params);columns=[...table.keys,table.valueField];
    return {columns,outcome:outcomeOf(()=>table,columns)};}
  catch(error){return {columns,outcome:{refusal:error instanceof Error?error.message:String(error)}};}
}
/** THE SAME STACK AS SQL: one SELECT per table, in order, under a UNION ALL. The clause lines are found by what they
 *  say -- each table's own SELECT by the part number it carries -- never by counting. */
function appendSql(s:AppendWalkSettings){
  const params={label:'',...(s.nameSource?{nameSource:true,sourceColumn:EXAMPLE_SOURCE.column,labels:[...EXAMPLE_SOURCE.labels]}:{})} as ParamsByType['append_rows'];
  const q=walkQuery(()=>appendRowsSql(params,[APPEND_FIRST,APPEND_SECOND],['Cases, week 1','Cases, week 2'],
    appendTables,lineUpOf,appendLabel));
  return {...q,
    // The two tables stacked, which is the whole step: the line that says so.
    union:q.where(l=>l.trim()==='UNION ALL'),
    // Each table's own SELECT, from the part number it is given to the table it reads.
    part:(i:number)=>q.between(l=>l.includes(`${i+1} AS "part"`),l=>l.includes(`FROM "Cases, week ${i+1}"`)),
    // The columns of the stacked table, and the order the rows come back in.
    result:q.where(l=>l.startsWith('SELECT "')||l.startsWith('ORDER BY'))};
}
export function appendWalkthrough(s:AppendWalkSettings):Walk{
  const {columns,outcome}=appendOutcome(s);
  const q=appendSql(s);
  const source=columns.find(c=>!['district','sex','cases'].includes(c));
  const label=(i:number)=>EXAMPLE_SOURCE.labels[i]!;
  const row=(district:string,sex:string,cases:number|null,i:number)=>columns.map(c=>c==='district'?district:c==='sex'?sex:c==='cases'?cell(cases):label(i));
  const first=APPEND_FIRST.rows.map(r=>row(r.key.district!,'',r.value,0)),second=APPEND_SECOND.rows.map(r=>row(r.key.district!,r.key.sex!,r.value,1));
  const steps:WalkStep[]=[
    {text:'A made-up example. The rows of Cases, week 1 are put first and the rows of Cases, week 2 under them; columns are '
      +'lined up by their names.'+(source?` You chose to say where each row came from; in this example the column is named ${source}.`:''),
      marks:[],sqlLines:q.union},
    {text:'Week 1’s two rows go first. Week 1 has no sex column, so their sex is left empty: not asked, which is not the same as none.'
      +(source?` Each is labelled "${label(0)}".`:''),
      marks:APPEND_FIRST.rows.map((_,row)=>({table:0,row,state:'kept' as const,word:'added, sex empty'})),result:first,
      sqlLines:q.part(0)},
    {text:'Week 2’s two rows go under them, with their sex as written. Alpha now appears twice, once from each week: '
      +'stacking keeps every row and joins none.'+(source?` Each is labelled "${label(1)}".`:''),
      marks:APPEND_SECOND.rows.map((_,row)=>({table:1,row,state:'kept' as const,word:'added'})),result:second,
      sqlLines:q.part(1)},
    {...finalStep(outcome,', the first table’s and then the second’s'),sqlLines:q.result},
  ];
  return {title:'Append rows, on a made-up example',resultColumns:columns,steps,expected:[...first,...second],
    sql:{lines:q.lines,...(q.note?{note:q.note}:{note:'The walk stacks one table and then the other; the query states '
      +'both SELECTs at once and the engine runs them in the order written.'})},
    tables:[{label:'Cases, week 1',columns:['district','cases'],rows:APPEND_FIRST.rows.map(r=>[r.key.district!,cell(r.value)])},
      {label:'Cases, week 2',columns:['district','sex','cases'],rows:APPEND_SECOND.rows.map(r=>[r.key.district!,r.key.sex!,cell(r.value)])}]};
}

// ── SELECT ROWS ────────────────────────────────────────────────────────────────────────────────────────────────────
export const SELECT_TABLE=made(['district','region','week'],'cases',[
  [{district:'Alpha',region:'North',week:'1'},4],[{district:'Beta',region:'South',week:'2'},2],
  [{district:'Gamma',region:'',week:'3'},1],[{district:'Delta',region:'East',week:''},5],[{district:'Epsilon',region:'North',week:'5'},3]]);
export type SelectWalkMode='values'|'leave-out'|'range'|'first';
const SELECT_COLUMNS=['district','region','week','cases'];
export function selectOutcome(mode:SelectWalkMode){
  return outcomeOf(()=>(mode==='first'?selectFirst(SELECT_TABLE,{n:2,by:'cases',order:'largest'})
    :mode==='range'?selectRange(SELECT_TABLE,'week','2','4')
    :selectRows(SELECT_TABLE,'region',mode==='values'?['North','East']:['North'],mode==='leave-out')).table,SELECT_COLUMNS);
}
/** THE SAME CHOICE AS SQL. One condition, which is the lesson: the walk checks the rows one at a time and the query
 *  states a condition that decides all of them at once. */
function selectSql(mode:SelectWalkMode){
  const params=(mode==='first'?{label:'',keyColumn:'cases',values:[],first:{n:2,by:'cases',order:'largest' as const}}
    :mode==='range'?{label:'',keyColumn:'week',values:[],range:{from:'2',to:'4'}}
    :{label:'',keyColumn:'region',values:mode==='values'?['North','East']:['North'],
      ...(mode==='leave-out'?{leaveOut:true}:{})}) as ParamsByType['select_rows'];
  const q=walkQuery(()=>selectRowsSql(params,SELECT_TABLE,'Cases by district'));
  return {...q,
    // WHAT DECIDES A ROW: the condition, its continuation lines, and -- for the first n -- the ranking that makes the
    // number a row is checked against.
    test:q.where(l=>/^(WHERE|AND|RANK\(\)|SELECT \*, RANK)/.test(l.trim())),
    // The order the kept rows come back in, where the step sets one: named values are ordered by a CASE, and the
    // first n by the ranking itself, which is inside the window and not a clause of its own.
    order:q.where(l=>l.trim().startsWith('ORDER BY')||l.includes('RANK() OVER')),
    result:q.where(l=>l.startsWith('SELECT')||l.trim().startsWith('FROM "'))};
}
export function selectWalkthrough(mode:SelectWalkMode):Walk{
  const q=selectSql(mode);
  const rule=mode==='first'?'Say you keep the 2 districts with the most cases.':mode==='values'?'Say you keep the regions North and East.':mode==='leave-out'?'Say you leave out the region North.'
    :'Say you keep weeks 2 to 4, both ends included.';
  const steps:WalkStep[]=[{text:`A made-up example, with the way of choosing you have picked. ${rule} Each row is checked in turn.`,
    marks:[],sqlLines:q.test}];
  const kept:{row:string[];rank:number}[]=[];
  SELECT_TABLE.rows.forEach((r,i)=>{
    const region=r.key.region!,week=r.key.week!,row=SELECT_COLUMNS.map(c=>c==='cases'?cell(r.value):r.key[c]!);
    let keep:boolean,why:string;
    if(mode==='first'){
      keep=(r.value??0)>=4;
      why=`${r.key.district} has ${cell(r.value)} cases: ${keep?'among the 2 largest, kept':'fewer than the 2 largest, set aside'}.`;
    }else if(mode==='range'){
      keep=week!==''&&Number(week)>=2&&Number(week)<=4;
      why=week===''?`${r.key.district} has no week written, so it is in no range: set aside.`
        :`${r.key.district} is week ${week}, ${keep?'inside 2 to 4: kept':'outside 2 to 4: set aside'}.`;
    }else if(mode==='values'){
      keep=region==='North'||region==='East';
      why=region===''?`${r.key.district} has no region written, so it is neither North nor East: set aside.`
        :`${r.key.district} is ${region}: ${keep?'kept':'set aside'}.`;
    }else{
      keep=region!=='North';
      why=region===''?`${r.key.district} has no region written. It is not North, so leaving out North keeps it.`
        :`${r.key.district} is ${region}: ${keep?'kept':'left out'}.`;
    }
    if(keep)kept.push({row,rank:mode==='values'?(region==='North'?0:1):mode==='first'?-(r.value??0):i});
    steps.push({text:why,marks:[{table:0,row:i,state:keep?'kept':'unmatched',word:keep?'kept':mode==='leave-out'?'left out':'set aside'}],
      sqlLines:q.test,...(keep&&mode!=='values'&&mode!=='first'?{result:[row]}:{})});
  });
  // KEPT VALUES COME IN THE ORDER THEY WERE NAMED, North's rows before East's, so the result is laid out once the rows are checked.
  const ordered=[...kept].sort((a,b)=>a.rank-b.rank).map(k=>k.row);
  if(mode==='values')steps.push({text:'The kept rows are put in the order the values were named: North’s rows, then East’s.',
    marks:[],result:ordered,sqlLines:q.order.length?q.order:q.result});
  if(mode==='first')steps.push({text:'The kept rows are put largest first: Delta, then Alpha.',
    marks:[],result:ordered,sqlLines:q.order});
  steps.push({...finalStep(selectOutcome(mode),''),sqlLines:q.result});
  return {title:'Select rows by value, on a made-up example',resultColumns:SELECT_COLUMNS,steps,expected:ordered,
    sql:{lines:q.lines,...(q.note?{note:q.note}:{note:'The walk checks the rows one at a time; the query states one '
      +'condition that decides every row at once.'})},
    tables:[{label:'Cases by district',columns:SELECT_COLUMNS,rows:SELECT_TABLE.rows.map(r=>SELECT_COLUMNS.map(c=>c==='cases'?cell(r.value):r.key[c]!))}]};
}

// ── TOTAL WITHIN GROUPS ────────────────────────────────────────────────────────────────────────────────────────────
export const GROUP_TABLE=made(['district','region'],'cases',[
  [{district:'Alpha',region:'North'},4],[{district:'Beta',region:'South'},2],[{district:'Gamma',region:'North'},null],
  [{district:'Delta',region:'South'},5],[{district:'Epsilon',region:'North'},3]]);
export interface GroupWalkSettings {aggregate:Aggregate; excludeMissing:boolean}
const WORDS:Record<Aggregate,string>={sum:'total',count:'count of rows',mean:'mean',median:'median',minimum:'smallest',maximum:'largest'};
export function groupOutcome(s:GroupWalkSettings){
  return outcomeOf(()=>groupTable(GROUP_TABLE,{by:['region'],aggregate:s.aggregate,excludeMissing:s.excludeMissing}).table,
    ['region',s.aggregate==='count'?'rows':'cases']);
}
const aggregateOf=(values:number[],how:Aggregate):number=>{
  const sorted=[...values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);
  return how==='sum'?values.reduce((a,b)=>a+b,0):how==='mean'?values.reduce((a,b)=>a+b,0)/values.length
    :how==='median'?(sorted.length%2?sorted[mid]!:(sorted[mid-1]!+sorted[mid]!)/2):how==='minimum'?sorted[0]!:sorted.at(-1)!;
};
/** THE SAME TOTALS AS SQL: one GROUP BY, and one aggregate written once for every group. */
function groupSql(s:GroupWalkSettings){
  const params={label:'',by:['region'],aggregate:s.aggregate,...(s.excludeMissing?{excludeMissing:true}:{})} as ParamsByType['group_table'];
  const q=walkQuery(()=>groupTableSql(params,GROUP_TABLE,'Cases by district'));
  return {...q,
    // Which rows go together, which is what "gathered by region" means.
    gather:q.where(l=>l.trim().startsWith('GROUP BY')),
    // What each group becomes: the aggregate, under the name the result heads it with.
    summarise:q.where(l=>/\b(SUM|COUNT|MEDIAN|AVG|MIN|MAX)\(/.test(l)&&l.includes(' AS ')),
    result:q.where(l=>l.startsWith('SELECT')||l.trim().startsWith('ORDER BY'))};
}
export function groupWalkthrough(s:GroupWalkSettings):Walk{
  const q=groupSql(s);
  const column=s.aggregate==='count'?'rows':'cases';
  const steps:WalkStep[]=[{text:`A made-up example. The rows are gathered by region, and each region becomes one row holding the `
    +`${WORDS[s.aggregate]} of its cases, as you have chosen. district is not kept, so it is gone from the result.`,
    marks:[],sqlLines:q.gather}];
  const expected:string[][]=[];
  for(const region of [...new Set(GROUP_TABLE.rows.map(r=>r.key.region!))]){
    const members=GROUP_TABLE.rows.map((r,i)=>({r,i})).filter(({r})=>r.key.region===region);
    const values=members.map(({r})=>r.value),present=values.filter((v):v is number=>v!==null);
    const listed=members.map(({r})=>`${r.key.district} ${said(r.value)}`).join(', ');
    let value:number|null,text:string;
    if(s.aggregate==='count'){value=members.length;
      text=`${region} gathers ${listed}. Counting rows counts all ${members.length}, ${present.length<members.length?'the empty cell too':'each one'}: ${value}.`;}
    else if(present.length<members.length&&!s.excludeMissing){value=null;
      text=`${region} gathers ${listed}. One cell is empty, so its ${WORDS[s.aggregate]} is unknown, not smaller: left empty. `
        +'Choose to leave empty cells out to compute it from the rest.';}
    else{value=aggregateOf(present,s.aggregate);
      text=`${region} gathers ${listed}.${present.length<members.length?' You chose to leave empty cells out, not to count them as zero, so':''} `
        +`Its ${WORDS[s.aggregate]} is ${value}${present.length<members.length?`, from the ${present.length} written`:''}.`;}
    expected.push([region,cell(value)]);
    steps.push({text,marks:members.map(({r,i})=>({table:0,row:i,state:r.value===null?(value===null?'stopped' as const:'unmatched' as const):'several' as const,
      word:r.value===null?(s.aggregate==='count'?'counted, empty':value===null?'empty':'left out'):region})),
      result:[[region,cell(value)]],sqlLines:q.summarise});
  }
  steps.push({...finalStep(groupOutcome(s),', one per region'),sqlLines:q.result});
  return {title:'Total within groups, on a made-up example',resultColumns:['region',column],steps,expected,
    sql:{lines:q.lines,...(q.note?{note:q.note}:{note:'The walk gathers one region at a time; the query states the '
      +'grouping once and every group is made the same way.'})},
    tables:[{label:'Cases by district',columns:['district','region','cases'],rows:GROUP_TABLE.rows.map(r=>[r.key.district!,r.key.region!,cell(r.value)])}]};
}
