import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWorkflow,executeWorkflow} from '../build/core.js';
import {blankWorkflow} from '../build/study-area.js';
import {decide,inForce,standing,prismaCounts,appraisedTable,CRITERIA} from '../build/appraise-works.js';
import {martTable} from '../build/appraise-marts.js';
import {joinTableToAreas} from '../build/area-join.js';

/** APPRAISE WORKS (experiment 232; D8 of its design review, 2026-11-29) and its marts, by the step after it (the
 *  practitioner, 2026-11-30: "Appraise works for marts", and a step after it chosen over several outputs). Made-up works,
 *  shaped as Find literature keeps them. */
const ME={name:'Test Practitioner',id:'0000-0002-1825-0097'},YOU={name:'Second Reader'};
const at=i=>`2026-11-30T10:${String(i).padStart(2,'0')}:00.000Z`;
const author=(name,countries,orcid,openalex)=>({name,...(orcid?{orcid}:{}),...(openalex?{openalex}:{}),countries,
  institutions:countries.map(c=>({name:`Institute in ${c}`,...(openalex?{openalex:`I-${c}`}:{}),country:c}))});
const works=[
  {key:'10.1/a',doi:'10.1/a',title:'Field epidemiology in Kenya',year:2021,authors:'A',issn:'1111-1111',journal:'Journal One',ids:{},foundIn:['openalex'],
    abstract:'An abstract.',authorships:[author('Ann',['KE'],'0000-0001-0000-0001'),author('Bo',['KE','US'],undefined,'A5000000002'),author('Cy',['UG'])]},
  {key:'10.1/b',doi:'10.1/b',title:'Outbreaks in Brazil',year:2021,authors:'D',issn:'1111-1111',journal:'Journal One',ids:{},foundIn:['openalex'],
    authorships:[author('Di',['BR'])]},
  {key:'10.1/c',doi:'10.1/c',title:'Training in the Philippines',year:2022,authors:'E',issn:'2222-2222',journal:'Journal Two',ids:{},foundIn:['openalex'],
    authorships:[author('Ed',['PH'])]},
  {key:'10.1/d',doi:'10.1/d',title:'No country stated',year:2022,authors:'F',ids:{},foundIn:['europe-pmc'],venue:'A venue',authorships:[{name:'Fay'}]},
];
const search={query:{blocks:[[{concept:'c',term:'field epidemiology'}]]},startedAt:at(0),endedAt:at(1),by:ME,
  sources:[{source:'openalex',request:'r',startedAt:at(0),endedAt:at(1),outcome:'answered',received:4,reported:4}],works};
const terms={kind:'data-table',keys:['concept','term'],valueField:'n',rowCount:1,missingValueCount:1,rows:[{key:{concept:'c',term:'field epidemiology'},value:null}]};

async function run(appraisal,extra=[],params={}){
  const w=blankWorkflow();
  w.nodes=[{id:'terms',type:'table_input',x:0,y:0,params:{label:'Terms',keys:['concept','term'],valueField:'n',data:terms}},
    {id:'lit',type:'find_literature_for_terms',x:300,y:0,params:{label:'Find',conceptColumn:'concept',termColumn:'term',sources:['openalex'],search:{items:[search]}}},
    {id:'appraise',type:'appraise_works',x:600,y:0,params:{label:'Appraise works',...(appraisal?{appraisal}:{}),...params}},
    {id:'out',type:'table_output',x:900,y:0,params:{label:'Appraised'}},...extra.flatMap(e=>e.nodes)];
  w.edges=[{id:'a',from:'terms',to:'lit',port:'terms'},{id:'b',from:'lit',to:'appraise',port:'works'},{id:'c',from:'appraise',to:'out',port:'table'},
    ...extra.flatMap(e=>e.edges)];
  return executeWorkflow(validateWorkflow(w),async()=>[]);
}
const mart=(id,m)=>({nodes:[{id,type:'appraised_works_table',x:1200,y:0,params:{label:id,mart:m}},{id:`${id}-out`,type:'table_output',x:1500,y:0,params:{label:id}}],
  edges:[{id:`${id}-e`,from:'appraise',to:id,port:'works'},{id:`${id}-o`,from:id,to:`${id}-out`,port:'table'}]});

/** A worked set of decisions: a and b included on title and abstract, c excluded there, d not screened; a then included
 *  in full; b excluded in full for its setting; and a's first decision changed by a second reader. */
const appraised=()=>{let a;
  a=decide(a,{work:'10.1/a',stage:'title-abstract',decision:'exclude',reasons:[]},ME,at(2));
  a=decide(a,{work:'10.1/a',stage:'title-abstract',decision:'include',reasons:['domain','setting']},YOU,at(3));
  a=decide(a,{work:'10.1/b',stage:'title-abstract',decision:'include',reasons:[]},ME,at(4));
  a=decide(a,{work:'10.1/c',stage:'title-abstract',decision:'exclude',reasons:['genre'],words:'a commentary'},ME,at(5));
  a=decide(a,{work:'10.1/a',stage:'full-text',decision:'include',reasons:['population']},ME,at(6));
  a=decide(a,{work:'10.1/b',stage:'full-text',decision:'exclude',reasons:['setting','outcome']},ME,at(7));
  return a;};

test('a decision is appended with who and when; a changed one keeps the earlier, and the latest is in force',()=>{
  const a=appraised();
  const both=a.decisions.filter(d=>d.work==='10.1/a'&&d.stage==='title-abstract');
  assert.equal(both.length,2,'the earlier decision is kept');
  assert.equal(inForce(a.decisions,'10.1/a','title-abstract').decision,'include');
  assert.equal(inForce(a.decisions,'10.1/a','title-abstract').by.name,'Second Reader');
  assert.equal(both[0].by.id,ME.id);assert.equal(both[0].at,at(2));
  assert.deepEqual(['10.1/a','10.1/b','10.1/c','10.1/d'].map(w=>standing(a.decisions,w)),
    ['included','excluded at full text','excluded at title and abstract','not screened']);
});

test('refused: a decision with no identity, a full-text decision before inclusion, a full-text exclusion with no reason',()=>{
  assert.throws(()=>decide(undefined,{work:'10.1/a',stage:'title-abstract',decision:'include',reasons:[]},undefined,at(1)),/Open your identity first/);
  assert.throws(()=>decide(undefined,{work:'10.1/a',stage:'full-text',decision:'include',reasons:[]},ME,at(1)),/Include the work on its title and abstract first/);
  let a=decide(undefined,{work:'10.1/a',stage:'title-abstract',decision:'exclude',reasons:[]},ME,at(1));
  assert.equal(a.decisions.length,1,'at title and abstract a reason is optional, as PRISMA counts only the number');
  a=decide(undefined,{work:'10.1/a',stage:'title-abstract',decision:'include',reasons:[]},ME,at(1));
  assert.throws(()=>decide(a,{work:'10.1/a',stage:'full-text',decision:'exclude',reasons:[],words:'  '},ME,at(2)),/Say why it is excluded at full text/);
  assert.equal(decide(a,{work:'10.1/a',stage:'full-text',decision:'exclude',reasons:[],words:'no data by country'},ME,at(2)).decisions.length,2);
  assert.throws(()=>decide(a,{work:'10.1/a',stage:'title-abstract',decision:'include',reasons:['colour']},ME,at(2)),/not one of the review's criteria/);
});

test('the counts a PRISMA 2020 flow needs, an undecided work never counted as excluded',()=>{
  const c=prismaCounts(appraised().decisions,works.map(w=>w.key));
  assert.deepEqual({...c,excludedFor:undefined},{works:4,notScreened:1,screened:3,excludedTitleAbstract:1,awaitingFullText:0,
    soughtForRetrieval:2,notRetrieved:0,assessedFullText:2,excludedFullText:1,included:1,excludedFor:undefined});
  assert.deepEqual(c.excludedFor.map(([r])=>r).sort(),['Outcome','Setting'],'a report excluded for two reasons is counted under both');
});

test('Appraise works gives every work with where it stands, or the included only, and says how many are undecided',async()=>{
  const r=await run(appraised());
  const rows=r.tables.appraise.rows;
  assert.equal(rows.length,4);
  assert.deepEqual(rows.map(x=>x.key.standing),['included','excluded at full text','excluded at title and abstract','not screened']);
  assert.equal(rows[1].key.full_text_reasons,'Setting; Outcome');
  assert.equal(rows[2].key.title_abstract_reasons,'Genre: the kind of article; a commentary');
  const receipt=r.receipts.find(x=>x.nodeId==='appraise');
  assert.match(receipt.method,/1 not yet screened and 0 awaiting their full text, counted as such, never as excluded/);
  assert.match(receipt.method,/Every decision a person’s: Second Reader, Test Practitioner|Every decision a person’s: Test Practitioner, Second Reader/);
  assert.match(receipt.method,/1 decision was changed; each earlier one is kept/);
  const only=await run(appraised(),[],{includedOnly:true});
  const kept=only.tables.appraise.rows;
  assert.deepEqual(kept.map(x=>x.key.work),['10.1/a']);
});

test('the countries mart: one row per country of a work; counted, it joins to the world\'s countries by code',async()=>{
  const r=await run(appraised(),[mart('countries','countries')]);
  const rows=r.tables.countries.rows;
  assert.deepEqual(rows.map(x=>`${x.key.work} ${x.key.country}`),['10.1/a KE','10.1/a US','10.1/a UG','10.1/b BR','10.1/c PH']);
  assert.deepEqual(r.tables.countries.record,{one:'work in a country',many:'works in a country'},'a row is a work in a country, so a total over it is not a count of works');
  assert.match(r.receipts.find(x=>x.nodeId==='countries').method,/1 works state no country and are in none/);
  // Counted by country, it joins to countries by their alpha-3 codes.
  const counts=new Map();for(const x of rows)counts.set(x.key.country,(counts.get(x.key.country)??0)+1);
  const table={kind:'data-table',keys:['country'],valueField:'works',rows:[...counts].map(([country,v])=>({key:{country},value:v})),rowCount:counts.size};
  const world=[['KEN','Republic of Kenya'],['USA','United States'],['UGA','Uganda'],['BRA','Brazil'],['PHL','The Philippines'],['FRA','France']]
    .map(([code,name])=>({id:code,name,code}));
  const j=joinTableToAreas(world,table,{keyField:'country',normalisation:'exact'});
  assert.equal(j.declared.matchedOn,'code');
  assert.deepEqual(j.parts.map(p=>p.value),[1,1,1,1,1,null]);
});

test('the authors mart keeps every author as the source described them; journal by year counts works by ISSN',async()=>{
  const r=await run(appraised(),[mart('authors','authors'),mart('journals','journal-year')]);
  const authors=r.tables.authors.rows;
  assert.equal(authors.length,6);
  assert.deepEqual(authors[0].key,{work:'10.1/a',doi:'10.1/a',author_position:'1',author:'Ann',orcid:'0000-0001-0000-0001',openalex_author:'',
    role:'',corresponding:'',institutions:'Institute in KE',ror:'',openalex_institutions:'',countries:'KE',affiliations:''});
  assert.equal(authors[1].key.countries,'KE; US');
  assert.deepEqual([authors[1].key.orcid,authors[1].key.openalex_author,authors[1].key.openalex_institutions],['','A5000000002','I-KE; I-US']);
  const journals=r.tables.journals.rows.map(x=>`${x.key.issn||x.key.journal} ${x.key.year} ${x.value}`);
  assert.deepEqual(journals,['1111-1111 2021 2','A venue 2022 1','2222-2222 2022 1']);
  assert.equal(r.tables.journals.columns.works.unit,'works');
});

test('the decisions mart: every decision with who and when, the changed one kept and not in force',async()=>{
  const r=await run(appraised(),[mart('decisions','decisions')]);
  const rows=r.tables.decisions.rows;
  assert.equal(rows.length,6);
  assert.deepEqual(rows.slice(0,2).map(x=>[x.key.work,x.key.stage,x.key.decision,x.key.by,x.key.in_force]),
    [['10.1/a','Title and abstract','exclude','Test Practitioner','no'],['10.1/a','Title and abstract','include','Second Reader','yes']]);
});

test('with the included works only, each mart is of the included works',async()=>{
  const r=await run(appraised(),[mart('countries','countries')],{includedOnly:true});
  assert.deepEqual(r.tables.countries.rows.map(x=>x.key.country),['KE','US','UG']);
});

// NINE SINCE 2026-12-01: "Full text not available" is a report not retrieved, not a criterion failed (PRISMA 2020).
test('the criteria are the review\'s, nine, each named, and a full text not had is not one of them',()=>{
  assert.equal(CRITERIA.length,9);
  assert.ok(!CRITERIA.some(([id])=>id==='full-text-not-available'));
  assert.ok(CRITERIA.every(([id,name])=>id&&name));
});

test('a table with no work column is refused by name, and the mart step asks for Appraise works',()=>{
  const node={id:'x',type:'appraise_works',params:{label:'A'}};
  assert.throws(()=>appraisedTable(node,{kind:'data-table',keys:['name'],valueField:'n',rows:[],rowCount:0},'r','s'),/no work column to appraise by/);
  assert.throws(()=>martTable({id:'m',type:'appraised_works_table',params:{label:'M',mart:'authors'}},
    {kind:'data-table',keys:['work'],valueField:'n',rows:[],rowCount:0},'r','s'),/Connect Appraise works/);
});

test('Total within groups says what it counted: works, where the table says its rows are works',async()=>{
  const r=await run(appraised(),[{nodes:[{id:'byYear',type:'group_table',x:0,y:0,params:{label:'By year',by:['year'],aggregate:'count'}},
    {id:'byYear-out',type:'table_output',x:0,y:0,params:{label:'y'}}],
    edges:[{id:'g1',from:'appraise',to:'byYear',port:'records'},{id:'g2',from:'byYear',to:'byYear-out',port:'table'}]}]);
  assert.match(r.receipts.find(x=>x.nodeId==='byYear').method,/^4 works counted into 2 groups within year/);
});

/** A REPORT NOT RETRIEVED IS NOT ONE ASSESSED (an observation on PR #15, 2026-12-01: one report included, one excluded
 *  after reading, one whose full text could not be had, counted 3 assessed and 2 excluded). PRISMA 2020 counts reports
 *  sought for retrieval, reports not retrieved, then reports assessed for eligibility and reports excluded with reasons. */
test('three reports, one included, one excluded on reading, one not retrieved: 2 assessed, 1 excluded, 1 not retrieved',async()=>{
  const {decide,prismaCounts,standing}=await import('../build/appraise-works.js');
  const me={name:'A. Reviewer'};let a;let t=0;const at=()=>`2026-12-01T10:00:0${t++}Z`;
  for(const w of ['w1','w2','w3'])a=decide(a,{work:w,stage:'title-abstract',decision:'include',reasons:[]},me,at());
  a=decide(a,{work:'w1',stage:'full-text',decision:'include',reasons:['population']},me,at());
  a=decide(a,{work:'w2',stage:'full-text',decision:'exclude',reasons:['outcome']},me,at());
  a=decide(a,{work:'w3',stage:'full-text',decision:'not-retrieved',reasons:[]},me,at());
  const c=prismaCounts(a.decisions,['w1','w2','w3']);
  assert.deepEqual([c.soughtForRetrieval,c.notRetrieved,c.assessedFullText,c.excludedFullText,c.included],[3,1,2,1,1]);
  assert.equal(standing(a.decisions,'w3'),'not retrieved');
  assert.deepEqual(c.excludedFor,[['Outcome',1]],'not retrieved is not a reason for exclusion');
  // A decision saved before 2026-12-01, an exclusion for "Full text not available" alone, reads as not retrieved.
  const old={decisions:[...a.decisions.filter(d=>!(d.work==='w3'&&d.stage==='full-text')),{work:'w3',stage:'full-text',decision:'exclude',reasons:['full-text-not-available'],by:me,at:at()}]};
  assert.equal(standing(old.decisions,'w3'),'not retrieved');
  assert.deepEqual(prismaCounts(old.decisions,['w1','w2','w3']).assessedFullText,2);
});

// A DECISION IS KEPT AS IT IS MADE; APPLY SETS WHAT THE WAREHOUSE GIVES (the practitioner, 2026-12-04: "Appraise works
// decision - saved as an exception to usual Apply step. Apply here merely sets the current state of the warehouse").
// `applied` counts the decisions given to the steps after; the ones made since are kept and not yet given.
test('the table gives the applied decisions only, and every decision when none is marked applied',()=>{
  const by={name:'Test Practitioner'};
  const decisions=[{work:'10.1/a',stage:'title-abstract',decision:'include',reasons:[],by,at:'2026-12-04T10:00:00Z'},
    {work:'10.1/b',stage:'title-abstract',decision:'exclude',reasons:[],by,at:'2026-12-04T10:01:00Z'}];
  const input={kind:'data-table',keys:['work'],valueField:'n',rows:[{key:{work:'10.1/a'},value:1},{key:{work:'10.1/b'},value:1}],rowCount:2,missingValueCount:0};
  const standingOf=params=>appraisedTable({id:'x',type:'appraise_works',params:{label:'A',appraisal:{decisions},...params}},input,'r','s').value.rows.map(r=>r.key.standing);
  assert.deepEqual(standingOf({applied:1}),['awaiting full text','not screened']);
  assert.deepEqual(standingOf({applied:0}),['not screened','not screened']);
  assert.deepEqual(standingOf({}),['awaiting full text','excluded at title and abstract']);
});
