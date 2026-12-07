import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

/* THE CHARTS EXAMPLE OPENS AS A GALLERY (the practitioner, 2026-12-06: "It does not look like a gallery. Looks like a
 * publication."). Its project named no target, so Draft opened as a publication, with nothing in it but its figures. */
const file=new URL('../../example-charts/fieldwork-project.json.gz',import.meta.url);
test('the charts example writes towards a gallery, so its draft opens as one',{skip:!existsSync(file)&&'example-charts is not checked out beside this repository.'},()=>{
  const bundle=JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
  assert.deepEqual(bundle.project.targets,['gallery']);
});
