import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {validateManual,renderManual,stepSentence,MANUAL_SCHEMA} from '../build/worked-example-manual.js';

/** A WORKED EXAMPLE'S MANUAL, read and worded (experiment 173). The practitioner, 2026-11-04: *"worked examples should
 *  come with a Manual tab that lays out step by step how to build the workflows by hand."* */
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const TITLES={table_input:'Tabular data',select_rows:'Select rows by value'};
const title=type=>TITLES[type]??type;

const manual=()=>({schema:MANUAL_SCHEMA,example:'urn:test',workflows:[{name:'First',steps:[
  {add:'table_input',as:'daily'},
  {add:'select_rows',as:'days'},
  {connect:{from:'daily',to:'days',port:'records'}},
  {note:'Two dates, both kept.'},
  {fill:'select-from',label:'From',value:'2023-06-01'},
  {fill:'workflow-name-edit',view:'project',label:'Name',value:'First'},
  {run:true},
  {see:'14 bars',check:'2023-06-07'}]}]});

test('a step reads as a sentence that names what is on screen',()=>{
  const types={daily:'table_input',days:'select_rows'};
  assert.match(stepSentence({add:'select_rows',as:'days'},types,title,esc),/Add <strong>Select rows by value<\/strong>: type its name in <strong>Find a widget…<\/strong>/);
  assert.equal(stepSentence({connect:{from:'daily',to:'days',port:'records'}},types,title,esc),
    'Connect the output of <strong>Tabular data</strong> to the <em>records</em> input of <strong>Select rows by value</strong>.');
  assert.match(stepSentence({fill:'select-from',label:'From',value:'2023-06-01'},types,title,esc),
    /^Set <strong>From<\/strong> to <code>2023-06-01<\/code><button type="button" class="manual-copy" data-copy="2023-06-01"/);
  assert.match(stepSentence({fill:'x',view:'project',label:'Name',value:'First'},types,title,esc),
    /^In <strong>Project<\/strong>, set <strong>Name<\/strong> to <code>First<\/code>/);
});

test('notes are not numbered, and the steps after one number on',()=>{
  const html=renderManual(validateManual(manual()),'First',title,esc);
  assert.match(html,/<li value="3"[^>]*>Connect/);
  assert.match(html,/<p class="manual-note">Two dates, both kept.<\/p>/);
  assert.match(html,/<li value="4"[^>]*>Set <strong>From/);
  assert.match(html,/Open now/);
});

test('a manual that could not be followed is refused, saying where',()=>{
  assert.throws(()=>validateManual({schema:'other'}),/not a worked example manual/);
  const early=manual();early.workflows[0].steps.unshift({select:'daily'});
  assert.throws(()=>validateManual(early),/"First", step 1 names "daily" before it is added/);
  const twice=manual();twice.workflows[0].steps.push({add:'table_input',as:'daily'});
  assert.throws(()=>validateManual(twice),/adds a second "daily"/);
  const unknown=manual();unknown.workflows[0].steps.push({dance:true});
  assert.throws(()=>validateManual(unknown),/not a step this manual knows/);
});

const NYC=new URL('../../example-2025-nyc-ozone/manual.json',import.meta.url);
test('the NYC manual is one that can be followed',{skip:existsSync(NYC)?false:'example-2025-nyc-ozone is not checked out'},()=>{
  const nyc=validateManual(JSON.parse(readFileSync(NYC,'utf8')));
  assert.deepEqual(nyc.workflows.map(w=>w.name),['What happened during the June 2023 smoke?','How many visits were there each day over ten years?','Did visits move with the air?','How much does ozone raise visits?','Where was the air measured?','Did the satellite see the city’s NO₂?']);
});

test('several options of one list are named as the reader sees them',()=>{
  assert.match(stepSentence({pick:'area-boundary-pick',label:'Units',values:['Bronx','Kings \u00b7 40.65\u00b0 N, 73.96\u00b0 W']},{},title,esc),
    /^Under <strong>Units<\/strong>, choose <strong>Bronx<\/strong>, <strong>Kings · 40\.65° N, 73\.96° W<\/strong>\. Hold Ctrl, or ⌘ on a Mac, to choose more than one\.$/);
});

test('a node reused from another workflow of the project reads as such, and counts as added',()=>{
  const types={daily:'table_input'};
  assert.match(stepSentence({reuse:'table_input',from:'First',as:'daily'},types,title,esc),
    /Under <strong>From this project<\/strong> in the library, add the <strong>Tabular data<\/strong> of “First”/);
  const reused={schema:MANUAL_SCHEMA,example:'urn:test',workflows:[{name:'Second',steps:[
    {reuse:'table_input',from:'First',as:'daily'},{select:'daily'}]}]};
  assert.doesNotThrow(()=>validateManual(reused));
});

test('a step inside a dialog says so where the dialog begins, not on every step in it',()=>{
  const html=renderManual(validateManual({schema:MANUAL_SCHEMA,example:'urn:test',workflows:[{name:'W',steps:[
    {click:'#new-project',label:'New project',opens:'New project'},
    {fill:'project-name-input',label:'Name',value:'NYC',dialog:'New project'},
    {fill:'project-subject-input',label:'Subject',value:'Daily',dialog:'New project'},
    {click:'#project-create',label:'Create project',dialog:'New project'}]}]}),'W',title,esc);
  assert.match(html,/Press <strong>New project<\/strong>\. The New project tab opens\./);
  assert.match(html,/On the <strong>New project<\/strong> tab, set <strong>Name<\/strong>/);
  assert.equal((html.match(/On the <strong>New project<\/strong> tab/g)??[]).length,1);
  assert.match(html,/Press <strong>Create project<\/strong>\./);
});

test('a file downloaded from its publisher: named with the site, its files chosen together; a bad address refused',()=>{
  const step={file:'table-file',label:'Your file',download:{site:'PSMSL',from:'https://psmsl.org/data/obtaining/rlr.annual.data/',names:['145.rlrdata','1708.rlrdata']}};
  const manual={schema:'fieldwork/worked-example-manual/1',example:'urn:x',workflows:[{name:'Records',steps:[step]}]};
  assert.doesNotThrow(()=>validateManual(manual));
  const said=stepSentence(step,{},title,esc);
  assert.match(said,/<code>145\.rlrdata<\/code><\/a>, <a [^>]*><code>1708\.rlrdata<\/code><\/a> from <a href="https:\/\/psmsl\.org\/data\/obtaining\/rlr\.annual\.data\/"[^>]*>PSMSL<\/a>/);
  assert.match(said,/choose them together under/);
  assert.throws(()=>validateManual({...manual,workflows:[{name:'Records',steps:[{...step,download:{...step.download,from:'http://psmsl.org/'}}]}]}),/https address/);
});

test('a run meant to stop says so, with the words of its notice',()=>{
  assert.equal(stepSentence({run:true,stops:'have no row in the second'},{},title,esc),
    'Press <strong>Run workflow</strong>. It stops and asks a decision of you: “have no row in the second”.');
});

/** A SECOND RASTER IS ADDED UNDER ADD ANOTHER RASTER (2026-12-10): "the raster_2 input" names nothing on screen. */
test('a connection to a second raster says to choose it under Add another raster',()=>{
  const types={egm:'raster_input',geoid:'sample_raster'};
  assert.equal(stepSentence({connect:{from:'egm',to:'geoid',port:'raster_2'}},types,t=>({raster_input:'Raster input',sample_raster:'Sample a raster'})[t]??t,s=>s),
    'Select <strong>Sample a raster</strong>, and under <strong>Add another raster</strong> in the Inspector, choose <strong>Raster input</strong>: it is read beside the raster already held.');
});

/** THE STEPS THAT COMPLETE ONE STEP (the practitioner's request for a walkthrough manual,
 *  2026-12-12, quoted in TODO's 0.228 item 13): a run stopped at a step the learner must complete is walked
 *  through with the manual's own steps for it. */
test('the steps that complete a step: its note, its settings and its files, each file linked where it is published',async()=>{
  const {stepsCompleting}=await import('../build/worked-example-manual.js');
  const records=[
    {note:'The gauges’ annual means, from PSMSL.'},
    {add:'table_input',as:'records'},{select:'records'},
    {fill:'table-label',label:'Label',value:'Annual means'},{click:'[data-label-form="table-label"] button',label:'Apply label'},
    {click:'#configure-step',label:'Configure…',opens:'Tabular data'},
    {file:'table-file',label:'CSV, Excel, Stata or PSMSL file',dialog:'Tabular data',
      download:{site:'PSMSL',from:'https://psmsl.org/data/obtaining/rlr.annual.data/',names:['145.rlrdata','1708.rlrdata']}},
    {choose:'table-value',label:'Value column',value:'msl_mm',dialog:'Tabular data'},
    {click:'#table-dialog #config-apply',label:'Apply',dialog:'Tabular data'},
    {note:'The four years, each on its own.'},
    {add:'select_rows',as:'y1993'},{select:'y1993'},{fill:'select-from',label:'From',value:'1993'}];
  const m=validateManual({schema:MANUAL_SCHEMA,example:'urn:test',workflows:[
    {name:'Records',steps:records},
    {name:'Again',steps:[{add:'select_rows',as:'other'},{reuse:'table_input',from:'Records',as:'records'}]}]});
  const nodes=[{id:'t1',type:'table_input'},{id:'s1',type:'select_rows'}];
  const done=stepsCompleting(m,'Records',nodes,'t1');
  assert.ok(done,'the step was not found in the manual');
  assert.deepEqual(done.steps.map(s=>Object.keys(s)[0]),['note','click','file','choose','click'],
    'the steps are its note and its own settings, without the adding, the selecting, the naming or the next step');
  const said=done.steps.map(s=>stepSentence(s,done.types,title,esc)).join(' ');
  for(const name of ['145.rlrdata','1708.rlrdata'])
    assert.match(said,new RegExp(`href="https://psmsl.org/data/obtaining/rlr.annual.data/${name.replace('.','\\.')}"`),
      `${name} is not linked where it is published`);
  const reused=stepsCompleting(m,'Again',[{id:'s9',type:'select_rows'},{id:'t9',type:'table_input'}],'t9');
  assert.deepEqual(reused?.steps.map(s=>Object.keys(s)[0]),['note','click','file','choose','click'],
    'a reused step is completed as the workflow it came from sets it up');
  assert.equal(stepsCompleting(m,'Records',nodes,'nowhere'),undefined);
});

/** WHERE AN INPUT COMES FROM, TO GET IT YOURSELF (the practitioner, 2026-12-12: *"It's worth keeping a copy but also helping
 *  the user download files because that's really the hard work in problem solving in mapping is knowing how to get your
 *  inputs to your workflow."*): shown beside the steps and in a walkthrough, never a step to do. */
test('where an input comes from: worded with its files linked, shown in a walkthrough, never counted as a step',async()=>{
  const {stepsCompleting,isAside}=await import('../build/worked-example-manual.js');
  const source={source:{site:'PSMSL',from:'https://psmsl.org/data/obtaining/rlr.annual.data/',names:['145.rlrdata'],
    how:'Choose the files together under Your file in Tabular data.'}};
  const m=validateManual({schema:MANUAL_SCHEMA,example:'urn:test',workflows:[{name:'Records',steps:[
    {add:'table_input',as:'records'},{select:'records'},
    {click:'#configure-step',label:'Configure…',opens:'Tabular data'},
    source,
    {click:'#table-dialog #config-apply',label:'Apply',dialog:'Tabular data'}]}]});
  const said=stepSentence(source,{},title,esc);
  assert.match(said,/Get it yourself/);
  assert.match(said,/href="https:\/\/psmsl\.org\/data\/obtaining\/rlr\.annual\.data\/145\.rlrdata"/);
  assert.match(said,/Choose the files together/);
  assert.equal(isAside(source),true,'it is shown, not done');
  const done=stepsCompleting(m,'Records',[{id:'t',type:'table_input'}],'t');
  assert.ok(done.steps.includes(m.workflows[0].steps[3]),'a walkthrough of the step shows where its input comes from');
  assert.match(renderManual(m,'Records',title,esc,new Set()),/class="manual-note manual-source"/);
  assert.throws(()=>validateManual({schema:MANUAL_SCHEMA,example:'urn:test',workflows:[{name:'A',steps:[
    {source:{site:'X',from:'http://x.org/',how:'Take it.'}}]}]}),/https address/);
});

/** GEMINI'S REVIEW OF PR #45 (2026-12-13), finding 6: where an input comes from introduces its step as a note does. A
 *  source before a step was dropped from that step's walkthrough, and one before the next step taken into this one. */
test('a source or note before a step is that step\'s, however many there are, and never the step before\'s',async()=>{
  const {stepsCompleting}=await import('../build/worked-example-manual.js');
  const from=(site,name)=>({source:{site,from:`https://${site.toLowerCase()}.org/`,names:[name],how:'Choose it under Your file.'}});
  const first=from('PSMSL','145.rlrdata'),next=from('Next','b.csv'),note={note:'The second table.'};
  const m=validateManual({schema:MANUAL_SCHEMA,example:'urn:test',workflows:[{name:'W',steps:[
    first,{add:'table_input',as:'a'},{click:'#configure-step',label:'Configure…',opens:'Tabular data'},
    next,note,{add:'table_input',as:'b'},{click:'#configure-step',label:'Configure…',opens:'Tabular data'}]}]});
  const nodes=[{id:'ta',type:'table_input'},{id:'tb',type:'table_input'}];
  assert.deepEqual(stepsCompleting(m,'W',nodes,'ta').steps,[first,m.workflows[0].steps[2]]);
  assert.deepEqual(stepsCompleting(m,'W',nodes,'tb').steps,[next,note,m.workflows[0].steps[6]]);
});
