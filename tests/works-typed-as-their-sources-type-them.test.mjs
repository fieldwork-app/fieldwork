import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

/* WORKS WITH NO ISSN, TYPED AS THEIR SOURCES TYPE THEM (0.217, TODO item 5). The practitioner, on the open-access
 * example's 2,593 works in one blank row of "Works by journal and year": "If no ISSN we have to put them in a different
 * table or we use the same table but have two types of entries - journals and non-journals. The non-journals should have
 * their own classification too", and on 2026-12-01: "One table". OpenAlex states two types, the venue's (journal,
 * repository, ...) and the work's (article, preprint, dataset, ...); Europe PMC states the work's (its pubType) and, for a
 * preprint, the server as its publisher. Nothing is guessed from a DOI prefix. */
const bundle=async entry=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:[entry],bundle:true,write:false,platform:'node',format:'esm'});
  return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const lit=await bundle('src/literature-search.ts');
const marts=await bundle('src/appraise-marts.ts');
const query=await bundle('src/literature-query.ts');

const source=(name,type,issn)=>({display_name:name,type,...(issn?{issn_l:issn,issn:[issn]}:{issn_l:null,issn:null})});
const oaWork=(id,extra)=>({id:`https://openalex.org/${id}`,doi:`https://doi.org/10.1/${id}`,title:id,publication_year:2024,authorships:[],
  open_access:{is_oa:true},...extra});

test('OpenAlex: the venue\'s type and the work\'s type, as OpenAlex states them', ()=>{
  const {works}=lit.readOpenAlex({results:[
    oaWork('W1',{type:'preprint',primary_location:{source:source('Research Square','repository')},locations:[{source:source('Research Square','repository')}]}),
    oaWork('W2',{type:'article',primary_location:{source:source('Zenodo','repository')},locations:[{source:source('Zenodo','repository')}]}),
    oaWork('W3',{type:'article',primary_location:{source:source('PeerJ','journal','2167-8359')}}),
    oaWork('W4',{type:'dataset',primary_location:null})]});
  assert.deepEqual(works.map(w=>[w.venueType??'',w.workType??'']),
    [['repository','preprint'],['repository','article'],['journal','article'],['','dataset']]);
  assert.equal(works[3].venue,undefined,'no venue, so no venue type');
});

test('OpenAlex: a journal article placed in a repository takes its journal from another location with an ISSN', ()=>{
  // The PeerJ work, read 2026-12-05: five locations, PubMed Central's first in some answers.
  const pmc=source('PubMed Central','repository'),peerj=source('PeerJ','journal','2167-8359');
  const {works}=lit.readOpenAlex({results:[oaWork('W5',{type:'article',primary_location:{source:pmc},
    locations:[{source:pmc},{source:null},{source:peerj},{source:source('DOAJ','repository')}]})]});
  const w=works[0];
  assert.equal(w.venue,'PeerJ');assert.equal(w.venueType,'journal');
  assert.equal(w.issn,'2167-8359');assert.equal(w.journal,'PeerJ');assert.equal(w.issnBy,'location');
  // A repository work with no journal anywhere keeps its repository.
  const alone=lit.readOpenAlex({results:[oaWork('W6',{type:'article',primary_location:{source:pmc},locations:[{source:pmc}]})]}).works[0];
  assert.equal(alone.venue,'PubMed Central');assert.equal(alone.venueType,'repository');assert.equal(alone.issn,undefined);
});

test('OpenAlex is asked for every location', ()=>{
  assert.match(query.OPENALEX_SELECT,/(^|,)locations(,|$)/);
});

test('Europe PMC: the work\'s type as its pubType, and a preprint\'s server as its venue; no venue type is guessed', ()=>{
  const {works}=lit.readEuropePmc({resultList:{result:[
    {id:'PPR1',source:'PPR',doi:'10.21203/rs.3.rs-1/v1',title:'A preprint',pubYear:'2026',pubTypeList:{pubType:['Preprint']},
      bookOrReportDetails:{publisher:'Research Square',yearOfPublication:2026}},
    {id:'1',source:'MED',title:'An article',pubYear:'2024',pubTypeList:{pubType:['research-article','Journal Article']},
      journalInfo:{journal:{title:'PeerJ',essn:'2167-8359'}}}]}});
  assert.equal(works[0].workType,'Preprint');assert.equal(works[0].venue,'Research Square');assert.equal(works[0].venueType,undefined);
  assert.equal(works[1].workType,'research-article; Journal Article');assert.equal(works[1].venueType,undefined);
});

test('merged, the types come from one source, which is named', ()=>{
  const a={key:'10.1/x',title:'x',authors:'',ids:{},foundIn:['openalex'],venueType:'repository',workType:'preprint',typedBy:'openalex'};
  const b={key:'10.1/x',title:'x',authors:'',ids:{},foundIn:['europe-pmc'],workType:'Preprint',typedBy:'europe-pmc'};
  const [m]=lit.mergeWorks([[a],[b]]);
  assert.deepEqual([m.venueType,m.workType,m.typedBy],['repository','preprint','openalex']);
  const [n]=lit.mergeWorks([[{...a,venueType:undefined,workType:undefined,typedBy:undefined}],[b]]);
  assert.deepEqual([n.venueType,n.workType,n.typedBy],[undefined,'Preprint','europe-pmc']);
});

test('the works table carries the types and who typed them, and the ISSN from another location says so', ()=>{
  const works=[
    {key:'10.1/a',doi:'10.1/a',title:'a',authors:'',ids:{openalex:'W1'},foundIn:['openalex'],venue:'medRxiv',venueType:'repository',workType:'preprint',typedBy:'openalex'},
    {key:'10.1/b',doi:'10.1/b',title:'b',authors:'',ids:{openalex:'W5'},foundIn:['openalex'],venue:'PeerJ',venueType:'journal',workType:'article',typedBy:'openalex',
      issn:'2167-8359',issns:['2167-8359'],journal:'PeerJ',issnBy:'location'},
    {key:'10.1/c',doi:'10.1/c',title:'c',authors:'',ids:{},foundIn:['pmc']}];
  const search={id:'s',by:{name:'A'},startedAt:'2026-12-05T00:00:00Z',endedAt:'2026-12-05T00:01:00Z',query:{blocks:[]},sources:[],works};
  const node={id:'lit',type:'find_literature_for_terms',params:{label:'L',conceptColumn:'concept',termColumn:'term',sources:['openalex'],search:{items:[search]}}};
  const {value}=lit.literatureTable(node,'r1','terms');
  for(const k of ['venue_type','work_type','typed_by'])assert.ok(value.keys.includes(k),k);
  const row=key=>value.rows.find(r=>r.key.work===key).key;
  assert.deepEqual([row('10.1/a').venue_type,row('10.1/a').work_type,row('10.1/a').typed_by],['repository','preprint','OpenAlex']);
  assert.equal(row('10.1/b').issn_from,'another location');
  assert.deepEqual([row('10.1/c').venue_type,row('10.1/c').work_type,row('10.1/c').typed_by],['','','']);
});

test('one table: journals and the rest by their types first, adding up to the works', ()=>{
  const r=(work,venue_type,work_type,issn,journal,venue,year)=>({key:{work,standing:'included',venue_type,work_type,issn,journal,venue,year},value:null});
  const input={kind:'data-table',keys:['work','standing','venue_type','work_type','issn','journal','venue','year'],valueField:'n',
    rows:[r('a','journal','article','2167-8359','PeerJ','PeerJ','2024'),r('b','journal','article','2167-8359','PeerJ','PeerJ','2024'),
      r('c','repository','preprint','','','medRxiv','2024'),r('d','repository','article','','','Zenodo','2024'),r('e','','','','','','2024')],
    rowCount:5,missingValueCount:5,literature:{works:[]}};
  const node={id:'m',type:'appraised_works_table',params:{label:'M',mart:'journal-year'}};
  const {value}=marts.martTable(node,input,'r1','ap');
  assert.deepEqual(value.keys.slice(0,2),['venue_type','work_type']);
  assert.equal(value.rows.reduce((s,x)=>s+x.value,0),5,'every work counted once');
  const of=(v,w)=>value.rows.filter(x=>x.key.venue_type===v&&x.key.work_type===w).map(x=>[x.key.journal,x.value]);
  assert.deepEqual(of('journal','article'),[['PeerJ',2]]);
  assert.deepEqual(of('repository','preprint'),[['medRxiv',1]]);
  assert.deepEqual(of('repository','article'),[['Zenodo',1]]);
  assert.deepEqual(of('',''),[['',1]]);
});
