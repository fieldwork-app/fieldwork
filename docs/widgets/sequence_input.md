# Sequence data

_Created 2026-12-15 · Updated 2026-12-15_

## What it does

It reads consensus DNA, RNA, or protein sequences from a FASTA file and validates them before any genomic step runs:

- Checks every header and sequence for valid IUPAC symbols, unique sequence identifiers, and non-empty residues.
- Refuses raw sequencing reads in FASTQ format (`@` headers) and mixed DNA/RNA files containing both `T` and `U`.
- Separates measured sequence geometry from declared alignment: if you declare the sequences are aligned, unequal lengths are refused rather than silently padded.
- Computes per-sequence length, ungapped length, gap count, IUPAC ambiguity count, and GC percent (for DNA/RNA).

It is a source step that **takes no inputs** and **gives sequences** (`sequences`). It sits under **Sources**.

## How to use it

1. Add **Sequence data** to the canvas and press **Configure…**.
2. Choose a FASTA file (`.fasta`, `.fa`, `.fna`, `.faa`) or paste FASTA text.
3. Keep **Detect from symbols** or declare the alphabet (`DNA`, `RNA`, or `Protein`).
4. Tick **Declare these sequences are aligned** if the file is already a multiple sequence alignment that should feed **Genetic distance** directly.
5. Inspect the per-sequence summary table in the preview and press **Apply**.
6. Connect the output to **Call mutations** (for unaligned or aligned amplicons/genomes) or **Genetic distance** (for aligned nucleotide sequences).

## What it will not do

- It does not process raw short-read or long-read sequencing files (FASTQ, BAM, CRAM) or perform genome assembly. Consensus calling belongs in upstream laboratory pipelines.
- It does not perform de novo multiple sequence alignment across arbitrary unaligned sequences. Use **Call mutations** to align sequences against a declared reference coordinate frame.
- It does not guess a reference coordinate system from FASTA header text.

## History

### 2026-12-15 · Added (0.1.0)

Reads and strictly validates consensus DNA, RNA, and protein FASTA files into a typed SequenceSet carried in the browser payload store.
