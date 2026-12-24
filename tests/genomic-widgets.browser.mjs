import {test,expect} from './fixtures.mjs';

/** GENOMIC EPIDEMIOLOGY PHASE B WIDGETS IN THE STUDIO (Experiment 259):
 *  1. Sequence data Configure… previews QC summary, refuses FASTQ, applies FASTA; chained to Call mutations
 *     and Genetic distance, runs cleanly in Chromium with receipts and output tables.
 *  2. Phylogenetic tree Configure… previews the scale-barred Experiment-256 SVG phylogram, applies, runs,
 *     and opens the tree on a page of its own from the Inspector, beside Download tree (SVG) (0.236 item 2).
 */
const node=(id,type,x,params)=>({id,type,x,y:0,params:{label:id,...params}});
const edge=(from,to,port)=>({id:`${from}-${to}-${port}`,from,to,port});

// 180 bp synthetic aligned HIV-1 pol PR snippet (valid DNA, 3 isolates: 2 identical, 1 diverged)
const REF_SNIP='CCTCAGGTCACTCTTTGGCAACGACCCCTCGTCACAATAAAGATAGGGGGGCAACTAAAGGAAGCTCTATTAGATACAGGAGCAGATGATACAGTATTAGAAGAAATGAGTTTGCCAGGAAGATGGAAACCAAAAATGATAGGGGGAATTGGAGGTTTTATCAAAGTAAGACAGTATGAT';
const ISO_A=REF_SNIP;
const ISO_B=REF_SNIP;
const ISO_C=REF_SNIP.slice(0,30)+'AAAAAAAAAAAA'+REF_SNIP.slice(42);
const FASTA=`>ISO_A\n${ISO_A}\n>ISO_B\n${ISO_B}\n>ISO_C\n${ISO_C}\n`;

const NEWICK='((TipA:0.002,TipB:0.004):0.001,(TipC:0.003,TipD:0.005):0.002);';

test('Sequence data -> Call mutations -> Genetic distance configure and run in studio',async({page})=>{
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));
  },{
    nodes:[
      node('seq','sequence_input',0,{label:'Pol sequences'}),
      node('calls','call_mutations',280,{label:'Call mutations',referenceId:'hxb2-pol',ambiguousCodonPolicy:'strict-phased',band:64}),
      node('dist','genetic_distance',560,{label:'Genetic distance',metric:'tn93',ambiguityMode:'resolve',maxDistance:0.015,minOverlap:100,maskPreset:'none'}),
      node('out','table_output',840,{label:'Links table'}),
    ],
    edges:[
      edge('seq','calls','sequences'),
      edge('calls','dist','calls'),
      edge('dist','out','table'),
    ],
  });
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();

  // Open Sequence data Configure…
  const seqNode=page.locator('.react-flow__node[data-id="seq"]');
  await expect(async()=>{await seqNode.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  await page.locator('#configure-step').click();
  const dialog=page.locator('#sequence-dialog');
  await expect(dialog).toBeVisible();

  // FASTQ is refused and blocks Apply
  await dialog.locator('#seq-fasta').fill('@read1\nACGT\n+\nIIII\n');
  await dialog.locator('#seq-fasta').dispatchEvent('change');
  await expect(dialog).toContainText('FASTQ');
  await expect(page.locator('#config-apply')).toBeDisabled();

  // Valid FASTA previews 3 DNA sequences and enables Apply
  await dialog.locator('#seq-fasta').fill(FASTA);
  await dialog.locator('#seq-fasta').dispatchEvent('change');
  await expect(dialog).toContainText('3 DNA sequences');
  await expect(page.locator('#config-apply')).toBeEnabled();
  await page.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);

  // Run the full genomic workflow in Chromium (uses Rust/WASM sequence_align + genetic_distance kernels)
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});

  // Verify Call mutations receipt and View this table button
  await page.locator('.react-flow__node[data-id="calls"]').click();
  await expect(page.locator('#inspector-content .standard-result')).toContainText('Aligned 3 sequences to HIV-1 HXB2 pol');
  await expect(page.locator('#output-quick-look')).toBeVisible();

  // Verify Genetic distance receipt and limitation statement
  await page.locator('.react-flow__node[data-id="dist"]').click();
  await expect(page.locator('#inspector-content .standard-result')).toContainText('Genetic closeness is not proven transmission');
  await expect(page.locator('#output-quick-look')).toBeVisible();
});

test('Phylogenetic tree Configure… previews SVG phylogram and Inspector renders Download tree (SVG)',async({page})=>{
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));
  },{
    nodes:[
      node('tree','tree_input',0,{label:'Outbreak tree'}),
      node('out','table_output',280,{label:'Tip table'}),
    ],
    edges:[edge('tree','out','table')],
  });
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();

  const treeNode=page.locator('.react-flow__node[data-id="tree"]');
  await expect(async()=>{await treeNode.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  await page.locator('#configure-step').click();
  const dialog=page.locator('#tree-dialog');
  await expect(dialog).toBeVisible();

  await dialog.locator('#tree-text').fill(NEWICK);
  await dialog.locator('#tree-text').dispatchEvent('change');
  await dialog.locator('#tree-unit').selectOption('substitutions/site');
  await expect(dialog).toContainText('4 tips · rooted · phylogram');
  await expect(dialog.locator('.phylo-svg-preview svg')).toHaveCount(1);
  await page.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await treeNode.click();
  await expect(page.locator('#inspector-content .standard-result')).toContainText('Read a Newick phylogenetic tree with 4 tips');
  // NOT DRAWN IN THE INSPECTOR'S COLUMN (0.236 item 2): the whole tree opens in the full window, every tip named.
  await expect(page.locator('#inspector-content svg[aria-label$="tips)"]')).toHaveCount(0);
  await expect(page.locator('#download-phylo-svg')).toBeVisible();
  await page.locator('#inspector-content').getByRole('button',{name:'Open the whole tree'}).click();
  const whole=page.locator('#whole-tree-dialog');
  await expect(whole.locator('svg circle')).toHaveCount(4);
  await expect(whole.getByText(/^Distance from the root, substitutions\/site/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(whole).toBeHidden();
});

test('Gallery harvests Phylogenetic tree SVG phylogram when project writes towards Gallery',async({page})=>{
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.evaluate(({nodes,edges,nwk})=>{
    const key='phylo-gallery-demo/w1';
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));
    w.nodes=nodes;w.edges=edges;w.projectId='phylo-gallery-demo';w.workflowKey=key;delete w.exampleId;delete w.manifest;
    w.nodes[0].params.sourceText=nwk;
    w.nodes[0].params.branchUnit='substitutions/site';
    const proj={schema:'fieldwork/project/2',id:'phylo-gallery-demo',name:'Phylogeny gallery demo',subject:'Tree gallery check',
      targets:['gallery'],workflows:[key],createdAt:'2026-12-15T00:00:00.000Z',changedAt:'2026-12-15T00:00:00.000Z'};
    localStorage.setItem('fieldwork-projects-v1',JSON.stringify([proj]));
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all[key]=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));
  },{
    nodes:[
      node('tree','tree_input',0,{label:'Outbreak tree'}),
      node('out','table_output',280,{label:'Tip table'}),
    ],
    edges:[edge('tree','out','table')],
    nwk:NEWICK,
  });
  await page.goto('/');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});

  // Inspector Gallery section confirms the tree is harvested
  await page.locator('.react-flow__node[data-id="tree"]').click();
  await expect(page.locator('[data-gallery-mark="tree"]')).toContainText('The gallery takes its phylogenetic tree.');

  // Notes tab opens in Gallery view and renders the SVG phylogram figure
  await page.locator('[data-view="notes"]').click();
  // In the Notes tab: Results draws the tree too, in a tab of its own (0.236 item 2), and its panel is on the page.
  await expect(page.locator('#notes-view figure[data-figure="tree"] svg')).toHaveCount(1,{timeout:15000});
});

/** WHAT THE CANVAS OFFERS BEFORE THE FIRST RUN IS WHAT THE TREE GIVES (PR #60 review, 2026-12-16). A Chart wired to a
 *  Phylogenetic tree is configured before anything has run, from the columns the step says it will have. They were
 *  `tip`, `branch_length`, `depth` and `support`, and the table has `tip_id`, `depth` and `parent_support`: every
 *  binding made before the run named a column that never arrived. */
test('a Chart wired to a tree is offered the columns the tip table really has',async({page})=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));
  },{
    nodes:[node('tree','tree_input',0,{label:'Outbreak tree'}),node('chart','chart_output',280,{label:'Tips',figure:'bars'})],
    edges:[edge('tree','chart','records')],
  });
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  const chart=page.locator('.react-flow__node[data-id="chart"]');
  await expect(async()=>{await chart.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});})
    .toPass({timeout:30000});
  await page.locator('#configure-step').click();
  await expect(page.locator('#chart-key-column')).toBeVisible({timeout:15000});
  const offered=await page.locator('#chart-key-column option').allInnerTexts();
  const joined=offered.join(' ');
  expect(joined).toContain('tip_id');
  expect(joined).toContain('parent_support');
  expect(joined).not.toContain('branch_length');
});
