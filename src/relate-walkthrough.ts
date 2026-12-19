/** RELATE, SHOWN ON A MADE-UP EXAMPLE (experiment 223). The practitioner, 2026-11-19: *"an animated visual aid to
 *  demonstrate step by step with dummy data what happens during table joins"*.
 *
 *  Two small tables, fixed here and never read from a port, so the example can never be taken for the person's data.
 *  Each row was chosen for a case: a plain match, a name spelled with a full stop in one table and without in the
 *  other, a name the second table does not have, a name it has twice, and a name only the second table has. The
 *  walkthrough follows the dialog's choices (how keys are compared, a key matching twice, the unmatched rows) and sets
 *  none of them. Its last step is the table `relateTable` itself makes from these rows, or the step's own words where
 *  it would stop, so the example cannot show something the step does not do. */
import type {DataTable} from './data-table.js';
import {relateShape,relateTable,type RelateRequest} from './relate-table.js';
import {relateTableSql} from './sql-equivalent.js';
import type {ParamsByType} from './types.js';
import {normaliseName} from './deduplicate-points.js';
import type {Walkthrough,WalkTable,WalkStep} from './table-walkthrough.js';

const table=(keys:string[],valueField:string,rows:[Record<string,string>,number][]):DataTable=>
  ({kind:'data-table',keys,valueField,rows:rows.map(([key,value])=>({key,value})),rowCount:rows.length,missingValueCount:0});
export const RELATE_LEFT=table(['district'],'cases',[
  [{district:'Alpha'},4],[{district:'St. Ann'},3],[{district:'Delta'},1],[{district:'Epsilon'},5]]);
export const RELATE_RIGHT=table(['district','supplier'],'houses',[
  [{district:'Alpha',supplier:'North Water'},120],[{district:'St Ann',supplier:'North Water'},90],
  [{district:'Epsilon',supplier:'North Water'},60],[{district:'Epsilon',supplier:'South Water'},75],
  [{district:'Zeta',supplier:'South Water'},80]]);
const LEFT_LABEL='Cases by district',RIGHT_LABEL='Water supply by district';
/** THE EXAMPLE'S OWN NAME FOR ROWS KEPT UNMATCHED (2026-11-19). The person's name is for their data: Hagelloch's "no infector
 *  recorded" written into a made-up supplier column read as nonsense (the practitioner: "This one seems to be wrong"), and a
 *  name equal to a made-up value would have stopped the example. The choice to keep is followed; the name is the example's. */
export const EXAMPLE_KEEP_LABEL='Not known';

/** What the dialog has chosen that changes what this example does. */
export interface RelateWalkSettings {normalisation:'exact'|'fuzzy'; spelling:boolean; several:boolean;
  decision:'drop'|'keep'|'empty'|''; label:string}

/** A row the walkthrough expects in the result: its district and the supplier brought across. */
export interface ExpectedRow {district:string; supplier:string}

/** THE SAME EXAMPLE AS SQL, and which line is doing which step.
 *
 *  The practitioner, 2026-12-17: *"when users see how a table is queried in SQL and how that query actually
 *  'transforms' a table is enlightening"*. The walkthrough already shows a table being transformed, in this
 *  application's own words, on five rows somebody can hold in their head. This is the same five rows in the other
 *  vocabulary, so the two can be read against each other: the clause responsible for a step is marked as that step
 *  runs. The query is of the MADE-UP tables, built from the same settings the walk follows, never of the person's data.
 *
 *  WHERE THE STEP WOULD STOP THERE IS NO QUERY, and that is not a gap to paper over: a query exists only where a table
 *  does. `relateTableSql` runs the step to write the query, so it throws exactly where the step refuses, and the note
 *  says so in the step's own terms.
 *
 *  THE LINES ARE FOUND BY WHAT THEY SAY, not by counting. `sql-equivalent.ts` builds the query as an array in a known
 *  order, but a line number written here would be a second copy of that order, silently wrong the first time a clause
 *  moves. Each lookup below names the text it is looking for, and `tests/the-walkthrough-shows-the-query.test.mjs`
 *  fails if any of them finds nothing under any combination of the settings. */
function walkSql(settings:RelateWalkSettings):{lines:string[];note?:string;
    fold:number[];dedupe:number[];join:number[];kept:number[];result:number[]}|undefined{
  const request:RelateRequest={on:'district',bring:'supplier',normalisation:settings.spelling?'fuzzy':settings.normalisation,
    ...(settings.several?{several:'each' as const}:{})};
  try{
    if(settings.decision){
      const shape=relateShape(RELATE_LEFT,RELATE_RIGHT,request);
      request.unmatched={decision:settings.decision,signature:shape.signature,
        ...(settings.decision==='keep'?{label:EXAMPLE_KEEP_LABEL}:{})};
    }
    const shown=relateTableSql({label:'',...request} as ParamsByType['relate_table'],RELATE_LEFT,RELATE_RIGHT,
      LEFT_LABEL,RIGHT_LABEL,relateTable,normaliseName);
    if(!shown.sql)return {lines:[],note:shown.notShown,fold:[],dedupe:[],join:[],kept:[],result:[]};
    const lines=shown.sql.split('\n');
    const where=(test:(line:string)=>boolean)=>lines.flatMap((line,at)=>test(line)?[at]:[]);
    const between=(open:(l:string)=>boolean,close:(l:string)=>boolean)=>{
      const from=lines.findIndex(open);
      if(from<0)return [];
      const to=lines.findIndex((l,at)=>at>from&&close(l));
      return lines.map((_,at)=>at).filter(at=>at>=from&&at<=(to<0?lines.length-1:to));
    };
    return {lines,
      // The key compared as the step compares it, on both sides of the join.
      fold:where(l=>l.includes('AS "key_1"')),
      // The second table reduced to one row per key, which is what "brought once" means.
      dedupe:between(l=>l.includes('second AS ('),l=>l.trim()===')'),
      join:where(l=>/\bJOIN\b/.test(l)),
      // The unmatched rows kept, under a name or empty. Written `CASE WHEN <key> IS NULL THEN <label> ELSE <brought>`
      // since 0.234 -- COALESCE could not tell a row that found nothing from a matched row bringing an empty number
      // (Gemini's review of PR #64, 2026-12-18) -- so this is the clause the walkthrough's sentence names.
      kept:where(l=>/ IS NULL THEN /.test(l)),
      result:where(l=>l.startsWith('SELECT first.')||l.startsWith('ORDER BY'))};
  }catch(error){
    return {lines:[],fold:[],dedupe:[],join:[],kept:[],result:[],
      note:`No query: with these choices the step stops and makes no table. ${error instanceof Error?error.message:String(error)}`};
  }
}

export function relateWalkthrough(settings:RelateWalkSettings):Walkthrough&{expected:ExpectedRow[]|null}{
  const fold=settings.spelling?'fuzzy':settings.normalisation;
  const compare=fold==='fuzzy'?'folding punctuation and case':'exactly, after trimming and lower case';
  const left:WalkTable={label:LEFT_LABEL,columns:['district','cases'],rows:RELATE_LEFT.rows.map(r=>[r.key.district!,String(r.value)])};
  const right:WalkTable={label:RIGHT_LABEL,columns:['district','supplier','houses'],
    rows:RELATE_RIGHT.rows.map(r=>[r.key.district!,r.key.supplier!,String(r.value)])};
  const q=walkSql(settings);
  const steps:WalkStep[]=[{text:`A made-up example. Each row of ${LEFT_LABEL} looks for its district in ${RIGHT_LABEL}, `
    +`compared ${compare}, as you have chosen, and brings its supplier across.`,marks:[],sqlLines:q?.fold}];
  const expected:ExpectedRow[]=[];let stops=false;
  // EVERY ROW IS CHECKED, AS THE STEP CHECKS THEM, THEN IT STOPS (2026-11-19). The practitioner, at Epsilon: *"Did not record
  // Epsilon in the result."*, and then: *"Should it continue with Epsilon as relate continues until all rows are checked?"*
  // Relate reads the whole table and stops with what it found, naming Epsilon's two rows first even though Delta comes
  // earlier; so each problem is marked where it is, the result says no table will come out, and the last step is its words.
  for(const [i,row] of RELATE_LEFT.rows.entries()){
    const name=row.key.district!,key=normaliseName(name,fold);
    const found=RELATE_RIGHT.rows.map((r,j)=>({r,j})).filter(({r})=>normaliseName(r.key.district!,fold)===key);
    const lookup={table:0,row:i,state:'looking' as const,word:'looking'};
    if(found.length===1){
      const [{r,j}]=found as [{r:typeof RELATE_RIGHT.rows[number];j:number}];
      const spelled=r.key.district!==name;
      steps.push({text:spelled
        ?`${name} and ${r.key.district} are the same district once punctuation is folded: matched, and ${r.key.supplier} is brought across.`
        :`${name} is found once: matched, and ${r.key.supplier} is brought across.`,
        marks:[{...lookup,state:'matched',word:'matched'},{table:1,row:j,state:'matched',word:'matched'}],
        sqlLines:q?.join,result:[[name,String(row.value),r.key.supplier!]]});
      expected.push({district:name,supplier:r.key.supplier!});
    }else if(found.length>1){
      if(settings.several){
        steps.push({text:`${name} is found ${found.length} times. You chose one row per match, so it becomes ${found.length} rows, `
          +`one for each supplier, and its cases are counted on each.`,
          marks:[{...lookup,state:'several',word:`${found.length} matches`},...found.map(({j})=>({table:1,row:j,state:'several' as const,word:'matched'}))],
          sqlLines:q?.dedupe,result:found.map(({r})=>[name,String(row.value),r.key.supplier!])});
        for(const {r} of found)expected.push({district:name,supplier:r.key.supplier!});
      }else{
        stops=true;
        steps.push({text:`${name} is found ${found.length} times, and you chose to stop and say which key: so the step will stop `
          +`once every row is checked, and pass nothing on. Had you chosen Keep one row per match, ${name} would become `
          +`${found.length} rows, one for each supplier.`,willStop:true,sqlLines:q?.dedupe,
          marks:[{...lookup,state:'stopped',word:'will stop the step'},...found.map(({j})=>({table:1,row:j,state:'several' as const,word:'also matches'}))]});
      }
    }else{
      const near=RELATE_RIGHT.rows.findIndex(r=>normaliseName(r.key.district!,'fuzzy')===normaliseName(name,'fuzzy'));
      const why=near>=0?`Compared exactly, ${name} is not ${RELATE_RIGHT.rows[near]!.key.district}`:`${name} is not in ${RIGHT_LABEL}`;
      if(settings.decision==='drop'){
        steps.push({text:`${why}. You chose to drop unmatched rows, so ${name} and its ${row.value} case${row.value===1?'':'s'} leave the result.`,
          sqlLines:q?.join,marks:[{...lookup,state:'unmatched',word:'dropped'}]});
      }else if(settings.decision==='keep'){
        steps.push({text:`${why}. You chose to keep unmatched rows under a name you give; in this example that name is `
          +`"${EXAMPLE_KEEP_LABEL}", so ${name} stays, its supplier written as "${EXAMPLE_KEEP_LABEL}".`,
          sqlLines:[...(q?.kept??[]),...(q?.join??[])],marks:[{...lookup,state:'kept',word:'kept'}],
          result:[[name,String(row.value),EXAMPLE_KEEP_LABEL]]});
        expected.push({district:name,supplier:EXAMPLE_KEEP_LABEL});
      }else if(settings.decision==='empty'){
        steps.push({text:`${why}. You chose to keep unmatched rows with the value left empty, so ${name} stays, its supplier empty.`,
          sqlLines:[...(q?.kept??[]),...(q?.join??[])],marks:[{...lookup,state:'kept',word:'kept'}],
          result:[[name,String(row.value),'']]});
        expected.push({district:name,supplier:''});
      }else{
        stops=true;
        steps.push({text:`${why}. You have not yet said what happens to unmatched rows, so the step will stop once every row is `
          +`checked, and pass nothing on. Under Decisions, choose to drop them or to keep them under a name you give.`,
          willStop:true,marks:[{...lookup,state:'stopped',word:'will stop the step'}]});
      }
    }
  }
  const unused=RELATE_RIGHT.rows.map((r,j)=>({r,j})).filter(({r})=>!RELATE_LEFT.rows.some(l=>normaliseName(l.key.district!,fold)===normaliseName(r.key.district!,fold)));
  if(unused.length)steps.push({text:`${unused.map(({r})=>r.key.district).join(' and ')} ${unused.length===1?'is':'are'} in ${RIGHT_LABEL} only. `
    +`Nothing in the first table asks for ${unused.length===1?'it, so it brings':'them, so they bring'} nothing and ${unused.length===1?'adds':'add'} no row.`,
    sqlLines:q?.join,marks:unused.map(({j})=>({table:1,row:j,state:'unused' as const,word:'not asked for'}))});
  // THE LAST STEP IS THE STEP'S OWN: the table relateTable makes from these rows, or its words where it would stop.
  const outcome=walkOutcome(settings);
  // Once a problem that stops the step is found, every later step says no table will come out.
  if(stops)for(const step of steps.slice(steps.findIndex(x=>x.willStop)))step.willStop=true;
  steps.push('refusal' in outcome
    ?{text:`Every row checked, the step stops and passes nothing on. In its own words: ${outcome.refusal}`,marks:[],final:true,stopped:true}
    :{text:`The result: ${outcome.rows.length} rows, each with its supplier. This is the table the next step would read.`,marks:[],final:true,
      sqlLines:q?.result,result:outcome.rows.map(r=>[r.district,r.cases,r.supplier])});
  return {title:'Relate a column from another table, on a made-up example',tables:[left,right],
    resultColumns:['district','cases','supplier'],steps,...(q?{sql:{lines:q.lines,...(q.note?{note:q.note}:{})}}:{}),
    expected:stops?null:expected};
}

/** The table Relate itself makes from the made-up rows under these choices, read back as rows; or why it stops. */
export function walkOutcome(settings:RelateWalkSettings):{rows:{district:string;cases:string;supplier:string}[]}|{refusal:string}{
  const request:RelateRequest={on:'district',bring:'supplier',normalisation:settings.spelling?'fuzzy':settings.normalisation,
    ...(settings.several?{several:'each' as const}:{})};
  try{
    if(settings.decision){
      const shape=relateShape(RELATE_LEFT,RELATE_RIGHT,request);
      request.unmatched={decision:settings.decision,signature:shape.signature,
        ...(settings.decision==='keep'?{label:EXAMPLE_KEEP_LABEL}:{})};
    }
    const {table:out}=relateTable(RELATE_LEFT,RELATE_RIGHT,request);
    return {rows:out.rows.map(r=>({district:r.key.district??'',cases:r.value===null?'':String(r.value),supplier:r.key.supplier??''}))};
  }catch(error){return {refusal:error instanceof Error?error.message:String(error)};}
}
