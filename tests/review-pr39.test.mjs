import test from 'node:test';
import assert from 'node:assert/strict';

/** GEMINI'S REVIEW OF PR #39, 2026-12-09: each finding in JavaScript, from the review's own reproduction. The kernel's
 *  findings (two islands, the lists' room, an area with no outline, z with no spread) are tested in Rust. */

test('a group\'s value beside each record of a wide file keeps the records whole',async()=>{
  const {groupTable}=await import('../build/group-table.js');
  const {wideRecords}=await import('../build/data-table.js');
  const row=(region,id,measure,value)=>({key:{region,id,measure},value});
  const wide={kind:'data-table',keys:['region','id','measure'],valueField:'value',rowCount:4,missingValueCount:0,
    wide:{measureKey:'measure',subjectKeys:['region','id']},
    rows:[row('North','1','cases',10),row('North','1','deaths',2),row('North','2','cases',20),row('North','2','deaths',4)]};
  const out=groupTable(wide,{by:['region'],aggregate:'mean',beside:true}).table;
  const records=wideRecords(out).records;
  // Two records, as went in; each with its own columns and, beside them, its region's mean of each.
  assert.equal(records.length,2);
  assert.deepEqual(out.wide.subjectKeys,['region','id']);
  const first=records.find(r=>r.key.id==='1');
  assert.equal(first.values.cases,10);
  assert.equal(first.values.deaths,2);
  assert.equal(first.values['mean of cases within region'],15);
  assert.equal(first.values['mean of deaths within region'],3);
  // One column chosen: only its mean is put beside.
  const one=wideRecords(groupTable(wide,{by:['region'],aggregate:'mean',total:'cases',beside:true}).table).records;
  assert.equal(one.length,2);
  assert.equal(one[0].values['mean of cases within region'],15);
  assert.equal(one[0].values['mean of deaths within region'],undefined);
});

test('an area with no outline is left out, never given a neighbour half the Earth away',async()=>{
  const {spatialAutocorrelation}=await import('../build/spatial-autocorrelation.js');
  const square=(x,y)=>({type:'Polygon',coordinates:[[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x,y]]]});
  const features=[['a',square(0,0),1],['b',square(1,0),5],['c',square(2,0),2],['d',undefined,9]]
    .map(([id,geometry,y])=>({id,name:id,geometry,properties:{y}}));
  const r=spatialAutocorrelation({features,sites:[]},{measure:'value',valueField:'y',shuffles:0,seed:1});
  assert.equal(r.areas,3);
  assert.deepEqual(r.islands,[]);
  assert.deepEqual(r.excluded,[{name:'d',why:'no outline'}]);
  assert.ok(!r.local.some(a=>a.id==='d'));
});

test('a concept with no term and no heading is not said to have a MeSH heading',async()=>{
  const {checkQuery}=await import('../build/literature-query.js');
  const why=checkQuery({blocks:[{concept:'Population',terms:['children']},{concept:'Outcome',terms:[]}]});
  assert.ok(!/MeSH/.test(why??''),why);
  // A heading and no term is still asked for a term.
  assert.match(checkQuery({blocks:[{concept:'Population',terms:['children']},{concept:'Outcome',terms:[],mesh:['Measles']}]}),
    /Outcome has a MeSH heading and no free-text term/);
});

test('a negative difference is rounded as a positive one of the same size',async()=>{
  const {regressionsSentence}=await import('../build/regression.js');
  const e={term:'x',ratio:-15.2345,lower:-17.2345,upper:-13.2345};
  const models=[{column:'x',result:{family:'linear',estimates:[e],adjustedFor:[],rows:{used:10}}}];
  const said=regressionsSentence(models,{family:'linear',outcome:'y',exposure:{column:'x',as:'numeric'},adjust:[]});
  assert.match(said,/-15\.2 \(-17\.2 to -13\.2\)/,said);
});
