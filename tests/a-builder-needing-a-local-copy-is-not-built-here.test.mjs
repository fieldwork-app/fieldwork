import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

// WHERE THE GOMA WORKBOOK IS ABSENT, as on CI (verify run 51620544626, 2026-12-24): the survey's workbook stays out of
// every repository, since its geopoint holds household positions, so its builder is named "not built here" like the
// NYC package's, never counted as a builder that cannot build.
test('the Goma survey builder, its workbook absent, is not built here and the gate holds', () => {
  const run=spawnSync(process.execPath,['scripts/export-validation-fixture.mjs','--dry-run','--only=survey-design-goma-001'],
    {encoding:'utf8',env:{...process.env,GOMA_XLSX:'/nonexistent/ECVGoma2022_clean_data_final.xlsx'}});
  assert.equal(run.status,0,run.stderr);
  assert.match(run.stdout,/survey-design-goma-001 not built here/);
});
