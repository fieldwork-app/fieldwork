import test from 'node:test';
import assert from 'node:assert/strict';
import {computeTwoByTwo} from '../build/two-by-two.js';
import {readUndeclared} from '../build/study-design.js';
import {surveyNotEstimated,twoByTwoSurvey} from '../build/two-by-two-survey.js';

/** TWO-BY-TWO UNDER A SURVEY'S DESIGN (data-2, 2026-12-27; stat-1's order, decided 2026-12-19). Where the line list
 *  declares a weight, a stratum or a cluster, the risk difference, risk ratio and odds ratio are each added beside the
 *  unweighted one, their standard errors by Taylor linearization. Eight records in two strata, one of one cluster; every
 *  figure is svy 2026.1.1's (estimation.mean by group, then contrast: difference, log ratio, log odds ratio; Singleton
 *  "center"; estimation.prop with Korn and Graubard for each group's risk). */
const LONELY=[[1,1,0,0],[0,2,0,0],[1,1,0,1],[1,1,0,1],[0,2,0,2],[0,1,0,2],[1,3,1,3],[0,1,1,3]];
const G=['x','y','x','y','x','x','y','x'];
const DESIGN={weight:'w',stratum:'h',cluster:'c'};
const lineList=(edit=r=>r)=>({kind:'data-table',keys:['g','ill','w','h','c'],valueField:'rows',
  rows:LONELY.map((r,i)=>edit({key:{g:G[i],ill:r[0]?'yes':'no',w:String(r[1]),h:`h${r[2]}`,c:`c${r[3]}`},value:1},i)),
  rowCount:8,missingValueCount:0});
const REQUEST={exposureColumn:'g',exposed:'x',unexposed:'y',outcomeColumn:'ill',caseValue:'yes',nonCaseValue:'no',level:95,rowsAreSubjects:true};
const close=(a,b,tol,what)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${what}: ${a} against ${b}`);
const run=(table=lineList(),request=REQUEST)=>{
  const result=readUndeclared(computeTwoByTwo(table,request));
  return {result,survey:twoByTwoSurvey(table,request,result,DESIGN)};
};
const named=(s,name)=>s.estimates.find(e=>e.name===`${name}, under the survey’s design`);

test('the difference, ratio and odds ratio under the design are svy\'s, beside the unweighted ones',()=>{
  const {result,survey}=run();
  const rd=named(survey,'risk difference'),rr=named(survey,'risk ratio'),or=named(survey,'odds ratio');
  close(rd.value,-1/3,1e-14,'difference');close(rd.lower,-2.4308680263815017,1e-9,'difference lower');
  close(rd.upper,1.764201359714835,1e-9,'difference upper');
  close(rr.value,0.5,1e-14,'ratio');close(rr.lower,Math.exp(-5.449908749819078),1e-9,'ratio lower');
  close(rr.upper,Math.exp(4.063614388699187),1e-9,'ratio upper');
  close(or.value,0.25,1e-14,'odds ratio');close(or.lower,Math.exp(-10.82520047983665),1e-9,'odds lower');
  assert.equal(survey.degreesOfFreedom,2);
  assert.equal(rr.method,'Taylor linearization, t on 2 degrees of freedom');
  // Reported under the name the undeclared table gives the arithmetic.
  assert.equal(rr.reportedAs,'ratio of row proportions, under the survey’s design');
  // The unweighted ratio stays: 2 of 5 among x, 2 of 3 among y.
  close(result.estimates.find(e=>e.name==='risk ratio').value,(2/5)/(2/3),1e-14,'unweighted ratio');
  assert.deepEqual(survey.lonely,['h1']);assert.equal(survey.leftOut,0);
});

test('each group\'s risk is weighted, with Korn and Graubard\'s interval',()=>{
  const {survey}=run();
  close(survey.exposed.risk,1/3,1e-14,'risk among x');close(survey.unexposed.risk,2/3,1e-14,'risk among y');
  close(survey.exposed.lower,3.362184549950862e-05,1e-7,'x KG lower');close(survey.exposed.upper,0.9941942873164232,1e-7,'x KG upper');
  assert.match(survey.sentence,/33\.3% of "x" \(95% interval 0% to 99\.4%\) and 66\.7% of "y"/);
});

test('a record with no usable weight is in no survey figure, and counted; the unweighted table still holds it',()=>{
  const table=lineList((r,i)=>i===1?{...r,key:{...r.key,w:''}}:r);
  const {result,survey}=run(table);
  assert.equal(survey.leftOut,1);
  assert.equal(result.cells.unexposedNonCases,1);
  assert.match(survey.sentence,/1 record with no usable weight, stratum or cluster is in no survey figure/);
});

test('a group with no weighted case has a difference and no ratio, said rather than refused',()=>{
  const table=lineList((r,i)=>G[i]==='x'?{...r,key:{...r.key,ill:'no'}}:r);
  const {survey}=run(table);
  assert.equal(named(survey,'risk difference').value,-2/3);
  const rr=named(survey,'risk ratio');
  assert.equal(rr.value,0);assert.equal(rr.lower,null);assert.match(rr.intervalUnavailable,/risk among "x" is 0/);
});

test('counts, strata, matched sets and several exposures are not estimated under a design, and say so',()=>{
  assert.match(surveyNotEstimated({...REQUEST,rowsAreSubjects:false}),/rows are counts/);
  assert.match(surveyNotEstimated({...REQUEST,stratumColumn:'h'}),/Mantel-Haenszel/);
  assert.match(surveyNotEstimated({...REQUEST,exposureColumns:['g','h']}),/several exposures/);
  assert.equal(surveyNotEstimated(REQUEST),undefined);
  assert.throws(()=>twoByTwoSurvey(lineList(),REQUEST,{estimates:[]},{weight:'wt'}),/no such column/);
});

test('the receipt holds the design, each group\'s weighted risk and the measures under it, and parses',async()=>{
  const {twoByTwoReceipt}=await import('../build/two-by-two.js');
  const {Parser}=await import('n3');
  const {result,survey}=run();
  const receipt=twoByTwoReceipt({id:'t'},{...result,estimates:[...result.estimates,...survey.estimates],survey},'run','src');
  assert.match(receipt.facts,/fw:surveyWeightField "w"/);assert.match(receipt.facts,/fw:surveyLonelyStratumCount "1"/);
  assert.match(receipt.facts,/fw:surveyGroup \[ a fw:RateGroup; fw:groupLabel "x"; fw:surveyRateValue "0\.333/);
  assert.match(receipt.facts,/fw:estimateName "ratio of row proportions, under the survey’s design"/);
  assert.ok(new Parser().parse(receipt.facts).length>20);
});

test('the Methods note gives each measure under the design its figure and interval, and the design in a paragraph',async()=>{
  const {twoByTwoEquationNote}=await import('../build/equations.js');
  const {result,survey}=run();
  const note=twoByTwoEquationNote({...result,estimates:[...result.estimates,...survey.estimates],survey},'t');
  assert.match(note.text,/\*\*ratio of row proportions, under the survey’s design\*\*, Taylor linearization, t on 2 degrees of freedom: 0\.5/);
  assert.match(note.text,/Under the declared design \(weight w, stratum h and cluster c\)/);
  assert.match(note.text,/Taylor linearization \(no primary source read\)/);
});
