/** Genomic Epidemiology Phase B — Spike 1: SequenceSet data model, strict FASTA parser, and downstream guards.
 *
 *  Design goals tested by this spike:
 *  1. Pure TypeScript, zero external dependencies, worker-safe (no DOM).
 *  2. Hard stops (refusals, never silent repair) for non-FASTA/FASTQ files, missing/duplicate IDs, empty
 *     sequences, illegal symbols, mixed DNA/RNA (T and U), and unequal lengths when an alignment is claimed.
 *  3. Explicit distinction between measured geometry (`equalLength`, `hasGaps`) and declared alignment
 *     (`alignmentStatus`), plus optional reference-frame declaration (never inferred from headers).
 *  4. Direct handoff to Fieldwork's existing `DataTable` (`sequenceSummaryTable`) and `payload-store` (`dataRef`).
 */
import type {DataTable} from './data-table.js';

export type SequenceAlphabet='dna'|'rna'|'protein';
export type AlignmentStatus='declared-aligned'|'inferred-gapped-equal-length'|'unaligned';

export interface SequenceReference {
  /** Reference identifier as declared by the practitioner or pack (e.g., "K03455.1", "KJ660346.2"). */
  accession?:string;
  /** Human-readable reference name (e.g., "HIV-1 HXB2 pol", "EBOV Makona-C15"). */
  name:string;
  /** Coordinate frame note (e.g., "HXB2 pol: PR 1-99, RT 1-560, IN 1-288"). */
  coordinateSystem?:string;
}

export interface SequenceRecord {
  /** First whitespace-delimited token after '>'. Guaranteed non-empty and unique within a SequenceSet. */
  id:string;
  /** Remaining header text after the ID, trimmed (empty string if none). */
  description:string;
  /** Uppercase residues/bases with whitespace stripped; '-' denotes an alignment gap. */
  sequence:string;
  length:number;
  ungappedLength:number;
  gapCount:number;
  ambiguousCount:number;
  /** GC percentage over canonical A/C/G/T(U) bases only (null for protein or when no canonical bases exist). */
  gcPercent:number|null;
}

export interface SequenceSetSummary {
  sequenceCount:number;
  totalResidues:number;
  lengthMin:number;
  lengthMax:number;
  equalLength:boolean;
  hasGaps:boolean;
  totalGaps:number;
  totalAmbiguous:number;
  sequencesWithAmbiguity:number;
  /** Count of each IUPAC ambiguity symbol observed across the set (e.g., {R: 42, Y: 31, N: 120}). */
  ambiguitySymbols:Record<string,number>;
}

export interface SequenceSet {
  kind:'sequence-set';
  alphabet:SequenceAlphabet;
  aligned:boolean;
  alignmentStatus:AlignmentStatus;
  reference?:SequenceReference;
  sequences:SequenceRecord[];
  summary:SequenceSetSummary;
  source?:{filename:string; bytes:number; sha256?:string};
}

export interface ParseFastaOptions {
  /** Enforce a specific alphabet; refuses characters outside it instead of inferring. */
  alphabet?:SequenceAlphabet;
  /** Practitioner declares the file is a sequence alignment; unequal lengths become a hard stop. */
  declaredAligned?:boolean;
  /** Optional declared reference coordinate frame. */
  reference?:SequenceReference;
  /** Optional source metadata carried from file upload or fetch. */
  source?:{filename:string; bytes:number; sha256?:string};
  /** Safety ceilings (defaults sized from Spike 1 benchmarks; overridable in tests). */
  maxFileBytes?:number;
  maxSequences?:number;
  maxTotalResidues?:number;
}

/** Provisional browser ceilings for Spike 1 benchmarking (adjustable after Chromium/WebKit measurements). */
export const MAX_SEQUENCE_FILE_BYTES=50_000_000;
export const MAX_SEQUENCE_COUNT=10_000;
export const MAX_TOTAL_RESIDUES=50_000_000;

/** Bitmask ASCII lookup table (0..127) for fast, zero-allocation residue validation and QC counting. */
const F_DNA_CANON=1,F_RNA_CANON=2,F_NT_AMBIG=4,F_PROT_CANON=8,F_PROT_AMBIG=16,F_PROT_EXTRA=32,F_PROT_ONLY=64,F_GAP=128;
const ASCII_FLAGS=new Uint8Array(128);
const mark=(chars:string,flag:number)=>{for(let i=0;i<chars.length;i++)ASCII_FLAGS[chars.charCodeAt(i)]!|=flag;};
mark('ACGT',F_DNA_CANON);
mark('ACGU',F_RNA_CANON);
mark('RYMKSWBDHVN',F_NT_AMBIG);
mark('ACDEFGHIKLMNPQRSTVWY',F_PROT_CANON);
mark('BXZJ',F_PROT_AMBIG);
mark('UO*',F_PROT_EXTRA);
mark('EFILPQXZJO*',F_PROT_ONLY);
mark('-',F_GAP);
const DNA_MASK=F_DNA_CANON|F_NT_AMBIG|F_GAP;
const RNA_MASK=F_RNA_CANON|F_NT_AMBIG|F_GAP;
const PROT_MASK=F_PROT_CANON|F_PROT_AMBIG|F_PROT_EXTRA|F_GAP;
const C_T='T'.charCodeAt(0),C_U='U'.charCodeAt(0),C_G='G'.charCodeAt(0),C_C='C'.charCodeAt(0),C_DASH='-'.charCodeAt(0),C_DOT='.'.charCodeAt(0);

export class SequenceParseError extends Error {
  readonly code:
    |'empty-input'|'size-limit'|'fastq-not-fasta'|'missing-header'|'empty-id'
    |'duplicate-id'|'empty-sequence'|'mixed-t-and-u'|'invalid-character'|'unequal-lengths';
  constructor(code:SequenceParseError['code'],message:string){
    super(message);
    this.name='SequenceParseError';
    this.code=code;
  }
}

interface RawEntry {id:string; description:string; headerLine:number; chunks:string[];}

/** Strictly parse FASTA text into a validated SequenceSet. Refuses malformed inputs with plain-language errors. */
export function parseFasta(text:string,options:ParseFastaOptions={}):SequenceSet{
  const maxBytes=options.maxFileBytes??MAX_SEQUENCE_FILE_BYTES;
  const maxSeqs=options.maxSequences??MAX_SEQUENCE_COUNT;
  const maxResidues=options.maxTotalResidues??MAX_TOTAL_RESIDUES;

  if(typeof text!=='string'||text.trim().length===0)
    throw new SequenceParseError('empty-input','The file is empty; expected one or more FASTA sequences starting with ">".');
  if(text.length>maxBytes)
    throw new SequenceParseError('size-limit',`FASTA input is ${text.length.toLocaleString()} characters, exceeding the limit of ${maxBytes.toLocaleString()}.`);

  const lines=text.split(/\r?\n/);
  const entries:RawEntry[]=[];
  const seenIds=new Map<string,number>();
  const duplicates:string[]=[];
  let current:RawEntry|null=null;

  for(let i=0;i<lines.length;i++){
    const raw=lines[i]!;
    const trimmed=raw.trim();
    if(trimmed.length===0)continue;

    if(trimmed.startsWith('>')){
      if(current&&current.chunks.length===0)
        throw new SequenceParseError('empty-sequence',`Sequence "${current.id}" (line ${current.headerLine}) has no residues.`);
      const headerBody=trimmed.slice(1).trim();
      if(headerBody.length===0)
        throw new SequenceParseError('empty-id',`Header at line ${i+1} has no sequence identifier after ">".`);
      const ws=headerBody.search(/\s/);
      const id=ws===-1?headerBody:headerBody.slice(0,ws);
      const description=ws===-1?'':headerBody.slice(ws+1).trim();
      if(seenIds.has(id)){
        duplicates.push(`${id} (lines ${seenIds.get(id)} and ${i+1})`);
      }else{
        seenIds.set(id,i+1);
      }
      if(entries.length>=maxSeqs)
        throw new SequenceParseError('size-limit',`FASTA contains more than ${maxSeqs.toLocaleString()} sequences.`);
      current={id,description,headerLine:i+1,chunks:[]};
      entries.push(current);
    }else{
      if(!current){
        if(trimmed.startsWith('@'))
          throw new SequenceParseError('fastq-not-fasta',
            'This looks like a FASTQ file (raw sequencing reads starting with "@"). Fieldwork reads assembled consensus sequences in FASTA format starting with ">".');
        throw new SequenceParseError('missing-header',
          `Line ${i+1} appears before the first ">" FASTA header; check that this file is FASTA rather than a table.`);
      }
      // Strip internal spaces/tabs within wrapped lines, preserve every non-whitespace symbol for strict validation.
      const cleaned=raw.replace(/\s+/g,'').toUpperCase();
      if(cleaned.length>0)current.chunks.push(cleaned);
    }
  }

  if(entries.length===0)
    throw new SequenceParseError('empty-input','No FASTA sequences found.');
  if(current&&current.chunks.length===0)
    throw new SequenceParseError('empty-sequence',`Sequence "${current.id}" (line ${current.headerLine}) has no residues.`);
  if(duplicates.length>0){
    const shown=duplicates.slice(0,5).join(', ');
    const more=duplicates.length>5?` (+${duplicates.length-5} more)`:'';
    throw new SequenceParseError('duplicate-id',
      `Duplicate sequence identifier(s) found: ${shown}${more}. Each sequence must have a unique ID so metadata joins and pairwise distances remain unambiguous.`);
  }

  // First pass: join sequences, check total residue ceiling, and detect alphabet if not explicitly declared.
  let totalResidues=0;
  let hasT=false,hasU=false,hasProteinOnly=false;
  const joined:string[]=new Array(entries.length);
  for(let idx=0;idx<entries.length;idx++){
    const seq=entries[idx]!.chunks.join('');
    totalResidues+=seq.length;
    if(totalResidues>maxResidues)
      throw new SequenceParseError('size-limit',`FASTA contains ${totalResidues.toLocaleString()} residues, exceeding the limit of ${maxResidues.toLocaleString()}.`);
    joined[idx]=seq;
    if(!options.alphabet){
      for(let j=0;j<seq.length;j++){
        const code=seq.charCodeAt(j);
        if(code===C_T)hasT=true;
        else if(code===C_U)hasU=true;
        else if(code<128&&(ASCII_FLAGS[code]!&F_PROT_ONLY))hasProteinOnly=true;
      }
    }
  }

  let alphabet:SequenceAlphabet;
  if(options.alphabet){
    alphabet=options.alphabet;
  }else if(hasProteinOnly){
    alphabet='protein';
  }else if(hasT&&hasU){
    throw new SequenceParseError('mixed-t-and-u',
      'Sequences contain both T (DNA) and U (RNA) without protein-specific residues. Declare the alphabet or normalize sequences before importing.');
  }else if(hasU){
    alphabet='rna';
  }else{
    alphabet='dna';
  }

  const validMask=alphabet==='dna'?DNA_MASK:alphabet==='rna'?RNA_MASK:PROT_MASK;
  const canonFlag=alphabet==='dna'?F_DNA_CANON:alphabet==='rna'?F_RNA_CANON:F_PROT_CANON;
  const ambigFlag=alphabet==='protein'?F_PROT_AMBIG:F_NT_AMBIG;
  const isNucleotide=alphabet!=='protein';

  // Second pass: strict character validation and per-sequence / aggregate QC metrics (zero-allocation charCodeAt loop).
  const sequences:SequenceRecord[]=new Array(entries.length);
  const ambigCounts=new Uint32Array(128);
  let lengthMin=Infinity,lengthMax=0,totalGaps=0,totalAmbiguous=0,sequencesWithAmbiguity=0;

  for(let idx=0;idx<entries.length;idx++){
    const entry=entries[idx]!;
    const seq=joined[idx]!;
    let gapCount=0,ambiguousCount=0,gcCount=0,canonicalCount=0;

    for(let j=0;j<seq.length;j++){
      const code=seq.charCodeAt(j);
      const flags=code<128?ASCII_FLAGS[code]!:0;
      if((flags&validMask)===0){
        const ch=seq[j]!;
        const hint=code===C_DOT?' Use "-" rather than "." for alignment gaps.':'';
        throw new SequenceParseError('invalid-character',
          `Sequence "${entry.id}" contains invalid ${alphabet.toUpperCase()} character "${ch}" at position ${j+1}.${hint}`);
      }
      if(code===C_DASH){
        gapCount++;
      }else if(flags&ambigFlag){
        ambiguousCount++;
        ambigCounts[code]!++;
      }else if(flags&canonFlag){
        canonicalCount++;
        if(isNucleotide&&(code===C_G||code===C_C))gcCount++;
      }
    }

    const length=seq.length;
    if(length<lengthMin)lengthMin=length;
    if(length>lengthMax)lengthMax=length;
    totalGaps+=gapCount;
    totalAmbiguous+=ambiguousCount;
    if(ambiguousCount>0)sequencesWithAmbiguity++;

    sequences[idx]={
      id:entry.id,
      description:entry.description,
      sequence:seq,
      length,
      ungappedLength:length-gapCount,
      gapCount,
      ambiguousCount,
      gcPercent:!isNucleotide||canonicalCount===0?null:Math.round((gcCount/canonicalCount)*10000)/100,
    };
  }

  const ambiguitySymbols:Record<string,number>={};
  for(let c=0;c<128;c++)if(ambigCounts[c]!>0)ambiguitySymbols[String.fromCharCode(c)]=ambigCounts[c]!;

  const equalLength=lengthMin===lengthMax;
  const hasGaps=totalGaps>0;

  if(options.declaredAligned&&!equalLength){
    const firstMismatch=sequences.find(s=>s.length!==sequences[0]!.length)!;
    throw new SequenceParseError('unequal-lengths',
      `Declared as an alignment, but sequence lengths differ (${lengthMin} to ${lengthMax}; "${firstMismatch.id}" has length ${firstMismatch.length} vs "${sequences[0]!.id}" with ${sequences[0]!.length}).`);
  }

  let alignmentStatus:AlignmentStatus;
  let aligned:boolean;
  if(options.declaredAligned){
    alignmentStatus='declared-aligned';
    aligned=true;
  }else if(equalLength&&hasGaps&&sequences.length>=2){
    alignmentStatus='inferred-gapped-equal-length';
    aligned=true;
  }else{
    alignmentStatus='unaligned';
    aligned=false;
  }

  return {
    kind:'sequence-set',
    alphabet,
    aligned,
    alignmentStatus,
    ...(options.reference?{reference:options.reference}:{}),
    sequences,
    summary:{
      sequenceCount:sequences.length,
      totalResidues,
      lengthMin,
      lengthMax,
      equalLength,
      hasGaps,
      totalGaps,
      totalAmbiguous,
      sequencesWithAmbiguity,
      ambiguitySymbols,
    },
    ...(options.source?{source:options.source}:{}),
  };
}

/** Downstream hard-stop gate for alignment-dependent steps (Spike 2 mutation calling, Spike 4 TN93/SNP distance). */
export function assertAlignedNucleotide(set:SequenceSet,opts:{minSequences?:number}={}){
  const minSeqs=opts.minSequences??1;
  if(set.alphabet==='protein')
    throw new SequenceParseError('invalid-character','This step requires nucleotide (DNA or RNA) sequences, not protein sequences.');
  if(set.sequences.length<minSeqs)
    throw new SequenceParseError('empty-input',`This step requires at least ${minSeqs} sequences; received ${set.sequences.length}.`);
  if(!set.summary.equalLength)
    throw new SequenceParseError('unequal-lengths',
      `This step requires aligned sequences of equal length (found lengths ${set.summary.lengthMin} to ${set.summary.lengthMax}).`);
  if(!set.aligned)
    throw new SequenceParseError('unequal-lengths',
      'Sequences have equal length with no gaps and are not declared aligned; confirm alignment before computing position-based mutations or distances.');
}

/** Convert a SequenceSet's per-sequence QC metrics into a standard Fieldwork DataTable (1 row per sequence).
 *  Enables immediate reuse of Table, Descriptive statistics, Relate a column, Chart, and Map without new UI. */
export function sequenceSummaryTable(set:SequenceSet):DataTable{
  const keys=['sequence_id','description','length','ungapped_length','gap_count','ambiguous_count','ambiguous_percent','gc_percent'];
  const rows=set.sequences.map(s=>{
    const ambigPct=s.ungappedLength>0?Math.round((s.ambiguousCount/s.ungappedLength)*10000)/100:0;
    return {
      key:{
        sequence_id:s.id,
        description:s.description,
        length:String(s.length),
        ungapped_length:String(s.ungappedLength),
        gap_count:String(s.gapCount),
        ambiguous_count:String(s.ambiguousCount),
        ambiguous_percent:String(ambigPct),
        gc_percent:s.gcPercent===null?'':String(s.gcPercent),
      },
      value:s.ungappedLength,
    };
  });
  return {
    kind:'data-table',
    keys,
    valueField:'ungapped_length',
    unit:set.alphabet==='protein'?'aa':'bp',
    record:{one:'sequence',many:'sequences'},
    primaryKey:['sequence_id'],
    numericKeys:{
      length:set.alphabet==='protein'?'aa':'bp',
      ungapped_length:set.alphabet==='protein'?'aa':'bp',
      gap_count:'gaps',
      ambiguous_count:'bases',
      ambiguous_percent:'%',
      ...(set.alphabet==='protein'?{}:{gc_percent:'%'}),
    },
    rows,
    rowCount:rows.length,
    missingValueCount:0,
  };
}
