/** A WORKFLOW FILE IMPORTED, AND WAITED FOR UNTIL IT IS APPLIED (0.218). Choosing a file starts an import that reads,
 *  validates and stores it before the canvas holds it; a test that pressed Run straight after ran the workflow before
 *  it (rule-editor on Verify on WebKit, 2026-12-06: "Ready to run" 45 s after Run). The page counts each import it has
 *  applied on html[data-imported]; this waits for the count to move. */
export async function importWorkflow(page,workflow,name='workflow.json'){
  const before=await page.evaluate(()=>Number(document.documentElement.dataset.imported??0));
  await page.locator('#workflow-file').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(typeof workflow==='string'?workflow:JSON.stringify(workflow))});
  await page.waitForFunction(b=>Number(document.documentElement.dataset.imported??0)>b,before,{timeout:60000});
}

/** THE SAME WAIT, FOR A FILE ALREADY ON DISK — an export this test downloaded, imported back. Given a path, because
 *  `setInputFiles` takes one and the workflow's bytes are gzipped on disk rather than held as JSON here. */
export async function importWorkflowFile(page,path){
  const before=await page.evaluate(()=>Number(document.documentElement.dataset.imported??0));
  await page.locator('#workflow-file').setInputFiles(path);
  await page.waitForFunction(b=>Number(document.documentElement.dataset.imported??0)>b,before,{timeout:60000});
}
