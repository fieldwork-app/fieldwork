import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

/** WHICH TIME A TIMELINE COULD ORDER BY, AS THE WORKED EXAMPLES CARRY IT (experiment 244, 2026-12-06).
 *
 *  The practitioner: a render could "focus on outputs and time stamp (timeline)". Three kinds of time are in the record:
 *  when a workflow ran (every run's write-up entry, tests/write-up.test.mjs), the period a source represents, and the
 *  dates of events in the data. This reads each example's bundle from its repository beside this one and holds the
 *  inventory to what experiment 244 records, so the record cannot drift from the examples quietly. A table an example
 *  fetches when it runs is not in its bundle, and is counted as fetched, not read. */
const catalog=JSON.parse(readFileSync(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples;
const ISO=/^\d{4}-\d{2}(-\d{2})?([T ].*)?$/;

function inventory(bundle){
  const payloads=bundle.payloads??{};
  const found={carried:0,fetched:0,isoDateColumns:new Set(),represents:new Set(),literatureSearches:0,otherTimeColumns:new Set()};
  for(const {document} of bundle.workflows){
    const nodes=document.nodes??document.workflow?.nodes??[];
    for(const node of nodes){
      const params={...node.params};
      if(params.data===undefined&&typeof params.dataRef==='string'&&payloads[params.dataRef]!==undefined)params.data=payloads[params.dataRef];
      if(node.type==='find_literature_for_terms')found.literatureSearches++;
      if(params.provenance?.represents)found.represents.add(String(params.provenance.represents));
      if(node.type==='table_input'){
        if(params.remote?.url)found.fetched++;else if(params.data!==undefined)found.carried++;
      }
      let table=params.data;
      if(typeof table==='string'){try{table=JSON.parse(table);}catch{continue;}}
      if(!Array.isArray(table?.rows))continue;
      const rows=table.rows.slice(0,200).map(r=>r&&typeof r.key==='object'?{...r.key}:r).filter(r=>r&&typeof r==='object');
      const columns=new Set(rows.flatMap(Object.keys));
      for(const column of columns){
        const values=rows.map(r=>r[column]).filter(v=>v!==null&&v!==undefined&&v!==''&&v!=='unk');
        if(!values.length)continue;
        if(values.filter(v=>typeof v==='string'&&ISO.test(v)).length>=0.8*values.length)found.isoDateColumns.add(column);
        // A TIME WRITTEN ANOTHER WAY: a month and day with no year, or a clock time.
        else if(values.filter(v=>typeof v==='string'&&(/^\d{1,2}\/\d{1,2}$/.test(v)||/^\d{1,2}:\d{2}\s?[AP]M$/i.test(v))).length>=0.8*values.length)
          found.otherTimeColumns.add(column);
      }
    }
  }
  return found;
}

// WHAT EXPERIMENT 244 RECORDS, 2026-12-06. Columns named are a floor: an example may carry more.
const recorded={
  'urn:fieldwork:example:mers-korea-2015':{isoDateColumns:['dt_onset','dt_report','dt_diag','dt_death'],represents:['2015']},
  'urn:fieldwork:example:syndromic-surveillance-2026':{isoDateColumns:['date','diagnosis_received']},
  'urn:fieldwork:example:oswego-1940':{isoDateColumns:[],otherTimeColumns:['Date of onset','Time of onset','Time of meal']},
  'urn:fieldwork:example:south-london-1854':{isoDateColumns:[],represents:['1854','1855']},
  'urn:fieldwork:example:open-access-epi-journals-2026':{literatureSearches:1},
  'urn:fieldwork:example:drc-ebola-2026':{literatureSearches:1},
  // Pinned the same day, and rebuilt as Vega-Lite's gallery: it carries the steps it takes from MERS, syndromic
  // surveillance, Oswego, South London, Salmonella, Nigeria and the DR Congo Ebola search, and with them their time.
  'urn:fieldwork:example:charts-from-the-worked-examples':{isoDateColumns:['dt_onset','date','diagnosis_received'],
    otherTimeColumns:['Date of onset'],represents:['2015'],literatureSearches:1},
  // Pinned 2026-12-13: West Africa Ebola genomic epidemiology carries daily isolate collection dates (`date`) and
  // weekly WHO case start dates (`week_start`); Africa HIVDR carries daily GenBank isolate dates (`collection_date`).
  'urn:fieldwork:example:west-africa-ebola-genomics-2014':{isoDateColumns:['date','week_start']},
  'urn:fieldwork:example:africa-hiv-drug-resistance-2025':{isoDateColumns:['collection_date']},
};

for(const example of catalog){
  const repo=example.repository.replace(/\/$/,'').split('/').pop();
  const bundle=new URL(`../../${repo}/fieldwork-project.json.gz`,import.meta.url);
  const skip=existsSync(bundle)?false:`${repo} is not checked out beside this repository.`;
  test(`the kinds of time ${example.title} carries are the ones recorded`,{skip},()=>{
    const found=inventory(JSON.parse(gunzipSync(readFileSync(bundle)).toString('utf8')));
    const want=recorded[example.id];
    // Every example's tables are either in its bundle or fetched when it runs.
    assert.ok(found.carried+found.fetched>0||example.id.includes('street-networks'),`${example.id}: no table at all`);
    if(!want){
      // AN EXAMPLE NOT LISTED CARRIES NO EVENT DATE IN ITS BUNDLE. One that gains some must be recorded above, and in 244.
      assert.deepEqual([...found.isoDateColumns],[],`${example.id} now carries event dates: record them in experiment 244`);
      return;
    }
    for(const column of want.isoDateColumns??[])assert.ok(found.isoDateColumns.has(column),`${example.id}: ${column} as a date`);
    if(want.isoDateColumns?.length===0)assert.deepEqual([...found.isoDateColumns],[]);
    for(const column of want.otherTimeColumns??[])assert.ok(found.otherTimeColumns.has(column),`${example.id}: ${column} written another way`);
    for(const period of want.represents??[])assert.ok(found.represents.has(period),`${example.id}: represents ${period}`);
    if(want.literatureSearches)assert.ok(found.literatureSearches>=want.literatureSearches,`${example.id}: a literature search`);
  });
}
