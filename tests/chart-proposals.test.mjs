import test from 'node:test';
import assert from 'node:assert/strict';
import {proposeChartForms,proposalOrder} from '../build/chart-proposals.js';

// THE PROPOSER, QUESTION FIRST (experiment 210; the practitioner, 2026-11-13: chart type candidates in the dropdown).
const row=(key,value=1)=>({key,value});
const fits=list=>proposalOrder(list).filter(p=>p.fits).map(p=>p.form);

test('a case series proposes its curve, and the stacked curve and series together only where it is split',()=>{
  assert.deepEqual(fits(proposeChartForms({kind:'series'})),['curve']);
  const split=proposeChartForms({kind:'series',splitBy:'class'});
  assert.deepEqual(fits(split),['curve','stacked','series']);
  assert.match(split.find(p=>p.form==='series').because,/one line for each value of class/);
  assert.match(split.find(p=>p.form==='stacked').because,/split by class/);
});

test('ages by gender propose the pyramid; categories alone propose bars and say what the others need',()=>{
  // Hagelloch's cases by age and gender: single years, and two values of gender.
  const ages={keys:['age','gender'],rows:[...Array(12)].flatMap((_,a)=>[row({age:String(a),gender:'f'}),row({age:String(a),gender:'m'})])};
  assert.deepEqual(fits(proposeChartForms({kind:'table',table:ages})),['pyramid','bars']);
  // MERS's places of exposure: one category.
  const places={keys:['exposure'],rows:['Hospital room','Emergency room','Hospital visit'].map(e=>row({exposure:e}))};
  const proposed=proposeChartForms({kind:'table',table:places});
  assert.deepEqual(fits(proposed),['bars']);
  assert.match(proposed.find(p=>p.form==='tree').because,/needs a column naming each case/);
});

test('a case, its source and a date propose the tree, with "none recorded" left as the one word for no source',()=>{
  // MERS's cases related to their recorded sources: SK_2 and SK_3 from SK_1, SK_1 with none recorded.
  const cases={keys:['id','from','dt_onset'],rows:[
    row({id:'SK_1',from:'none recorded',dt_onset:'2015-05-11'}),row({id:'SK_2',from:'SK_1',dt_onset:'2015-05-19'}),
    row({id:'SK_3',from:'SK_1',dt_onset:'2015-05-20'}),row({id:'SK_4',from:'SK_2',dt_onset:'2015-05-25'})]};
  const proposed=proposeChartForms({kind:'table',table:cases});
  assert.equal(proposalOrder(proposed)[0].form,'tree');
  assert.equal(proposed.find(p=>p.form==='tree').because,'from holds values of id, in the same table, and dt_onset dates each row');
  // Two words where none is recorded is not a source column.
  cases.rows.push(row({id:'SK_5',from:'unknown',dt_onset:'2015-05-26'}));
  assert.ok(!proposeChartForms({kind:'table',table:cases}).find(p=>p.form==='tree').fits);
});

// EXPERIMENT 211: what the sources declared is read before the values.
test('a column declared ordered is the bands, and one declared unordered never is',async()=>{
  const {proposeChartForms}=await import('../build/chart-proposals.js');
  const rows=[['0','f'],['1','m'],['2','f'],['1','f']].map(([klass,gender])=>({key:{class:klass,gender},value:1}));
  const table={keys:['class','gender'],rows};
  const pyramid=s=>proposeChartForms({kind:'table',table,scales:s}).find(p=>p.form==='pyramid');
  assert.equal(pyramid({}).fits,true,'0, 1, 2 read as bands from the values');
  assert.equal(pyramid({class:{scale:'nominal'}}).fits,false,'declared in no order, not bands');
  const ordered=pyramid({class:{scale:'ordinal'}});
  assert.equal(ordered.fits,true);assert.match(ordered.because,/class in its declared order/);
});
test('bars of an ordinal column in its declared order, each code with its meaning; declarations follow the column downstream',async()=>{
  const {tableChart}=await import('../build/chart-output.js');
  const {declaredUpstream}=await import('../build/column-metadata.js');
  const table={kind:'data-table',keys:['class'],valueField:'count',rows:[['2',68],['0',90],['1',30]].map(([c,v])=>({key:{class:c},value:v}))};
  const said={class:{scale:'ordinal',codes:[{value:'0',label:'pre-school'},{value:'1',label:'first'},{value:'2',label:'second'}]}};
  const chart=tableChart(table,'class',undefined,said);
  assert.deepEqual(chart.bins.map(b=>[b.key,b.label]),[['0','0 pre-school'],['1','1 first'],['2','2 second']]);
  assert.deepEqual(tableChart(table,'class').bins.map(b=>b.key),['2','0','1'],'undeclared, the table\'s own order');
  const nodes=[{id:'cases',params:{columns:{class:{...said.class,origin:'practitioner',confirmed:true},age:{scale:'ratio',origin:'dictionary',confirmed:false}}}},
    {id:'group',params:{}},{id:'chart',params:{}}];
  const edges=[{from:'cases',to:'group'},{from:'group',to:'chart'}];
  const found=declaredUpstream(nodes,edges,'chart');
  assert.deepEqual(Object.keys(found),['class'],'accepted declarations only, found two steps up');
});

// THE NAME OF THE FORM DRAWN (the practitioner, 2026-12-06, of the gallery on Notes: "It lacks the name and type of
// chart"). One answer for the Inspector's Draw and for the gallery, so the two cannot disagree.
test('the form a chart is drawn as is named as Draw names it',async()=>{
  const {chartFormOf,chartFormName}=await import('../build/chart-proposals.js');
  assert.equal(chartFormOf({},false),'bars');
  assert.equal(chartFormOf({figure:'pyramid'},false),'pyramid');
  assert.equal(chartFormOf({figure:'xy'},false),'xy');
  assert.equal(chartFormOf({},true),'curve');
  assert.equal(chartFormOf({figure:'stacked'},true),'stacked');
  assert.equal(chartFormOf({figure:'pyramid'},true),'curve','a case series is drawn as a curve unless stacked or together');
  // As the run draws it (run-outputs.ts): a form drawing every row is drawn whatever arrived, a case series included.
  assert.equal(chartFormOf({figure:'heatmap'},true),'heatmap');
  assert.equal(chartFormName({mark:'line'},true),'Epidemic curve, drawn as a line');
  assert.equal(chartFormName({},false),'Bars');
  assert.equal(chartFormName({mark:'line'},false),'Bars, drawn as a line');
  assert.equal(chartFormName({mark:'point'},false),'Bars, drawn as dots');
  assert.equal(chartFormName({},false,{interval:true}),'An estimate with its interval');
  assert.equal(chartFormName({},true),'Epidemic curve');
  assert.equal(chartFormName({figure:'series'},true),'Series together');
  assert.equal(chartFormName({figure:'heatmap'},false),'Heat map');
  assert.equal(chartFormName({figure:'xy'},false),'Two numbers against each other');
  assert.equal(chartFormName({figure:'strip'},false),'Range of each');
  assert.equal(chartFormName({figure:'dots'},false),'Every value through time');
  assert.equal(chartFormName({figure:'tree'},false),'Transmission tree');
});
test('every form Draw proposes is named as the gallery names it',async()=>{
  const {CHART_FORM_NAMES}=await import('../build/chart-proposals.js');
  const table={keys:['area','age','sex','date','n'],rows:[{key:{area:'A',age:'0-4',sex:'F',date:'2026-01-01',n:'2'},value:1}]};
  const all=[{kind:'series',splitBy:'x'},{kind:'table',table}].flatMap(a=>proposeChartForms(a));
  for(const p of all)assert.equal(p.name,CHART_FORM_NAMES[p.form],p.form);
});
