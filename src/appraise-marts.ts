/** TABLE OF APPRAISED WORKS: Appraise works' marts (experiment 232; the practitioner, 2026-11-30, chose a step after
 *  Appraise works over several outputs). Each table has one fixed shape that the table steps already read. */
import type {DataTable} from './data-table.js';
import type {Receipt} from './results.js';
import type {WorkflowNode} from './types.js';
import type {Work} from './literature-search.js';
import {CRITERION_NAMES,STAGE_NAMES,classesInForce,inForce,worksOf} from './appraise-works.js';
import {flowTable} from './prisma-flow.js';

const n=(x:number)=>x.toLocaleString('en');

/** THE FRACTIONAL SHARE A ROW CARRIES, on the marts whose rows are entities of a work (experiment 261's counting
 *  question). Both counts come from one table: count the rows for the FULL count, where every author and every
 *  country is credited with a whole work, and add the shares for the FRACTIONAL one, which adds back to the works.
 *
 *  The column says which it is, because the number on its own reads as an error: 261 asked, before this existed,
 *  whether a country shown with `142.3 works` would be read as a share at all. */
/** `origin` is one of dictionary, file or practitioner, and this column is none of the three: the step computes it.
 *  Declared as the sibling `country` column in the same table already is, rather than widening the origin union here,
 *  which would reach the Inspector and the metadata model. Recorded as a finding in experiment 261 instead. */
const SHARE_COLUMN=(among:'authors'|'countries')=>({label:'Share of the work',origin:'practitioner' as const,confirmed:false,
  description:`The work shared equally among the ${among} it names: a work with four ${among} gives each 0.25. Adding `
    +`this column adds back to the number of works (fractional counting); counting the rows instead credits each of `
    +`them with a whole work (full counting).`});

/** THE MARTS: one fixed shape each, read by the table steps that exist (experiment 232, 2026-11-30). */
export type Mart='authors'|'countries'|'journal-year'|'decisions'|'classes'|'flow';
export const MART_NAMES:Record<Mart,string>={authors:'One row per author of a work',countries:'One row per country of a work',
  'journal-year':'Works by venue and year',decisions:'Every decision, with who and when',
  classes:'One row per class of a work',flow:'The PRISMA 2020 flow'};

export function martTable(node:WorkflowNode<'appraised_works_table'>,input:DataTable,runId:string,sourceNodeId:string):{value:DataTable;receipt:Receipt}{
  const mart=node.params.mart;
  if(!(mart in MART_NAMES))throw new Error('Choose which table to make in Configure….');
  if(!input?.keys?.includes('standing'))throw new Error('Connect Appraise works: this step makes its tables from the works it appraised.');
  const works=worksOf(input);
  const order=input.rows.map(r=>String(r.key.work??''));
  const missing=order.filter(k=>!works.has(k)).length;
  const lines:string[]=[];
  // EVERY NUMBER THE SENTENCE SAYS, AS A FACT (experiment 208's check, 2026-12-01).
  const counted:[string,number][]=[];
  const doiOf=(w:Work)=>w.doi??'';
  let table:DataTable;
  if(mart==='authors'){
    const rows=order.flatMap(k=>{const w=works.get(k);if(!w)return [];
      const authorships=w.authorships??[];
      return authorships.map((a,i)=>({key:{work:k,doi:doiOf(w),author_position:String(i+1),author:a.name,orcid:a.orcid??'',openalex_author:a.openalex??'',
        role:a.position??'',corresponding:a.corresponding?'yes':'',institutions:(a.institutions??[]).map(x=>x.name).join('; '),
        ror:(a.institutions??[]).map(x=>x.ror??'').filter(Boolean).join('; '),
        openalex_institutions:(a.institutions??[]).map(x=>x.openalex??'').filter(Boolean).join('; '),countries:(a.countries??[]).join('; '),
        affiliations:(a.affiliations??[]).join('; ')},value:1/authorships.length}));});
    const none=order.filter(k=>works.has(k)&&!works.get(k)!.authorships?.length).length;
    counted.push(['fw:worksWithoutAuthorsCount',none],['fw:workCount',order.length-none-missing]);
    lines.push(`${n(rows.length)} authors of ${n(order.length-none-missing)} works, as their source described them.`
      +(none?` ${n(none)} works came with no authors listed.`:'')
      +` Each row carries the work shared equally among its authors, so counting the rows gives the full count and `
      +`adding the shares adds back to the ${n(order.length-none-missing)} works.`);
    table={kind:'data-table',keys:['work','doi','author_position','author','orcid','openalex_author','role','corresponding','institutions','ror','openalex_institutions',
      'countries','affiliations'],
      valueField:'share',rows,rowCount:rows.length,missingValueCount:0,record:{one:'author of a work',many:'authors of works'},
      // A POSITION IS A NUMBER, DECLARED SO (`ds-4`, 2026-12-23), or SQL sorts the tenth author before the second.
      numericKeys:{author_position:''},
      columns:{share:SHARE_COLUMN('authors')}};
  }else if(mart==='countries'){
    const rows=order.flatMap(k=>{const w=works.get(k);if(!w)return [];
      const countries=[...new Set((w.authorships??[]).flatMap(a=>a.countries??[]))];
      // THE SHARE IS OF THE WORK, NOT OF ITS AUTHORS: a work naming three countries gives each a third, however many
      // of its authors are in each. Perianes-Rodriguez 2016 calls this the straight fractional count of the work.
      return countries.map(c=>({key:{work:k,doi:doiOf(w),country:c},value:1/countries.length}));});
    const none=order.filter(k=>works.has(k)&&!(works.get(k)!.authorships??[]).some(a=>a.countries?.length)).length;
    counted.push(['fw:worksWithoutCountryCount',none]);
    lines.push(`${n(rows.length)} rows, one per country of a work: a country is the country of an author's institution, as the source stated it `
      +`(ISO 3166-1 alpha-2). A work with authors in three countries is in three rows, each carrying a third of it, so `
      +`counting the rows gives the full count and adding the shares adds back to the works. ${n(none)} works state no `
      +`country and are in none.`);
    table={kind:'data-table',keys:['work','doi','country'],valueField:'share',rows,rowCount:rows.length,missingValueCount:0,
      // A ROW IS A WORK IN A COUNTRY, not a work (2026-12-01): a work with authors in three countries is three rows, so a
      // total over the table is not a count of works ("29444 works counted" of about 18,000). Counted by country, each
      // country's count is its works.
      record:{one:'work in a country',many:'works in a country'},columns:{country:{label:'Country',origin:'practitioner',confirmed:false,
        description:'ISO 3166-1 alpha-2 code of the country of an author’s institution, as the source stated it.'},
        share:SHARE_COLUMN('countries')}};
  }else if(mart==='journal-year'){
    // ONE TABLE, THE TYPES ITS FIRST KEYS (0.217; the practitioner, 2026-12-01: "One table"): journals and the rest,
    // preprint servers, repositories and works naming no venue, add up to the works.
    type Held={venue_type:string;work_type:string;issn:string;journal:string;year:string;works:number};
    const counts=new Map<string,Held>();
    for(const row of input.rows){
      const venue_type=String(row.key.venue_type??''),work_type=String(row.key.work_type??'');
      const issn=String(row.key.issn??''),journal=String(row.key.journal??'')||String(row.key.venue??''),year=String(row.key.year??'');
      const id=[venue_type,work_type,issn||journal,year].join('\u0000');
      const held=counts.get(id)??{venue_type,work_type,issn,journal,year,works:0};held.works++;counts.set(id,held);}
    const rows=[...counts.values()].sort((a,b)=>b.works-a.works||a.journal.localeCompare(b.journal)||a.year.localeCompare(b.year))
      .map(c=>({key:{venue_type:c.venue_type,work_type:c.work_type,issn:c.issn,journal:c.journal,year:c.year},value:c.works}));
    const noIssn=input.rows.filter(r=>!r.key.issn).length;
    const untyped=input.rows.filter(r=>!r.key.venue_type&&!r.key.work_type).length;
    counted.push(['fw:workCount',input.rows.length],['fw:withoutIssnCount',noIssn],['fw:untypedWorkCount',untyped]);
    lines.push(`${n(input.rows.length)} works in ${n(rows.length)} rows, by the venue's type and the work's type as their source stated them, `
      +`then a journal by its ISSN where it has one, by its name where not`
      +(noIssn?` (${n(noIssn)} works, so one venue spelled two ways may count twice there)`:'')+'.'
      +(untyped?` ${n(untyped)} work${untyped===1?' has':'s have'} no type stated.`:''));
    table={kind:'data-table',keys:['venue_type','work_type','issn','journal','year'],valueField:'works',rows,rowCount:rows.length,missingValueCount:0,
      numericKeys:{year:'year'},columns:{
        venue_type:{label:'Venue type',origin:'practitioner',confirmed:false,description:'The type of the venue as its source stated it: journal, repository…. Empty where it stated none.'},
        work_type:{label:'Work type',origin:'practitioner',confirmed:false,description:'The type of the work as its source stated it: article, preprint…. Empty where it stated none.'},
        works:{label:'Works',unit:'works',origin:'practitioner',confirmed:false,description:'The works of these types in this venue that year.'}}};
  }else if(mart==='flow'){
    // EVERY WORK APPRAISED, not only those given on: with Give the included works only, the rows are the included, and a
    // flow drawn from them would have nothing excluded. The works Appraise works appraised are all of them, a table of works
    // from anywhere; the search's works only where an older run carried no such list.
    const all=input.literature?.appraised??input.literature?.works?.map(w=>w.key)??order;
    const made=flowTable(input.literature?.decisions??[],all,input.literature?.identification);
    table=made.table;lines.push(made.sentence);
    const box=(name:string)=>made.table.rows.filter(r=>r.key.box===name&&!r.key.reason).reduce((s,r)=>s+Number(r.value),0);
    counted.push(['fw:workCount',all.length],['fw:includedReportCount',box('Reports of included studies')]);
  }else if(mart==='classes'){
    // A ROW IS A CLASS OF A WORK (2026-12-04): a work in two classes is two rows, so counted by class each class's count
    // is its works.
    const classifications=input.literature?.classifications??[];
    const nameOf=new Map((input.literature?.classes??[]).map(c=>[c.id,c.name]));
    const rows=order.flatMap(k=>{const c=classesInForce(classifications,k);if(!c)return [];
      return c.classes.map(id=>({key:{work:k,doi:works.get(k)?.doi??'',class_id:id,class_name:nameOf.get(id)??id},value:null}));});
    const none=order.length-new Set(rows.map(r=>r.key.work)).size;
    counted.push(['fw:workCount',order.length-none],['fw:worksWithoutClassCount',none]);
    lines.push(`${n(rows.length)} rows, one per class of a work: a work in two classes is in two rows. `
      +`${n(none)} work${none===1?'':'s'} not classified ${none===1?'is':'are'} in none.`);
    table={kind:'data-table',keys:['work','doi','class_id','class_name'],valueField:'n',rows,rowCount:rows.length,missingValueCount:rows.length,
      record:{one:'class of a work',many:'classes of works'}};
  }else{
    const decisions=(input.literature?.decisions??[]).filter(d=>order.includes(d.work)).sort((a,b)=>a.at.localeCompare(b.at));
    const rows=decisions.map(d=>({key:{work:d.work,stage:STAGE_NAMES[d.stage],decision:d.decision,
      criteria:d.reasons.map(r=>CRITERION_NAMES[r]).join('; '),words:d.words??'',by:d.by.name,by_id:d.by.id??'',at:d.at,
      in_force:inForce(decisions,d.work,d.stage)===d?'yes':'no'},value:null}));
    counted.push(['fw:workCount',new Set(decisions.map(d=>d.work)).size]);
    lines.push(`${n(rows.length)} decisions on ${n(new Set(decisions.map(d=>d.work)).size)} works, each with who and when; a changed one is kept, not in force.`);
    table={kind:'data-table',keys:['work','stage','decision','criteria','words','by','by_id','at','in_force'],valueField:'n',rows,
      rowCount:rows.length,missingValueCount:rows.length,record:{one:'decision',many:'decisions'}};
  }
  if(missing&&!['journal-year','decisions','classes','flow'].includes(mart))counted.push(['fw:worksNotCarriedCount',missing]);
  if(missing&&!['journal-year','decisions','classes','flow'].includes(mart))lines.push(`${n(missing)} works were not carried whole from the search, so are in no row: `
    +'a work added another way has only the columns of its table.');
  const facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n`
    +`<urn:fieldwork:run:${runId}:${node.id}> a prov:Entity; prov:wasDerivedFrom <urn:fieldwork:run:${runId}:${sourceNodeId}>; `
    +`fw:recordCount ${table.rowCount}; fw:martName ${JSON.stringify(MART_NAMES[mart])}`
    +counted.map(([p,v])=>`; ${p} ${v}`).join('')+'.\n';
  return {value:table,receipt:{nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:`${MART_NAMES[mart]}, from the works Appraise works gave. ${lines.join(' ')}`}};
}
