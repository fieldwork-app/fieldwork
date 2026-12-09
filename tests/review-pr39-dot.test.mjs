import test from 'node:test';
import assert from 'node:assert/strict';

/** A SECOND REVIEW OF PR #39, 2026-12-09, at 5c8b7d2: three findings, each from the review's own reproduction. */

test('two wide files appended keep their records apart, even with the same keys and different columns',async()=>{
  const {appendRows}=await import('../build/append-rows.js');
  const {wideRecords}=await import('../build/data-table.js');
  const wide=(cells)=>{const rows=Object.entries(cells).map(([measure,value])=>({key:{region:'North',measure},value}));
    return {kind:'data-table',keys:['region','measure'],valueField:'value',rows,rowCount:rows.length,missingValueCount:0,
      wide:{measureKey:'measure',subjectKeys:['region']}};};
  const out=appendRows(wide({cases:10,deaths:2}),wide({population:1000,eligible:400})).table;
  const records=wideRecords(out).records;
  assert.equal(records.length,2);
  assert.deepEqual({...records[0].values},{cases:10,deaths:2,population:null,eligible:null});
  assert.deepEqual({...records[1].values},{cases:null,deaths:null,population:1000,eligible:400});
});

const people=[['A',0,'yes',3],['B',1,'no',1],['C',2,'yes',4],['D',3,'no',1],['E',4,'yes',5],['F',5,'yes',9]];
const tableOf=(extra)=>{const rows=people.flatMap(([id,age,ill,dose])=>[{key:{id,ill,measure:'age'},value:age},
  {key:{id,ill,measure:'dose'},value:dose},...Object.entries(extra).map(([measure,value])=>({key:{id,ill,measure},value}))]);
  return {kind:'data-table',keys:['id','ill','measure'],valueField:'value',rows,rowCount:rows.length,missingValueCount:0,
    wide:{keys:['id','ill'],measureKey:'measure',subjectKeys:['id','ill']}};};

test('a file that already has a residual or fitted column is not given a second under the same name',async()=>{
  const {fitRegression,rowsOf,rowsWithResiduals,specFrom}=await import('../build/regression.js');
  const params={family:'linear',outcome:'age',exposure:{column:'dose',as:'numeric'},adjust:[],errors:'wald'};
  const table=tableOf({residual:99});
  const read=rowsOf(table);
  const r=fitRegression(read,specFrom(params));
  assert.throws(()=>rowsWithResiduals(table,read,r,'age','linear'),/already has a column "residual"/);
});

test('a logistic regression gives each row its residual: the case coded 1 or the control 0, less the fitted probability',async()=>{
  const {fitRegression,rowsOf,rowsWithResiduals,specFrom}=await import('../build/regression.js');
  const {wideRecords}=await import('../build/data-table.js');
  const params={family:'logistic',outcome:'ill',cases:['yes'],controls:['no'],exposure:{column:'age',as:'numeric'},adjust:[],errors:'wald'};
  const table=tableOf({});
  const read=rowsOf(table);
  const spec=specFrom(params);
  const r=fitRegression(read,spec);
  const records=wideRecords(rowsWithResiduals(table,read,r,'ill','logistic',spec)).records;
  for(const rec of records){
    const y=people.find(([id])=>id===rec.key.id)[2]==='yes'?1:0;
    assert.ok(Number.isFinite(rec.values.fitted));
    assert.ok(Math.abs(rec.values.residual-(y-rec.values.fitted))<1e-12,JSON.stringify(rec.values));
  }
});
