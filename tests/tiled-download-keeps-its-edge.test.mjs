/** CHECKED BEFORE THE PAUSE (2026-12-08, Gemini's duplicate-code review). Street network's panel moved from `downloadOSM`
 *  to `downloadOSMInTiles`, and the check `downloadOSM` made at its edge was not carried over: an area or margin that
 *  cannot be asked for was refused only after the public service's pause had started, so a typo cost a minute. The
 *  review's second point, that a timed-out request now reaches the panel in the browser's words, did not reproduce: the
 *  request tries the other instances and ends with its own sentence (docs/audits/code-review-2026-12-08.md). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {downloadOSMInTiles} from '../build/network-tiles.js';
import {networkDownloadStatus,resetNetworkPacing} from '../build/network-throttle.js';

const AREA={type:'Polygon',coordinates:[[[29.2,-1.66],[29.21,-1.66],[29.21,-1.65],[29.2,-1.65],[29.2,-1.66]]]};

test('a margin that cannot be asked for is refused before the pause starts',async()=>{
  resetNetworkPacing();
  await assert.rejects(downloadOSMInTiles(AREA,5000),/Download margin must be 0/);
  assert.equal(networkDownloadStatus().waitSeconds,0,'no pause spent on a request never made');
});
