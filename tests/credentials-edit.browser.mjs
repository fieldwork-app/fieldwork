import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** EDIT A CREDENTIAL (the practitioner, 2026-11-30: "any credential can be edited using an Edit button ... the data for
 *  that credential item are loaded into the form below it ... The user will still have to enter his or her API key. The
 *  Add and Activate should change to Update and Activate during an Edit"). Made-up keys only. */
const add=async(page,{ref,provider,origin,label,secret})=>{
  await page.locator('#credential-ref').fill(ref);await page.locator('#credential-provider').fill(provider);
  await page.locator('#credential-origin').fill(origin);await page.locator('#credential-label').fill(label??'');
  await page.locator('#credential-secret').fill(secret);await page.locator('#credential-add').click();
};
test('Edit loads a credential into the form, asks for its key again, and updates it in place',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');await page.locator('#credentials-button').click();await page.locator('#credential-new').click();
  await add(page,{ref:'openalex',provider:'openalex',origin:'https://api.openalex.org',label:'OpenAlex',secret:'made-up-key-1'});
  await add(page,{ref:'carto',provider:'carto',origin:'https://basemaps.cartocdn.com',label:'CARTO Basemaps',secret:'made-up-key-2'});
  const add_=page.locator('#credential-add');
  await expect(add_).toHaveText('Add and activate');
  await page.getByRole('button',{name:'Edit carto'}).click();
  await expect(page.locator('#credential-ref')).toHaveValue('carto');
  await expect(page.locator('#credential-provider')).toHaveValue('carto');
  await expect(page.locator('#credential-origin')).toHaveValue('https://basemaps.cartocdn.com');
  await expect(page.locator('#credential-label')).toHaveValue('CARTO Basemaps');
  await expect(page.locator('#credential-secret'),'the key is never shown').toHaveValue('');
  await expect(add_).toHaveText('Update and activate');
  await expect(page.locator('#credential-edit-legend')).toHaveText('Edit carto');
  // THE KEY IS TYPED AGAIN: updating without it is refused, and nothing changes.
  await page.locator('#credential-label').fill('CARTO, renamed');await add_.click();
  await expect(page.locator('#credential-error')).toContainText('Enter the API key again');
  await expect(page.locator('#credential-list')).toContainText('CARTO Basemaps');
  await page.locator('#credential-secret').fill('made-up-key-3');await add_.click();
  await expect(page.locator('#credential-list')).toContainText('CARTO, renamed');
  await expect(page.locator('#credential-list')).not.toContainText('CARTO Basemaps');
  await expect(page.locator('#credential-list > div')).toHaveCount(2);
  await expect(add_).toHaveText('Add and activate');
  // A NEW REFERENCE IN AN EDIT REPLACES THE ENTRY, NOT ADDS ONE.
  await page.getByRole('button',{name:'Edit openalex'}).click();
  await page.locator('#credential-ref').fill('openalex-polite');await page.locator('#credential-secret').fill('made-up-key-4');await add_.click();
  await expect(page.locator('#credential-list > div')).toHaveCount(2);
  await expect(page.locator('#credential-list')).toContainText('openalex-polite');
  // CANCEL leaves everything as it was.
  await page.getByRole('button',{name:'Edit carto'}).click();await page.locator('#credential-cancel-edit').click();
  await expect(add_).toHaveText('Add and activate');await expect(page.locator('#credential-ref')).toHaveValue('');
  expect(errors).toEqual([]);
});
