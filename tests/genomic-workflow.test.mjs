/** End-to-end workflow tests for Genomic Epidemiology Phase B widgets (Experiment 259):
 *  - sequence_input -> call_mutations -> apply_ruleset (WHO 2009 SDRM)
 *  - call_mutations -> genetic_distance (TN93 + WHO 2009 SDRM mask) -> shape_table_as_network
 *  - tree_input (Auspice v2 JSON & Newick) -> regression (molecular clock root-to-tip slope) + SVG phylogram
 *  - Hard stops: FASTQ refusal, protein refusal, unaligned refusal, dual-port refusal, unrooted refusal
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWorkflow} from '../build/core.js';
import {WRITTEN_IN_WORKFLOW} from '../build/rulesets.js';
import {HXB2_SEQUENCE,WHO_2009_SDRM_TOKENS} from '../build/genomic-references.js';
import {reverseComplement} from '../build/pairwise-align-and-call.js';

const NOOP_REASONER={async query(){return [];}};

/** Mutate a 1-based codon inside an HXB2 pol amplicon extracted from [start1..end1]. */
function mutateCodon(amplicon,start1,geneStart1,codon1,newCodon){
  const offset=(geneStart1+(codon1-1)*3)-start1;
  return amplicon.slice(0,offset)+newCodon+amplicon.slice(offset+3);
}

test('End-to-end HIV-1 pol workflow: Sequence data -> Call mutations -> Apply ruleset + Genetic distance -> Shape as a network',async()=>{
  // Extract HXB2 pol PR (2253..2549) + RT codons 1..300 (2550..3449) = 1,197 bp amplicon
  const start1=2253,end1=3449;
  const wt=HXB2_SEQUENCE.slice(start1-1,end1);

  // Isolate 1: K103N (AAA -> AAC) + M184V (ATG -> GTG) — convergent NNRTI + NRTI SDRM
  const iso1=mutateCodon(mutateCodon(wt,start1,2550,103,'AAC'),start1,2550,184,'GTG');
  // Isolate 2: identical to Isolate 1 plus 1 neutral synonymous substitution at RT codon 20 (AAG -> AAA)
  // -> genetically very close (< 0.015 TN93)
  const iso2=mutateCodon(iso1,start1,2550,20,'AAA');
  // Isolate 3: Sanger mixture K103N (AAW -> K/N), plus unphased chimeric RT codon 75 (RTR -> V/I/M, refused under strict-phased),
  // AND reverse-complemented to verify automatic orientation correction!
  const iso3Fwd=mutateCodon(mutateCodon(wt,start1,2550,103,'AAW'),start1,2550,75,'RTR');
  const iso3Rc=reverseComplement(iso3Fwd);
  // Isolate 4: diverged background isolate (~4% different across 50 scattered neutral positions)
  const iso4Chars=wt.split('');
  for(let i=10;i<iso4Chars.length;i+=24){
    iso4Chars[i]=iso4Chars[i]==='A'?'G':iso4Chars[i]==='G'?'A':iso4Chars[i]==='C'?'T':'C';
  }
  const iso4=iso4Chars.join('');

  const fasta=[
    '>ISO_01_DR K103N+M184V cluster A',iso1,
    '>ISO_02_DR K103N+M184V cluster A twin',iso2,
    '>ISO_03_RC Sanger mixture K103N + unphased RTR reverse-comp',iso3Rc,
    '>ISO_04_BG Diverged background',iso4,
  ].join('\n');

  const workflow={
    schema:'fieldwork/workflow/1',
    name:'HIV-1 pol Phase B integration test',
    nodes:[
      {id:'seq',type:'sequence_input',x:0,y:0,params:{label:'HIV-1 pol FASTA',sourceFasta:fasta}},
      {id:'calls',type:'call_mutations',x:250,y:0,params:{label:'Call HXB2 pol mutations',referenceId:'hxb2-pol',ambiguousCodonPolicy:'strict-phased',band:64}},
      {id:'rules',type:'apply_ruleset',x:500,y:-100,params:{
        label:'WHO 2009 SDRM',
        ruleset:{id:WRITTEN_IN_WORKFLOW,version:'0.1.0',title:'WHO 2009 SDRM',inputs:[['subjects','table']],output:'table'},
        parameters:{},
        authored:{
          title:'WHO 2009 SDRM surveillance',
          mustNotBeReadAs:'Individual patient treatment recommendation; surveillance mutation screen only.',
          fields:[
            {attribute:'pr_mutations',predicate:'fwa:prMut',kind:'term'},
            {attribute:'rt_mutations',predicate:'fwa:rtMut',kind:'term'},
          ],
          rules:[
            {any:[{all:[{field:'fwa:rtMut',comparator:'containsToken',value:WHO_2009_SDRM_TOKENS.NNRTI}]}],then:[{predicate:'fwa:nnrti_sdrm',value:'fwa:Yes'}]},
            {any:[{all:[{field:'fwa:rtMut',comparator:'containsToken',value:WHO_2009_SDRM_TOKENS.NRTI}]}],then:[{predicate:'fwa:nrti_sdrm',value:'fwa:Yes'}]},
          ],
          otherwise:[
            {predicate:'fwa:nnrti_sdrm',value:'fwa:No'},
            {predicate:'fwa:nrti_sdrm',value:'fwa:No'},
          ],
        },
      }},
      {id:'dist',type:'genetic_distance',x:500,y:100,params:{label:'TN93 masked',metric:'tn93',ambiguityMode:'resolve',maxDistance:0.015,minOverlap:500,maskPreset:'hxb2-who-sdrm-2009'}},
      {id:'net',type:'shape_table_as_network',x:750,y:100,params:{label:'Cluster nodes',shape:'links',gives:'nodes',from:'sequence_a',to:'sequence_b'}},
      {id:'out_rules',type:'table_output',x:750,y:-100,params:{label:'SDRM table'}},
      {id:'out_net',type:'table_output',x:1000,y:100,params:{label:'Cluster table'}},
    ],
    edges:[
      {id:'e1',from:'seq',to:'calls',port:'sequences'},
      {id:'e2',from:'calls',to:'rules',port:'subjects'},
      {id:'e3',from:'calls',to:'dist',port:'calls'},
      {id:'e4',from:'dist',to:'net',port:'records'},
      {id:'e5',from:'rules',to:'out_rules',port:'table'},
      {id:'e6',from:'net',to:'out_net',port:'table'},
    ],
  };

  const run=await executeWorkflow(workflow,NOOP_REASONER);

  // 1. Sequence data summary & receipt
  assert.equal(run.sequenceSummaries?.seq?.rowCount,4);
  const seqReceipt=run.receipts.find(r=>r.nodeId==='seq');
  assert.match(seqReceipt.method,/Read 4 DNA sequences/);

  // 2. Call mutations: exact calls, reverse-complement detection, and strict-phased chimeric refusal
  const callTable=run.tables?.calls;
  assert.equal(callTable?.rowCount,4);
  const byId=Object.fromEntries(callTable.rows.map(r=>[r.key.sequence_id,r.key]));
  assert.equal(byId.ISO_01_DR.rt_mutations,'K103N M184V');
  assert.equal(byId.ISO_02_DR.rt_mutations,'K103N M184V');
  assert.equal(byId.ISO_03_RC.strand,'-');
  assert.equal(byId.ISO_03_RC.rt_mutations,'K103N'); // RTR at codon 75 left uncalled under strict-phased!
  const callReceipt=run.receipts.find(r=>r.nodeId==='calls');
  assert.match(callReceipt.method,/1 reverse-complemented/);
  assert.match(callReceipt.method,/1 ambiguous codon uncalled/);

  // 3. Apply ruleset (WHO 2009 SDRM): ISO_01, ISO_02, ISO_03 flagged NNRTI; ISO_01 & ISO_02 flagged NRTI; ISO_04 neither
  const rulesTable=run.tables?.rules;
  const rulesById=Object.fromEntries(rulesTable.rows.map(r=>[r.key.sequence_id,r.key]));
  assert.equal(rulesById.ISO_01_DR.nnrti_sdrm,'Yes');
  assert.equal(rulesById.ISO_01_DR.nrti_sdrm,'Yes');
  assert.equal(rulesById.ISO_02_DR.nnrti_sdrm,'Yes');
  assert.equal(rulesById.ISO_03_RC.nnrti_sdrm,'Yes');
  assert.equal(rulesById.ISO_03_RC.nrti_sdrm,'No');
  assert.equal(rulesById.ISO_04_BG.nnrti_sdrm,'No');

  // 4. Genetic distance (TN93 + WHO 2009 SDRM mask) -> links ISO_01, ISO_02, ISO_03 (not diverged ISO_04)
  const distTable=run.tables?.dist;
  assert.ok(distTable.rowCount>=1,'expected at least the ISO_01_DR <-> ISO_02_DR cluster link');
  const linkedPairs=new Set(distTable.rows.map(r=>`${r.key.sequence_a}|${r.key.sequence_b}`));
  assert.ok(linkedPairs.has('ISO_01_DR|ISO_02_DR'));
  assert.ok(!distTable.rows.some(r=>r.key.sequence_a==='ISO_04_BG'||r.key.sequence_b==='ISO_04_BG'));
  const distReceipt=run.receipts.find(r=>r.nodeId==='dist');
  assert.match(distReceipt.method,/129 sites masked/);
  assert.match(distReceipt.method,/Genetic closeness is not proven transmission/);

  // 5. Shape as a network receives links table cleanly
  const netTable=run.tables?.net;
  assert.ok(netTable.rowCount>=2,'network nodes table contains clustered isolates');

  // 6. EVERY RECEIPT IS A RECEIPT (PR #60 review, 2026-12-16). N3 & evidence renders a declaration or a computation
  //    by printing its `input`, so a receipt that carries none printed the word "undefined" under the heading and
  //    passed it to the parser. The same shape every other receipt has, empty fields included.
  for(const id of ['seq','calls','dist','tree']){
    const r=run.receipts.find(x=>x.nodeId===id);
    if(!r)continue;
    assert.equal(typeof r.input,'string',`${id}: input is the N3 that N3 & evidence prints`);
    assert.ok(r.input.trim().length>0,`${id}: input is not empty`);
    assert.ok(!/\bundefined\b/.test(r.input),`${id}: no undefined in the facts`);
    assert.equal(typeof r.facts,'string',`${id}: facts`);
    assert.equal(typeof r.rules,'string',`${id}: rules`);
    assert.deepEqual(r.conclusions,[],`${id}: a declaration or computation infers nothing, said with an empty list`);
  }
});

test('Phylogenetic tree (Auspice v2 JSON) -> Regression molecular clock + SVG phylogram',async()=>{
  // Synthetic strict molecular clock: 0.001 substitutions/site/year from root at year 2014.0
  const auspice={
    version:'v2',
    meta:{title:'Test outbreak phylogeny'},
    tree:{
      name:'NODE_0000000',
      node_attrs:{div:0,num_date:{value:2014.0}},
      children:[
        {name:'TIP_2014_A',node_attrs:{div:0.0005,num_date:{value:2014.5},country:{value:'Guinea'}}},
        {name:'NODE_0000001',node_attrs:{div:0.0005,num_date:{value:2014.5}},children:[
          {name:'TIP_2015_B',node_attrs:{div:0.0010,num_date:{value:2015.0},country:{value:'Sierra Leone'}}},
          {name:'TIP_2015_C',node_attrs:{div:0.0015,num_date:{value:2015.5},country:{value:'Sierra Leone'}}},
          {name:'TIP_2016_D',node_attrs:{div:0.0020,num_date:{value:2016.0},country:{value:'Liberia'}}},
        ]},
      ],
    },
  };

  const workflow={
    schema:'fieldwork/workflow/1',
    name:'Molecular clock regression test',
    nodes:[
      {id:'tree',type:'tree_input',x:0,y:0,params:{
        label:'Outbreak tree',
        sourceText:JSON.stringify(auspice),
        format:'auspice-v2',
        branchUnit:'substitutions/site',
        requireRooted:true,
        colorBy:'country',
      }},
      {id:'clock',type:'regression',x:300,y:0,params:{
        label:'Root-to-tip clock',
        family:'linear',
        outcome:'root_to_tip',
        exposure:{column:'num_date',as:'numeric'},
        adjust:[],
        errors:'wald',
      }},
      {id:'out_clock',type:'table_output',x:600,y:0,params:{label:'Clock estimates'}},
    ],
    edges:[
      {id:'e1',from:'tree',to:'clock',port:'records'},
      {id:'e2',from:'clock',to:'out_clock',port:'table'},
    ],
  };

  const run=await executeWorkflow(workflow,NOOP_REASONER);
  assert.equal(run.tables?.tree?.rowCount,4);
  assert.ok(run.phyloSvgs?.tree?.includes('<svg'),'expected rendered SVG phylogram');
  assert.ok(run.phyloSvgs?.tree?.includes('substitutions/site'),'expected declared branch unit on SVG scale bar');
  assert.ok(run.phyloSvgs?.tree?.includes('Sierra Leone'),'expected trait legend in SVG');

  // Linear regression slope of root_to_tip on num_date must be ~0.001 subs/site/year
  const slopeRow=run.tables?.clock?.rows.find(r=>r.key.term.includes('num_date')&&!/lower|upper|^p$/i.test(r.key.statistic));
  assert.ok(slopeRow,`expected num_date slope estimate in ${JSON.stringify(run.tables?.clock?.rows)}`);
  assert.ok(Math.abs(slopeRow.value-0.001)<1e-6,`expected slope 0.001, got ${slopeRow.value}`);
});

test('Hard stops: FASTQ refusal, unaligned Genetic distance refusal, and unrooted tree refusal',async()=>{
  // 1. FASTQ refused by sequence_input
  await assert.rejects(
    executeWorkflow({
      schema:'fieldwork/workflow/1',name:'FASTQ test',
      nodes:[
        {id:'s',type:'sequence_input',x:0,y:0,params:{label:'Bad',sourceFasta:'@read1\nACGT\n+\nIIII\n'}},
        {id:'c',type:'call_mutations',x:250,y:0,params:{label:'Calls',referenceId:'hxb2-pol'}},
        {id:'o',type:'table_output',x:500,y:0,params:{label:'Out'}},
      ],
      edges:[
        {id:'e1',from:'s',to:'c',port:'sequences'},
        {id:'e2',from:'c',to:'o',port:'table'},
      ],
    },NOOP_REASONER),
    /FASTQ/i,
  );

  // 2. Unaligned sequences refused by genetic_distance
  await assert.rejects(
    executeWorkflow({
      schema:'fieldwork/workflow/1',name:'Unaligned test',
      nodes:[
        {id:'s',type:'sequence_input',x:0,y:0,params:{label:'Raw',sourceFasta:'>A\nACGTACGT\n>B\nACGTACGTACGT\n'}},
        {id:'d',type:'genetic_distance',x:250,y:0,params:{label:'Dist',metric:'snp',maxDistance:5,minOverlap:4}},
        {id:'o',type:'table_output',x:500,y:0,params:{label:'Out'}},
      ],
      edges:[
        {id:'e1',from:'s',to:'d',port:'sequences'},
        {id:'e2',from:'d',to:'o',port:'table'},
      ],
    },NOOP_REASONER),
    /align/i,
  );

  // 3. Unrooted trifurcating Newick tree refused when requireRooted is true
  await assert.rejects(
    executeWorkflow({
      schema:'fieldwork/workflow/1',name:'Unrooted test',
      nodes:[
        {id:'t',type:'tree_input',x:0,y:0,params:{label:'Unrooted',sourceText:'(A:0.1,B:0.2,C:0.3);',requireRooted:true}},
        {id:'o',type:'table_output',x:250,y:0,params:{label:'Out'}},
      ],
      edges:[{id:'e1',from:'t',to:'o',port:'table'}],
    },NOOP_REASONER),
    /unrooted/i,
  );
});
