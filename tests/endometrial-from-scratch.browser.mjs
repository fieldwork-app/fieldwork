import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {performManual} from './manual-runner.mjs';

/** ENDOMETRIAL CANCER IN LOS ANGELES, 1976, FROM AN EMPTY CANVAS, by performing the example's own manual (R5 of the
 *  worked-example audit). Four steps: the 63 matched sets with their data dictionary, the design declared, the matched
 *  two-by-two, and the table it makes. Both files are chosen from the checkout beside this one, as a person chooses
 *  them after downloading the repository. */
test.use({serviceWorkers:'block'});

const REPO=new URL('../../example-1976-los-angeles-endometrial/',import.meta.url);
const MANUAL=new URL('manual.json',REPO);
const skip=existsSync(MANUAL)?false:'example-1976-los-angeles-endometrial is not checked out beside this repository.';

test('endometrial cancer in Los Angeles, built by following the manual',async({page})=>{test.skip(!!skip,skip);
  test.setTimeout(300_000);
  const manual=JSON.parse(readFileSync(MANUAL,'utf8'));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  for(const [index,workflow] of manual.workflows.entries()){
    await performManual(page,workflow,{repo:REPO});
    await page.screenshot({path:`test-results/endometrial-${index+1}.png`});
  }
  // WHAT THE MANUAL BUILT IS WHAT THE EXAMPLE PINS, setting for setting: the point of a rebuild is that every parameter
  // the published project carries was reachable from its own panel. What the file read leaves behind is not a setting --
  // the rows themselves, the digests they are stored under, and the column descriptions the dictionary proposes.
  const made=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
  const carried=['data','dataRef','sourceRef','dictionaryRef','columns','provenance'];
  const settings=params=>Object.fromEntries(Object.entries(params).filter(([k])=>!carried.includes(k)));
  const pinned=JSON.parse(gunzipSync(readFileSync(new URL('fieldwork-project.json.gz',REPO))).toString());
  for(const node of pinned.workflows[0].document.nodes){
    const built=made.nodes.filter(n=>n.type===node.type);
    expect(built,`one ${node.type} was built`).toHaveLength(1);
    expect(settings(built[0].params),`the ${node.type} the manual built`).toEqual(settings(node.params));
  }
  expect(made.edges.map(e=>e.port).sort()).toEqual(pinned.workflows[0].document.edges.map(e=>e.port).sort());

  await page.locator('#storage-status').click();
  const block=page.locator('.project-view-block').filter({hasText:'Endometrial cancer, Los Angeles'}).first();
  await expect(block).toContainText(`${manual.workflows.length} workflow`);
});
