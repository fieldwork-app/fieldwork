import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {ZipWriter,BlobWriter,TextReader} from '@zip.js/zip.js';
import {fetchHotExport} from '../build/health-facilities.js';

/** THE HDX EXPORT IS NAMED BY ITS DIGEST AS WELL AS ITS SIZE (2026-12-20). Found building the Ebola example's border
 *  workflow: a retrieval recorded the file's size and no sha256, so nobody could tell later whether the export read was
 *  the one the receipt describes. The digest is of the file as downloaded, the zip. */
test('the HDX export a retrieval reads is recorded with its sha256',async()=>{
  const writer=new ZipWriter(new BlobWriter('application/zip'));
  await writer.add('hotosm_xyz_health_facilities_points_geojson.geojson',new TextReader(JSON.stringify({type:'FeatureCollection',features:[]})));
  const zip=new Uint8Array(await (await writer.close()).arrayBuffer());
  const got=await fetchHotExport('XYZ',async()=>new Response(zip,{status:200}));
  assert.equal(got.bytes,zip.length);
  assert.equal(got.sha256,createHash('sha256').update(zip).digest('hex'));
});
