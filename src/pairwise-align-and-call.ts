/** Genomic Epidemiology Phase B — Spike 2: Browser-side pairwise reference aligner & IUPAC-aware mutation caller.
 *
 *  Design goals tested by this spike:
 *  1. Pure TypeScript, zero external dependencies, worker-safe (no DOM).
 *  2. Handles raw UNALIGNED partial amplicons (e.g., GenBank Sanger HIV-1 pol 1,017-1,643 bp against 9,719 bp HXB2)
 *     via k-mer seed diagonal estimation + banded Gotoh affine-gap semi-global alignment (free end-gaps on reference).
 *  3. IUPAC-aware alignment scoring and codon mixture expansion (critical for Sanger chromatograms: 95% of Steegen
 *     et al.'s 277 isolates carry mixed bases like R, Y, M, K, W, S).
 *  4. Detects and reports reverse-complement orientation, frameshifts, premature stop codons, insertions, deletions,
 *     and gene coverage rather than silently producing wrong mutations.
 *  5. Emits both structured per-sequence calls and a standard Fieldwork `DataTable` ready for `Apply ruleset` (Spike 3),
 *     `Group table`, `Chart`, and `Map`.
 */
import type {DataTable} from './data-table.js';
import {kernelHere} from './kernel-handle.js';
import type {SequenceRecord, SequenceSet} from './sequence-set.js';

export interface GeneRegion {
  /** Short canonical gene code (e.g., "PR", "RT", "IN", "GP"). */
  name:string;
  /** 1-based inclusive start coordinate on the reference sequence. */
  start1:number;
  /** 1-based inclusive end coordinate on the reference sequence (must be a multiple of 3 bases long). */
  end1:number;
}

export interface ReferencePanel {
  accession:string;
  name:string;
  sequence:string;
  genes:GeneRegion[];
}

/** Standard HIV-1 HXB2 (K03455.1) pol gene coordinates (1-based inclusive). */
export const HXB2_POL_GENES:readonly GeneRegion[]=[
  {name:'PR',start1:2253,end1:2549}, // 99 aa
  {name:'RT',start1:2550,end1:4229}, // 560 aa
  {name:'IN',start1:4230,end1:5093}, // 288 aa (excludes terminal TAA at 5094..5096)
];

export interface PairwiseAlignment {
  queryId:string;
  strand:'+'|'-';
  /** 1-based reference start and end covered by the query alignment. */
  refStart1:number;
  refEnd1:number;
  /** 1-based query start and end aligned (for semi-global alignment, 1..query.length). */
  queryStart1:number;
  queryEnd1:number;
  score:number;
  identityPercent:number;
  /** Reference-indexed aligned base ('A'..'Z' or '-' for deletion, '' if uncovered). Length = refEnd1 - refStart1 + 1. */
  refAligned:string[];
  /** Insertions occurring immediately AFTER 1-based reference position `refPos1`. */
  insertions:Map<number,string>;
  gapOpens:number;
  gapBases:number;
}

export interface GeneCallResult {
  gene:string;
  coveredCodons:number;
  firstCodon:number|null;
  lastCodon:number|null;
  /** Canonical AA mutations (e.g., ["K103N", "M184V"]), sorted by codon position then alt AA. */
  mutations:string[];
  /** Mutations that arose from an IUPAC nucleotide mixture (subset of `mutations`, e.g., K103N from AAW). */
  mixtureMutations:string[];
  deletions:string[];
  insertions:string[];
  frameshifts:number[];
  stopCodons:number[];
  ambiguousCodons:number[];
}

export type AmbiguousCodonPolicy='strict-phased'|'permissive';

export interface CallMutationsOptions {
  /** Band half-width for Gotoh semi-global alignment (default 64 bp). */
  band?:number;
  /** How to handle Sanger codons with multiple ambiguous IUPAC bases (e.g. RTR -> {V, I, M} or YAK -> {Q, H, Y, *}).
   *  - 'strict-phased' (default, WHO CPR / surveillance): refuses codons with >= 2 ambiguous bases that translate to
   *    more than 1 distinct AA (recording them in `ambiguousCodons`), preventing unphased chimeric calls like RTR -> V75M.
   *  - 'permissive': expands all codons translating to <= 4 distinct AAs (calling every non-reference AA). */
  ambiguousCodonPolicy?:AmbiguousCodonPolicy;
}
export interface SequenceMutationCall {
  id:string;
  description:string;
  strand:'+'|'-';
  refStart1:number;
  refEnd1:number;
  identityPercent:number;
  gapOpens:number;
  genes:Record<string,GeneCallResult>;
}

const IUPAC_MASK=new Uint8Array(128);
// Bitmask: A=1, C=2, G=4, T/U=8
const setMask=(ch:string,m:number)=>{IUPAC_MASK[ch.charCodeAt(0)]=m;};
setMask('A',1);setMask('C',2);setMask('G',4);setMask('T',8);setMask('U',8);
setMask('R',1|4);setMask('Y',2|8);setMask('M',1|2);setMask('K',4|8);setMask('S',2|4);setMask('W',1|8);
setMask('B',2|4|8);setMask('D',1|4|8);setMask('H',1|2|8);setMask('V',1|2|4);setMask('N',1|2|4|8);

const IUPAC_BASES:Record<string,readonly string[]>={
  A:['A'],C:['C'],G:['G'],T:['T'],U:['T'],
  R:['A','G'],Y:['C','T'],M:['A','C'],K:['G','T'],S:['C','G'],W:['A','T'],
  B:['C','G','T'],D:['A','G','T'],H:['A','C','T'],V:['A','C','G'],N:['A','C','G','T'],
};

const COMPLEMENT:Record<string,string>={
  A:'T',T:'A',U:'A',C:'G',G:'C',
  R:'Y',Y:'R',M:'K',K:'M',S:'S',W:'W',
  B:'V',V:'B',D:'H',H:'D',N:'N','-':'-',
};

const CODON_TABLE:Record<string,string>={
  TTT:'F',TTC:'F',TTA:'L',TTG:'L',CTT:'L',CTC:'L',CTA:'L',CTG:'L',
  ATT:'I',ATC:'I',ATA:'I',ATG:'M',GTT:'V',GTC:'V',GTA:'V',GTG:'V',
  TCT:'S',TCC:'S',TCA:'S',TCG:'S',CCT:'P',CCC:'P',CCA:'P',CCG:'P',
  ACT:'T',ACC:'T',ACA:'T',ACG:'T',GCT:'A',GCC:'A',GCA:'A',GCG:'A',
  TAT:'Y',TAC:'Y',TAA:'*',TAG:'*',CAT:'H',CAC:'H',CAA:'Q',CAG:'Q',
  AAT:'N',AAC:'N',AAA:'K',AAG:'K',GAT:'D',GAC:'D',GAA:'E',GAG:'E',
  TGT:'C',TGC:'C',TGA:'*',TGG:'W',CGT:'R',CGC:'R',CGA:'R',CGG:'R',
  AGT:'S',AGC:'S',AGA:'R',AGG:'R',GGT:'G',GGC:'G',GGA:'G',GGG:'G',
};

export function reverseComplement(seq:string):string{
  const out=new Array<string>(seq.length);
  for(let i=0;i<seq.length;i++)out[seq.length-1-i]=COMPLEMENT[seq[i]!]??'N';
  return out.join('');
}

/** Build a k-mer seed index of a reference sequence (once per reference). */
export interface ReferenceSeedIndex {
  k:number;
  reference:string;
  /** Maps canonical k-mer -> array of 0-based reference positions. */
  kmers:Map<string,number[]>;
}

export function buildReferenceIndex(reference:string,k=9):ReferenceSeedIndex{
  const ref=reference.toUpperCase().replace(/U/g,'T');
  const kmers=new Map<string,number[]>();
  for(let i=0;i<=ref.length-k;i++){
    const sub=ref.slice(i,i+k);
    // Only index unambiguous ACGT seeds
    let ok=true;
    for(let j=0;j<k;j++){
      const c=sub.charCodeAt(j);
      if(c!==65&&c!==67&&c!==71&&c!==84){ok=false;break;}
    }
    if(!ok)continue;
    let list=kmers.get(sub);
    if(!list){list=[];kmers.set(sub,list);}
    list.push(i);
  }
  return {k,reference:ref,kmers};
}

function estimateDiagonal(index:ReferenceSeedIndex,query:string):{diag:number;hits:number}{
  const {k,kmers}=index;
  const counts=new Map<number,number>();
  // Sample every 2nd base (fast, plenty of seeds even with 15% HIV subtype divergence)
  const step=query.length>400?2:1;
  for(let q=0;q<=query.length-k;q+=step){
    const sub=query.slice(q,q+k);
    const hits=kmers.get(sub);
    if(!hits||hits.length>8)continue;
    for(let h=0;h<hits.length;h++){
      // Quantize diagonal into 4-bp bins so small indels still vote together
      const bin=Math.round((hits[h]!-q)/4)*4;
      counts.set(bin,(counts.get(bin)??0)+1);
    }
  }
  let bestDiag=0,bestHits=0;
  for(const [d,c] of counts){
    if(c>bestHits){bestHits=c;bestDiag=d;}
  }
  return {diag:bestDiag,hits:bestHits};
}

/** Banded Gotoh affine-gap semi-global alignment: free leading & trailing gaps on the reference window,
 *  full query aligned end-to-end against a reference slice around the seeded diagonal. */
export function alignQueryToReference(
  index:ReferenceSeedIndex,
  queryId:string,
  rawQuery:string,
  opts:{band?:number;match?:number;ambigMatch?:number;mismatch?:number;gapOpen?:number;gapExtend?:number}={},
):PairwiseAlignment{
  const qClean=rawQuery.toUpperCase().replace(/U/g,'T').replace(/-/g,'');
  const fwd=estimateDiagonal(index,qClean);
  const rcSeq=reverseComplement(qClean);
  const rev=estimateDiagonal(index,rcSeq);

  const strand:'+'|'-'=rev.hits>fwd.hits*1.2?'-':'+';
  const query=strand==='+'?qClean:rcSeq;
  const est=strand==='+'?fwd:rev;

  const band=opts.band??64;
  const matchScore=opts.match??2;
  const ambigMatchScore=opts.ambigMatch??1;
  const mismatchScore=opts.mismatch??-2;
  const gapOpen=opts.gapOpen??-6;
  const gapExtend=opts.gapExtend??-1;

  const ref=index.reference;
  // Slice reference window tightly around seeded diagonal with generous padding for indels/terminal overhangs
  const pad=band+48;
  const winStart=est.hits>0?Math.max(0,est.diag-pad):0;
  const winEnd=est.hits>0?Math.min(ref.length,est.diag+query.length+pad):ref.length;
  const R=ref.slice(winStart,winEnd);
  const m=query.length;
  const n=R.length;
  const centerOffset=est.hits>0?(est.diag-winStart):0;
  const halfBand=est.hits>0?band:Math.max(m,n);

  const NEG=-1_000_000_000;
  // Band width per row i: j in [jMin(i), jMax(i)] where j = i + centerOffset + delta, delta in [-halfBand, +halfBand]
  const width=2*halfBand+1;
  const rows=m+1;

  // M = match/mismatch, Ix = gap in reference (insertion in query), Iy = gap in query (deletion in query)
  const M=new Int32Array(rows*width);
  const Ix=new Int32Array(rows*width);
  const Iy=new Int32Array(rows*width);
  // Traceback packed per cell: bits 0..1 = M parent (0=M,1=Ix,2=Iy), bits 2..3 = Ix parent (0=M,1=Ix), bits 4..5 = Iy parent (0=M,2=Iy)
  const TB=new Uint8Array(rows*width);

  M.fill(NEG);
  Ix.fill(NEG);
  Iy.fill(NEG);

  // Row 0: free leading gaps on reference (query can start anywhere in reference window!)
  for(let d=-halfBand;d<=halfBand;d++){
    const j=centerOffset+d;
    if(j>=0&&j<=n){
      M[d+halfBand]=0;
    }
  }

  const refMasks=new Uint8Array(n);
  for(let j=0;j<n;j++)refMasks[j]=IUPAC_MASK[R.charCodeAt(j)]!;
  const qMasks=new Uint8Array(m);
  for(let i=0;i<m;i++)qMasks[i]=IUPAC_MASK[query.charCodeAt(i)]!;

  for(let i=1;i<=m;i++){
    const rowOff=i*width;
    const prevOff=(i-1)*width;
    const qm=qMasks[i-1]!;
    const qCanon=(qm&(qm-1))===0&&qm!==0;

    for(let d=-halfBand;d<=halfBand;d++){
      const j=i+centerOffset+d;
      if(j<0||j>n)continue;
      const idx=rowOff+d+halfBand;

      // 1. Ix(i, j): consume query[i-1], advance i without advancing j -> comes from (i-1, j) which is delta' = d + 1
      if(d+1<=halfBand){
        const pIdx=prevOff+(d+1)+halfBand;
        const fromM=M[pIdx]!+gapOpen+gapExtend;
        const fromIx=Ix[pIdx]!+gapExtend;
        if(fromM>=fromIx){
          Ix[idx]=fromM;
          // TB bits 2..3 = 0 (M)
        }else{
          Ix[idx]=fromIx;
          TB[idx]|=1<<2;
        }
      }

      // 2. Iy(i, j): consume R[j-1], advance j without advancing i -> comes from (i, j-1) which is delta' = d - 1
      if(j>0&&d-1>=-halfBand){
        const pIdx=rowOff+(d-1)+halfBand;
        const fromM=M[pIdx]!+gapOpen+gapExtend;
        const fromIy=Iy[pIdx]!+gapExtend;
        if(fromM>=fromIy){
          Iy[idx]=fromM;
          // TB bits 4..5 = 0 (M)
        }else{
          Iy[idx]=fromIy;
          TB[idx]|=2<<4;
        }
      }

      // 3. M(i, j): match query[i-1] with R[j-1] -> comes from (i-1, j-1) which is same delta' = d
      if(j>0){
        const pIdx=prevOff+d+halfBand;
        const rm=refMasks[j-1]!;
        let sub:number;
        if((qm&rm)!==0){
          sub=(qCanon&&qm===rm)?matchScore:ambigMatchScore;
        }else{
          sub=mismatchScore;
        }
        const mPrev=M[pIdx]!;
        const ixPrev=Ix[pIdx]!;
        const iyPrev=Iy[pIdx]!;
        let best=mPrev,src=0;
        if(ixPrev>best){best=ixPrev;src=1;}
        if(iyPrev>best){best=iyPrev;src=2;}
        if(best>NEG/2){
          M[idx]=best+sub;
          TB[idx]|=src;
        }
      }
    }
  }

  // Free trailing gaps on reference: pick best score across row m
  let bestScore=NEG,bestD=0,bestState=0;
  const lastRow=m*width;
  for(let d=-halfBand;d<=halfBand;d++){
    const j=m+centerOffset+d;
    if(j<0||j>n)continue;
    const idx=lastRow+d+halfBand;
    if(M[idx]!>bestScore){bestScore=M[idx]!;bestD=d;bestState=0;}
    if(Ix[idx]!>bestScore){bestScore=Ix[idx]!;bestD=d;bestState=1;}
    if(Iy[idx]!>bestScore){bestScore=Iy[idx]!;bestD=d;bestState=2;}
  }

  // Traceback from (m, bestD) back to row 0
  let i=m,d=bestD,state=bestState;
  const ops:Array<{op:'M'|'I'|'D';rPos0:number;qCh:string}>=[];
  while(i>0){
    const idx=i*width+d+halfBand;
    const tb=TB[idx]!;
    const j=i+centerOffset+d;
    if(state===0){
      ops.push({op:'M',rPos0:winStart+j-1,qCh:query[i-1]!});
      state=tb&3;
      i--;
    }else if(state===1){
      ops.push({op:'I',rPos0:winStart+j-1,qCh:query[i-1]!});
      state=(tb>>2)&3;
      i--;
      d++;
    }else{
      ops.push({op:'D',rPos0:winStart+j-1,qCh:'-'});
      state=(tb>>4)&3;
      d--;
    }
  }
  ops.reverse();

  // Project onto 1-based reference span [refStart1..refEnd1]
  let refStart0=Infinity,refEnd0=-1;
  for(const o of ops){
    if(o.op==='M'||o.op==='D'){
      if(o.rPos0<refStart0)refStart0=o.rPos0;
      if(o.rPos0>refEnd0)refEnd0=o.rPos0;
    }
  }
  const refStart1=refStart0+1;
  const refEnd1=refEnd0+1;
  const span=refEnd0-refStart0+1;
  const refAligned=new Array<string>(span).fill('');
  const insertions=new Map<number,string>();

  let matches=0,compared=0,gapOpens=0,gapBases=0;
  let prevOp:'M'|'I'|'D'|null=null;
  for(const o of ops){
    if(o.op==='M'){
      refAligned[o.rPos0-refStart0]=o.qCh;
      compared++;
      const qm=IUPAC_MASK[o.qCh.charCodeAt(0)]!;
      const rm=IUPAC_MASK[ref.charCodeAt(o.rPos0)]!;
      if((qm&rm)!==0)matches++;
    }else if(o.op==='D'){
      refAligned[o.rPos0-refStart0]='-';
      gapBases++;
      if(prevOp!=='D')gapOpens++;
    }else{
      const after1=o.rPos0+1;
      insertions.set(after1,(insertions.get(after1)??'')+o.qCh);
      gapBases++;
      if(prevOp!=='I')gapOpens++;
    }
    prevOp=o.op;
  }

  return {
    queryId,
    strand,
    refStart1,
    refEnd1,
    queryStart1:1,
    queryEnd1:query.length,
    score:bestScore,
    identityPercent:compared>0?Math.round((matches/compared)*10000)/100:0,
    refAligned,
    insertions,
    gapOpens,
    gapBases,
  };
}

/** Expand an IUPAC triplet into its set of distinct translated amino acids. */
function translateIupacCodon(
  c0:string,c1:string,c2:string,policy:AmbiguousCodonPolicy='strict-phased',
):{aas:string[];ambiguous:boolean}{
  const b0=IUPAC_BASES[c0],b1=IUPAC_BASES[c1],b2=IUPAC_BASES[c2];
  if(!b0||!b1||!b2)return {aas:[],ambiguous:true};
  const combos=b0.length*b1.length*b2.length;
  if(combos>27)return {aas:[],ambiguous:true};
  const aaSet=new Set<string>();
  for(const x of b0)for(const y of b1)for(const z of b2){
    const aa=CODON_TABLE[x+y+z];
    if(aa)aaSet.add(aa);
  }
  const ambigPositions=(b0.length>1?1:0)+(b1.length>1?1:0)+(b2.length>1?1:0);
  // Strict Sanger phasing: two or more ambiguous bases in one codon cannot be phased from bulk chromatograms
  // (e.g., GTG [V] + ATA [I] reads as RTR, whose Cartesian expansion includes phantom ATG [V75M]).
  if(policy==='strict-phased'&&ambigPositions>=2&&aaSet.size>1)return {aas:[],ambiguous:true};
  if(aaSet.size>4)return {aas:[],ambiguous:true};
  return {aas:[...aaSet].sort(),ambiguous:false};
}

/** Call canonical amino-acid mutations for all declared genes from a pairwise reference alignment. */
export function callMutationsFromAlignment(
  reference:string,
  genes:readonly GeneRegion[],
  aln:PairwiseAlignment,
  description='',
  policy:AmbiguousCodonPolicy='strict-phased',
):SequenceMutationCall{
  const ref=reference.toUpperCase().replace(/U/g,'T');
  const geneResults:Record<string,GeneCallResult>={};

  for(const gene of genes){
    const geneNtLen=gene.end1-gene.start1+1;
    const totalCodons=Math.floor(geneNtLen/3);
    const mutations:string[]=[];
    const mixtureMutations:string[]=[];
    const deletions:string[]=[];
    const insertions:string[]=[];
    const frameshifts:number[]=[];
    const stopCodons:number[]=[];
    const ambiguousCodons:number[]=[];
    let coveredCodons=0,firstCodon:number|null=null,lastCodon:number|null=null;

    for(let c=1;c<=totalCodons;c++){
      const p1=gene.start1+(c-1)*3;
      const p2=p1+1;
      const p3=p1+2;
      if(p1<aln.refStart1||p3>aln.refEnd1)continue;

      const b1=aln.refAligned[p1-aln.refStart1]!;
      const b2=aln.refAligned[p2-aln.refStart1]!;
      const b3=aln.refAligned[p3-aln.refStart1]!;
      if(!b1||!b2||!b3)continue;

      coveredCodons++;
      if(firstCodon===null)firstCodon=c;
      lastCodon=c;

      const refCodon=ref.slice(p1-1,p3);
      const refAA=CODON_TABLE[refCodon];
      if(!refAA)continue;

      // Check insertions inside or right after this codon
      const ins1=aln.insertions.get(p1)??'';
      const ins2=aln.insertions.get(p2)??'';
      const ins3=aln.insertions.get(p3)??'';
      const totalInsLen=ins1.length+ins2.length+ins3.length;
      if(totalInsLen>0){
        if(totalInsLen%3!==0)frameshifts.push(c);
        else insertions.push(`${refAA}${c}ins`);
      }

      const gaps=(b1==='-'?1:0)+(b2==='-'?1:0)+(b3==='-'?1:0);
      if(gaps===3){
        deletions.push(`${refAA}${c}del`);
        continue;
      }
      if(gaps>0){
        frameshifts.push(c);
        continue;
      }

      const {aas,ambiguous}=translateIupacCodon(b1,b2,b3,policy);
      if(ambiguous){
        ambiguousCodons.push(c);
        continue;
      }

      const isMixture=aas.length>1;
      for(const aa of aas){
        if(aa==='*'){
          stopCodons.push(c);
          continue;
        }
        if(aa!==refAA){
          const mut=`${refAA}${c}${aa}`;
          mutations.push(mut);
          if(isMixture)mixtureMutations.push(mut);
        }
      }
    }

    geneResults[gene.name]={
      gene:gene.name,
      coveredCodons,
      firstCodon,
      lastCodon,
      mutations,
      mixtureMutations,
      deletions,
      insertions,
      frameshifts,
      stopCodons,
      ambiguousCodons,
    };
  }

  return {
    id:aln.queryId,
    description,
    strand:aln.strand,
    refStart1:aln.refStart1,
    refEnd1:aln.refEnd1,
    identityPercent:aln.identityPercent,
    gapOpens:aln.gapOpens,
    genes:geneResults,
  };
}

/** Run pairwise alignment + mutation calling across a whole SequenceSet (pure TypeScript reference implementation). */
export function callMutationsOnSet(set:SequenceSet,panel:ReferencePanel,opts?:CallMutationsOptions):SequenceMutationCall[]{
  const index=buildReferenceIndex(panel.sequence);
  const policy=opts?.ambiguousCodonPolicy??'strict-phased';
  return set.sequences.map((rec:SequenceRecord)=>{
    const aln=alignQueryToReference(index,rec.id,rec.sequence,opts);
    return callMutationsFromAlignment(panel.sequence,panel.genes,aln,rec.description,policy);
  });
}

const ASCII_CHARS:readonly string[]=Array.from({length:128},(_,i)=>i===0?'':String.fromCharCode(i));

/** Batch-align a whole SequenceSet against a single reference using the Rust/WASM epi kernel (`sequence_align.rs`).
 *  Builds the 9-mer reference index once in WASM and reuses a pre-warmed I/O + DP arena across all queries. */
export function alignSetWithKernel(
  set:SequenceSet,
  reference:string,
  opts:{band?:number;match?:number;ambigMatch?:number;mismatch?:number;gapOpen?:number;gapExtend?:number}={},
):PairwiseAlignment[]{
  if(set.sequences.length===0)return [];
  const k=kernelHere();
  const refLen=reference.length;
  if(k.seq_align_prepare_ref(refLen)!==1)throw new Error('WASM sequence aligner could not allocate reference buffer.');
  const refPtr=k.seq_align_ref_ptr();
  const refView=new Uint8Array(k.memory.buffer,refPtr,refLen);
  for(let i=0;i<refLen;i++)refView[i]=reference.charCodeAt(i)&0x7f;
  k.seq_align_index_ref();

  const band=opts.band??64;
  const matchScore=opts.match??2;
  const ambigMatchScore=opts.ambigMatch??1;
  const mismatchScore=opts.mismatch??-2;
  const gapOpen=opts.gapOpen??-6;
  const gapExtend=opts.gapExtend??-1;

  let maxQ=0;
  for(const rec of set.sequences)if(rec.sequence.length>maxQ)maxQ=rec.sequence.length;
  if(maxQ===0)return [];
  if(k.seq_align_prepare_query(maxQ,band)!==1)throw new Error('WASM sequence aligner could not allocate query buffer.');

  const out:PairwiseAlignment[]=new Array(set.sequences.length);
  for(let s=0;s<set.sequences.length;s++){
    const rec=set.sequences[s]!;
    const raw=rec.sequence;
    const qPtr=k.seq_align_ptr(0);
    const qView=new Uint8Array(k.memory.buffer,qPtr,raw.length);
    for(let i=0;i<raw.length;i++)qView[i]=raw.charCodeAt(i)&0x7f;

    const ok=k.seq_align_run(raw.length,band,matchScore,ambigMatchScore,mismatchScore,gapOpen,gapExtend);
    if(ok!==1)throw new Error(`WASM sequence aligner failed on sequence ${rec.id}.`);

    const hdr=new Int32Array(k.memory.buffer,k.seq_align_ptr(1),12);
    const strand:'+'|'-'=hdr[0]===1?'-':'+';
    const refStart1=hdr[1]!;
    const refEnd1=hdr[2]!;
    const queryLenClean=hdr[3]!;
    const score=hdr[4]!;
    const matches=hdr[5]!;
    const compared=hdr[6]!;
    const gapOpens=hdr[7]!;
    const gapBases=hdr[8]!;
    const span=hdr[9]!;
    const insCount=hdr[10]!;
    const insTotalBytes=hdr[11]!;

    const alignedBytes=new Uint8Array(k.memory.buffer,k.seq_align_ptr(2),span);
    const refAligned=new Array<string>(span);
    for(let i=0;i<span;i++)refAligned[i]=ASCII_CHARS[alignedBytes[i]!]??'';

    const insertions=new Map<number,string>();
    if(insCount>0){
      const insMeta=new Uint32Array(k.memory.buffer,k.seq_align_ptr(3),3*insCount);
      const insBytes=new Uint8Array(k.memory.buffer,k.seq_align_ptr(4),insTotalBytes);
      for(let c=0;c<insCount;c++){
        const after1=insMeta[3*c]!;
        const off=insMeta[3*c+1]!;
        const len=insMeta[3*c+2]!;
        let str='';
        for(let b=0;b<len;b++)str+=ASCII_CHARS[insBytes[off+b]!]??'';
        insertions.set(after1,str);
      }
    }

    out[s]={
      queryId:rec.id,
      strand,
      refStart1,
      refEnd1,
      queryStart1:1,
      queryEnd1:queryLenClean,
      score,
      identityPercent:compared>0?Math.round((matches/compared)*10000)/100:0,
      refAligned,
      insertions,
      gapOpens,
      gapBases,
    };
  }
  return out;
}

/** Run pairwise alignment (Rust/WASM kernel) + IUPAC mutation calling (TypeScript) across a whole SequenceSet. */
export function callMutationsOnSetWithKernel(set:SequenceSet,panel:ReferencePanel,opts?:CallMutationsOptions):SequenceMutationCall[]{
  const alignments=alignSetWithKernel(set,panel.sequence,opts);
  const policy=opts?.ambiguousCodonPolicy??'strict-phased';
  return alignments.map((aln,i)=>callMutationsFromAlignment(panel.sequence,panel.genes,aln,set.sequences[i]!.description,policy));
}

/** Emit mutation calls as a standard Fieldwork DataTable (1 row per isolate), ready for Apply ruleset / Group / Map. */
export function mutationCallsTable(calls:SequenceMutationCall[],geneNames:readonly string[]):DataTable{
  const keys=[
    'sequence_id','strand','ref_start','ref_end','frameshift_count','stop_codon_count',
    ...geneNames.flatMap(g=>[`${g.toLowerCase()}_coverage_aa`,`${g.toLowerCase()}_mutations`]),
  ];
  const rows=calls.map(c=>{
    const fs=geneNames.reduce((n,g)=>n+(c.genes[g]?.frameshifts.length??0),0);
    const stops=geneNames.reduce((n,g)=>n+(c.genes[g]?.stopCodons.length??0),0);
    const key:Record<string,string>={
      sequence_id:c.id,
      strand:c.strand,
      ref_start:String(c.refStart1),
      ref_end:String(c.refEnd1),
      frameshift_count:String(fs),
      stop_codon_count:String(stops),
    };
    for(const g of geneNames){
      const r=c.genes[g];
      const all=r?[...r.mutations,...r.insertions,...r.deletions]:[];
      key[`${g.toLowerCase()}_coverage_aa`]=String(r?.coveredCodons??0);
      key[`${g.toLowerCase()}_mutations`]=all.length>0?all.join(' '):'None';
    }
    return {key,value:c.identityPercent};
  });
  return {
    kind:'data-table',
    keys,
    valueField:'identity_percent',
    unit:'%',
    record:{one:'sequence',many:'sequences'},
    primaryKey:['sequence_id'],
    numericKeys:{
      ref_start:'nt',
      ref_end:'nt',
      frameshift_count:'count',
      stop_codon_count:'count',
      ...Object.fromEntries(geneNames.map(g=>[`${g.toLowerCase()}_coverage_aa`,'aa'])),
    },
    rows,
    rowCount:rows.length,
    missingValueCount:0,
  };
}
