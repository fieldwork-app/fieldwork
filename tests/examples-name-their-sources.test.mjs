import test from 'node:test';
import assert from 'node:assert/strict';
import {WORKED_EXAMPLE_KEYS,EXAMPLE_TEMPLATES} from '../build/example-templates.js';

/** EVERY NODE AN EXAMPLE SHIPS DATA IN NAMES WHERE THE DATA CAME FROM (the worked-example audit's R1; four nodes left
 *  on 2026-12-07, closed in 0.220). A node that names its source can be rebuilt by fetching it; one that does not can be
 *  rebuilt only by copying the file. The audit's rule: a payload, and no sourceInfo, provenance, or published file
 *  offered with its credit. A drawn study area is reported apart, since it is redrawn rather than fetched. */
const PAYLOAD=['data','geometry','image','plate','table','rows','features'];
const carries=n=>PAYLOAD.some(k=>{const h=n.params?.[k];if(!h)return false;if(Array.isArray(h))return h.length>0;
  if(typeof h==='object')return Object.keys(h).length>0;return typeof h==='string'&&h.length>64;});
const names=n=>!!(n.params?.sourceInfo||n.params?.provenance||(n.params?.offered?.url&&n.params?.offered?.credit));

test('no shipped example carries data in a node that names no source',()=>{
  const unnamed=WORKED_EXAMPLE_KEYS.flatMap(key=>{const w=EXAMPLE_TEMPLATES[key]?.();
    return (w?.nodes??[]).filter(n=>n.type!=='study_area'&&carries(n)&&!names(n)).map(n=>`${key}: ${n.id} (${n.type})`);});
  assert.deepEqual(unnamed,[]);
});
