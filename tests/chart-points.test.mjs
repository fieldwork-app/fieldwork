// EVERY ROW A MARK: Chart's dots, range, heat map and two-number forms (experiment 235).
import test from 'node:test';
import assert from 'node:assert/strict';
import {pointChart,pointProposals,suggestedSettings} from '../build/chart-points.js';
import {chartVegaSpec} from '../build/chart-vega.js';

/** Three places over three dates from two satellites; one value missing. */
const keys=['place','date','satellite'];
const at=(place,date,satellite,value)=>({key:{place,date,satellite},value});
const values={'A':[30,32,31],'B':[20,22,21],'C':[25,26,null]};
const rows=Object.entries(values).flatMap(([place,v])=>['2024-01-01','2024-01-09','2024-01-17'].flatMap((date,i)=>[
  at(place,date,'terra',v[i]),at(place,date,'aqua',v[i]===null?null:v[i]+3)]));
// More places than six colours, so `place` is a subject and not a colour.
const many=['D','E','F','G','H','I'].flatMap(place=>['2024-01-01','2024-01-09'].flatMap(date=>[at(place,date,'terra',10),at(place,date,'aqua',12)]));
const table={kind:'data-table',keys,valueField:'temperature',unit:'°C',primaryKey:['place','date','satellite'],rows:[...rows,...many],
  rowCount:rows.length+many.length,missingValueCount:2};

test('each form fits a table of places, dates and two satellites, and says why',()=>{
  const p=Object.fromEntries(pointProposals(table).map(x=>[x.form,x]));
  for(const form of ['dots','strip','heatmap','xy'])assert.ok(p[form].fits,`${form}: ${p[form].because}`);
  assert.match(p.xy.because,/two values of satellite/);
});

test('dots: every row a dot on the date axis, coloured by a column, the empty ones counted and not drawn',()=>{
  const c=pointChart(table,'dots',suggestedSettings(table,'dots'));
  assert.equal(c.points.rows.length,table.rows.length);
  assert.deepEqual(c.points.colours,['terra','aqua']);
  assert.equal(c.points.pickTitle,'place');
  assert.match(c.caption,/2 rows with no value, not drawn/);
});

test('strip: one row per place, highest median first, the order said',()=>{
  const c=pointChart(table,'strip',{rows:'place',colourBy:'satellite',pickBy:'place'});
  assert.deepEqual(c.points.order.slice(0,3),['A','C','B']);
  assert.match(c.caption,/ordered by each place's median, highest first/);
});

test('heat map: one satellite at a time, and two rows in one cell are refused by name',()=>{
  const c=pointChart(table,'heatmap',{rows:'place',along:'date',oneAtATime:'satellite'});
  assert.deepEqual(c.points.only,{title:'satellite',values:['terra','aqua']});
  assert.match(c.caption,/left blank/);
  assert.throws(()=>pointChart(table,'heatmap',{rows:'place',along:'date'}),/Two rows share place "A" and date "2024-01-01"/);
});

test('two numbers: two values of a column paired row by row, a pair with a value missing counted',()=>{
  const c=pointChart(table,'xy',{pairBy:'satellite',pairX:'terra',pairY:'aqua',matchOn:['place','date']});
  assert.equal(c.points.rows.length,8+12);
  assert.ok(c.points.rows.every(r=>r.y===r.x+3||r.y===r.x+2),'aqua is paired with its own place and date');
  assert.match(c.caption,/20 pairs that agree on place, date · 1 pair with a value missing, not drawn/);
  assert.throws(()=>pointChart(table,'xy',{pairBy:'satellite',pairX:'terra',pairY:'aqua',matchOn:['place']}),/cannot be paired one to one/);
});

test('more values than six colours are refused, naming the column',()=>{
  assert.throws(()=>pointChart(table,'dots',{along:'date',colourBy:'place'}),/place has 9 values, more than the 6 colours/);
});

test('each form is drawn by Vega-Lite with a list to pick a place from, and the heat map a choice of satellite',async()=>{
  const vl=await import('vega-lite');
  for(const form of ['dots','strip','heatmap','xy']){
    const s=suggestedSettings(table,form),spec=chartVegaSpec(pointChart(table,form,s),{label:'c',figure:form,points:s});
    const compiled=JSON.stringify(vl.compile(spec).spec);
    assert.match(compiled,/"input":"select"/,`${form} offers the list`);
    if(form==='heatmap')assert.match(compiled,/"input":"radio"/);
  }
});

/** A CHOSEN FORM WINS OVER A CHART MADE UPSTREAM (Copilot's review of PR #15): a Rate carries its own bars, and a Chart set
 *  to Range of each previewed the range in Configure… but drew the bars when run. The upstream caption, which can carry
 *  a vintage disagreement or the groups not reported, is kept in the form's caption. Snow's Table IX, as rate-table's. */
test('a Rate drawn as Range of each is drawn as the range when run, its own caption kept',async()=>{
  const {executeWorkflow,validateWorkflow}=await import('../build/core.js');
  const ix={kind:'data-table',keys:['supplier','measure'],valueField:'value',rowCount:6,missingValueCount:0,rows:[
    {key:{supplier:'Southwark and Vauxhall',measure:'houses'},value:40046},{key:{supplier:'Southwark and Vauxhall',measure:'deaths'},value:1263},
    {key:{supplier:'Lambeth',measure:'houses'},value:26107},{key:{supplier:'Lambeth',measure:'deaths'},value:98},
    {key:{supplier:'Rest of London',measure:'houses'},value:256423},{key:{supplier:'Rest of London',measure:'deaths'},value:1422}]};
  const workflow={schema:'fieldwork/workflow/1',id:'snow-range',name:'Snow, the range of each supplier',nodes:[
    {id:'ix',type:'table_input',x:40,y:40,params:{label:'Table IX',keys:ix.keys,valueField:ix.valueField,data:ix}},
    {id:'rates',type:'rate',x:300,y:40,params:{label:'Deaths per 10,000 houses',source:'table',measureKey:'measure',
      numeratorField:'deaths',denominatorField:'houses',groupBy:'supplier',denominatorUnit:'houses',rateKind:'ratio',multiplier:10000,
      minimumDenominator:1,numeratorPeriod:'first seven weeks of the 1854 epidemic',denominatorVintage:'1854'}},
    {id:'chart',type:'chart_output',x:560,y:40,params:{label:'Range',figure:'strip',renderer:'vega-lite',points:{rows:'group',pickBy:'group'}}}],
    edges:[{id:'e1',from:'ix',to:'rates',port:'records'},{id:'e2',from:'rates',to:'chart',port:'records'}]};
  const result=await executeWorkflow(validateWorkflow(structuredClone(workflow)),async()=>[]);
  const chart=result.outputs.find(o=>o.nodeId==='chart').chart;
  assert.ok(chart.points,'drawn as the form chosen, not the bars Rate made');
  assert.equal(chart.points.form,'strip');
  assert.equal(chart.points.rows.length,3);
  // A saved workflow's `group` reads Rate's column by its name, supplier (2026-12-08).
  assert.match(chart.caption,/ordered by each supplier's median/);
});

/** A CASE SERIES SELECTED, THEN DRAWN AS DOTS (Copilot's second review of PR #15): Select rows keeps the series it was
 *  given, and the series shortcut drew the original curve instead of the rows chosen and the form chosen. */
test('Cases by period, then Select rows, drawn as dots: the rows selected, as dots',async()=>{
  const {executeWorkflow,validateWorkflow}=await import('../build/core.js');
  const rows=[];for(let d=1;d<=12;d++)for(const p of ['A','B','C','D','E','F','G','H'])
    rows.push({key:{date:`2024-01-${String(d).padStart(2,'0')}`,place:p},value:(d*3+p.charCodeAt(0))%7+1});
  const data={kind:'data-table',keys:['date','place'],valueField:'cases',rowCount:rows.length,missingValueCount:0,rows};
  const w={schema:'fieldwork/workflow/1',id:'cs',name:'Cases by place',nodes:[
    {id:'t',type:'table_input',x:0,y:0,params:{label:'Cases',keys:data.keys,valueField:'cases',data}},
    {id:'cs',type:'case_series',x:0,y:0,params:{label:'By day',source:'table',dateField:'date',dateKind:'onset',period:'day',weightField:'cases',splitBy:'place'}},
    {id:'sel',type:'select_rows',x:0,y:0,params:{label:'Seven places',keyColumn:'place',values:['A','B','C','D','E','F','G']}},
    {id:'chart',type:'chart_output',x:0,y:0,params:{label:'Dots',figure:'dots',renderer:'vega-lite',points:{along:'period',pickBy:'place'}}}],
    edges:[{id:'1',from:'t',to:'cs',port:'cases'},{id:'2',from:'cs',to:'sel',port:'records'},{id:'3',from:'sel',to:'chart',port:'records'}]};
  const result=await executeWorkflow(validateWorkflow(w),async()=>[]);
  const chart=result.outputs.find(o=>o.nodeId==='chart').chart;
  assert.ok(chart.points,'drawn as dots, not as the series it came from');
  assert.equal(chart.points.rows.length,7*12,'the seven places selected, not all eight');
});

/** TWO NUMBERS OVER A LARGE TABLE (Copilot's second review of PR #15): the axis ends were found by spreading every value
 *  into Math.min and Math.max, past JavaScript's argument limit below the 250,000 rows these forms accept. */
test('two numbers against each other over 250,000 rows build their figure',()=>{
  const n=250_000,rows=Array.from({length:n},(_,i)=>({key:{site:`s${i%5000}`,depth:String(i%997+0.5)},value:i%311}));
  const big={kind:'data-table',keys:['site','depth'],valueField:'value',rowCount:n,missingValueCount:0,rows};
  const c=pointChart(big,'xy',{x:'depth'});
  assert.doesNotThrow(()=>chartVegaSpec(c,{label:'c',figure:'xy',points:{x:'depth'}}));
});

/** SHADED BY A NUMBER (the practitioner, 2026-12-01, of Rio's height against ground temperature: "Can we make this graph
 *  color its points by mean number of cases?", then cases per 100,000 chosen). A column of numbers shades each mark on the
 *  ordered ramp; a mark with no number is grey and counted; colour and shade together are refused. */
test('two numbers shaded by a third: each mark its number, a missing one grey and counted',async()=>{
  const rows=[['A','100','30.1','2551'],['B','500','26.0','15081'],['C','900','23.5',''],['D','20','31.0','54.6']]
    .map(([m,h,t,inc])=>({key:{municipio:m,elevation_m:h,incidence:inc},value:Number(t)}));
  const t={kind:'data-table',keys:['municipio','elevation_m','incidence'],valueField:'LST',unit:'°C',rows,rowCount:4,missingValueCount:0};
  const c=pointChart(t,'xy',{x:'elevation_m',shadeBy:'incidence',pickBy:'municipio'});
  assert.deepEqual(c.points.rows.map(r=>r.n),[2551,15081,null,54.6]);
  assert.match(c.caption,/shaded by incidence · 1 with no incidence, drawn grey/);
  const vl=await import('vega-lite');
  const compiled=JSON.stringify(vl.compile(chartVegaSpec(c,{label:'c',figure:'xy',points:{x:'elevation_m',shadeBy:'incidence'}})).spec);
  assert.match(compiled,/#B8B8B8/,'the grey for a mark with no number');
  assert.throws(()=>pointChart(t,'xy',{x:'elevation_m',shadeBy:'incidence',colourBy:'municipio'}),/not both/);
});

/** THE RAMP AND THE EDGE (the practitioner, 2026-12-01: "we should be able to change the hue of the points like in Python
 *  seaborn or matplotlib to make the points more visible or be able to give it a dark border"). */
test('a shaded chart takes a ramp by name and edges its marks, by default where shaded',()=>{
  const rows=[['A','100','30.1','2551'],['B','500','26.0','15081'],['C','20','31.0','54.6']]
    .map(([m,h,t,inc])=>({key:{municipio:m,elevation_m:h,incidence:inc},value:Number(t)}));
  const t={kind:'data-table',keys:['municipio','elevation_m','incidence'],valueField:'LST',unit:'°C',rows,rowCount:3,missingValueCount:0};
  const spec=s=>JSON.stringify(chartVegaSpec(pointChart(t,'xy',s),{label:'c',figure:'xy',points:s}));
  const viridis=spec({x:'elevation_m',shadeBy:'incidence',ramp:'viridis'});
  assert.match(viridis,/"scheme":"viridis"/);
  assert.match(viridis,/"stroke":"#[0-9A-Fa-f]{6}","strokeWidth":0.8/,'shaded marks are edged by default');
  assert.doesNotMatch(spec({x:'elevation_m',shadeBy:'incidence',outline:false}),/"strokeWidth":0.8/,'the edge can be turned off');
  assert.doesNotMatch(spec({x:'elevation_m'}),/"strokeWidth":0.8/,'marks of one colour are not edged unless asked');
  assert.match(spec({x:'elevation_m',outline:true}),/"strokeWidth":0.8/);
});

/** A BLANK ROW IS NAMED, as a blank panel is (Sierra Leone's measles by district and month, 2026-12-06): the cases with no
 *  residential district were drawn as a row with no name, holding the largest month of all. */
test('a heat map names its blank row "<column> blank", orders it and lets it be picked',()=>{
  const rows=[];for(const district of ['Bo','Kambia',''])for(const month of ['2023-01','2023-02'])
    rows.push({key:{district,period:month},value:district===''?90:district==='Bo'?2:5});
  const t={kind:'data-table',keys:['district','period'],valueField:'cases',rows,rowCount:rows.length,missingValueCount:0};
  for(const form of ['heatmap','strip']){
    const c=pointChart(t,form,{rows:'district',along:form==='heatmap'?'period':undefined,pickBy:'district'});
    assert.ok(!c.points.rows.some(r=>r.r===''),`${form}: no row is left without a name`);
    assert.equal(c.points.rows.filter(r=>r.r==='district blank').length,2,`${form}: the blank rows named`);
    assert.deepEqual(c.points.order,['district blank','Kambia','Bo'],`${form}: ordered by median with the rest`);
    assert.ok(c.points.picks.includes('district blank'),`${form}: the blank row can be picked out`);
    assert.ok(!c.points.rows.some(r=>r.p===''),`${form}: no pick without a name`);
  }
});

/** ONE BLANK ROW, HOWEVER IT IS BLANK (review of PR #24, 2026-12-06): "" and "   " are drawn as one row, "district blank",
 *  so two of them in one month are two marks in one cell, and the heat map says so rather than drawing one over the other. */
test('a heat map refuses two blank rows in one cell, whether empty or spaces',()=>{
  const t={kind:'data-table',keys:['district','month'],valueField:'cases',rowCount:2,missingValueCount:0,rows:[
    {key:{district:'',month:'2024-01'},value:3},{key:{district:'   ',month:'2024-01'},value:4}]};
  assert.throws(()=>pointChart(t,'heatmap',{rows:'district',along:'month'}),/Two rows share district "district blank" and month "2024-01"/);
});

// MIDDLE LINE AND ITS RANGE (2026-12-15): a projection's 17th, 50th and 83rd percentiles by year and scenario, as Kopp
// et al. 2014 draw a tide gauge's projections. The rows are the file's, one per quantile, as AR6 publishes them.
const proj={kind:'data-table',keys:['scenario','year','quantile'],valueField:'rise',unit:'m',primaryKey:['scenario','year','quantile'],
  rows:[['SSP1-2.6',[0.1,0.2,0.3],[0.3,0.45,0.6]],['SSP5-8.5',[0.15,0.25,0.35],[0.6,0.8,1.0]]].flatMap(([scenario,...years])=>
    years.flatMap((q,i)=>['0.17','0.5','0.83'].map((quantile,j)=>({key:{scenario,year:String(2050+50*i),quantile},value:q[j]})))),
  rowCount:12,missingValueCount:0};

test('band: proposed for a column of three values, read as low, middle and high, one line per scenario',()=>{
  const p=pointProposals(proj).find(x=>x.form==='band');
  assert.ok(p.fits,p.because);
  const s=suggestedSettings(proj,'band');
  assert.deepEqual([s.bandBy,s.bandLow,s.bandMid,s.bandHigh,s.along,s.colourBy],['quantile','0.17','0.5','0.83','year','scenario']);
  const c=pointChart(proj,'band',s);
  assert.equal(c.points.rows.length,4);
  const late=c.points.rows.find(r=>r.g==='SSP5-8.5'&&r.x===2100);
  assert.deepEqual([late.lo,late.y,late.hi],[0.6,0.8,1.0]);
  assert.match(c.caption,/quantile 0\.5 as a line, shaded from 0\.17 to 0\.83, one colour for each scenario/);
});

test('band: two lines at one year without a colour to tell them apart are refused by the column that differs',()=>{
  assert.throws(()=>pointChart(proj,'band',{along:'year',bandBy:'quantile',bandLow:'0.17',bandMid:'0.5',bandHigh:'0.83'}),/differ in scenario/);
});

test('band: a point missing its high is counted and not drawn',()=>{
  const t={...proj,rows:proj.rows.filter(r=>!(r.key.year==='2050'&&r.key.scenario==='SSP1-2.6'&&r.key.quantile==='0.83'))};
  const c=pointChart(t,'band',suggestedSettings(t,'band'));
  assert.equal(c.points.rows.length,3);
  assert.match(c.caption,/1 point missing its low, middle or high, not drawn/);
});

test('band: drawn as a shaded area from low to high under a line through the middle',async()=>{
  const vl=await import('vega-lite');
  const c=pointChart(proj,'band',suggestedSettings(proj,'band'));
  const given=chartVegaSpec(c,{label:'c',figure:'band',points:suggestedSettings(proj,'band')});
  assert.doesNotThrow(()=>vl.compile(given));
  const spec=JSON.stringify(given);
  assert.match(spec,/"type":"area"/);
  assert.match(spec,/"y2":\{"field":"hi"\}/);
  assert.match(spec,/"type":"line"/);
  // Ticked at the years in the file, not between them.
  assert.match(spec,/"values":\[2050,2100\]/);
});

/** A YEAR NOBODY WROTE IS NOT THE YEAR 0 (PR #60 review, 2026-12-16). `Number('')` is 0, so a row whose column along the
 *  bottom is blank was drawn at x = 0 and took a projection's axis from 2020-2150 down to 0-2150. A row with no place
 *  along the bottom is not drawn, and is counted with the rest that could not be. */
test('band: a row with nothing along the bottom is counted, not drawn at zero',()=>{
  const t={...proj,rows:proj.rows.map(r=>r.key.year==='2050'&&r.key.scenario==='SSP1-2.6'
    ?{...r,key:{...r.key,year:''}}:r)};
  const c=pointChart(t,'band',{along:'year',bandBy:'quantile',bandLow:'0.17',bandMid:'0.5',bandHigh:'0.83',colourBy:'scenario'});
  assert.equal(c.points.rows.some(r=>r.x===0),false,'no row is drawn at the year 0');
  assert.equal(c.points.rows.length,3);
  assert.equal(c.points.absent,1);
});

/** THE COLUMN THAT HOLDS THE LOW, MIDDLE AND HIGH CANNOT ALSO BE THE COLOUR (PR #60 review, 2026-12-16): the three rows
 *  of one point hold three different values of it, so every point would take whichever was seen first as its colour. */
test('band: colouring by the column of the low, middle and high is refused',()=>{
  assert.throws(()=>pointChart(proj,'band',{along:'year',bandBy:'quantile',bandLow:'0.17',bandMid:'0.5',bandHigh:'0.83',
    colourBy:'quantile'}),/cannot be both/);
});
