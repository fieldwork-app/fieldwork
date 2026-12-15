/** Genomic Epidemiology Phase B — Spike 4: Pairwise genetic distance (TN93, SNP, p-distance),
 *  HIV-TRACE ambiguity resolution, DRM-site masking, and edge DataTable output for `Shape table as network`.
 *
 *  Design goals tested by this spike:
 *  1. Pure TypeScript, zero external dependencies, worker-safe (no DOM).
 *  2. Exact Tamura-Nei 1993 (TN93) pairwise distance with 16x16 precomputed IUPAC tables supporting:
 *     - 'resolve' (HIV-TRACE default: overlapping IUPAC codes resolve to shared base(s), 0 difference)
 *     - 'average' (average over all concrete base pairs)
 *     - 'skip'    (strict unambiguous A/C/G/T sites only — matches R `ape::dist.dna(model="TN93")` pairwise deletion)
 *  3. First-class convergent-site masking (e.g., WHO 2009 SDRM codons in HXB2 PR + RT) so convergent HIV drug
 *     resistance mutations do not create false molecular transmission links.
 *  4. Direct projection from Spike 2's pairwise alignments onto HXB2 coordinates (no external MSA tool needed)
 *     and direct handoff of thresholded links into Fieldwork's existing `shapeAsNetwork`.
 */
import type {DataTable} from './data-table.js';
import {kernelHere} from './kernel-handle.js';
import type {PairwiseAlignment} from './pairwise-align-and-call.js';
import type {SequenceSet} from './sequence-set.js';
import {assertAlignedNucleotide} from './sequence-set.js';

export type DistanceMetric='tn93'|'snp'|'p-distance';
export type AmbiguityMode='resolve'|'average'|'skip';

export interface GeneticDistanceOptions {
  metric:DistanceMetric;
  ambiguityMode?:AmbiguityMode;
  /** Keep only pairs with distance <= maxDistance (e.g., 0.015 for HIV-TRACE TN93, 2 for Ebola SNPs).
   *  Omit or set Infinity to emit every comparable pair (for small sets). */
  maxDistance?:number;
  /** Minimum comparable (non-gap, non-masked) overlapping sites required to compute a pair (default 100). */
  minOverlap?:number;
  /** Optional 0-based alignment column mask (1 = masked/excluded, 0 = included). */
  siteMask?:Uint8Array;
}

export interface GeneticLink {
  source:string;
  target:string;
  distance:number;
  overlapBp:number;
  differences:number;
}

export interface GeneticDistanceResult {
  metric:DistanceMetric;
  ambiguityMode:AmbiguityMode;
  sequenceCount:number;
  alignmentLength:number;
  maskedSites:number;
  totalPairs:number;
  comparablePairs:number;
  skippedLowOverlap:number;
  saturatedPairs:number;
  links:GeneticLink[];
}

/** WHO 2009 Surveillance Drug Resistance Mutation (SDRM) codon positions in HIV-1 HXB2 pol (Bennett et al. 2009):
 *  18 PR codons + 25 RT codons = 43 codons (129 nt positions). */
export const HXB2_PR_SDRM_CODONS:readonly number[]=[23,24,30,32,46,47,48,50,53,54,73,76,82,83,84,85,88,90];
export const HXB2_RT_SDRM_CODONS:readonly number[]=[41,65,67,69,70,74,75,77,100,101,103,106,115,116,151,179,181,184,188,190,210,215,219,225,230];

/** Build a 0-based nucleotide mask over a reference-coordinate slice [windowStart1..windowEnd1] (1-based inclusive)
 *  covering all WHO 2009 SDRM codons in HXB2 PR (2253..2549) and RT (2550..4229). */
export function buildHxb2SdrmMask(windowStart1:number,windowEnd1:number):Uint8Array{
  const mask=new Uint8Array(windowEnd1-windowStart1+1);
  const maskCodon=(geneStart1:number,codon1:number)=>{
    const p1=geneStart1+(codon1-1)*3;
    for(let k=0;k<3;k++){
      const idx=p1+k-windowStart1;
      if(idx>=0&&idx<mask.length)mask[idx]=1;
    }
  };
  for(const c of HXB2_PR_SDRM_CODONS)maskCodon(2253,c);
  for(const c of HXB2_RT_SDRM_CODONS)maskCodon(2550,c);
  return mask;
}

/** Project Spike 2 pairwise alignments onto a common reference-coordinate alignment [windowStart1..windowEnd1].
 *  Sites outside a sequence's coverage become '-'; insertions relative to the reference are omitted (standard
 *  reference-coordinate MSA used by HIV-TRACE / Nextclade / Augur). */
export function projectAlignmentsToWindow(
  alignments:readonly PairwiseAlignment[],
  windowStart1:number,
  windowEnd1:number,
  referenceName='HXB2',
):SequenceSet{
  const len=windowEnd1-windowStart1+1;
  let totalGaps=0,totalAmbiguous=0,sequencesWithAmbiguity=0;
  const ambigSyms:Record<string,number>={};
  const sequences=alignments.map(a=>{
    const chars=new Array<string>(len);
    let gaps=0,ambig=0,gc=0,canon=0;
    for(let i=0;i<len;i++){
      const refPos1=windowStart1+i;
      const ch=(refPos1>=a.refStart1&&refPos1<=a.refEnd1)?(a.refAligned[refPos1-a.refStart1]||'-'):'-';
      chars[i]=ch;
      if(ch==='-'){gaps++;}
      else if(ch==='A'||ch==='C'||ch==='G'||ch==='T'){canon++;if(ch==='G'||ch==='C')gc++;}
      else{ambig++;ambigSyms[ch]=(ambigSyms[ch]??0)+1;}
    }
    totalGaps+=gaps;
    totalAmbiguous+=ambig;
    if(ambig>0)sequencesWithAmbiguity++;
    return {
      id:a.queryId,
      description:'',
      sequence:chars.join(''),
      length:len,
      ungappedLength:len-gaps,
      gapCount:gaps,
      ambiguousCount:ambig,
      gcPercent:canon>0?Math.round((gc/canon)*10000)/100:null,
    };
  });
  return {
    kind:'sequence-set',
    alphabet:'dna',
    aligned:true,
    alignmentStatus:'declared-aligned',
    reference:{name:referenceName,coordinateSystem:`1-based ${windowStart1}..${windowEnd1}`},
    sequences,
    summary:{
      sequenceCount:sequences.length,
      totalResidues:sequences.length*len,
      lengthMin:len,
      lengthMax:len,
      equalLength:true,
      hasGaps:totalGaps>0,
      totalGaps,
      totalAmbiguous,
      sequencesWithAmbiguity,
      ambiguitySymbols:ambigSyms,
    },
  };
}

// Compact base alphabet encoding: 0=gap/masked, 1=A, 2=C, 3=G, 4=T/U, 5..15=IUPAC ambiguities
const CODE_OF=new Uint8Array(128);
const CHARS=['-','A','C','G','T','R','Y','M','K','S','W','B','D','H','V','N'];
for(let i=1;i<CHARS.length;i++)CODE_OF[CHARS[i]!.charCodeAt(0)]=i;
CODE_OF['U'.charCodeAt(0)]=4;

// Concrete base sets (0=A, 1=C, 2=G, 3=T) for codes 1..15
const BASES_OF:readonly (readonly number[])[]=[
  [],          // 0: gap/masked
  [0],         // 1: A
  [1],         // 2: C
  [2],         // 3: G
  [3],         // 4: T
  [0,2],       // 5: R (A,G)
  [1,3],       // 6: Y (C,T)
  [0,1],       // 7: M (A,C)
  [2,3],       // 8: K (G,T)
  [1,2],       // 9: S (C,G)
  [0,3],       // 10: W (A,T)
  [1,2,3],     // 11: B (C,G,T)
  [0,2,3],     // 12: D (A,G,T)
  [0,1,3],     // 13: H (A,C,T)
  [0,1,2],     // 14: V (A,C,G)
  [0,1,2,3],   // 15: N (A,C,G,T)
];

interface PairTables {
  /** 1 if comparable, 0 if skipped. */
  comp:Uint8Array;
  p1:Float64Array; // purine transition A<->G
  p2:Float64Array; // pyrimidine transition C<->T
  q:Float64Array;  // transversion
  cA:Float64Array; // contribution to A count (out of 2 per site)
  cC:Float64Array;
  cG:Float64Array;
  cT:Float64Array;
}

const TABLE_CACHE=new Map<AmbiguityMode,PairTables>();

function getPairTables(mode:AmbiguityMode):PairTables{
  const cached=TABLE_CACHE.get(mode);
  if(cached)return cached;

  const comp=new Uint8Array(256);
  const p1=new Float64Array(256);
  const p2=new Float64Array(256);
  const q=new Float64Array(256);
  const cA=new Float64Array(256);
  const cC=new Float64Array(256);
  const cG=new Float64Array(256);
  const cT=new Float64Array(256);
  const cArr=[cA,cC,cG,cT];

  for(let a=1;a<16;a++){
    for(let b=1;b<16;b++){
      const idx=(a<<4)|b;
      if(mode==='skip'&&(a>4||b>4))continue;
      const ba=BASES_OF[a]!;
      const bb=BASES_OF[b]!;
      comp[idx]=1;

      if(mode==='resolve'){
        const shared=ba.filter(x=>bb.includes(x));
        if(shared.length>0){
          // Resolved to shared base(s): zero difference, each shared base gets equal weight totaling 2
          const w=2/shared.length;
          for(const x of shared)cArr[x]![idx]!+=w;
          continue;
        }
      }

      // Average over all concrete pairs (ba x bb)
      const inv=1/(ba.length*bb.length);
      for(const x of ba){
        for(const y of bb){
          cArr[x]![idx]!+=inv;
          cArr[y]![idx]!+=inv;
          if(x===y)continue;
          if((x===0&&y===2)||(x===2&&y===0))p1[idx]!+=inv;
          else if((x===1&&y===3)||(x===3&&y===1))p2[idx]!+=inv;
          else q[idx]!+=inv;
        }
      }
    }
  }

  const tables={comp,p1,p2,q,cA,cC,cG,cT};
  TABLE_CACHE.set(mode,tables);
  return tables;
}

/** Exact Tamura-Nei 1993 pairwise distance from accumulated site statistics. Returns null if saturated/degenerate. */
function tn93FromStats(nComp:number,sP1:number,sP2:number,sQ:number,nA:number,nC:number,nG:number,nT:number):number|null{
  if(nComp<=0)return null;
  if(sP1===0&&sP2===0&&sQ===0)return 0;
  const invN=1/nComp;
  const inv2N=0.5*invN;
  const P1=sP1*invN;
  const P2=sP2*invN;
  const Q=sQ*invN;
  const gA=nA*inv2N,gC=nC*inv2N,gG=nG*inv2N,gT=nT*inv2N;
  const gR=gA+gG,gY=gC+gT;
  if(gR<=0||gY<=0)return null;
  const K1=(2*gA*gG)/gR;
  const K2=(2*gC*gT)/gY;
  if(K1<=0||K2<=0)return null;
  const K3=2*(gR*gY-(gA*gG*gY)/gR-(gC*gT*gR)/gY);
  const w1=1-P1/K1-Q/(2*gR);
  const w2=1-P2/K2-Q/(2*gY);
  const w3=1-Q/(2*gR*gY);
  if(w1<=0||w2<=0||w3<=0)return null;
  const d=-K1*Math.log(w1)-K2*Math.log(w2)-K3*Math.log(w3);
  return Number.isFinite(d)?Math.max(0,d):null;
}

/** Compute pairwise genetic distances across an aligned nucleotide SequenceSet. */
export function computeGeneticDistances(set:SequenceSet,opts:GeneticDistanceOptions):GeneticDistanceResult{
  assertAlignedNucleotide(set,{minSequences:2});
  const mode=opts.ambiguityMode??'resolve';
  const metric=opts.metric;
  const maxDist=opts.maxDistance??Infinity;
  const minOverlap=opts.minOverlap??100;
  const mask=opts.siteMask;

  const N=set.sequences.length;
  const L=set.summary.lengthMin;
  if(mask&&mask.length!==L)
    throw new Error(`Site mask length (${mask.length}) does not match alignment length (${L}).`);

  // Strip masked columns up front into a compact unmasked index list so inner loop never checks mask[]!
  const unmaskedCols:number[]=[];
  for(let k=0;k<L;k++)if(!mask||mask[k]===0)unmaskedCols.push(k);
  const U=unmaskedCols.length;
  const maskedSites=L-U;

  // Encode all sequences into compact Uint8Arrays of length U
  const encoded:Uint8Array[]=new Array(N);
  const ids:string[]=new Array(N);
  for(let i=0;i<N;i++){
    const seq=set.sequences[i]!.sequence;
    ids[i]=set.sequences[i]!.id;
    const buf=new Uint8Array(U);
    for(let u=0;u<U;u++){
      const c=seq.charCodeAt(unmaskedCols[u]!);
      buf[u]=c<128?CODE_OF[c]!:0;
    }
    encoded[i]=buf;
  }

  const {comp,p1,p2,q,cA,cC,cG,cT}=getPairTables(mode);
  const links:GeneticLink[]=[];
  let totalPairs=0,comparablePairs=0,skippedLowOverlap=0,saturatedPairs=0;

  for(let i=0;i<N;i++){
    const si=encoded[i]!;
    for(let j=i+1;j<N;j++){
      totalPairs++;
      const sj=encoded[j]!;
      let nComp=0,sP1=0,sP2=0,sQ=0,nA=0,nC=0,nG=0,nT=0;

      // Hot loop: fast-path canonical identical bases (a === b && a in 1..4) accounts for ~90%+ of viral sites!
      for(let u=0;u<U;u++){
        const a=si[u]!;
        if(a===0)continue;
        const b=sj[u]!;
        if(b===0)continue;
        if(a===b&&a<=4){
          nComp++;
          if(a===1)nA+=2;
          else if(a===2)nC+=2;
          else if(a===3)nG+=2;
          else nT+=2;
          continue;
        }
        const idx=(a<<4)|b;
        if(comp[idx]===0)continue;
        nComp++;
        sP1+=p1[idx]!;
        sP2+=p2[idx]!;
        sQ+=q[idx]!;
        nA+=cA[idx]!;
        nC+=cC[idx]!;
        nG+=cG[idx]!;
        nT+=cT[idx]!;
      }

      if(nComp<minOverlap){skippedLowOverlap++;continue;}
      comparablePairs++;
      const diffs=sP1+sP2+sQ;
      let dist:number|null;
      if(metric==='snp')dist=diffs;
      else if(metric==='p-distance')dist=diffs/nComp;
      else dist=tn93FromStats(nComp,sP1,sP2,sQ,nA,nC,nG,nT);

      if(dist===null){saturatedPairs++;continue;}
      if(dist<=maxDist){
        links.push({
          source:ids[i]!,
          target:ids[j]!,
          distance:Math.round(dist*1e8)/1e8,
          overlapBp:nComp,
          differences:Math.round(diffs*1e4)/1e4,
        });
      }
    }
  }

  return {
    metric,
    ambiguityMode:mode,
    sequenceCount:N,
    alignmentLength:L,
    maskedSites,
    totalPairs,
    comparablePairs,
    skippedLowOverlap,
    saturatedPairs,
    links,
  };
}

/** Compute pairwise genetic distances using the Rust/WASM epi kernel (`genetic_distance.rs`).
 *  Produces identical outputs to `computeGeneticDistances` with zero-copy linear-memory transfer. */
export function computeGeneticDistancesWithKernel(set:SequenceSet,opts:GeneticDistanceOptions):GeneticDistanceResult{
  assertAlignedNucleotide(set,{minSequences:2});
  const mode=opts.ambiguityMode??'resolve';
  const metric=opts.metric;
  const maxDist=opts.maxDistance??Infinity;
  const minOverlap=opts.minOverlap??100;
  const mask=opts.siteMask;

  const N=set.sequences.length;
  const L=set.summary.lengthMin;
  if(mask&&mask.length!==L)
    throw new Error(`Site mask length (${mask.length}) does not match alignment length (${L}).`);

  const k=kernelHere();
  if(k.gen_dist_prepare(N,L)!==1)throw new Error('WASM genetic distance kernel could not allocate buffers.');

  const seqView=new Uint8Array(k.memory.buffer,k.gen_dist_ptr(0),N*L);
  const ids=new Array<string>(N);
  for(let i=0;i<N;i++){
    const rec=set.sequences[i]!;
    ids[i]=rec.id;
    const s=rec.sequence;
    const base=i*L;
    for(let c=0;c<L;c++)seqView[base+c]=s.charCodeAt(c)&0x7f;
  }
  if(mask){
    const maskView=new Uint8Array(k.memory.buffer,k.gen_dist_ptr(1),L);
    maskView.set(mask);
  }

  const metricCode=metric==='tn93'?0:metric==='snp'?1:2;
  const modeCode=mode==='resolve'?0:mode==='average'?1:2;
  const count=k.gen_dist_run(metricCode,modeCode,maxDist,minOverlap)>>>0;
  if(count===0xffffffff)throw new Error('WASM genetic distance kernel failed.');

  const stats=new Float64Array(k.memory.buffer,k.gen_dist_ptr(2),6);
  const out=new Float64Array(k.memory.buffer,k.gen_dist_ptr(3),count*5);
  const links:GeneticLink[]=new Array(count);
  for(let idx=0;idx<count;idx++){
    const o=idx*5;
    links[idx]={
      source:ids[out[o]!]!,
      target:ids[out[o+1]!]!,
      distance:Math.round(out[o+2]!*1e8)/1e8,
      overlapBp:out[o+3]!,
      differences:Math.round(out[o+4]!*1e4)/1e4,
    };
  }
  return {
    metric,
    ambiguityMode:mode,
    sequenceCount:N,
    alignmentLength:L,
    maskedSites:stats[4]!,
    totalPairs:stats[0]!,
    comparablePairs:stats[1]!,
    skippedLowOverlap:stats[2]!,
    saturatedPairs:stats[3]!,
    links,
  };
}

/** Emit thresholded genetic links as a Fieldwork DataTable compatible with `shapeAsNetwork({shape:'links', from:'sequence_a', to:'sequence_b'})`. */
export function geneticLinksTable(res:GeneticDistanceResult):DataTable{
  const unit=res.metric==='snp'?'SNPs':'substitutions/site';
  const keys=['sequence_a','sequence_b','overlap_bp','differences'];
  const rows=res.links.map(l=>({
    key:{
      sequence_a:l.source,
      sequence_b:l.target,
      overlap_bp:String(l.overlapBp),
      differences:String(l.differences),
    },
    value:l.distance,
  }));
  return {
    kind:'data-table',
    keys,
    valueField:'distance',
    unit,
    record:{one:'genetic link',many:'genetic links'},
    primaryKey:['sequence_a','sequence_b'],
    numericKeys:{overlap_bp:'bp',differences:'substitutions'},
    rows,
    rowCount:rows.length,
    missingValueCount:0,
  };
}
