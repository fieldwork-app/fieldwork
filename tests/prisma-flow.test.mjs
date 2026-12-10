import test from 'node:test';
import assert from 'node:assert/strict';
import {flowOf,flowSvg} from '../build/prisma-flow.js';

/** THE PRISMA 2020 FLOW DIAGRAM, drawn from a flow table (the practitioner, 2026-12-10). Made-up counts. */
const D='Databases and registers',O='Other methods';
const row=(route,stage,box,reason,n)=>({key:{route,stage,box,reason},value:n});
const table=rows=>({kind:'data-table',keys:['route','stage','box','reason'],valueField:'n',rows,rowCount:rows.length,missingValueCount:0});
const one=table([row(D,'Identification','Records identified','OpenAlex',120),row(D,'Identification','Records identified','PubMed',80),
  row(D,'Identification','Duplicate records removed','',50),row(D,'Screening','Records screened','',150),row(D,'Screening','Records excluded','',110),
  row(D,'Screening','Reports sought for retrieval','',40),row(D,'Screening','Reports not retrieved','',3),
  row(D,'Screening','Reports assessed for eligibility','',37),row(D,'Screening','Reports excluded','',25),
  row(D,'Screening','Reports excluded','Setting',20),row(D,'Screening','Reports excluded','Outcome',9),
  row('','Included','Reports of included studies','',12)]);

test('a flow table is read box by box; a table without its columns is refused by name',()=>{
  const f=flowOf(one);
  assert.deepEqual(f.routes.map(r=>r.name),[D]);
  assert.deepEqual(f.routes[0].identified,[['OpenAlex',120],['PubMed',80]]);
  assert.equal(f.included,12);
  assert.throws(()=>flowOf(table([]).keys?{...table([]),keys:['work']}:null),/route, stage, box and reason/);
});

test('the diagram draws every box with its count, in PRISMA 2020\'s words, text at 14 px or more',()=>{
  const svg=flowSvg(flowOf(one),s=>s,'Flow of works');
  for(const said of ['Identification','Screening','Included','Records identified from','OpenAlex (n = 120)','PubMed (n = 80)',
    'Duplicate records removed (n = 50)','Records screened (n = 150)','Records excluded (n = 110)','Reports sought for retrieval (n = 40)',
    'Reports not retrieved (n = 3)','Reports assessed for eligibility (n = 37)','Reports excluded (n = 25)','Setting (n = 20)',
    'Outcome (n = 9)','Reports of included studies (n = 12)','Flow of works'])assert.ok(svg.includes(said),said);
  const sizes=[...svg.matchAll(/font-size="(\d+)"/g)].map(m=>Number(m[1]));
  assert.ok(sizes.length&&sizes.every(s=>s>=14),'every text at 14 px or more');
  assert.match(svg,/role="img"/);
  assert.doesNotMatch(svg,/Other methods/,'no second route where nothing came by other methods');
});

test('works found by other methods get their own route, joined at the included',()=>{
  const two=table([...one.rows.slice(0,-1),row(O,'Identification','Records identified','Google Scholar',4),
    row(O,'Screening','Reports sought for retrieval','',4),row(O,'Screening','Reports not retrieved','',1),
    row(O,'Screening','Reports assessed for eligibility','',3),row(O,'Screening','Reports excluded','',1),
    row(O,'Screening','Reports excluded','Population',1),row('','Included','Reports of included studies','',14)]);
  const svg=flowSvg(flowOf(two),s=>s);
  assert.match(svg,/Other methods/);
  assert.ok(svg.includes('Google Scholar (n = 4)'));
  assert.ok(svg.includes('Reports of included studies (n = 14)'));
});

import {proposeChartForms,CHART_FORM_NAMES} from '../build/chart-proposals.js';
import {validateWorkflow,executeWorkflow} from '../build/core.js';
import {blankWorkflow} from '../build/study-area.js';

test('Draw offers the flow diagram for a flow table, and says what it needs for any other',()=>{
  const fits=proposeChartForms({kind:'table',table:one}).find(p=>p.form==='flow');
  assert.ok(fits.fits);assert.equal(fits.name,CHART_FORM_NAMES.flow);
  const other=proposeChartForms({kind:'table',table:{keys:['work','title'],rows:[]}}).find(p=>p.form==='flow');
  assert.equal(other.fits,false);assert.match(other.because,/route, stage, box and reason/);
});

test('Chart output draws a flow table as the diagram, and says what it drew in the write-up',async()=>{
  const w=blankWorkflow();
  w.nodes=[{id:'flow',type:'table_input',x:0,y:0,params:{label:'Flow',keys:['route','stage','box','reason'],valueField:'n',data:one}},
    {id:'chart',type:'chart_output',x:300,y:0,params:{label:'PRISMA flow',figure:'flow'}}];
  w.edges=[{id:'e',from:'flow',to:'chart',port:'records'}];
  const r=await executeWorkflow(validateWorkflow(w),async()=>[]);
  const out=r.outputs.find(o=>o.nodeId==='chart');
  assert.equal(out.kind,'prisma-flow');
  assert.equal(out.flow.included,12);
  assert.match(r.receipts.find(x=>x.nodeId==='chart').method,/PRISMA 2020 flow diagram/);
  const note=(r.machined?.chart??[])[0];
  assert.ok(note,'a note for the write-up');
  assert.match(note.text,/PRISMA flow/);
});

import {flowSteps} from '../build/prisma-flow.js';
test('the dialog\'s flow: each stage and what left it, in PRISMA 2020\'s words, as the decisions are made',()=>{
  const c={works:4,notScreened:1,screened:3,excludedTitleAbstract:1,awaitingFullText:1,soughtForRetrieval:2,notRetrieved:0,
    assessedFullText:1,excludedFullText:0,included:1,excludedFor:[]};
  const html=flowSteps(c);
  const text=html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  for(const said of ['4 works','1 not yet screened','Records screened 3','Records excluded 1','Reports sought for retrieval 2',
    'Reports not retrieved 0','1 awaiting assessment','Reports assessed for eligibility 1','Reports excluded 0','Reports included 1'])
    assert.ok(text.includes(said),said);
  assert.match(html,/data-appraise-counts/);
});
