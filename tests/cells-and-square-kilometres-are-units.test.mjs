import test from 'node:test';
import assert from 'node:assert/strict';
import {unitIriFor} from '../build/ruleset-ui.js';

/** A COUNT OF CELLS AND AN AREA IN KM² ARE UNITS THE RULES KNOW (gis-2, 2026-12-25). Found building the Manila example's
 *  ninth workflow: Sample a raster over each hospital's circle writes how many cells hold a value, and the rules that turn
 *  them into a share and an area were refused, "cells is a number and states no unit", with "cells" typed as its unit. */
test('cells are a count, as houses and cases are',()=>{
  assert.equal(unitIriFor('cells'),'http://qudt.org/vocab/unit/NUM');
  assert.equal(unitIriFor('Cells'),'http://qudt.org/vocab/unit/NUM');
});
test('square kilometres are an area, however written',()=>{
  for(const said of ['km²','km2','square kilometres','square kilometers'])
    assert.equal(unitIriFor(said),'http://qudt.org/vocab/unit/KiloM2',said);
});
test('a word the rules do not know still has no unit',()=>{
  assert.equal(unitIriFor('share of the circle'),undefined);
});
