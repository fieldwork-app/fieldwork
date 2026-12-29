/** `fepi-2`: the share of cases exposed, the attributable and prevented fractions, a stratified screen of several
 *  exposures, and the chi-square for trend the kernel compiled and nothing reached.
 *
 *  Oswego's vanilla ice cream, 43 and 11 against 3 and 18: the audit's own figures, 93.5% of cases exposed and a
 *  population attributable fraction of 76.7%, worked here from the letters. The trend rows are the kernel's own
 *  reference, whose chi-square is 26.6 and whose odds against the first row are 1, 2.25, 27/7 and 6. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {computeTwoByTwo} from '../build/two-by-two.js';
import {impactOf,trendOf} from '../build/two-by-two-impact.js';
import {computeExposures} from '../build/exposure-table.js';
import {DESIGN_LICENCES,readUnderDesign,readUndeclared} from '../build/study-design.js';
import {applyTwoByTwoDraft,twoByTwoDraftOf} from '../build/two-by-two-ui.js';
import {twoByTwoMarkup} from '../build/two-by-two-view.js';
import {twoByTwoEquationNote} from '../build/equations.js';

const close=(actual,expected,tol=1e-9)=>assert.ok(Math.abs(actual-expected)<tol,`${actual} is not ${expected}`);
const counts=rows=>({kind:'data-table',keys:['e','o'],valueField:'n',missingValueCount:0,rowCount:rows.length,
  rows:rows.map(([e,o,value])=>({key:{e,o},value}))});
const VANILLA=counts([['Y','ill',43],['Y','well',11],['N','ill',3],['N','well',18]]);
const REQUEST={exposureColumn:'e',exposed:'Y',unexposed:'N',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95};
const declared=design=>({design,licence:DESIGN_LICENCES[design],included:DESIGN_LICENCES[design].estimates,withheld:[]});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

test('the share of cases exposed and the two attributable fractions, from the risk ratio of a cohort',()=>{
  const read=readUnderDesign(computeTwoByTwo(VANILLA,REQUEST),declared('cohort'));
  const i=impactOf(read);
  close(i.casesExposed,43/46);
  const rr=(43/54)/(3/21);
  const afe=i.measures.find(m=>m.name==='attributable fraction among the exposed');
  const paf=i.measures.find(m=>m.name==='population attributable fraction');
  close(afe.value,(rr-1)/rr);
  close(paf.value,(43/46)*(rr-1)/rr);
  assert.equal(Math.round(1000*paf.value)/10,76.7,'the audit\'s 76.7%');
  const ratio=read.estimates.find(e=>e.name==='risk ratio');
  close(afe.lower,(ratio.lower-1)/ratio.lower);close(afe.upper,(ratio.upper-1)/ratio.upper);
  // ITS INTERVAL (0.236): the delta method on ln(1 - PAF) = ln(c/m1 * N/n0), a and c binomial in their groups.
  const [a,b,c,d]=[43,11,3,18],m1=a+c,n1=a+b,n0=c+d,N=n1+n0;
  const centre=Math.log(c/m1*N/n0),se=Math.sqrt(a*b/(n1*m1*m1)+a*a*d/(c*m1*m1*n0)),z=1.959963984540054;
  close(paf.lower,1-Math.exp(centre+z*se));close(paf.upper,1-Math.exp(centre-z*se));
  assert.ok(paf.lower<paf.value&&paf.value<paf.upper);
  assert.equal(paf.intervalMethod,'delta method on ln(1 − PAF)');
  assert.match(afe.method,/risk ratio/);
});

test('under case-control the fractions are read from the odds ratio',()=>{
  const read=readUnderDesign(computeTwoByTwo(VANILLA,REQUEST),declared('case-control'));
  const i=impactOf(read);
  const or=(43*18)/(11*3);
  close(i.measures.find(m=>m.name==='attributable fraction among the exposed').value,(or-1)/or);
  assert.equal(i.from,'odds ratio');
});

test('a protective ratio gives the prevented fraction, 1 - R, and no attributable fraction',()=>{
  const vaccine=counts([['Y','ill',5],['Y','well',95],['N','ill',25],['N','well',75]]);
  const i=impactOf(readUnderDesign(computeTwoByTwo(vaccine,REQUEST),declared('cohort')));
  assert.equal(i.measures.length,1);
  assert.match(i.measures[0].name,/prevented fraction.*vaccine effectiveness where the exposure is vaccination/);
  close(i.measures[0].value,1-(5/100)/(25/100));
  assert.ok(i.measures[0].lower<i.measures[0].value&&i.measures[0].value<i.measures[0].upper);
});

test('with no design connected, only the share of cases is reported, and why the fractions are not',()=>{
  const i=impactOf(readUndeclared(computeTwoByTwo(VANILLA,REQUEST)));
  close(i.casesExposed,43/46);
  assert.deepEqual(i.measures,[]);
  assert.match(i.unavailable,/No study design is connected/);
});

test('the figure draws the share and the fractions with their formulas',()=>{
  const read=readUnderDesign(computeTwoByTwo(VANILLA,REQUEST),declared('cohort'));
  const html=twoByTwoMarkup({...read,impact:impactOf(read)},esc);
  assert.match(html,/data-impact/);
  assert.match(html,/93\.5%/);
  assert.match(html,/76\.7%/);
  assert.match(html,/a \/ \(a \+ c\)/);
});

test('the chi-square for trend is the kernel\'s, over levels in order of their score',()=>{
  const graded=counts([['3','ill',40],['3','well',60],['0','ill',10],['0','well',90],
    ['2','ill',30],['2','well',70],['1','ill',20],['1','well',80]]);
  const t=trendOf(graded,{...REQUEST,exposed:'3',unexposed:'0'},
    [{value:'3',score:3},{value:'0',score:0},{value:'2',score:2},{value:'1',score:1}]);
  assert.deepEqual(t.levels.map(l=>l.value),['0','1','2','3'],'read by score, lowest the reference');
  close(t.chiSquare,26.6,1e-9);
  assert.ok(t.p>0&&t.p<1e-6);
  [1,2.25,27/7,6].forEach((or,k)=>close(t.levels[k].oddsRatio,or));
  const read=readUnderDesign(computeTwoByTwo(graded,{...REQUEST,exposed:'3',unexposed:'0'}),declared('cohort'));
  const html=twoByTwoMarkup({...read,trend:t},esc);
  assert.match(html,/data-trend/);
  assert.match(html,/Chi-square for linear trend[^<]*26\.6/);
});

test('a trend over 5,000 levels is tested, past the 1,024 the kernel once held',()=>{
  const rows=Array.from({length:5000},(_,k)=>[[String(k),'ill',10],[String(k),'well',10]]).flat();
  const t=trendOf(counts(rows),{...REQUEST,exposed:'4999',unexposed:'0'},Array.from({length:5000},(_,k)=>({value:String(k),score:k})));
  assert.equal(t.unavailable,null,t.unavailable);
  close(t.chiSquare,0);
  close(t.levels[4999].oddsRatio,1);
});

// EACH ROW READ ONCE FOR THE TREND (2026-12-27): each level's two cells filtered the whole table, so 50,000 levels took
// 53 s in Chromium against 3.8 s for 10,000. Counted here as reads of the table's rows, through a proxy.
test('the trend reads the table once, not once for each level',()=>{
  const n=2000,rows=Array.from({length:n},(_,k)=>[[String(k),'ill',10],[String(k),'well',10]]).flat();
  const table=counts(rows);let reads=0;
  table.rows=new Proxy(table.rows,{get(t,key,r){if(typeof key==='string'&&/^\d+$/.test(key))reads++;return Reflect.get(t,key,r);}});
  const t=trendOf(table,{...REQUEST,exposed:String(n-1),unexposed:'0'},Array.from({length:n},(_,k)=>({value:String(k),score:k})));
  assert.equal(t.unavailable,null);
  assert.ok(reads<=2*rows.length,`${reads.toLocaleString('en-US')} reads of ${rows.length.toLocaleString('en-US')} rows`);
});

test('a level missing from a table of counts is not a zero, and one score alone tests nothing',()=>{
  assert.throws(()=>trendOf(VANILLA,REQUEST,[{value:'Y',score:1},{value:'N',score:0},{value:'M',score:2}]),/no row/);
  const same=trendOf(VANILLA,REQUEST,[{value:'Y',score:1},{value:'N',score:1}]);
  assert.equal(same.chiSquare,null);assert.match(same.unavailable,/same score/);
});

test('a screen of several exposures can be stratified, each with its Mantel-Haenszel ratio beside the crude',()=>{
  const rows=[];let id=0;
  const add=(n,f1,f2,s,o)=>{for(let k=0;k<n;k++)rows.push({key:{id:String(id++),f1,f2,s,o},value:1});};
  add(20,'Y','Y','A','ill');add(5,'Y','N','A','well');add(4,'N','Y','A','ill');add(15,'N','N','A','well');
  add(10,'Y','N','B','ill');add(8,'Y','Y','B','well');add(3,'N','N','B','ill');add(12,'N','Y','B','well');
  const table={kind:'data-table',keys:['id','f1','f2','s','o'],valueField:'v',missingValueCount:0,rowCount:rows.length,rows};
  const request={exposureColumn:'f1',exposed:'Y',unexposed:'N',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95,
    rowsAreSubjects:true,stratumColumn:'s'};
  const out=computeExposures(table,request,['f1','f2'],found=>readUnderDesign(found,declared('cohort')));
  const measures=[...new Set(out.table.rows.map(r=>r.key.measure))];
  assert.ok(measures.includes('risk ratio, Mantel-Haenszel'),measures.join(', '));
  assert.ok(measures.includes('% of cases exposed'));
  assert.ok(measures.includes('PAF, %'));
  const mh=out.rows[0].result.estimates.find(e=>e.name==='risk ratio, Mantel-Haenszel');
  const cell=(exposure,measure)=>out.table.rows.find(r=>r.key.exposure===exposure&&r.key.measure===measure).value;
  assert.equal(cell('f1','risk ratio, Mantel-Haenszel'),Math.round(100*mh.value)/100);
  assert.match(out.sentence,/stratified by s/);
  // AND THE DIALOG KEEPS THE STRATUM for a screen, where it used to drop it.
  const p={label:'',exposureColumn:'f1',exposed:'Y',unexposed:'N',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95,
    rowsAreSubjects:true,exposureColumns:['f1','f2']};
  const d={...twoByTwoDraftOf(p),stratumColumn:'s'};
  applyTwoByTwoDraft(p,d);
  assert.equal(p.stratumColumn,'s');
});

test('the dialog keeps two or more scores as numbers, and drops a lone or blank one',()=>{
  const p={label:'',exposureColumn:'e',exposed:'3',unexposed:'0',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95};
  applyTwoByTwoDraft(p,{...twoByTwoDraftOf(p),trendScores:{'0':'0','1':'1','2':' ','3':'3'}});
  assert.deepEqual(p.trendScores,[{value:'0',score:0},{value:'1',score:1},{value:'3',score:3}]);
  assert.deepEqual(twoByTwoDraftOf(p).trendScores,{'0':'0','1':'1','3':'3'});
  applyTwoByTwoDraft(p,{...twoByTwoDraftOf(p),trendScores:{'0':'0'}});
  assert.equal(p.trendScores,undefined);
});

test('the Methods note writes the share of cases, the fractions and the trend, in the letters (fepi-2\'s remainder)',()=>{
  const read=readUnderDesign(computeTwoByTwo(VANILLA,REQUEST),declared('cohort'));
  const note=twoByTwoEquationNote({...read,impact:impactOf(read)},'n').text;
  assert.match(note,/\*\*Cases exposed\*\*/);
  assert.match(note,/\\frac\{a\}\{a\+c\} = \\frac\{43\}\{46\} = 0\.9348/);
  assert.match(note,/\*\*attributable fraction among the exposed\*\*, with \$R\$ the risk ratio, its bounds carried through/);
  assert.match(note,/\\mathrm\{PAF\} = \\frac\{a\}\{a\+c\} \\cdot \\frac\{R-1\}\{R\} = 76\.7\\%/);
  assert.match(note,/its interval by the delta method on ln\(1 − PAF\)/);
  assert.match(note,/\\mathrm\{PAF\} = [^$]*= 76\.7\\%, \\quad [\d.]+\\% \\text\{ to \} [\d.]+\\%/);
  // Undeclared: the share alone, and why.
  const bare=computeTwoByTwo(VANILLA,REQUEST);
  const plain=twoByTwoEquationNote({...bare,impact:impactOf(bare)},'n').text;
  assert.match(plain,/No fraction is attributed: no study design is connected/);
  assert.doesNotMatch(plain,/PAF/);
  // The trend, over the kernel's rows.
  const graded=counts([['0','ill',10],['0','well',90],['1','ill',20],['1','well',80],['2','ill',30],['2','well',70],['3','ill',40],['3','well',60]]);
  const req={...REQUEST,exposed:'3',unexposed:'0'};
  const t=trendOf(graded,req,[0,1,2,3].map(k=>({value:String(k),score:k})));
  const g=readUnderDesign(computeTwoByTwo(graded,req),declared('cohort'));
  const trend=twoByTwoEquationNote({...g,trend:t},'n').text;
  assert.match(trend,/\*\*Dose-response\*\* over 4 scored levels of e/);
  assert.match(trend,/0 \(score 0\) 1\.00; 1 \(score 1\) 2\.25; 2 \(score 2\) 3\.86; 3 \(score 3\) 6\.00\./);
  assert.match(trend,/\\chi\^2_\{\\mathrm\{trend\}\}.* = 26\.60\$\$/s);
  // A result without them, as an older one is, adds nothing.
  assert.doesNotMatch(twoByTwoEquationNote(bare,'n').text,/Cases exposed|Dose-response/);
});

test('the PAF\'s interval from the odds ratio of a case-control study, and none where a cell it divides by is 0',()=>{
  const table=counts([['Y','ill',55],['Y','well',19],['N','ill',8],['N','well',44]]);
  const read=readUnderDesign(computeTwoByTwo(table,REQUEST),declared('case-control'));
  const paf=impactOf(read).measures.find(m=>m.name==='population attributable fraction');
  // 1 - PAF = (c/m1)/(d/m0), Var ln = a/(c m1) + b/(d m0).
  const [a,b,c,d]=[55,19,8,44],m1=a+c,m0=b+d,centre=Math.log((c/m1)/(d/m0)),se=Math.sqrt(a/(c*m1)+b/(d*m0)),z=1.959963984540054;
  close(paf.value,1-Math.exp(centre));
  close(paf.lower,1-Math.exp(centre+z*se));close(paf.upper,1-Math.exp(centre-z*se));
  const html=twoByTwoMarkup({...read,impact:impactOf(read)},esc);
  assert.match(html,/data-impact-interval-method>\(delta method on ln\(1 − PAF\)\)/);
  // No unexposed control: d = 0, so the odds ratio is infinite and no fraction is read from it, or the controls have none.
  const zero=readUnderDesign(computeTwoByTwo(counts([['Y','ill',5],['Y','well',3],['N','ill',2],['N','well',0]]),REQUEST),declared('case-control'));
  const z0=impactOf(zero).measures.find(m=>m.name==='population attributable fraction');
  assert.ok(!z0||(z0.lower===null&&/0/.test(z0.intervalUnavailable)));
});

test('Farrington\'s screening method from the cases and the population\'s coverage, with its interval on the logit',()=>{
  // 100 cases, 40 vaccinated, in a population 80% vaccinated: VE = 1 - (0.4/0.6)(0.2/0.8) = 5/6.
  const cases=counts([['Y','ill',40],['Y','well',0],['N','ill',60],['N','well',0]]);
  const read=readUnderDesign(computeTwoByTwo(cases,{...REQUEST,populationCoverage:80}),declared('cohort'));
  const ve=impactOf(read).measures.find(m=>m.name==='vaccine effectiveness, screening method');
  close(ve.value,5/6);
  const centre=Math.log(0.4/0.6)-Math.log(0.8/0.2),se=Math.sqrt(1/40+1/60),z=1.959963984540054;
  close(ve.lower,1-Math.exp(centre+z*se));close(ve.upper,1-Math.exp(centre-z*se));
  assert.ok(ve.lower<ve.value&&ve.value<ve.upper);
  assert.match(ve.method,/Farrington 1993/);assert.equal(ve.intervalMethod,'Wald on the logit of PCV, PPV taken as known');
  // Without a coverage, none; with no design, it is still computed, and the fractions are not.
  assert.equal(impactOf(readUnderDesign(computeTwoByTwo(cases,REQUEST),declared('cohort'))).measures.some(m=>/screening/.test(m.name)),false);
  const bare=computeTwoByTwo(cases,{...REQUEST,populationCoverage:80});
  assert.ok(impactOf(bare).measures.some(m=>/screening/.test(m.name)));
  // Every case vaccinated: no finite estimate, said; none vaccinated: 100%, no interval; a coverage of 100%: refused.
  const all=impactOf(computeTwoByTwo(counts([['Y','ill',9],['N','ill',0],['Y','well',1],['N','well',1]]),{...REQUEST,populationCoverage:80}));
  assert.match(all.screeningUnavailable,/every case is vaccinated/);
  const none=impactOf(computeTwoByTwo(counts([['Y','ill',0],['N','ill',9],['Y','well',1],['N','well',1]]),{...REQUEST,populationCoverage:80}));
  const v=none.measures.find(m=>/screening/.test(m.name));assert.equal(v.value,1);assert.equal(v.lower,null);
  assert.match(impactOf(computeTwoByTwo(cases,{...REQUEST,populationCoverage:100})).screeningUnavailable,/below 100%/);
  // The figure, the note and the receipt.
  const result={...read,impact:impactOf(read)};
  assert.match(twoByTwoMarkup(result,esc),/vaccine effectiveness, screening method/);
  assert.match(twoByTwoEquationNote(result,'n').text,/\\mathrm\{VE\} = 1 - \\frac\{\\mathrm\{PCV\}\}\{1-\\mathrm\{PCV\}\}/);
});

test('the dialog keeps the coverage as a number, and drops it for several exposures or a blank',()=>{
  const p={label:'',exposureColumn:'vaccinated',exposed:'Y',unexposed:'N',outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95};
  const d=twoByTwoDraftOf(p);d.coverage='72.5';applyTwoByTwoDraft(p,d);assert.equal(p.populationCoverage,72.5);
  const blank=twoByTwoDraftOf(p);blank.coverage='';applyTwoByTwoDraft(p,blank);assert.equal(p.populationCoverage,undefined);
  const screen=twoByTwoDraftOf(p);screen.rowsAreSubjects=true;screen.exposures=['a','b'];screen.coverage='50';applyTwoByTwoDraft(p,screen);
  assert.equal(p.populationCoverage,undefined);
});

// THE RECEIPT CONFORMS (review of PR #68, 2026-12-23). Each fw:impactMeasure is a fw:EpiEstimate, which the shapes hold
// to an interval method, an interval level, and either both bounds or the reason it has none. The receipt gave the
// level nowhere, the method only where the interval was not carried through from the ratio, and no reason where there
// was no interval, so every receipt under a declared design failed SHACL.
import {Store,Parser} from 'n3';
import {twoByTwoReceipt} from '../build/two-by-two.js';
import {validateGraph} from '../scripts/validate-ontology.mjs';

test('the receipt of every fraction and screening estimate conforms to the estimate shape',async()=>{
  const vaccine=counts([['Y','ill',5],['Y','well',95],['N','ill',25],['N','well',75]]);
  const noneVaccinated=counts([['Y','ill',0],['N','ill',9],['Y','well',1],['N','well',1]]);
  const runs=[
    ['cohort',VANILLA,REQUEST],['case-control',VANILLA,REQUEST],['protective',vaccine,REQUEST],
    ['screening',VANILLA,{...REQUEST,populationCoverage:80}],['no vaccinated case',noneVaccinated,{...REQUEST,populationCoverage:80}],
  ];
  for(const [label,table,request] of runs){
    const design=label==='case-control'?'case-control':'cohort';
    const read=readUnderDesign(computeTwoByTwo(table,request),declared(design));
    const result={...read,impact:impactOf(read)};
    assert.ok(result.impact.measures.length>0,`${label}: no measure to check`);
    const facts=twoByTwoReceipt({id:'t'},result,'r1','source').facts;
    const report=await validateGraph(new Store(new Parser().parse(facts)));
    assert.equal(report.conforms,true,`${label}:\n`+report.results.map(r=>`${r.path?.value} ${r.message}`).join('\n'));
    for(const m of result.impact.measures){
      assert.ok(m.intervalMethod,`${label}: ${m.name} names no interval method`);
      assert.ok((m.lower!==null&&m.upper!==null)||m.intervalUnavailable,`${label}: ${m.name} has no interval and no reason`);
    }
  }
});
