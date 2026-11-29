import test from 'node:test';
import assert from 'node:assert/strict';
import {toOpenAlex,toSemanticScholar,toGoogleScholar,toEuropePmc,toGlobalIndexMedicus,checkQuery,OPENALEX_WORKS,SEMANTIC_SCHOLAR_BULK,GOOGLE_SCHOLAR,EUROPE_PMC_SEARCH,GLOBAL_INDEX_MEDICUS} from '../build/literature-query.js';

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

test('full text by default; titles and abstracts when asked; Semantic Scholar says it searched only those',()=>{
  const narrow={...ebola,scope:'title-abstract'};
  assert.equal(params(toOpenAlex(narrow).url)['search.title_and_abstract'],toOpenAlex(narrow).query);
  assert.equal(params(toOpenAlex(narrow).url).search,undefined);
  assert.ok(toSemanticScholar(ebola).notes.some(n=>/does not search full text/.test(n)));
  assert.ok(!toSemanticScholar(narrow).notes.some(n=>/does not search full text/.test(n)));
});

test('Semantic Scholar: the bulk search, | for OR and + for AND',()=>{
  const t=toSemanticScholar(ebola);
  assert.equal(t.query,'(Ebola | "Ebola virus disease") + (bats | "fruit bats") + mining');
  assert.ok(t.url.startsWith(SEMANTIC_SCHOLAR_BULK+'?'),'the relevance search ignores operators');
  assert.match(params(t.url).fields,/externalIds/);
});

test('an excluded term: NOT in OpenAlex, where a minus sign excludes nothing; a minus in Semantic Scholar',()=>{
  const q={...ebola,exclude:['news','trade press']};
  assert.equal(toOpenAlex(q).query,'(Ebola OR "Ebola virus disease") AND (bats OR "fruit bats") AND mining NOT (news OR "trade press")');
  assert.equal(toSemanticScholar(q).query,'(Ebola | "Ebola virus disease") + (bats | "fruit bats") + mining -news -"trade press"');
});

test('what a person types never becomes an operator',()=>{
  const q={blocks:[{concept:'x',terms:['NOT','non-communicable','"quoted"','fish*','  ']}]};
  assert.equal(toOpenAlex(q).query,'("NOT" OR "non-communicable" OR quoted OR "fish*")');
  assert.equal(toSemanticScholar(q).query,'(NOT | "non-communicable" | quoted | "fish*")');
});

test('years: OpenAlex as two comparisons, Semantic Scholar as a range, open-ended either way',()=>{
  assert.equal(params(toOpenAlex({...ebola,years:{from:2014,to:2020}}).url).filter,'publication_year:>2013,publication_year:<2021');
  assert.equal(params(toSemanticScholar({...ebola,years:{from:2014,to:2020}}).url).year,'2014-2020');
  assert.equal(params(toSemanticScholar({...ebola,years:{from:2014}}).url).year,'2014-');
  assert.equal(params(toSemanticScholar({...ebola,years:{to:2020}}).url).year,'-2020');
  assert.equal(params(toSemanticScholar({...ebola,years:{from:2019,to:2019}}).url).year,'2019');
});

test('open access is two different tests, and each translation says which it applied',()=>{
  const q={...ebola,openAccessOnly:true};
  const a=toOpenAlex(q),s=toSemanticScholar(q);
  assert.match(params(a.url).filter,/open_access\.is_oa:true/);
  assert.ok(s.url.endsWith('&openAccessPdf'),'a flag that takes no value');
  assert.ok(a.notes.some(n=>/open-access status/.test(n)));
  assert.ok(s.notes.some(n=>/public PDF/.test(n)));
});

test('a filter one source lacks is said to apply to the other only',()=>{
  const q={...ebola,language:'fr'};
  assert.match(params(toOpenAlex(q).url).filter,/language:fr/);
  const s=toSemanticScholar(q);
  assert.equal(params(s.url).language,undefined);
  assert.ok(s.notes.some(n=>/OpenAlex only/.test(n)));
});

test('the query refuses what cannot be searched, the same for both sources',()=>{
  assert.equal(checkQuery({blocks:[{concept:'x',terms:[' ']}]}),'Add at least one concept with a term.');
  assert.match(checkQuery({...ebola,years:{from:2020,to:2014}}),/backwards/);
  assert.match(checkQuery({...ebola,language:'French'}),/not a language code/);
  assert.throws(()=>toOpenAlex({blocks:[]}),/at least one concept/);
  assert.throws(()=>toSemanticScholar({blocks:[]}),/at least one concept/);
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
