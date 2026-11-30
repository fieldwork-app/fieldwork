import {test,expect} from './fixtures.mjs';

// A stubbed network reaches the real service through the service worker in WebKit unless it is blocked.
test.use({serviceWorkers:'block'});

/** EVERY KEY WITH A CHECK HAS ITS BUTTON (the practitioner, 2026-11-29, on the Credentials dialog: "Perhaps all
 *  credentials in the credentials file should have a check button like supabase"). OpenAlex refusing a key it does not
 *  know, and Semantic Scholar's request failing where the page cannot read why, each said in words; a provider with no
 *  check has no button. */
test('OpenAlex and Semantic Scholar keys are checked on the spot; a provider without a check has no button',async({page})=>{
  await page.route('https://api.openalex.org/rate-limit',route=>route.fulfill({status:401,contentType:'application/json',
    headers:{'access-control-allow-origin':'*'},body:'{"error":"Invalid or missing API key"}'}));
  await page.route(/api\.semanticscholar\.org\/graph/,route=>route.request().headers()['x-api-key']?route.abort('failed')
    :route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"data":[]}'}));
  await page.goto('/?example=blank');
  await page.locator('#credentials-button').click();
  await page.locator('#credential-new').click();
  const add=async(ref,provider,origin)=>{
    await page.locator('#credential-ref').fill(ref);await page.locator('#credential-provider').fill(provider);
    await page.locator('#credential-origin').fill(origin);await page.locator('#credential-secret').fill('test-value');
    await page.locator('#credential-add').click();};
  await add('openalex','openalex','https://api.openalex.org');
  await add('semantic-scholar','semantic-scholar','https://api.semanticscholar.org');
  await add('basemaps','carto','https://basemaps.cartocdn.com');
  const row=ref=>page.locator('#credential-list > div').filter({hasText:`(${ref})`});
  await expect(row('basemaps').locator('button',{hasText:/^Check/})).toHaveCount(0);
  await row('openalex').locator('button',{hasText:/^Check/}).click();
  await expect(row('openalex').locator('.field-check')).toContainText('OpenAlex answered 401: it does not know this key');
  await row('semantic-scholar').locator('button',{hasText:/^Check/}).click();
  await expect(row('semantic-scholar').locator('.field-check')).toContainText('answered without this key but not with it, three times, so it most likely refused the key',{timeout:15000});
  await page.locator('#credential-dialog').screenshot({path:'test-results/credential-checks.png'});
});
