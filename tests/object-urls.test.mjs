import test from 'node:test';
import assert from 'node:assert/strict';
import {withObjectUrls,releaseObjectUrls} from '../build/object-urls.js';

/* A DRAFT'S PICTURES (review of PR #24, 2026-12-06). One malformed picture in a note stopped the whole draft from
 * drawing, and every picture a draft had shown was held, with its text, for as long as the page was open. */
const png=Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]).toString('base64');

test('a picture that does not decode is left as it was, and the draft still draws',()=>{
  const html=`<img src="data:image/png;base64,A"><img src="data:image/png;base64,${png}">`;
  const out=withObjectUrls(html);
  assert.match(out,/data:image\/png;base64,A"/,'the malformed one, untouched');
  assert.equal((out.match(/blob:/g)||[]).length,1,'the good one, from an object URL');
  releaseObjectUrls();
});

test('a picture is one object URL while the draft is open, and released when it closes',()=>{
  const html=`<img src="data:image/png;base64,${png}">`;
  const first=withObjectUrls(html),again=withObjectUrls(html);
  assert.equal(again,first,'a redraw reuses it');
  const revoked=[],revoke=URL.revokeObjectURL;
  URL.revokeObjectURL=url=>{revoked.push(url);revoke(url);};
  try{releaseObjectUrls();}finally{URL.revokeObjectURL=revoke;}
  assert.deepEqual(revoked,[first.match(/blob:[^"]+/)[0]]);
  assert.notEqual(withObjectUrls(html),first,'opened again, a new one');
  releaseObjectUrls();
});
