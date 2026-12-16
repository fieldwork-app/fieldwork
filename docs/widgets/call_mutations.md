# Call mutations

_Created 2026-12-15 · Updated 2026-12-15_

## What it does

It aligns each nucleotide sequence in a **Sequence data** step against a declared reference sequence and translates declared gene reading frames into canonical amino-acid mutations:

- Uses a 9-mer seed index and banded Gotoh affine-gap semi-global aligner compiled to WebAssembly, handling partial amplicons (such as HIV-1 *pol* PR/RT fragments against the full 9,719 bp HXB2 genome) as well as full viral genomes.
- Automatically detects and corrects reverse-complemented sequences and reports orientation (`+` or `-`) per isolate.
- Expands IUPAC nucleotide mixtures from Sanger chromatograms (such as `R`, `Y`, `M`, `K`, `W`, `S`) under a declared phasing policy:
  - **Strict-phased (WHO CPR default):** codons with two or more ambiguous bases that translate to more than one distinct amino acid are left uncalled and counted, preventing unphased chimeric calls.
  - **Permissive:** expands codons translating to up to four distinct amino acids.
- Flags frameshifts, insertions, deletions, and premature stop codons per gene rather than hiding them.
- Projects aligned queries onto reference coordinates so **Genetic distance** can connect directly downstream without an external multiple sequence aligner.

It takes **sequences** (`sequences`) and **gives a table** (`table`). It sits under **Epidemiology**.

## How to use it

1. Connect **Sequence data** to **Call mutations**.
2. Press **Configure…** and choose the reference panel:
   - **HIV-1 HXB2 pol (K03455.1)** ships bundled offline with PR, RT, and IN reading frames.
   - **Custom reference FASTA** accepts any ungapped single-sequence reference FASTA and 1-based inclusive gene coordinates (`NAME:start-end`).
3. Choose the Sanger multi-ambiguous codon policy (`Strict-phased` or `Permissive`) and alignment band half-width (default 64 bp).
4. Press **Apply** and run the workflow.
5. Connect the output table to **Apply ruleset** (using token-aware rules such as WHO 2009 SDRM classification), **Genetic distance**, **Relate a column from another table**, **Chart**, or **Table**.

## What it will not do

- It does not score clinical drug resistance phenotypes by itself. Keep surveillance and clinical rule sets transparent and versioned in **Apply ruleset**.
- It does not infer phase across two mixed Sanger bases within the same codon.
- It does not call mutations on protein sequences or align across large structural rearrangements outside the configured alignment band.

## History

### 2026-12-15 · Added (0.1.0)

Aligns consensus nucleotide sequences against bundled HXB2 (K03455.1) or a custom reference FASTA in the WebAssembly kernel and outputs per-isolate mutation tables and reference-projected alignments.
