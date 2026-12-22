/** Genomic Epidemiology Phase B Inspectors & Configure dialogs (Experiment 259):
 *  - Sequence data (`sequence_input`)
 *  - Call mutations (`call_mutations`)
 *  - Genetic distance (`genetic_distance`)
 *  - Phylogenetic tree (`tree_input`)
 *
 *  Follows Fieldwork's Standard Inspector structure (Label, Inputs, Settings, Result),
 *  four-role button rule (`.button.primary` only on committing actions like Configure… and Apply),
 *  and plain-language step wording.
 */
import type {WorkflowNode} from './types.js';
import type {OwnInspector,StepKit} from './inspector-kit.js';
import type {Receipt} from './results.js';
import type {DataTable} from './data-table.js';
import {openConfigDialog} from './config-dialog.js';
import {dataTableMarkup,wireTablePages} from './data-table-ui.js';
import {PREVIEW_ROWS} from './long-tables.js';
import {parseFasta,sequenceSummaryTable,type SequenceAlphabet,type SequenceSet} from './sequence-set.js';
import type {AmbiguousCodonPolicy,GeneRegion} from './pairwise-align-and-call.js';
import type {AmbiguityMode,DistanceMetric} from './genetic-distance.js';
import {parseAuspiceJson,parseNewick,phyloTreeSvg,tipGroupsBy,type BranchUnit,type PhyloTree,type TreeFormat} from './phylo-tree.js';
import {SUMMARY_ROWS,WHOLE_ROW_PX,wholeTreeButton} from './phylo-tree-page.js';
import {openSourceDialog,sourceSaid} from './source-dialog.js';
import {BUNDLED_REFERENCES,resolveReferencePanel} from './genomic-references.js';

export interface GenomicStepKit extends StepKit {
  receipt:(nodeId:string)=>Receipt|undefined;
  phyloSvg:(nodeId:string)=>string|undefined;
  /** The tree the last run read, for the page of its own. */
  phyloTree:(nodeId:string)=>PhyloTree|undefined;
  sequenceSummary:(nodeId:string)=>DataTable|undefined;
  keepPayload:(data:unknown)=>Promise<string>;
}

const configure='<div class="inspector-actions"><button id="configure-step" class="button primary">Configure\u2026</button></div>';

function downloadText(filename:string,content:string,mime:string):void{
  const blob=new Blob([content],{type:mime});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

// ---------------------------------------------------------------------------
// 1. Sequence data (`sequence_input`)
// ---------------------------------------------------------------------------

export function sequenceSentence(p:WorkflowNode<'sequence_input'>['params']):string{
  if(p.data?.kind==='sequence-set'){
    const s=p.data.summary;
    const alpha=p.data.alphabet==='dna'?'DNA':p.data.alphabet==='rna'?'RNA':'protein';
    const unit=p.data.alphabet==='protein'?'residues':'bp';
    const span=s.lengthMin===s.lengthMax?`${s.lengthMin.toLocaleString('en-US')} ${unit}`:`${s.lengthMin.toLocaleString('en-US')}\u2013${s.lengthMax.toLocaleString('en-US')} ${unit}`;
    return `${s.sequenceCount.toLocaleString('en-US')} ${alpha} sequence${s.sequenceCount===1?'':'s'} (${span}, ${p.data.aligned?'aligned':'unaligned'}).`;
  }
  if(p.sourceFasta?.trim())return 'FASTA text stored; run the workflow to parse and validate sequences.';
  return 'No sequences loaded yet. Open Configure\u2026 to choose or paste a FASTA file.';
}

function openSequenceConfig(kit:GenomicStepKit,node:WorkflowNode<'sequence_input'>):void{
  const esc=kit.esc;
  type Draft={
    fasta:string;
    filename:string;
    alphabet:''|SequenceAlphabet;
    declaredAligned:boolean;
    referenceName:string;
    referenceAccession:string;
    parsed?:SequenceSet;
  };
  let shownTable:DataTable|undefined;
  const existingFasta=node.params.sourceFasta
    ||(node.params.data?.sequences?.length
      ?node.params.data.sequences.map(s=>`>${s.id}${s.description?' '+s.description:''}\n${s.sequence}`).join('\n')
      :'');
  openConfigDialog<Draft>({
    id:'sequence-dialog',
    fullScreen:true,
    previewBeside:true,
    widget:kit.title('sequence_input'),
    step:node.params.label||kit.title('sequence_input'),
    draft:{
      fasta:existingFasta,
      filename:(typeof node.params.sourceInfo?.fileName==='string'?node.params.sourceInfo.fileName:'')||node.params.data?.source?.filename||'',
      alphabet:node.params.alphabet??'',
      declaredAligned:!!node.params.declaredAligned,
      referenceName:node.params.reference?.name??'',
      referenceAccession:node.params.reference?.accession??'',
    },
    sections:draft=>{
      const settings=`<div class="field"><label class="field-label" for="seq-file">Load FASTA file</label>`
        +`<input id="seq-file" type="file" accept=".fasta,.fa,.fna,.faa,.txt">`
        +(draft.filename?`<small>Current file: ${esc(draft.filename)}</small>`:'<small>Accepts consensus FASTA (.fasta, .fa, .fna, .faa). Raw FASTQ reads are refused.</small>')
        +`</div>`
        +`<div class="field"><label class="field-label" for="seq-fasta">FASTA text</label>`
        +`<textarea id="seq-fasta" rows="9" spellcheck="false" placeholder=">sample_1&#10;ACGTACGT...">${esc(draft.fasta)}</textarea></div>`
        +`<div class="field"><label class="field-label" for="seq-alphabet">Alphabet</label>`
        +`<select id="seq-alphabet">`
        +`<option value="" ${draft.alphabet===''?'selected':''}>Detect from symbols</option>`
        +`<option value="dna" ${draft.alphabet==='dna'?'selected':''}>DNA (A, C, G, T + IUPAC)</option>`
        +`<option value="rna" ${draft.alphabet==='rna'?'selected':''}>RNA (A, C, G, U + IUPAC)</option>`
        +`<option value="protein" ${draft.alphabet==='protein'?'selected':''}>Protein (amino acids)</option>`
        +`</select></div>`
        +`<label class="check-row"><input id="seq-aligned" type="checkbox" ${draft.declaredAligned?'checked':''}> Declare these sequences are aligned (refuse unequal lengths)</label>`
        +`<div class="field"><label class="field-label" for="seq-ref-name">Reference frame (optional)</label>`
        +`<input id="seq-ref-name" type="text" value="${esc(draft.referenceName)}" placeholder="e.g. HIV-1 HXB2 pol">`
        +`<small>Declared reference coordinate frame; never guessed from headers.</small></div>`
        +`<div class="field"><label class="field-label" for="seq-ref-acc">Reference accession (optional)</label>`
        +`<input id="seq-ref-acc" type="text" value="${esc(draft.referenceAccession)}" placeholder="e.g. K03455.1"></div>`;
      shownTable=undefined;
      draft.parsed=undefined;
      if(!draft.fasta.trim()){
        return {settings,preview:'<p class="muted">Choose a FASTA file or paste sequences to inspect length, gaps, and IUPAC ambiguity counts.</p>',blocked:true};
      }
      try{
        const parsed=parseFasta(draft.fasta,{
          ...(draft.alphabet?{alphabet:draft.alphabet}:{}),
          declaredAligned:draft.declaredAligned,
          ...(draft.referenceName.trim()?{reference:{name:draft.referenceName.trim(),...(draft.referenceAccession.trim()?{accession:draft.referenceAccession.trim()}:{})}}:{}),
          ...(draft.filename?{source:{filename:draft.filename,bytes:draft.fasta.length}}:{}),
        });
        draft.parsed=parsed;
        const tbl=sequenceSummaryTable(parsed);
        shownTable=tbl;
        const s=parsed.summary;
        const summaryLine=`${s.sequenceCount.toLocaleString('en-US')} ${parsed.alphabet.toUpperCase()} sequences · `
          +`${s.lengthMin.toLocaleString('en-US')}${s.lengthMin===s.lengthMax?'':'\u2013'+s.lengthMax.toLocaleString('en-US')} `
          +`${parsed.alphabet==='protein'?'residues':'bp'} · ${parsed.aligned?'aligned':'unaligned'} · `
          +`${s.sequencesWithAmbiguity.toLocaleString('en-US')} with ambiguities · ${s.totalGaps.toLocaleString('en-US')} gaps`;
        return {
          settings,
          preview:`<p class="select-preview-count">${esc(summaryLine)}</p><div class="genomic-preview">${dataTableMarkup(tbl,esc,{pageSize:PREVIEW_ROWS})}</div>`,
        };
      }catch(error){
        return {settings,message:{tone:'refusal',text:error instanceof Error?error.message:String(error)},blocked:true};
      }
    },
    wire:(root,draft,redraw)=>{
      if(shownTable)wireTablePages(root.querySelector<HTMLElement>('.genomic-preview'),shownTable,esc,{pageSize:PREVIEW_ROWS});
      root.querySelector<HTMLInputElement>('#seq-file')?.addEventListener('change',async e=>{
        const file=(e.target as HTMLInputElement).files?.[0];
        if(!file)return;
        draft.filename=file.name;
        draft.fasta=await file.text();
        redraw();
      });
      root.querySelector<HTMLTextAreaElement>('#seq-fasta')?.addEventListener('change',e=>{
        draft.fasta=(e.target as HTMLTextAreaElement).value;redraw();
      });
      root.querySelector<HTMLSelectElement>('#seq-alphabet')?.addEventListener('change',e=>{
        draft.alphabet=(e.target as HTMLSelectElement).value as ''|SequenceAlphabet;redraw();
      });
      root.querySelector<HTMLInputElement>('#seq-aligned')?.addEventListener('change',e=>{
        draft.declaredAligned=(e.target as HTMLInputElement).checked;redraw();
      });
      root.querySelector<HTMLInputElement>('#seq-ref-name')?.addEventListener('input',e=>{
        draft.referenceName=(e.target as HTMLInputElement).value;
      });
      root.querySelector<HTMLInputElement>('#seq-ref-acc')?.addEventListener('input',e=>{
        draft.referenceAccession=(e.target as HTMLInputElement).value;
      });
    },
    apply:async draft=>{
      const parsed=draft.parsed;
      if(!parsed)return;
      const dataRef=await kit.keepPayload(parsed);
      kit.keep(w=>{
        const t=w.nodes.find(x=>x.id===node.id);
        if(t?.type!=='sequence_input')return;
        t.params.data=parsed;
        t.params.dataRef=dataRef;
        delete t.params.sourceFasta;
        if(draft.alphabet)t.params.alphabet=draft.alphabet;else delete t.params.alphabet;
        if(draft.declaredAligned)t.params.declaredAligned=true;else delete t.params.declaredAligned;
        if(draft.referenceName.trim()){
          t.params.reference={name:draft.referenceName.trim(),...(draft.referenceAccession.trim()?{accession:draft.referenceAccession.trim()}:{})};
        }else delete t.params.reference;
        if(draft.filename)t.params.sourceInfo={fileName:draft.filename,format:'fasta'};
      });
    },
  },esc);
}

export const sequenceInspector:OwnInspector<'sequence_input'>={
  markup:(n,kit)=>{
    const k=kit as GenomicStepKit,p=n.params,why=k.unfinished(n.id),ran=k.receipt(n.id)?.method;
    return kit.section('Label',kit.name('sequence-label',p.label||'Sequence data'))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(sequenceSentence(p))}</p>`+configure)
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">`
        +`${kit.esc(why?`The last run could not compute this step: ${why}`:ran??'Not run yet.')}</p><div data-standard-result></div>`);
  },
  wire:(n,kit,root)=>{
    root.querySelector('#configure-step')?.addEventListener('click',()=>{
      const node=kit.workflow().nodes.find(x=>x.id===n.id);
      if(node?.type==='sequence_input')openSequenceConfig(kit as GenomicStepKit,node as WorkflowNode<'sequence_input'>);
    });
  },
};

// ---------------------------------------------------------------------------
// 2. Call mutations (`call_mutations`)
// ---------------------------------------------------------------------------

function formatGenesText(genes:readonly GeneRegion[]|undefined):string{
  if(!genes?.length)return '';
  return genes.map(g=>`${g.name}:${g.start1}-${g.end1}`).join(', ');
}

function parseGenesText(text:string):GeneRegion[]|undefined{
  const trimmed=text.trim();
  if(!trimmed)return undefined;
  const parts=trimmed.split(/[\n,;]+/).map(s=>s.trim()).filter(Boolean);
  const out:GeneRegion[]=[];
  for(const part of parts){
    const m=/^([A-Za-z0-9_.-]+)\s*:\s*(\d+)\s*-\s*(\d+)$/.exec(part);
    if(!m)throw new Error(`Could not read gene coordinates "${part}". Use NAME:start-end (for example, PR:2253-2549).`);
    const start1=Number(m[2]),end1=Number(m[3]);
    if(start1<1||end1<start1||(end1-start1+1)%3!==0){
      throw new Error(`Gene ${m[1]} (${start1}-${end1}) must have length divisible by 3 bases.`);
    }
    out.push({name:m[1]!,start1,end1});
  }
  return out;
}

export function callMutationsSentence(p:WorkflowNode<'call_mutations'>['params']):string{
  const ref=(p.referenceId??'hxb2-pol')==='hxb2-pol'
    ?'HIV-1 HXB2 pol (K03455.1)'
    :(p.customReferenceName?.trim()||'custom reference');
  const policy=(p.ambiguousCodonPolicy??'strict-phased')==='strict-phased'?'strict-phased Sanger codons':'permissive Sanger codons';
  const band=p.band??64;
  return `Aligns to ${ref} (band ${band} bp) with ${policy}.`;
}

function openCallMutationsConfig(kit:GenomicStepKit,node:WorkflowNode<'call_mutations'>):void{
  const esc=kit.esc;
  type Draft={
    referenceId:'hxb2-pol'|'custom';
    customReferenceName:string;
    customReferenceFasta:string;
    genesText:string;
    ambiguousCodonPolicy:AmbiguousCodonPolicy;
    band:number;
  };
  openConfigDialog<Draft>({
    id:'call-mutations-dialog',
    widget:kit.title('call_mutations'),
    step:node.params.label||kit.title('call_mutations'),
    draft:{
      referenceId:node.params.referenceId??'hxb2-pol',
      customReferenceName:node.params.customReferenceName??'',
      customReferenceFasta:node.params.customReferenceFasta??'',
      genesText:formatGenesText(node.params.genes),
      ambiguousCodonPolicy:node.params.ambiguousCodonPolicy??'strict-phased',
      band:node.params.band??64,
    },
    sections:draft=>{
      const isCustom=draft.referenceId==='custom';
      const settings=`<div class="field"><label class="field-label" for="cm-ref">Reference panel</label>`
        +`<select id="cm-ref">`
        +`<option value="hxb2-pol" ${!isCustom?'selected':''}>HIV-1 HXB2 pol (K03455.1, bundled \u2014 PR, RT, IN)</option>`
        +`<option value="custom" ${isCustom?'selected':''}>Custom reference FASTA</option>`
        +`</select><small>Bundled HXB2 (9,719 bp, public-domain GenBank K03455.1) works completely offline.</small></div>`
        +(isCustom
          ?`<div class="field"><label class="field-label" for="cm-custom-name">Custom reference name</label>`
            +`<input id="cm-custom-name" type="text" value="${esc(draft.customReferenceName)}" placeholder="e.g. EBOV Makona-C15"></div>`
            +`<div class="field"><label class="field-label" for="cm-custom-fasta">Custom reference FASTA (single ungapped sequence)</label>`
            +`<textarea id="cm-custom-fasta" rows="5" spellcheck="false" placeholder=">REF_1&#10;ATG...">${esc(draft.customReferenceFasta)}</textarea></div>`
            +`<div class="field"><label class="field-label" for="cm-genes">Gene coordinates (1-based inclusive, optional)</label>`
            +`<input id="cm-genes" type="text" value="${esc(draft.genesText)}" placeholder="e.g. GP:6039-8069"></div>`
          :'')
        +`<fieldset class="field"><legend class="field-label">Sanger multi-ambiguous codon policy</legend>`
        +`<label class="check-row"><input type="radio" name="cm-policy" value="strict-phased" ${draft.ambiguousCodonPolicy==='strict-phased'?'checked':''}> Strict-phased (WHO CPR default) \u2014 leave codons with 2+ mixed bases uncalled</label>`
        +`<label class="check-row"><input type="radio" name="cm-policy" value="permissive" ${draft.ambiguousCodonPolicy==='permissive'?'checked':''}> Permissive \u2014 expand codons translating to up to 4 amino acids</label>`
        +`</fieldset>`
        +`<div class="field"><label class="field-label" for="cm-band">Alignment band half-width (bp)</label>`
        +`<input id="cm-band" type="number" min="8" max="512" step="8" value="${draft.band}">`
        +`<small>Wider bands tolerate larger indels at higher runtime (default 64 bp).</small></div>`;
      try{
        const genes=isCustom?parseGenesText(draft.genesText):undefined;
        if(isCustom)resolveReferencePanel({referenceId:'custom',customReferenceName:draft.customReferenceName,customReferenceFasta:draft.customReferenceFasta,genes});
        if(!Number.isFinite(draft.band)||draft.band<8||draft.band>512)throw new Error('Alignment band must be between 8 and 512 bp.');
        return {settings};
      }catch(error){
        return {settings,message:{tone:'refusal',text:error instanceof Error?error.message:String(error)},blocked:true};
      }
    },
    wire:(root,draft,redraw)=>{
      root.querySelector<HTMLSelectElement>('#cm-ref')?.addEventListener('change',e=>{
        draft.referenceId=(e.target as HTMLSelectElement).value==='custom'?'custom':'hxb2-pol';redraw();
      });
      root.querySelector<HTMLInputElement>('#cm-custom-name')?.addEventListener('input',e=>{
        draft.customReferenceName=(e.target as HTMLInputElement).value;
      });
      root.querySelector<HTMLTextAreaElement>('#cm-custom-fasta')?.addEventListener('change',e=>{
        draft.customReferenceFasta=(e.target as HTMLTextAreaElement).value;redraw();
      });
      root.querySelector<HTMLInputElement>('#cm-genes')?.addEventListener('change',e=>{
        draft.genesText=(e.target as HTMLInputElement).value;redraw();
      });
      root.querySelectorAll<HTMLInputElement>('input[name="cm-policy"]').forEach(r=>r.addEventListener('change',()=>{
        draft.ambiguousCodonPolicy=r.value==='permissive'?'permissive':'strict-phased';redraw();
      }));
      root.querySelector<HTMLInputElement>('#cm-band')?.addEventListener('change',e=>{
        draft.band=Number((e.target as HTMLInputElement).value);redraw();
      });
    },
    apply:draft=>{
      const genes=draft.referenceId==='custom'?parseGenesText(draft.genesText):undefined;
      kit.keep(w=>{
        const t=w.nodes.find(x=>x.id===node.id);
        if(t?.type!=='call_mutations')return;
        t.params.referenceId=draft.referenceId;
        t.params.ambiguousCodonPolicy=draft.ambiguousCodonPolicy;
        t.params.band=Math.trunc(draft.band);
        if(draft.referenceId==='custom'){
          if(draft.customReferenceName.trim())t.params.customReferenceName=draft.customReferenceName.trim();
          else delete t.params.customReferenceName;
          t.params.customReferenceFasta=draft.customReferenceFasta;
          if(genes)t.params.genes=genes;else delete t.params.genes;
        }else{
          delete t.params.customReferenceName;
          delete t.params.customReferenceFasta;
          delete t.params.genes;
        }
      });
    },
  },esc);
}

export const callMutationsInspector:OwnInspector<'call_mutations'>={
  markup:(n,kit)=>{
    const k=kit as GenomicStepKit,p=n.params,why=k.unfinished(n.id),ran=k.receipt(n.id)?.method;
    return kit.section('Label',kit.name('call-mutations-label',p.label||'Call mutations'))
      +kit.section('Inputs',kit.inputs(n,{sequences:'Sequences to align and call'}))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(callMutationsSentence(p))}</p>`+configure)
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">`
        +`${kit.esc(why?`The last run could not compute this step: ${why}`:ran??'Not run yet.')}</p><div data-standard-result></div>`);
  },
  wire:(n,kit,root)=>{
    root.querySelector('#configure-step')?.addEventListener('click',()=>{
      const node=kit.workflow().nodes.find(x=>x.id===n.id);
      if(node?.type==='call_mutations')openCallMutationsConfig(kit as GenomicStepKit,node as WorkflowNode<'call_mutations'>);
    });
  },
};

// ---------------------------------------------------------------------------
// 3. Genetic distance (`genetic_distance`)
// ---------------------------------------------------------------------------

export function geneticDistanceSentence(p:WorkflowNode<'genetic_distance'>['params']):string{
  const metric=p.metric??'tn93';
  const metricLabel=metric==='tn93'?'TN93':metric==='snp'?'SNP':'p-distance';
  const mode=p.ambiguityMode??'resolve';
  const maxDist=p.maxDistance??(metric==='snp'?5:0.015);
  const minOv=p.minOverlap??100;
  const mask=(p.maskPreset??'none')==='hxb2-who-sdrm-2009'?', masking WHO 2009 HXB2 SDRM codons':'';
  return `${metricLabel} (${mode} IUPAC), keeping links <= ${maxDist}${metric==='snp'?' SNPs':''} with >= ${minOv} bp overlap${mask}.`;
}

function openGeneticDistanceConfig(kit:GenomicStepKit,node:WorkflowNode<'genetic_distance'>):void{
  const esc=kit.esc;
  type Draft={
    metric:DistanceMetric;
    ambiguityMode:AmbiguityMode;
    maxDistance:number;
    minOverlap:number;
    maskPreset:'none'|'hxb2-who-sdrm-2009';
  };
  const initMetric=node.params.metric??'tn93';
  openConfigDialog<Draft>({
    id:'genetic-distance-dialog',
    widget:kit.title('genetic_distance'),
    step:node.params.label||kit.title('genetic_distance'),
    draft:{
      metric:initMetric,
      ambiguityMode:node.params.ambiguityMode??'resolve',
      maxDistance:node.params.maxDistance??(initMetric==='snp'?5:0.015),
      minOverlap:node.params.minOverlap??100,
      maskPreset:node.params.maskPreset??'none',
    },
    sections:draft=>{
      const settings=`<div class="field"><label class="field-label" for="gd-metric">Distance metric</label>`
        +`<select id="gd-metric">`
        +`<option value="tn93" ${draft.metric==='tn93'?'selected':''}>TN93 (Tamura-Nei 1993, HIV-TRACE standard)</option>`
        +`<option value="snp" ${draft.metric==='snp'?'selected':''}>SNP count (Hamming substitutions)</option>`
        +`<option value="p-distance" ${draft.metric==='p-distance'?'selected':''}>p-distance (uncorrected proportion)</option>`
        +`</select></div>`
        +`<div class="field"><label class="field-label" for="gd-ambig">IUPAC ambiguity handling</label>`
        +`<select id="gd-ambig">`
        +`<option value="resolve" ${draft.ambiguityMode==='resolve'?'selected':''}>Resolve overlapping codes (HIV-TRACE default)</option>`
        +`<option value="average" ${draft.ambiguityMode==='average'?'selected':''}>Average over all concrete base pairs</option>`
        +`<option value="skip" ${draft.ambiguityMode==='skip'?'selected':''}>Skip ambiguous sites (R ape pairwise deletion)</option>`
        +`</select></div>`
        +`<div class="field"><label class="field-label" for="gd-max">Maximum link distance threshold</label>`
        +`<input id="gd-max" type="number" min="0" step="${draft.metric==='snp'?'1':'0.001'}" value="${draft.maxDistance}">`
        +`<small>${draft.metric==='snp'?'Keep pairs at or below this SNP count (for example, 2 or 5 SNPs).':'Keep pairs at or below this genetic distance (HIV-TRACE standard is 0.015 substitutions/site).'}</small></div>`
        +`<div class="field"><label class="field-label" for="gd-overlap">Minimum comparable overlap (bp)</label>`
        +`<input id="gd-overlap" type="number" min="1" step="10" value="${draft.minOverlap}">`
        +`<small>Pairs with fewer comparable non-gap sites are skipped rather than scored on a short fragment.</small></div>`
        +`<div class="field"><label class="field-label" for="gd-mask">Convergent-site mask</label>`
        +`<select id="gd-mask">`
        +`<option value="none" ${draft.maskPreset==='none'?'selected':''}>None</option>`
        +`<option value="hxb2-who-sdrm-2009" ${draft.maskPreset==='hxb2-who-sdrm-2009'?'selected':''}>WHO 2009 HXB2 SDRM codons (43 PR/RT codons, 129 nt)</option>`
        +`</select><small>Masking drug-resistance codons prevents convergent treatment mutations from creating false HIV-1 transmission links (HXB2 window ${BUNDLED_REFERENCES['hxb2-pol'].windowStart1}\u2013${BUNDLED_REFERENCES['hxb2-pol'].windowEnd1}).</small></div>`;
      if(!Number.isFinite(draft.maxDistance)||draft.maxDistance<0){
        return {settings,message:{tone:'refusal',text:'Maximum distance threshold must be a number >= 0.'},blocked:true};
      }
      if(!Number.isFinite(draft.minOverlap)||draft.minOverlap<1){
        return {settings,message:{tone:'refusal',text:'Minimum overlap must be at least 1 bp.'},blocked:true};
      }
      return {settings};
    },
    wire:(root,draft,redraw)=>{
      root.querySelector<HTMLSelectElement>('#gd-metric')?.addEventListener('change',e=>{
        const next=(e.target as HTMLSelectElement).value as DistanceMetric;
        if(next==='snp'&&draft.metric!=='snp'&&draft.maxDistance<1)draft.maxDistance=5;
        if(next!=='snp'&&draft.metric==='snp'&&draft.maxDistance>=1)draft.maxDistance=0.015;
        draft.metric=next;redraw();
      });
      root.querySelector<HTMLSelectElement>('#gd-ambig')?.addEventListener('change',e=>{
        draft.ambiguityMode=(e.target as HTMLSelectElement).value as AmbiguityMode;redraw();
      });
      root.querySelector<HTMLInputElement>('#gd-max')?.addEventListener('change',e=>{
        draft.maxDistance=Number((e.target as HTMLInputElement).value);redraw();
      });
      root.querySelector<HTMLInputElement>('#gd-overlap')?.addEventListener('change',e=>{
        draft.minOverlap=Number((e.target as HTMLInputElement).value);redraw();
      });
      root.querySelector<HTMLSelectElement>('#gd-mask')?.addEventListener('change',e=>{
        draft.maskPreset=(e.target as HTMLSelectElement).value==='hxb2-who-sdrm-2009'?'hxb2-who-sdrm-2009':'none';redraw();
      });
    },
    apply:draft=>{
      kit.keep(w=>{
        const t=w.nodes.find(x=>x.id===node.id);
        if(t?.type!=='genetic_distance')return;
        t.params.metric=draft.metric;
        t.params.ambiguityMode=draft.ambiguityMode;
        t.params.maxDistance=draft.maxDistance;
        t.params.minOverlap=Math.trunc(draft.minOverlap);
        t.params.maskPreset=draft.maskPreset;
      });
    },
  },esc);
}

export const geneticDistanceInspector:OwnInspector<'genetic_distance'>={
  markup:(n,kit)=>{
    const k=kit as GenomicStepKit,p=n.params,why=k.unfinished(n.id),ran=k.receipt(n.id)?.method;
    return kit.section('Label',kit.name('genetic-distance-label',p.label||'Genetic distance'))
      +kit.section('Inputs',kit.inputs(n,{from:'Aligned sequences or mutation calls'}))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(geneticDistanceSentence(p))}</p>`+configure)
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">`
        +`${kit.esc(why?`The last run could not compute this step: ${why}`:ran??'Not run yet.')}</p><div data-standard-result></div>`);
  },
  wire:(n,kit,root)=>{
    root.querySelector('#configure-step')?.addEventListener('click',()=>{
      const node=kit.workflow().nodes.find(x=>x.id===n.id);
      if(node?.type==='genetic_distance')openGeneticDistanceConfig(kit as GenomicStepKit,node as WorkflowNode<'genetic_distance'>);
    });
  },
};

// ---------------------------------------------------------------------------
// 4. Phylogenetic tree (`tree_input`)
// ---------------------------------------------------------------------------

export function treeSentence(p:WorkflowNode<'tree_input'>['params']):string{
  if(p.data?.kind==='phylo-tree'){
    const s=p.data.summary;
    const fmt=p.data.format==='auspice-v2'?'Auspice v2 JSON':'Newick';
    const unit=p.data.branchUnit==='unknown'?'undeclared unit':p.data.branchUnit;
    return `${s.tipCount.toLocaleString('en-US')} tips (${fmt}; ${s.rooted?'rooted':'unrooted'}; ${unit})${p.colorBy?`, colored by ${p.colorBy}`:''}.`;
  }
  if(p.sourceText?.trim())return 'Tree text stored; run the workflow to parse tips and draw the phylogram.';
  return 'No phylogenetic tree loaded yet. Open Configure\u2026 to choose or paste a Newick or Auspice JSON file.';
}

function openTreeConfig(kit:GenomicStepKit,node:WorkflowNode<'tree_input'>):void{
  const esc=kit.esc;
  type Draft={
    text:string;
    filename:string;
    format:''|TreeFormat;
    branchUnit:BranchUnit;
    requireRooted:boolean;
    colorBy:string;
    parsed?:PhyloTree;
  };
  openConfigDialog<Draft>({
    id:'tree-dialog',
    fullScreen:true,
    previewBeside:true,
    widget:kit.title('tree_input'),
    step:node.params.label||kit.title('tree_input'),
    draft:{
      text:node.params.sourceText??'',
      filename:typeof node.params.sourceInfo?.fileName==='string'?node.params.sourceInfo.fileName:'',
      format:node.params.format??'',
      branchUnit:node.params.branchUnit??node.params.data?.branchUnit??'unknown',
      requireRooted:!!node.params.requireRooted,
      colorBy:node.params.colorBy??'',
      parsed:node.params.data,
    },
    sections:draft=>{
      let parsed:PhyloTree|undefined;
      let parseErr:string|undefined;
      if(draft.text.trim()){
        try{
          const trimmed=draft.text.trim();
          const isJson=draft.format==='auspice-v2'||(!draft.format&&trimmed.startsWith('{'));
          const unitOpt=draft.branchUnit==='unknown'&&isJson?undefined:draft.branchUnit;
          parsed=isJson
            ?parseAuspiceJson(trimmed,{...(unitOpt?{branchUnit:unitOpt}:{}),title:node.params.label})
            :parseNewick(trimmed,{branchUnit:draft.branchUnit,title:node.params.label});
        }catch(error){
          parseErr=error instanceof Error?error.message:String(error);
        }
      }else if(draft.parsed?.kind==='phylo-tree'){
        parsed=draft.parsed;
      }
      draft.parsed=parsed;
      const attrs=parsed?.summary.attrKeys??[];
      const settings=`<div class="field"><label class="field-label" for="tree-file">Load tree file</label>`
        +`<input id="tree-file" type="file" accept=".nwk,.newick,.tree,.tre,.json">`
        +(draft.filename?`<small>Current file: ${esc(draft.filename)}</small>`:'<small>Accepts Newick (.nwk, .tree) or Nextstrain Auspice v2 JSON (.json).</small>')
        +`</div>`
        +`<div class="field"><label class="field-label" for="tree-text">Newick or Auspice JSON text</label>`
        +`<textarea id="tree-text" rows="8" spellcheck="false" placeholder="((TipA:0.002,TipB:0.004):0.001,TipC:0.005);">${esc(draft.text)}</textarea></div>`
        +`<div class="field"><label class="field-label" for="tree-format">Format</label>`
        +`<select id="tree-format">`
        +`<option value="" ${draft.format===''?'selected':''}>Auto-detect</option>`
        +`<option value="newick" ${draft.format==='newick'?'selected':''}>Newick</option>`
        +`<option value="auspice-v2" ${draft.format==='auspice-v2'?'selected':''}>Nextstrain Auspice v2 JSON</option>`
        +`</select></div>`
        +`<div class="field"><label class="field-label" for="tree-unit">Branch-length unit</label>`
        +`<select id="tree-unit">`
        +`<option value="unknown" ${draft.branchUnit==='unknown'?'selected':''}>Undeclared</option>`
        +`<option value="substitutions/site" ${draft.branchUnit==='substitutions/site'?'selected':''}>Substitutions per site</option>`
        +`<option value="mutations" ${draft.branchUnit==='mutations'?'selected':''}>Mutations</option>`
        +`<option value="years" ${draft.branchUnit==='years'?'selected':''}>Years (time-scaled)</option>`
        +`</select></div>`
        +`<label class="check-row"><input id="tree-rooted" type="checkbox" ${draft.requireRooted?'checked':''}> Require a rooted tree for root-to-tip distances</label>`
        +(attrs.length
          ?`<div class="field"><label class="field-label" for="tree-color">Color tips by trait</label>`
            +`<select id="tree-color"><option value="">None</option>`
            +attrs.map(a=>`<option value="${esc(a)}" ${a===draft.colorBy?'selected':''}>${esc(a)}</option>`).join('')
            +`</select></div>`
          :'');
      if(parseErr){
        return {settings,message:{tone:'refusal',text:parseErr},blocked:true};
      }
      if(!parsed){
        return {settings,preview:'<p class="muted">Choose a Newick or Auspice v2 JSON file, or paste tree text to preview the phylogram.</p>',blocked:true};
      }
      const tipGroups:Record<string,string>={};
      if(draft.colorBy){
        for(const nd of parsed.nodes){
          if(nd.isTip&&nd.attrs[draft.colorBy]!==undefined)tipGroups[nd.name]=String(nd.attrs[draft.colorBy]);
        }
      }
      // THE WHOLE TREE, 5 px a tip with its axis (0.236 item 2), where 560 px shared among its tips would not tell them
      // apart; the preview scrolls.
      const svg=phyloTreeSvg(parsed,{
        ...(parsed.summary.tipCount>SUMMARY_ROWS?{rowPx:WHOLE_ROW_PX,axis:true}:{}),
        title:node.params.label||parsed.title||'Phylogenetic tree',
        ...(draft.colorBy&&Object.keys(tipGroups).length?{tipGroups,groupTitle:draft.colorBy}:{}),
      });
      const s=parsed.summary;
      const summaryLine=`${s.tipCount.toLocaleString('en-US')} tips · ${s.rooted?'rooted':'unrooted'} · `
        +`${s.hasBranchLengths?'phylogram':'cladogram'} · unit: ${parsed.branchUnit}`;
      return {
        settings,
        preview:`<p class="select-preview-count">${esc(summaryLine)}</p><div class="phylo-svg-preview" style="overflow:auto;max-height:520px;border:1px solid var(--border,#ddd);border-radius:6px;background:#fff">${svg}</div>`,
      };
    },
    wire:(root,draft,redraw)=>{
      root.querySelector<HTMLInputElement>('#tree-file')?.addEventListener('change',async e=>{
        const file=(e.target as HTMLInputElement).files?.[0];
        if(!file)return;
        draft.filename=file.name;
        draft.text=await file.text();
        redraw();
      });
      root.querySelector<HTMLTextAreaElement>('#tree-text')?.addEventListener('change',e=>{
        draft.text=(e.target as HTMLTextAreaElement).value;redraw();
      });
      root.querySelector<HTMLSelectElement>('#tree-format')?.addEventListener('change',e=>{
        draft.format=(e.target as HTMLSelectElement).value as ''|TreeFormat;redraw();
      });
      root.querySelector<HTMLSelectElement>('#tree-unit')?.addEventListener('change',e=>{
        draft.branchUnit=(e.target as HTMLSelectElement).value as BranchUnit;redraw();
      });
      root.querySelector<HTMLInputElement>('#tree-rooted')?.addEventListener('change',e=>{
        draft.requireRooted=(e.target as HTMLInputElement).checked;redraw();
      });
      root.querySelector<HTMLSelectElement>('#tree-color')?.addEventListener('change',e=>{
        draft.colorBy=(e.target as HTMLSelectElement).value;redraw();
      });
    },
    apply:async draft=>{
      const parsed=draft.parsed;
      if(!parsed)return;
      const dataRef=await kit.keepPayload(parsed);
      kit.keep(w=>{
        const t=w.nodes.find(x=>x.id===node.id);
        if(t?.type!=='tree_input')return;
        t.params.data=parsed;
        t.params.dataRef=dataRef;
        delete t.params.sourceText;
        t.params.format=parsed.format;
        t.params.branchUnit=parsed.branchUnit;
        if(draft.requireRooted)t.params.requireRooted=true;else delete t.params.requireRooted;
        if(draft.colorBy)t.params.colorBy=draft.colorBy;else delete t.params.colorBy;
        if(draft.filename)t.params.sourceInfo={fileName:draft.filename,format:parsed.format};
      });
    },
  },esc);
}

export const treeInspector:OwnInspector<'tree_input'>={
  markup:(n,kit)=>{
    const k=kit as GenomicStepKit,p=n.params,why=k.unfinished(n.id),ran=k.receipt(n.id)?.method;
    // THE TREE OPENS ON A PAGE OF ITS OWN (0.236 item 2), as the donut's moves do: drawn in the Inspector's column, the
    // Makona tree's 1,610 tips were 560 px of overlapping rows in a 360 px box, cut off at the side. Not drawn here.
    const tree=k.phyloTree(n.id);
    const svgBlock=tree
      ?`<div class="inspector-actions">${wholeTreeButton(`inspector:${n.id}`,tree,{title:p.label||tree.title||'Phylogenetic tree',
          ...(p.colorBy&&Object.keys(tipGroupsBy(tree,p.colorBy)).length?{tipGroups:tipGroupsBy(tree,p.colorBy),groupTitle:p.colorBy}:{})},'button')}`
        +`<button id="download-phylo-svg" type="button" class="button">Download tree (SVG)</button></div>`
      :'';
    return kit.section('Label',kit.name('tree-label',p.label||'Phylogenetic tree'))
      +kit.section('Settings',`<p class="standard-sentence">${kit.esc(treeSentence(p))}</p>`
        // WHERE IT CAME FROM, as Tabular data says it (0.236 item 2): a tree with no source described has no note in
        // Methods, so its picture had nowhere to go in the notes or a draft.
        +`<p class="standard-state" data-tree-source>Where it came from: ${kit.esc(sourceSaid(p.provenance))}</p>`+configure
        +'<div class="inspector-actions"><button id="describe-source" class="button">Describe source…</button></div>')
      +kit.section('Result',`<p class="standard-result${why?' standard-result-warning':''}">`
        +`${kit.esc(why?`The last run could not compute this step: ${why}`:ran??'Not run yet.')}</p>${svgBlock}<div data-standard-result></div>`);
  },
  wire:(n,kit,root)=>{
    const k=kit as GenomicStepKit;
    root.querySelector('#configure-step')?.addEventListener('click',()=>{
      const node=kit.workflow().nodes.find(x=>x.id===n.id);
      if(node?.type==='tree_input')openTreeConfig(k,node as WorkflowNode<'tree_input'>);
    });
    root.querySelector('#describe-source')?.addEventListener('click',()=>openSourceDialog(n.params.label||'Phylogenetic tree',n.params.provenance,
      provenance=>k.keep(w=>{const x=w.nodes.find(m=>m.id===n.id);if(x?.type==='tree_input')(x as WorkflowNode<'tree_input'>).params.provenance=provenance;}),kit.esc));
    root.querySelector('#download-phylo-svg')?.addEventListener('click',()=>{
      const svg=k.phyloSvg(n.id);
      if(!svg)return;
      const slug=(n.params.label||'phylogenetic-tree').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'phylogenetic-tree';
      downloadText(`${slug}.svg`,svg,'image/svg+xml;charset=utf-8');
    });
  },
};

export const GENOMIC_STEP_INSPECTORS={
  sequence_input:sequenceInspector,
  call_mutations:callMutationsInspector,
  genetic_distance:geneticDistanceInspector,
  tree_input:treeInspector,
};
