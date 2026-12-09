import test from 'node:test';
import assert from 'node:assert/strict';
import {toOpenAlex,toPmc,toHandSearch,toGoogleScholar,toEuropePmc,toGlobalIndexMedicus,checkQuery,pmcSummaryUrl,COCHRANE,OPENALEX_WORKS,PMC_SEARCH,GOOGLE_SCHOLAR,EUROPE_PMC_SEARCH,GLOBAL_INDEX_MEDICUS,SCIELO_SEARCH,LILACS_SEARCH} from '../build/literature-query.js';

/** ONE QUERY, TWO TRANSLATIONS (experiment 232). The search experiment 232 measured, Ebola, bats and mining, as concept
 *  blocks: what each source is sent, verbatim. Nothing here reaches a network. */
const ebola={blocks:[
  {concept:'disease',terms:['Ebola','Ebola virus disease']},
  {concept:'reservoir',terms:['bats','fruit bats']},
  {concept:'exposure',terms:['mining']}]};
const params=url=>Object.fromEntries(new URL(url).searchParams);

test('OpenAlex: synonyms OR\'d, concepts AND\'d, phrases quoted, operators in upper case',()=>{
  const t=toOpenAlex(ebola);
  assert.equal(t.query,'(Ebola OR "Ebola virus disease") AND (bats OR "fruit bats") AND mining');
  assert.ok(t.url.startsWith(OPENALEX_WORKS+'?'));
  assert.equal(params(t.url).search,t.query,'full text and keywords, by default');
  assert.equal(params(t.url).filter,undefined,'no filter asked for, none sent');
});

test('full text by default; titles and abstracts when asked, in each source\'s own way',()=>{
  const narrow={...ebola,scope:'title-abstract'};
  assert.equal(params(toOpenAlex(narrow).url)['search.title_and_abstract'],toOpenAlex(narrow).query);
  assert.equal(params(toOpenAlex(narrow).url).search,undefined);
  assert.equal(toPmc(narrow).query,'(Ebola[tiab] OR "Ebola virus disease"[tiab]) AND (bats[tiab] OR "fruit bats"[tiab]) AND mining[tiab]');
  assert.ok(toPmc(ebola).notes.some(n=>/full text/.test(n)));
});

test('PubMed Central (2026-11-30): Entrez syntax, the IDs first, its MeSH mapping said',()=>{
  const t=toPmc({...ebola,years:{from:2014,to:2024}});
  assert.equal(t.query,'((Ebola OR "Ebola virus disease") AND (bats OR "fruit bats") AND mining) AND 2014:2024[pdat]');
  assert.ok(t.url.startsWith(PMC_SEARCH+'?'));
  assert.deepEqual([params(t.url).db,params(t.url).retmode,params(t.url).tool],['pmc','json','fieldwork']);
  assert.equal(params(t.url).email,undefined,'no address of anyone is sent');
  assert.ok(t.notes.some(n=>/MeSH/.test(n)));
  assert.deepEqual(Object.fromEntries(new URL(pmcSummaryUrl(['1','2'])).searchParams),{db:'pmc',id:'1,2',retmode:'json',tool:'fieldwork'});
});

test('an excluded term: NOT in OpenAlex, where a minus sign excludes nothing, and in PubMed Central',()=>{
  const q={...ebola,exclude:['news','trade press']};
  assert.equal(toOpenAlex(q).query,'(Ebola OR "Ebola virus disease") AND (bats OR "fruit bats") AND mining NOT (news OR "trade press")');
  assert.match(toPmc(q).query,/ NOT \(news OR "trade press"\)$/);
});

test('what a person types never becomes an operator',()=>{
  const q={blocks:[{concept:'x',terms:['NOT','non-communicable','"quoted"','fish*','  ']}]};
  assert.equal(toOpenAlex(q).query,'("NOT" OR "non-communicable" OR quoted OR "fish*")');
  assert.equal(toPmc(q).query,'("NOT" OR "non-communicable" OR quoted OR "fish*")');
});

test('years: OpenAlex as two comparisons, PubMed Central as a range, open-ended either way',()=>{
  assert.equal(params(toOpenAlex({...ebola,years:{from:2014,to:2020}}).url).filter,'publication_year:>2013,publication_year:<2021');
  assert.match(toPmc({...ebola,years:{from:2014}}).query,/2014:3000\[pdat\]$/);
  assert.match(toPmc({...ebola,years:{to:2020}}).query,/1000:2020\[pdat\]$/);
});

test('open access, language, one journal and preprints: each translation says what it applied',()=>{
  const q={...ebola,openAccessOnly:true,language:'fr',journal:COCHRANE,preprints:'exclude'};
  const a=toOpenAlex(q),e=toEuropePmc(q),p=toPmc(q);
  assert.match(params(a.url).filter,/open_access\.is_oa:true/);
  assert.match(params(a.url).filter,/language:fr/);
  assert.match(params(a.url).filter,/primary_location\.source\.issn:1469-493X/);
  assert.match(params(a.url).filter,/type:!preprint/);
  assert.match(e.query,/ISSN:"1469-493X"/);assert.match(e.query,/ NOT SRC:PPR$/);
  assert.match(p.query,/"open access"\[filter\]/);assert.match(p.query,/french\[la\]/);
  assert.match(p.query,/"1469-493X"\[issn\]/);assert.match(p.query,/ NOT preprint\[filter\]$/);
  for(const t of [a,e,p])assert.ok(t.notes.some(n=>/Cochrane Database of Systematic Reviews/.test(n)),t.source);
  assert.ok(toEuropePmc(ebola).notes.some(n=>/medRxiv/.test(n)),'preprints included, medRxiv\'s among them, and said');
});

test('SciELO, LILACS and the Cochrane Library are searched by hand (2026-11-30)',()=>{
  const s=toHandSearch(ebola,'scielo'),l=toHandSearch(ebola,'lilacs'),c=toHandSearch(ebola,'cochrane-library');
  assert.ok(s.url.startsWith(SCIELO_SEARCH+'?'));assert.equal(params(s.url).q,s.query);
  assert.ok(l.url.startsWith(LILACS_SEARCH+'?'));assert.equal(params(l.url)['filter[db][]'],'LILACS');
  assert.ok(c.notes.some(n=>/paste the query/.test(n)));
  for(const t of [s,l,c])assert.ok(t.notes.some(n=>/by hand/.test(n)),t.source);
});

test('the query refuses what cannot be searched, the same for both sources',()=>{
  assert.equal(checkQuery({blocks:[{concept:'x',terms:[' ']}]}),'Add at least one concept with a term.');
  assert.match(checkQuery({...ebola,years:{from:2020,to:2014}}),/backwards/);
  assert.match(checkQuery({...ebola,language:'French'}),/not a language code/);
  assert.throws(()=>toOpenAlex({blocks:[]}),/at least one concept/);
  assert.throws(()=>toPmc({blocks:[]}),/at least one concept/);
});

test('Google Scholar: a link a person opens, in its own syntax, saying what it cannot apply',()=>{
  const t=toGoogleScholar({...ebola,exclude:['news'],years:{from:2014,to:2024},openAccessOnly:true});
  assert.equal(t.query,'(Ebola OR "Ebola virus disease") (bats OR "fruit bats") mining -news');
  assert.ok(t.url.startsWith(GOOGLE_SCHOLAR+'?'));
  assert.equal(params(t.url).as_ylo,'2014');assert.equal(params(t.url).as_yhi,'2024');
  assert.ok(t.notes.some(n=>/by hand/.test(n)));
  assert.ok(t.notes.some(n=>/no such filter/.test(n)));
});

test('Europe PMC: one query string, its filters clauses of it, full text unless narrowed',()=>{
  const t=toEuropePmc({...ebola,scope:'title-abstract',years:{from:2014,to:2024}});
  assert.equal(t.query,'TITLE_ABS:((Ebola OR "Ebola virus disease") AND (bats OR "fruit bats") AND mining) AND PUB_YEAR:[2014 TO 2024]');
  assert.ok(t.url.startsWith(EUROPE_PMC_SEARCH+'?'));
  assert.equal(params(t.url).query,t.query);
  assert.equal(params(t.url).format,'json');
  const wide=toEuropePmc({...ebola,years:{from:2014}});
  assert.equal(wide.query,'((Ebola OR "Ebola virus disease") AND (bats OR "fruit bats") AND mining) AND PUB_YEAR:[2014 TO *]');
  assert.ok(wide.notes.some(n=>/full text/.test(n)));
});

test('Europe PMC: excluded terms, open access, and a language under both its codes',()=>{
  const t=toEuropePmc({...ebola,exclude:['news'],openAccessOnly:true,language:'fr'});
  assert.match(t.query,/ NOT news\) AND OPEN_ACCESS:y AND LANG:\(fre OR fra\)$/);
  assert.match(toEuropePmc({...ebola,language:'en'}).query,/LANG:eng$/);
  const unknown=toEuropePmc({...ebola,language:'xx'});
  assert.doesNotMatch(unknown.query,/LANG/);
  assert.ok(unknown.notes.some(n=>/not applied in Europe PMC/.test(n)));
});

test('Global Index Medicus: a link a person opens, saying what to set there and what to watch for',()=>{
  const t=toGlobalIndexMedicus({...ebola,exclude:['news'],years:{from:2014,to:2024}});
  assert.equal(t.query,'(Ebola OR "Ebola virus disease") AND (bats OR "fruit bats") AND mining AND NOT news');
  assert.ok(t.url.startsWith(GLOBAL_INDEX_MEDICUS+'?'));
  assert.equal(params(t.url).q,t.query);
  assert.ok(t.notes.some(n=>/by hand/.test(n)));
  assert.ok(t.notes.some(n=>/Year range/.test(n)));
  assert.ok(t.notes.some(n=>/Created by AI/.test(n)));
});

test('MeSH headings beside the free text (2026-12-08): [mh] in PubMed and PubMed Central, KW: in Europe PMC, said absent elsewhere',()=>{
  const withMesh={blocks:[{...ebola.blocks[0],mesh:['Hemorrhagic Fever, Ebola']},ebola.blocks[1],ebola.blocks[2]]};
  assert.equal(toPmc(withMesh).query,'(Ebola OR "Ebola virus disease" OR "Hemorrhagic Fever, Ebola"[mh]) AND (bats OR "fruit bats") AND mining');
  assert.ok(toPmc(withMesh).notes.some(n=>/MeSH headings searched as \[mh\]/.test(n)));
  assert.equal(toEuropePmc(withMesh).query,'((Ebola OR "Ebola virus disease" OR KW:"Hemorrhagic Fever, Ebola") AND (bats OR "fruit bats") AND mining)');
  // Held to titles and abstracts, the heading stays a keyword, outside TITLE_ABS.
  assert.equal(toEuropePmc({...withMesh,scope:'title-abstract'}).query,
    '((TITLE_ABS:Ebola OR TITLE_ABS:"Ebola virus disease" OR KW:"Hemorrhagic Fever, Ebola") AND (TITLE_ABS:bats OR TITLE_ABS:"fruit bats") AND TITLE_ABS:mining)');
  assert.equal(toOpenAlex(withMesh).query,toOpenAlex(ebola).query);
  assert.ok(toOpenAlex(withMesh).notes.some(n=>/MeSH headings not applied: OpenAlex/.test(n)));
  assert.ok(!toOpenAlex(ebola).notes.some(n=>/MeSH/.test(n)),'no MeSH note where none was given');
  assert.ok(toGoogleScholar(withMesh).notes.some(n=>/MeSH headings not applied/.test(n)));
  // A concept with a heading and no free-text term is refused: OpenAlex would lose it, and unindexed works too.
  assert.match(checkQuery({blocks:[...withMesh.blocks,{concept:'place',terms:[],mesh:['Congo']}]}),/place has a MeSH heading and no free-text term/);
});
