import test from 'node:test';
import assert from 'node:assert/strict';
import {shownRows,dataTableMarkup} from '../build/data-table-ui.js';

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const table=(keys,rows,extra={})=>({kind:'data-table',keys,valueField:'cases',rows:rows.map(([k,v])=>({key:k,value:v})),rowCount:rows.length,missingValueCount:0,...extra});
const bodyRows=html=>((html.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1]??'').match(/<tr/g)??[]).length;

/** THE PREVIEW'S ROW COUNT IS THE RENDERER'S (PR 10's review): a district-by-year table kept wide one row per year was
 *  offered "All 2" in Configure, and showed two of twelve districts, where Results drew a cross-tab of twelve. */
test('shownRows counts what dataTableMarkup draws, whichever shape it chooses',()=>{
  const districts=Array.from({length:12},(_,i)=>`D${i+1}`);
  const byYear=table(['district','year'],districts.flatMap((d,i)=>[[{district:d,year:'2024'},i],[{district:d,year:'2025'},i+1]]),
    {wide:{measureKey:'district',subjectKeys:['year']}});
  const threeKeys=table(['country','district','year'],[[{country:'A',district:'x',year:'2024'},1],[{country:'A',district:'y',year:'2024'},2],
    [{country:'B',district:'z',year:'2025'},3]]);
  const oneKey=table(['district'],districts.map((d,i)=>[{district:d},i]));
  for(const [name,t] of [['district by year, kept wide by year',byYear],['three keys',threeKeys],['one key',oneKey]])
    for(const totals of [false,true])
      assert.equal(shownRows(t,totals),bodyRows(dataTableMarkup(t,esc,{assertTotals:totals,limit:10_000})),`${name}, totals ${totals}`);
  // THE READING DECIDES WHICH KEY GOES ACROSS (review of #8): district is declared the measure, so the cross-tab puts the
  // twelve districts across and draws the two years as rows, as the wide frame and Configure do.
  assert.equal(shownRows(byYear),2,'the two years, with the twelve districts across');
});

/** A SEARCH KEEPS THE TABLE'S SHAPE (2026-11-29, the long-table sweep): typing in Results' search dropped a wide table to
 *  its stored long rows, one per county and measure, with "measure" and "value" as columns nobody's file had. The rows
 *  that match are the wide rows whose label, attributes or values hold the search. */
test('a search over a wide table shows the matching wide rows, never the long ones',()=>{
  const counties=table(['county','measure'],[[{county:'Alpha',measure:'total'},100],[{county:'Alpha',measure:'male'},48],
    [{county:'Beta',measure:'total'},200],[{county:'Beta',measure:'male'},99]],{wide:{measureKey:'measure',subjectKeys:['county']}});
  const html=dataTableMarkup(counties,esc,{query:'beta'});
  const head=(html.match(/<thead>([\s\S]*?)<\/thead>/)?.[1]??'');
  assert.match(head,/total/);assert.match(head,/male/);
  assert.doesNotMatch(head,/>measure</);assert.doesNotMatch(head,/>cases</);
  assert.equal(bodyRows(html),1,'Beta only');
  assert.match(html,/Beta/);assert.doesNotMatch(html,/Alpha/);
  // A value is searched too, as it is shown.
  assert.equal(bodyRows(dataTableMarkup(counties,esc,{query:'99'})),1);
});

/** PR #14'S REVIEW: A SEARCH FILTERS WHAT IS SHOWN, AND ONLY BY WHAT IS SHOWN. Searching an undeclared two-key table
 *  turned its grid of districts-as-columns into a frame of districts-as-rows, whose column names no longer matched the
 *  table's suppression, so a masked count appeared as a number; and a hidden value could decide whether its row
 *  matched, which tells a reader something about it. */
const suppressAlpha={suppress:{below:5,columns:['Alpha'],reason:'confidentiality'}};
test('a search keeps the grid it searches, and a masked count stays masked',()=>{
  const t=table(['measure','district'],[[{measure:'Cases',district:'Alpha'},3],[{measure:'Cases',district:'Beta'},40],
    [{measure:'Cases',district:'Gamma'},41],[{measure:'Share',district:'Alpha'},7],[{measure:'Share',district:'Beta'},60],
    [{measure:'Share',district:'Gamma'},33]]);
  const before=dataTableMarkup(t,esc,{present:suppressAlpha});
  // "a" is in every label either way: before the fix the search chose districts as rows, and Alpha's masked 3 was shown.
  const after=dataTableMarkup(t,esc,{present:suppressAlpha,query:'a'});
  const heads=html=>(html.match(/<thead>([\s\S]*?)<\/thead>/)?.[1]??'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  assert.equal(heads(after).split(' ')[0],heads(before).split(' ')[0],'the same row heading');
  assert.match(heads(after),/Alpha/,'the districts stay the columns');
  assert.doesNotMatch(after.replace(/<[^>]+>/g,' '),/(^|\s)3(\s|$)/,'the masked count is not shown');
  assert.equal(bodyRows(after),2,'Cases and Share, as drawn');
});
test('a hidden value never makes its row match a search',()=>{
  const t=table(['district','measure'],[[{district:'North',measure:'Cases'},3],[{district:'North',measure:'Share'},38],
    [{district:'South',measure:'Cases'},90],[{district:'South',measure:'Share'},62]],{wide:{measureKey:'measure',subjectKeys:['district']}});
  const present={suppress:{below:5,columns:['Cases'],reason:'confidentiality'},pairs:[{count:'Cases',percent:'Share'}]};
  assert.equal(bodyRows(dataTableMarkup(t,esc,{present,query:'3'})),0,'North\'s hidden 3 does not match');
  assert.equal(bodyRows(dataTableMarkup(t,esc,{present,query:'38'})),0,'nor its withheld share');
  assert.equal(bodyRows(dataTableMarkup(t,esc,{present,query:'90'})),1,'a shown value does');
  assert.equal(bodyRows(dataTableMarkup(t,esc,{present,query:'north'})),1,'and a label does');
});
