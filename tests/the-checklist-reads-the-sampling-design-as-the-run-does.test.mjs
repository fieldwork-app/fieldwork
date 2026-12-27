import test from 'node:test';
import assert from 'node:assert/strict';
import {designChecklist} from '../build/study-design-checklist.js';

/** THE CHECKLIST READS X6 AS THE RUN DOES (0.237, the Study design 0.15.0 follow-up). Since 0.15.0 the run writes X6.1's
 *  method itself where a step estimates under the declared design, and drops X6.1 for a limitation where none does.
 *  The checklist still said "still to fill: method" in both, sending the practitioner to fill a slot the run fills, or
 *  calling done an answer the run will not print. Same workflow as
 *  tests/the-sampling-design-answer-agrees-with-the-data.test.mjs. */

const said=(extra)=>({confirmed:true,origin:'practitioner',...extra});
const keys=['id','g','ill','w','h','c'];
const people=[['1','x','yes',2,'A','a1'],['2','y','no',1,'A','a1'],['3','x','no',1,'A','a2'],['4','y','yes',2,'A','a2'],
  ['5','x','no',2,'A','a3'],['6','x','no',1,'A','a3'],['7','y','yes',3,'B','b1'],['8','x','no',1,'B','b1'],
  ['9','y','no',1,'B','b2'],['10','x','yes',2,'B','b2']];
const list=declared=>({id:'list',type:'table_input',x:0,y:0,params:{label:'People',keys,valueField:'rows',
  ...(declared?{columns:{w:said({role:'weight'}),h:said({role:'stratum'}),c:said({role:'cluster'})}}:{}),
  data:{kind:'data-table',keys,valueField:'rows',primaryKey:['id'],
    rows:people.map(p=>({key:Object.fromEntries(keys.map((c,i)=>[c,String(p[i])])),value:1})),rowCount:people.length,missingValueCount:0}}});
const design=(X6,fills)=>({id:'d',type:'study_design',x:0,y:200,params:{label:'Study design',design:'cross-sectional',period:'',
  unitOfAnalysis:'',note:'',answers:{SRC:{option:'SRC.2',fills:{survey:'the coverage survey'}},X4:{option:'X4.4'},
    X6:{option:X6,...(fills?{fills}:{})}}}});
const tbt=extra=>({id:'tbt',type:'two_by_two',x:250,y:0,params:{label:'Ill by group',exposureColumn:'g',exposed:'x',unexposed:'y',
  outcomeColumn:'ill',caseValue:'yes',nonCaseValue:'no',level:95,rowsAreSubjects:true,...extra}});
const edge=(from,to,port)=>({id:`${from}-${to}-${port}`,from,to,port});
const flow=({declared=true,X6='X6.1',fills,two={}}={})=>({schema:'fieldwork/workflow/1',id:'w',label:'w',
  nodes:[list(declared),design(X6,fills),tbt(two),{id:'o',type:'table_output',x:500,y:0,params:{label:'Out',inputMode:'table'}}],
  edges:[edge('list','tbt','records'),edge('d','tbt','design'),edge('tbt','o','table')]});
const x6=w=>designChecklist(w,'d').find(i=>i.id==='X6');

test('Yes, and a step estimates under the declared design: done, the run writes the method',()=>{
  const item=x6(flow());
  assert.equal(item.status,'done');
  assert.match(item.detail,/The run writes the method: "Ill by group" estimates under the design declared on its table\./);
  assert.doesNotMatch(item.detail,/still to fill/);
});

test('Yes, but no step estimates under it: to compare, with the reason the run gives',()=>{
  const item=x6(flow({declared:false}));
  assert.equal(item.status,'differs');
  assert.match(item.detail,/The run writes a limitation instead: In "Ill by group" the intervals are not adjusted for the design: no column/);
});

test('the practitioner\'s own method is theirs, and done',()=>{
  const item=x6(flow({fills:{method:'weights from the 2022 census frame'}}));
  assert.equal(item.status,'done');
  assert.doesNotMatch(item.detail??'',/The run writes/);
});

test('with no step reached by the design, the method is still the practitioner\'s to fill',()=>{
  const w=flow();w.edges=w.edges.filter(e=>e.port!=='design');
  const item=x6(w);
  assert.equal(item.status,'open');
  assert.match(item.detail,/still to fill: method/);
});
