import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWorkflow} from '../build/core.js';

/** STUDY DESIGN'S X6 AGREES WITH WHAT THE DATA DECLARE (stat-1's order, decided 2026-12-19: "then Study design X6.1,
 *  which until then adds the limitation that Fieldwork's intervals are unadjusted"; the study design reach audit's
 *  4a item 4: "answering no and answering yes produce identical numbers"). Since 0.237 a weight, stratum or cluster
 *  declared in Describe columns… changes what Two-by-two and Regression estimate, so the answer to "Does the analysis
 *  account for the sampling design?" is read against the steps the declaration governs and the tables they read:
 *  Methods says how the design is accounted for where it is, and a limitation names each step whose intervals are not
 *  adjusted. An answer that the design is not accounted for is not printed where the steps account for it. */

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
const notes=async w=>{const r=await executeWorkflow(w,async()=>({conclusions:[]}),()=>{});
  const by=Object.fromEntries((r.machined.d??[]).map(n=>[n.section,n.text]));return {methods:by.Methods??'',discussion:by.Discussion??''};};

test('Yes, and the step estimates under the declared design: Methods says how, and no limitation is written',async()=>{
  const {methods,discussion}=await notes(flow());
  assert.match(methods,/Estimates in "Ill by group" account for the design by Taylor linearization, with the weight w, the stratum h and the cluster c declared on its table, clusters taken as drawn with replacement and no finite population correction\./);
  assert.doesNotMatch(methods,/‹method›/);
  assert.doesNotMatch(discussion,/not adjusted for the design/);
});

test('Yes, but no column is declared a weight, stratum or cluster: a limitation names the step',async()=>{
  const {methods,discussion}=await notes(flow({declared:false}));
  assert.match(discussion,/In "Ill by group" the intervals are not adjusted for the design: no column of the table it reads is declared a weight, stratum or cluster in Describe columns…\./);
  assert.doesNotMatch(methods,/account for the design by Taylor/);
});

test('Yes, but the step estimates nothing under the design: its own reason is the limitation',async()=>{
  const {discussion}=await notes(flow({two:{stratumColumn:'h'}}));
  assert.match(discussion,/In "Ill by group" the intervals are not adjusted for the design: the Mantel-Haenszel figures across strata are not estimated under it\./);
});

test('the practitioner\'s own words for the method are kept',async()=>{
  const {methods}=await notes(flow({fills:{method:'weights from the 2022 census frame'}}));
  assert.match(methods,/Estimates account for the design by weights from the 2022 census frame\./);
  assert.doesNotMatch(methods,/account for the design by Taylor/);
});

for(const [X6,unadjusted] of [['X6.2',/interval is unadjusted for the design/],['X6.3',/the interval here is unadjusted for it/]])
  test(`${X6} where the step estimates under the declared design: its unadjusted interval is not said, the method is`,async()=>{
    const {methods,discussion}=await notes(flow({X6}));
    assert.doesNotMatch(discussion,unadjusted);
    assert.doesNotMatch(methods,/does not account for the design|an interval adjusted for the design is not given/);
    assert.match(methods,/Estimates in "Ill by group" account for the design by Taylor linearization/);
  });

test('X6.3 with no design declared on the table still says the interval is unadjusted',async()=>{
  const {discussion}=await notes(flow({X6:'X6.3',declared:false}));
  assert.match(discussion,/the interval here is unadjusted for it/);
});
