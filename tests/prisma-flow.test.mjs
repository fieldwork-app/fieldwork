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

import {appraisedTable} from '../build/appraise-works.js';
import {martTable} from '../build/appraise-marts.js';
// PR #42 review: works from a plain table (not Find literature) lost every decision on the way to the flow, and with
// Give the included works only the records identified shrank to the included.
test('the flow counts the decisions on works from any table, and every work appraised under Give the included works only',()=>{
  const by={name:'Test Practitioner'};
  const decisions=[{work:'a',stage:'title-abstract',decision:'include',reasons:[],by,at:'2026-12-04T10:00:00Z'},
    {work:'a',stage:'full-text',decision:'include',reasons:[],by,at:'2026-12-04T10:01:00Z'},
    {work:'b',stage:'title-abstract',decision:'exclude',reasons:[],by,at:'2026-12-04T10:02:00Z'}];
  const input={kind:'data-table',keys:['work'],valueField:'n',rows:['a','b','c'].map(work=>({key:{work},value:1})),rowCount:3,missingValueCount:0};
  for(const includedOnly of [false,true]){
    const appraised=appraisedTable({id:'x',type:'appraise_works',params:{label:'A',appraisal:{decisions},includedOnly}},input,'r','s').value;
    const flow=flowOf(martTable({id:'m',type:'appraised_works_table',params:{label:'M',mart:'flow'}},appraised,'r','x').value);
    const b=flow.routes[0].boxes;
    assert.equal(flow.routes[0].identified.reduce((s,[,v])=>s+v,0),3,`records identified, includedOnly ${includedOnly}`);
    assert.equal(b.get('Records screened'),2,`screened, includedOnly ${includedOnly}`);
    assert.equal(b.get('Records excluded'),1);assert.equal(flow.included,1);
  }
});

// PR #42 review: Chart output's dialog offers a source or method note for the flow, and the diagram never drew it.
test('the diagram draws its source or method note under it, at 14 px or more',()=>{
  const svg=flowSvg(flowOf(one),s=>s,'Flow','Searched 1 March 2026; screened by two readers.');
  assert.ok(svg.includes('Searched 1 March 2026; screened by two readers.'));
  const [,,h]=svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
  const y=Number(svg.match(/<text[^>]*y="([\d.]+)"[^>]*>Searched/)[1]);
  assert.ok(y<h,'inside the drawing');
  for(const m of svg.matchAll(/font-size="(\d+)"/g))assert.ok(Number(m[1])>=14);
});

// PR #42 review: a flow table with no route drew Math.max() of nothing, -Infinity, into the SVG.
test('a flow table holding only its included box draws a whole diagram, every number finite',()=>{
  const svg=flowSvg(flowOf(table([row('','Included','Reports of included studies','',0)])),s=>s);
  assert.doesNotMatch(svg,/Infinity|NaN/);
  const [,w]=svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
  assert.ok(w>=360,'wide enough for the included box');
});

// PR #42's second review: with no route the note was wrapped to 10 px, one word a line, before the width was set.
test('a flow with no route wraps its note to the diagram’s width, not one word a line',()=>{
  const svg=flowSvg(flowOf(table([row('','Included','Reports of included studies','',0)])),s=>s,'Flow',
    'Searched 1 March 2026; screened by two readers.');
  const lines=[...svg.matchAll(/<text x="16"[^>]*fill="#3a3a3a"[^>]*>([^<]*)</g)].map(m=>m[1]);
  assert.ok(lines.length>0&&lines.length<=2,`the note in ${lines.length} lines: ${JSON.stringify(lines)}`);
});

// PR #42 review: with four sources the Identification box is taller than its side box, and the arrow to the side box
// pointed below it.
test('the arrow to a side box meets the side box, however many sources were searched',()=>{
  const four=table([...['OpenAlex','PubMed','Crossref','Europe PMC'].map(s=>row(D,'Identification','Records identified',s,10)),
    ...one.rows.slice(2)]);
  const svg=flowSvg(flowOf(four),s=>s);
  const rects=[...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="4" fill="#ffffff"/g)].map(m=>m.slice(1).map(Number));
  const arrows=[...svg.matchAll(/<path d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/g)].map(m=>m.slice(1).map(Number)).filter(([,y1,,y2])=>y1===y2);
  assert.ok(arrows.length);
  for(const [,y,x2] of arrows)assert.ok(rects.some(([x,top,,h])=>Math.abs(x-(x2+2))<0.5&&y>=top&&y<=top+h),`arrow at y ${y} meets its side box`);
});
