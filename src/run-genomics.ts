/** Genomic Epidemiology Phase B step runners (Experiment 259):
 *  - `sequence_input`   (Sequence data)
 *  - `call_mutations`   (Call mutations — Rust/WASM pairwise aligner + IUPAC codon translation)
 *  - `genetic_distance` (Genetic distance — Rust/WASM TN93 / SNP / p-distance + convergent-site mask)
 *  - `tree_input`       (Phylogenetic tree — Newick / Auspice v2 tip table + native Experiment-256 SVG)
 */
import type {DataTable} from './data-table.js';
import type {StepContext} from './core.js';
import type {Receipt} from './results.js';
import {parseFasta,sequenceSummaryTable,assertAlignedNucleotide,type SequenceSet} from './sequence-set.js';
import {
  alignSetWithKernel,
  callMutationsFromAlignment,
  mutationCallsTable,
  type PairwiseAlignment,
} from './pairwise-align-and-call.js';
import {
  buildHxb2SdrmMask,
  computeGeneticDistancesWithKernel,
  geneticLinksTable,
  projectAlignmentsToWindow,
} from './genetic-distance.js';
import {parseAuspiceJson,parseNewick,phyloTipTable,phyloTreeSvg,tipGroupsBy,type PhyloTree} from './phylo-tree.js';
import {SUMMARY_ROWS,WHOLE_ROW_PX} from './phylo-tree-page.js';
import {BUNDLED_REFERENCES,resolveReferencePanel} from './genomic-references.js';

const fmt=(n:number)=>n.toLocaleString('en-US');

/** A RECEIPT THAT N3 & EVIDENCE CAN PRINT (PR #60 review, 2026-12-16). `receiptText` renders a declaration or a
 *  computation by printing its `input`, so the four runners here, which carried their numbers as loose fields and no
 *  N3 at all, printed the word "undefined" under the heading and handed that to the parser. Each states its facts as
 *  every other receipt does: the run's output as the subject, one predicate for each number or word the step recorded,
 *  and `conclusions` empty, because a declaration and a computation infer nothing and saying so with an empty list is
 *  different from not saying it.
 *
 *  A value that is undefined is left out rather than written as a word: a reference nobody gave is not `"undefined"`. */
const genomicReceipt=(kind:'declaration'|'computation',runId:string,nodeId:string,type:string,method:string,
    facts:Record<string,string|number|boolean|undefined>):Receipt=>{
  const quote=(v:string)=>JSON.stringify(v);
  const written=Object.entries(facts).filter(([,v])=>v!==undefined&&v!==''&&!(typeof v==='number'&&!Number.isFinite(v)));
  const text=`@prefix fw: <urn:fieldwork:>.\n`
    +`<urn:fieldwork:run:${runId}:output:${nodeId}> a fw:${type}`
    +written.map(([k,v])=>`;\n  fw:${k} ${typeof v==='string'?quote(v):String(v)}`).join('')
    +`.\n`;
  return {nodeId,kind,method,facts:text,rules:'',input:text,conclusions:[]};
};

export interface MutationCallsOutput extends DataTable {
  projectedSequences?:SequenceSet;
  projectionWindow?:{start1:number; end1:number; referenceAccession:string};
  alignments?:PairwiseAlignment[];
}

export interface PhyloTreeOutput extends DataTable {
  phyloTree:PhyloTree;
  treeSvg:string;
}

export async function runSequenceInput(ctx:StepContext<'sequence_input'>):Promise<SequenceSet&{summaryTable:DataTable}>{
  const {node,receipts}=ctx;
  const p=node.params;
  let seqSet:SequenceSet;
  if(p.data&&p.data.kind==='sequence-set'){
    seqSet=p.data;
  }else if(p.sourceFasta&&p.sourceFasta.trim()){
    const fileName=typeof p.sourceInfo?.fileName==='string'?p.sourceInfo.fileName:'';
    seqSet=parseFasta(p.sourceFasta,{
      alphabet:p.alphabet,
      declaredAligned:p.declaredAligned,
      reference:p.reference,
      source:fileName?{filename:fileName,bytes:p.sourceFasta.length}:undefined,
    });
  }else{
    throw new Error('No sequences loaded yet. Open Configure\u2026 to choose or paste a FASTA file.');
  }

  const s=seqSet.summary;
  const summaryTable=sequenceSummaryTable(seqSet);
  const alphabetLabel=seqSet.alphabet==='dna'?'DNA':seqSet.alphabet==='rna'?'RNA':'protein';
  const unitLabel=seqSet.alphabet==='protein'?'residues':'bases';
  const alignLabel=seqSet.aligned?'aligned':'unaligned';
  const span=s.lengthMin===s.lengthMax?`${fmt(s.lengthMin)} ${unitLabel}`:`${fmt(s.lengthMin)} to ${fmt(s.lengthMax)} ${unitLabel}`;
  const method=`Read ${fmt(s.sequenceCount)} ${alphabetLabel} sequence${s.sequenceCount===1?'':'s'} `
    +`(${span}; ${alignLabel}; ${fmt(s.sequencesWithAmbiguity)} with ambiguity symbols, ${fmt(s.totalGaps)} gap characters).`;
  receipts.push(genomicReceipt('declaration',ctx.runId,node.id,'SequenceSet',method,{
    alphabet:seqSet.alphabet,alignmentStatus:seqSet.alignmentStatus,
    sequenceCount:s.sequenceCount,minLength:s.lengthMin,maxLength:s.lengthMax,
    ambiguousSequenceCount:s.sequencesWithAmbiguity,totalGapCount:s.totalGaps,
    referenceAccession:seqSet.reference?.accession,
  }));
  return {...seqSet,summaryTable};
}

export async function runCallMutations(ctx:StepContext<'call_mutations'>):Promise<MutationCallsOutput>{
  const {inputs,node,receipts}=ctx;
  const seqSet=inputs.sequences;
  if(!seqSet||seqSet.kind!=='sequence-set'){
    throw new Error('Connect a Sequence data step to Call mutations.');
  }
  if(seqSet.alphabet==='protein'){
    throw new Error('Call mutations requires nucleotide (DNA or RNA) sequences, not protein sequences.');
  }
  const p=node.params;
  const panel=resolveReferencePanel({
    referenceId:p.referenceId,
    customReferenceName:p.customReferenceName,
    customReferenceFasta:p.customReferenceFasta,
    genes:p.genes,
  });
  const policy=p.ambiguousCodonPolicy??'strict-phased';
  const band=p.band&&Number.isFinite(p.band)&&p.band>=8?Math.trunc(p.band):64;

  const alignments=alignSetWithKernel(seqSet,panel.sequence,{band});
  const calls=alignments.map((aln,i)=>
    callMutationsFromAlignment(panel.sequence,panel.genes,aln,seqSet.sequences[i]!.description,policy));

  const geneNames=panel.genes.map(g=>g.name);
  const table=mutationCallsTable(calls,geneNames);

  // Project aligned queries onto a common reference coordinate window for downstream Genetic distance.
  const defaultWin=(p.referenceId??'hxb2-pol')==='hxb2-pol'
    ?{start1:BUNDLED_REFERENCES['hxb2-pol'].windowStart1,end1:BUNDLED_REFERENCES['hxb2-pol'].windowEnd1}
    :{start1:1,end1:panel.sequence.length};
  const projStart1=p.projectionStart1&&p.projectionStart1>=1?Math.trunc(p.projectionStart1):defaultWin.start1;
  const projEnd1=p.projectionEnd1&&p.projectionEnd1<=panel.sequence.length&&p.projectionEnd1>=projStart1
    ?Math.trunc(p.projectionEnd1):Math.min(defaultWin.end1,panel.sequence.length);
  const projectedSequences=projectAlignmentsToWindow(alignments,projStart1,projEnd1,panel.name);

  let totalMutations=0,totalMixtures=0,totalFrameshifts=0,totalStops=0,totalAmbiguousCodons=0,reverseStrandCount=0;
  for(const c of calls){
    if(c.strand==='-')reverseStrandCount++;
    for(const g of geneNames){
      const gr=c.genes[g];
      if(!gr)continue;
      totalMutations+=gr.mutations.length;
      totalMixtures+=gr.mixtureMutations.length;
      totalFrameshifts+=gr.frameshifts.length;
      totalStops+=gr.stopCodons.length;
      totalAmbiguousCodons+=gr.ambiguousCodons.length;
    }
  }

  const policyText=policy==='strict-phased'?'strict-phased Sanger policy (unphased multi-ambiguous codons left uncalled)':'permissive Sanger codon expansion';
  const method=`Aligned ${fmt(calls.length)} sequence${calls.length===1?'':'s'} to ${panel.name} (${panel.accession}; band ${fmt(band)} bp; ${policyText}) `
    +`and called ${fmt(totalMutations)} amino-acid mutation${totalMutations===1?'':'s'} across ${fmt(geneNames.length)} gene${geneNames.length===1?'':'s'} `
    +`(${fmt(totalMixtures)} mixture call${totalMixtures===1?'':'s'}, ${fmt(totalFrameshifts)} frameshift${totalFrameshifts===1?'':'s'}, `
    +`${fmt(totalStops)} stop codon${totalStops===1?'':'s'}, ${fmt(totalAmbiguousCodons)} ambiguous codon${totalAmbiguousCodons===1?'':'s'} uncalled, `
    +`${fmt(reverseStrandCount)} reverse-complemented). Reference alignment does not infer phase across two mixed bases in one codon.`;
  receipts.push(genomicReceipt('computation',ctx.runId,node.id,'MutationCalls',method,{
    referenceName:panel.name,referenceAccession:panel.accession,
    ambiguousCodonPolicy:policy,alignmentBandBp:band,
    sequenceCount:calls.length,geneCount:geneNames.length,
    mutationCount:totalMutations,mixtureCallCount:totalMixtures,
    frameshiftCount:totalFrameshifts,stopCodonCount:totalStops,
    ambiguousCodonCount:totalAmbiguousCodons,reverseComplementCount:reverseStrandCount,
    projectionStart:projStart1,projectionEnd:projEnd1,
  }));

  return {
    ...table,
    projectedSequences,
    projectionWindow:{start1:projStart1,end1:projEnd1,referenceAccession:panel.accession},
    alignments,
  };
}

export async function runGeneticDistance(ctx:StepContext<'genetic_distance'>):Promise<DataTable>{
  const {inputs,node,receipts}=ctx;
  const p=node.params;
  const hasSeq=!!inputs.sequences;
  const hasCalls=!!inputs.calls;
  if(hasSeq&&hasCalls){
    throw new Error('Connect either Sequence data or Call mutations to Genetic distance, not both.');
  }
  if(!hasSeq&&!hasCalls){
    throw new Error('Connect either an aligned Sequence data step or a Call mutations step to Genetic distance.');
  }

  let seqSet:SequenceSet;
  let winStart1=p.windowStart1??BUNDLED_REFERENCES['hxb2-pol'].windowStart1;
  let winEnd1=p.windowEnd1??BUNDLED_REFERENCES['hxb2-pol'].windowEnd1;

  if(hasSeq){
    seqSet=inputs.sequences!;
    assertAlignedNucleotide(seqSet);
  }else{
    const projected=inputs.calls?.projectedSequences;
    if(!projected||projected.kind!=='sequence-set'){
      throw new Error('The connected table does not carry reference-projected sequence alignments. Connect a Call mutations step or an aligned Sequence data step.');
    }
    seqSet=projected;
    if(inputs.calls?.projectionWindow){
      winStart1=inputs.calls.projectionWindow.start1;
      winEnd1=inputs.calls.projectionWindow.end1;
    }
  }

  const metric=p.metric??'tn93';
  const ambiguityMode=p.ambiguityMode??'resolve';
  const maxDistance=typeof p.maxDistance==='number'&&Number.isFinite(p.maxDistance)
    ?p.maxDistance
    :(metric==='snp'?5:0.015);
  const minOverlap=typeof p.minOverlap==='number'&&Number.isFinite(p.minOverlap)&&p.minOverlap>=1
    ?Math.trunc(p.minOverlap):100;
  const maskPreset=p.maskPreset??'none';

  let siteMask:Uint8Array|undefined;
  if(maskPreset==='hxb2-who-sdrm-2009'){
    const L=seqSet.summary.lengthMin;
    if(winEnd1-winStart1+1!==L){
      throw new Error(`WHO 2009 HXB2 SDRM mask expects a reference coordinate window of length ${fmt(L)} bp (got ${fmt(winStart1)}..${fmt(winEnd1)}).`);
    }
    siteMask=buildHxb2SdrmMask(winStart1,winEnd1);
  }

  const res=computeGeneticDistancesWithKernel(seqSet,{
    metric,
    ambiguityMode,
    maxDistance,
    minOverlap,
    siteMask,
  });
  const table=geneticLinksTable(res);

  const metricLabel=metric==='tn93'?'TN93':metric==='snp'?'SNP':'p-distance';
  const maskText=maskPreset==='hxb2-who-sdrm-2009'
    ?`WHO HXB2 SDRM mask (${fmt(res.maskedSites)} sites masked)`
    :`no site mask (${fmt(res.maskedSites)} sites masked)`;
  const thresholdLabel=metric==='snp'?`${fmt(maxDistance)} SNPs`:`${maxDistance}`;
  const method=`Computed ${metricLabel} distances (${ambiguityMode} IUPAC handling; ${maskText}) across ${fmt(res.sequenceCount)} sequences `
    +`(${fmt(res.alignmentLength)} sites; ${fmt(res.comparablePairs)} of ${fmt(res.totalPairs)} pairs comparable at >= ${fmt(minOverlap)} bp overlap; `
    +`${fmt(res.skippedLowOverlap)} skipped for low overlap, ${fmt(res.saturatedPairs)} saturated), `
    +`keeping ${fmt(res.links.length)} link${res.links.length===1?'':'s'} at distance <= ${thresholdLabel}. `
    +`Genetic closeness is not proven transmission; identical sequences can reflect duplicate sampling.`;
  receipts.push(genomicReceipt('computation',ctx.runId,node.id,'GeneticDistances',method,{
    distanceMetric:metric,ambiguityMode,maskPreset,
    sequenceCount:res.sequenceCount,alignmentLength:res.alignmentLength,
    maskedSiteCount:res.maskedSites,totalPairCount:res.totalPairs,
    comparablePairCount:res.comparablePairs,skippedLowOverlapCount:res.skippedLowOverlap,
    saturatedPairCount:res.saturatedPairs,minOverlapBp:minOverlap,
    maxDistance,linkCount:res.links.length,
  }));
  return table;
}

export async function runTreeInput(ctx:StepContext<'tree_input'>):Promise<PhyloTreeOutput>{
  const {node,receipts}=ctx;
  const p=node.params;
  let tree:PhyloTree;
  if(p.data&&p.data.kind==='phylo-tree'){
    tree=p.data;
  }else if(p.sourceText&&p.sourceText.trim()){
    const trimmed=p.sourceText.trim();
    const isJson=p.format==='auspice-v2'||(!p.format&&trimmed.startsWith('{'));
    tree=isJson
      ?parseAuspiceJson(trimmed,{branchUnit:p.branchUnit,title:p.label})
      :parseNewick(trimmed,{branchUnit:p.branchUnit,title:p.label});
  }else{
    throw new Error('No phylogenetic tree loaded yet. Open Configure\u2026 to choose or paste a Newick or Auspice JSON tree.');
  }

  const tipTable=phyloTipTable(tree,{requireRooted:p.requireRooted});
  const colorBy=p.colorBy?.trim();
  const tipGroups=tipGroupsBy(tree,colorBy);
  // THE WHOLE TREE, 5 px a tip with its axis, where 560 px shared among its tips would not tell them apart (0.236 item
  // 2): this is the drawing Download tree (SVG) saves.
  const treeSvg=phyloTreeSvg(tree,{
    ...(tree.summary.tipCount>SUMMARY_ROWS?{rowPx:WHOLE_ROW_PX,axis:true}:{}),
    title:p.label||tree.title||'Phylogenetic tree',
    ...(colorBy&&Object.keys(tipGroups).length?{tipGroups,groupTitle:colorBy}:{}),
  });

  const s=tree.summary;
  const fmtLabel=tree.format==='auspice-v2'?'Nextstrain Auspice v2 JSON':'Newick';
  const rootLabel=s.rooted?'rooted':'unrooted';
  const unitLabel=tree.branchUnit==='unknown'?'undeclared branch-length unit':tree.branchUnit;
  const method=`Read a ${fmtLabel} phylogenetic tree with ${fmt(s.tipCount)} tips and ${fmt(s.internalNodeCount)} internal branch points `
    +`(${rootLabel}; ${unitLabel}; ${s.hasBranchLengths?'phylogram with branch lengths':'cladogram without branch lengths'}). `
    +`Branch lengths reflect sequence divergence, not direct transmission.`;
  receipts.push(genomicReceipt('declaration',ctx.runId,node.id,'PhylogeneticTree',method,{
    treeFormat:tree.format,branchUnit:tree.branchUnit,
    rooted:s.rooted,tipCount:s.tipCount,internalBranchCount:s.internalNodeCount,
    hasBranchLengths:s.hasBranchLengths,
  }));

  return {
    ...tipTable,
    phyloTree:tree,
    treeSvg,
  };
}
