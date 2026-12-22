import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {unzipSync} from 'fflate';
import {fitRegression,bsBasis,quantile7,regressionTable,regressionSentence,regressionReceipt,specFrom} from '../build/regression.js';
import {parseCSV} from '../build/input-data.js';

/** REGRESSION, over a table's rows, fitted by the kernel. Experiment 167. The practitioner, 2026-11-04: *"Why don't we
 *  develop the regression widget"*. The engine's own arithmetic is tested in kernel/src/glm.rs; these test the model
 *  built around it, and reproduce the published figures it was built for. */
const csvRows=text=>{const t=parseCSV(text,20000);const h=t.headers.map(x=>x.trim());
  return t.rows.map(v=>Object.fromEntries(h.map((x,i)=>[x,v[i]==='NA'?'':(v[i]??'')])));};

test('R quantiles and the bs() basis: knots where R puts them, and rows that sum with the dropped column to one',()=>{
  assert.equal(quantile7([1,2,3,4],0.5),2.5);
  assert.ok(Math.abs(quantile7([10,20,30],1/3)-50/3)<1e-12);
  const x=Array.from({length:21},(_,i)=>i/2);
  const {knots,boundary,basis}=bsBasis(x,4);
  assert.deepEqual(knots,[5]);assert.deepEqual(boundary,[0,10]);
  for(const v of [0,0.3,5,7.25,10]){
    const b=basis(v);
    assert.equal(b.length,4);
    assert.ok(b.every(c=>c>=0&&c<=1+1e-12));
    // B-splines partition unity; intercept = FALSE drops the first, so the rest sum to at most one.
    assert.ok(b.reduce((s,c)=>s+c,0)<=1+1e-12);
  }
  assert.deepEqual(basis(0),[0,0,0,0]);
  assert.ok(Math.abs(basis(10)[3]-1)<1e-12);
});

test('a two-by-two as a logistic model, and the refusals a model can meet',()=>{
  const rows=[...Array(20).fill({ill:'Y',ate:'Y'}),...Array(80).fill({ill:'N',ate:'Y'}),
              ...Array(10).fill({ill:'Y',ate:'N'}),...Array(90).fill({ill:'N',ate:'N'})];
  const r=fitRegression(rows,{family:'logistic',outcome:'ill',cases:['Y'],controls:['N'],exposure:{column:'ate',as:'categorical',reference:'N'}});
  assert.equal(r.estimates[0].term,'ateY');
  assert.ok(Math.abs(r.estimates[0].ratio-2.25)<1e-9);
  assert.deepEqual(r.columns,['(Intercept)','ateY']);
  assert.throws(()=>fitRegression(rows,{family:'logistic',outcome:'ill',exposure:{column:'ate',as:'categorical'}}),/cases and which are controls/);
  assert.throws(()=>fitRegression(rows,{family:'logistic',outcome:'ill',cases:['Y'],controls:['N'],
    exposure:{column:'ate',as:'categorical'},adjust:[{column:'ate',as:'numeric'}]}),/in the model twice/);
  assert.throws(()=>fitRegression(rows.map(x=>({...x,ate:'Y'})),{family:'logistic',outcome:'ill',cases:['Y'],controls:['N'],
    exposure:{column:'ate',as:'categorical'}}),/one value only/);
  // Rows missing a variable are left out and counted, by reason.
  const holed=[...rows,{ill:'Y',ate:''},{ill:'?',ate:'Y'}];
  const left=fitRegression(holed,{family:'logistic',outcome:'ill',cases:['Y'],controls:['N'],exposure:{column:'ate',as:'categorical',reference:'N'}});
  assert.deepEqual(left.rows,{used:200,leftOut:2,reasons:{'ate missing':1,'ill neither case nor control':1}});
});

test('the result is a table of term by statistic, and a sentence that names what it is adjusted for',()=>{
  const rows=[...Array(20).fill({ill:'Y',ate:'Y',sex:'F'}),...Array(80).fill({ill:'N',ate:'Y',sex:'M'}),
              ...Array(10).fill({ill:'Y',ate:'N',sex:'M'}),...Array(90).fill({ill:'N',ate:'N',sex:'F'})];
  const params={family:'logistic',outcome:'ill',cases:['Y'],controls:['N'],exposure:{column:'ate',as:'categorical',reference:'N'},
    adjust:[{column:'sex',as:'categorical'}],errors:'profile'};
  const r=fitRegression(rows,specFrom(params));
  const table=regressionTable(r);
  assert.deepEqual(table.keys,['term','statistic']);
  assert.deepEqual(table.rows.filter(x=>x.key.term==='ate: Y').map(x=>x.key.statistic),['odds ratio','lower 95%','upper 95%','p']);
  assert.match(regressionSentence(r,params),/^Logistic regression of ill on ate, adjusted for sex: odds ratio .* likelihood-ratio \(profile\) intervals, 200 rows\./);
});

const SALMONELLA=new URL('../../example-2021-salmonella-germany/data/',import.meta.url);
test('Salmonella: Galia melon adjusted for age group and sex, the published 96 (15-2100) and 18 (4.6-100)',
  {skip:existsSync(SALMONELLA)?false:'example-2021-salmonella-germany is not checked out'},()=>{
  const all=csvRows(readFileSync(new URL('Complete_dataset_Luczynska_et_al_2022.csv',SALMONELLA),'utf8'));
  const panel=csvRows(readFileSync(new URL('FM_HuGo_controls_Luczynska_et_al_2022.csv',SALMONELLA),'utf8'));
  const model=rows=>fitRegression(rows,{family:'logistic',outcome:'fall',cases:['1'],controls:['0'],
    exposure:{column:'galiamelo_apr2',as:'categorical',reference:'0'},
    adjust:[{column:'age_group7',as:'categorical'},{column:'sex',as:'categorical'}],errors:{kind:'profile'}}).estimates[0];
  const classical=model(all.filter(r=>r.fall==='1'||r.fall==='0'));
  assert.equal(classical.ratio.toFixed(0),'96');
  assert.equal(classical.lower.toFixed(0),'15');
  assert.equal(Number(classical.upper.toPrecision(2)),2100);
  const matched=model([...all.filter(r=>r.fall==='1'),...panel]);
  assert.equal(matched.ratio.toFixed(0),'18');
  assert.equal(matched.lower.toFixed(1),'4.6');
  assert.equal(Number(matched.upper.toPrecision(2)),100);
});

const NYC=process.env.NYC_PKG;
test('NYC: ozone per 10 ppb, the authors\' archived coefficient and HAC standard error to 12 figures',
  {skip:NYC&&existsSync(NYC)?false:'Set NYC_PKG to a local copy of the authors\' Zenodo package.'},()=>{
  const zip=unzipSync(readFileSync(NYC));
  const file=Object.keys(zip).find(name=>name.endsWith('Data/Core/Derived/analysis_master_raw_rebuild.csv'));
  const rows=csvRows(new TextDecoder().decode(zip[file])).sort((a,b)=>a.date<b.date?-1:1);
  const r=fitRegression(rows,{family:'poisson',outcome:'count',exposure:{column:'o3_lag02_10',as:'numeric'},
    adjust:[{column:'pm25_lag02_10',as:'numeric'},{column:'no2_lag02_10',as:'numeric'},{column:'tmean_lag03',as:'spline',df:4},
      {column:'holiday',as:'numeric'}],strata:'stratum',errors:{kind:'hac',lag:14}});
  // R_core_primary_results.csv, "Asthma ED count", O3.
  assert.equal(r.rows.used,3643);
  assert.equal(r.strata.used,840);
  assert.ok(Math.abs(r.estimates[0].coefficient-0.059133132965951)<1e-12);
  assert.ok(Math.abs(r.estimates[0].se-0.0127276822785079)<1e-12);
});

/** SEVERAL STRATA COLUMNS ARE THEIR COMBINATION (experiment 182): municipality, year and month together are the same
 *  model as one column holding all three, which is how a single-column fit would have to be given them. */
test('strata over several columns fit the same model as one column of their combination, and say so',async()=>{
  const rows=[];let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(const place of ['a','b','c'])for(const year of ['2023','2024'])for(const month of ['1','2'])for(let w=0;w<4;w++){
    const x=20+10*rand(),mu=Math.exp(1+0.05*x+(place==='b'?0.4:0)+(month==='2'?0.3:0));
    rows.push({place,year,month,combined:`${place}|${year}|${month}`,x,y:Math.round(mu+rand()*3)});}
  const base={family:'poisson',outcome:'y',exposure:{column:'x',as:'numeric'},errors:{kind:'overdispersed'}};
  const several=await fitRegression(rows,{...base,strata:['place','year','month']});
  const one=await fitRegression(rows,{...base,strata:'combined'});
  assert.equal(several.strata.used,one.strata.used);assert.equal(several.strata.used,12);
  assert.ok(Math.abs(several.estimates[0].coefficient-one.estimates[0].coefficient)<1e-10);
  assert.ok(Math.abs(several.estimates[0].se-one.estimates[0].se)<1e-10);
  assert.deepEqual(several.adjustedFor,['place × year × month (strata)']);
  assert.throws(()=>fitRegression(rows,{...base,strata:['place','x']}),/"x" is both a variable and a strata column/);
  const lost=[...rows.slice(0,5).map(r=>({...r,month:''})),...rows.slice(5)];
  assert.equal((await fitRegression(lost,{...base,strata:['place','year','month']})).rows.reasons['month missing'],5);
});

test('audit-of-audits: a category with no cases is a separated term, said so with no number, as lab check 33 found it',()=>{
  const rows=[...Array(20).fill({ill:'Y',ate:'Y',age:'young'}),...Array(60).fill({ill:'N',ate:'Y',age:'young'}),
              ...Array(10).fill({ill:'Y',ate:'N',age:'young'}),...Array(70).fill({ill:'N',ate:'N',age:'young'}),
              ...Array(15).fill({ill:'N',ate:'Y',age:'old'}),...Array(25).fill({ill:'N',ate:'N',age:'old'})];
  const params={family:'logistic',outcome:'ill',cases:['Y'],controls:['N'],exposure:{column:'ate',as:'categorical',reference:'N'},
    adjust:[{column:'age',as:'categorical',reference:'young'}],errors:'profile'};
  const r=fitRegression(rows,specFrom(params));
  const old=r.estimates.find(e=>e.term==='ageold');
  assert.match(old.unavailable??'',/separated.*old.*no cases/,'the separated term is not said to be separated');
  assert.ok(Number.isNaN(old.ratio),`a separated term reported the number ${old.ratio}`);
  assert.ok(Number.isFinite(r.estimates[0].ratio),'the exposure\'s estimate is unaffected');
  const table=regressionTable(r);
  assert.ok(table.rows.filter(x=>x.key.term==='ageold').every(x=>x.value===null));
  assert.equal(table.missingValueCount,4);
  assert.match(regressionSentence(r,params),/ageold.*separated/);
  assert.doesNotMatch(regressionSentence(r,params),/NaN|Infinity/);
  const facts=regressionReceipt({id:'m'},r,params,'t','src',false).facts;
  assert.match(facts,/fw:modelTerm "ageold"; fw:estimateUnavailable "separated: age old has no cases"/);
  assert.doesNotMatch(facts,/NaN/);
});

/** A LEVEL READS AS ITS COLUMN AND ITS VALUE (the label review, 2026-12-14): the charts example's forest plot read
 *  "age_group710-14" and "sexMale", R's names run together. The estimate keeps R's name, which the lab reads. */
test('the table names a level as its column and its value; the estimate keeps R\'s name',()=>{
  const rows=[...Array(40)].map((_,i)=>({ill:i%3===0?'Y':'N',ate:i%2===0?'Y':'N'}));
  const r=fitRegression(rows,{family:'logistic',outcome:'ill',cases:['Y'],controls:['N'],exposure:{column:'ate',as:'categorical',reference:'N'}});
  assert.ok(r.estimates.some(e=>e.term==='ateY'));
  const terms=[...new Set(regressionTable(r).rows.map(x=>x.key.term))];
  assert.ok(terms.includes('ate: Y'),terms.join(', '));
  assert.ok(!terms.includes('ateY'));
});
test('the sentence above the table names a level as the table does (Gemini\'s review of PR #51)',()=>{
  const rows=[...Array(40)].map((_,i)=>({ill:i%3===0?'Y':'N',ate:i%2===0?'Y':'N'}));
  const params={family:'logistic',outcome:'ill',cases:['Y'],controls:['N'],exposure:{column:'ate',as:'categorical',reference:'N'},errors:'wald'};
  const said=regressionSentence(fitRegression(rows,specFrom(params)),params);
  assert.match(said,/ for ate: Y, /);
  assert.doesNotMatch(said,/ateY/);
});

/** THE TABLE AS A READER SEES IT (the practitioner, 2026-12-16, on the West Africa Ebola example's Part 4 table:
 *  *"Note p value here is not uniformly presented. One is exponential the other decimal."*). One column held
 *  7.991234062602128e-11 beside 0.75094894878654, and the estimate beside them ran to sixteen digits. The step now
 *  declares which statistic is the estimate, which are its limits and which is the p value, and the table writes each
 *  as that statistic is written. */
test('a regression table writes its p values and estimates as statistics, not as raw numbers', async () => {
  const {dataTableMarkup}=await import('../build/data-table-ui.js');
  // A linear fit whose p values straddle a thousandth: the exposure is informative, the noise column is not.
  const rows=Array.from({length:200},(_,i)=>({y:String(i%40+2*Math.floor(i/40)),x:String(i%40),noise:String(i%3)}));
  const r=fitRegression(rows,specFrom({family:'linear',outcome:'y',
    exposure:{column:'x',as:'numeric'},adjust:[{column:'noise',as:'numeric'}]}));
  const table=regressionTable(r);
  assert.equal(table.interval.p,'p','the step says which statistic is the p value');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const html=dataTableMarkup(table,esc);
  // No cell is written in JavaScript's own exponential form, and none runs past five figures after the point.
  assert.ok(!/>-?\d+(\.\d+)?e[-+]\d+</i.test(html),'no cell is left in JavaScript exponential form');
  const longest=[...html.matchAll(/>(-?\d+\.(\d+))</g)].map(m=>m[2].length).sort((a,b)=>b-a)[0]??0;
  assert.ok(longest<=5,`a cell is written to ${longest} decimal places`);
});

test('stat-5: a Poisson sentence states the Pearson dispersion whenever its intervals take it as 1, and the interval allowing for it',async()=>{
  // OVERDISPERSED COUNTS: each row's count is its mean times a gamma-like spread, so the Pearson dispersion is well above 1.
  const rows=[];let seed=11;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<200;i++){const x=i%10,mu=Math.exp(1+0.1*x),spread=rand()<0.5?0.2:1.8;rows.push({x,y:Math.round(mu*spread*(0.5+rand()))});}
  const params=errors=>({family:'poisson',outcome:'y',exposure:{column:'x',as:'numeric'},errors});
  for(const errors of ['wald','profile']){
    const p=params(errors),r=await fitRegression(rows,specFrom(p));
    assert.ok(r.dispersion>1.5,`dispersion ${r.dispersion}`);
    // THE INTERVAL ALLOWING FOR IT (the practitioner, 2026-12-19) is the one the scaled fit gives, to the digit shown.
    const scaledFit=await fitRegression(rows,specFrom(params('overdispersed'))),e=scaledFit.estimates[0];
    const round=v=>Math.abs(v)>=100?v.toFixed(0):Math.abs(v)>=10?v.toFixed(1):v.toFixed(3);
    assert.match(regressionSentence(r,p),new RegExp(`Pearson dispersion ${r.dispersion.toFixed(3)}: the counts vary about ${r.dispersion.toFixed(1)} times as much as these intervals assume\\. Allowing for it, 95% ${round(e.lower)} to ${round(e.upper)}\\.`));
    const facts=regressionReceipt({id:'m'},r,p,'t','src',false).facts;
    assert.ok(facts.includes(`fw:dispersionScaledLower "${e.lower}"^^xsd:double`),'the receipt holds the scaled lower bound');
    assert.ok(facts.includes(`fw:dispersionScaledUpper "${e.upper}"^^xsd:double`),'and the upper');
    // THE RECEIPT HOLDS THE NUMBER THE SENTENCE STATES (experiment 208's rule, validate:sentence-numbers).
    assert.ok(regressionReceipt({id:'m'},r,p,'t','src',false).facts.includes(`fw:pearsonDispersion "${r.dispersion}"^^xsd:double`));}
  const scaled=params('overdispersed'),s=await fitRegression(rows,specFrom(scaled));
  assert.doesNotMatch(regressionSentence(s,scaled),/Allowing for it|as these intervals assume/);
  const ill=[...Array(30).fill({ill:'Y',ate:'Y'}),...Array(20).fill({ill:'N',ate:'Y'}),...Array(10).fill({ill:'Y',ate:'N'}),...Array(40).fill({ill:'N',ate:'N'})];
  const logistic={family:'logistic',outcome:'ill',cases:['Y'],controls:['N'],exposure:{column:'ate',as:'categorical',reference:'N'},errors:'wald'};
  assert.doesNotMatch(regressionSentence(await fitRegression(ill,specFrom(logistic)),logistic),/dispersion/);
});
