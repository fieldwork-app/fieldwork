import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

/* A DISTANCES TABLE KEEPS ITS COLUMNS (experiment 243, 0.217). Building the Kasenyi to Ntoroko trial, the road leg's
 * Table headed its distance "not yet checked": one row, and every pin carrying `on_imagery: not yet checked`, so the
 * results view guessed the table was long, took that column for the variable and spread its value into a heading. A
 * table that names the key of its one row per record is shown as it is stored, never spread by guessing. */
const bundle=async entry=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:[entry],bundle:true,write:false,platform:'node',format:'esm'});
  return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const core=await bundle('src/core.ts');
const viewer=await bundle('src/table-viewer.ts');
const P=(id,c,props)=>({id,attributes:props,coordinates:c});
const row=(from,to,distance)=>({id:from,attributes:{name:from,pair:'k-2',on_imagery:'not yet checked'},
  center:{id:to,attributes:{name:to,pair:'k-2',on_imagery:'not yet checked'}},distance,unit:'kilometres'});

test('a distances table names point_id as the key of its rows', ()=>{
  const t=core.distancesAsTable({rows:[row('kasenyi','ntoroko',38.28)]});
  assert.deepEqual(t.primaryKey,['point_id']);
});

test('one leg is shown with its own columns, the distance under its own name', ()=>{
  const t=core.distancesAsTable({rows:[row('kasenyi','ntoroko',38.28)]});
  const v=viewer.tableViewOf(t,'Across Lake Albert');
  assert.ok(v.columns.includes('distance'),v.columns.join(', '));
  assert.ok(!v.columns.includes('not yet checked'),v.columns.join(', '));
  assert.equal(v.rows[0].distance,38.28);
});
