# Genetic distance

_Created 2026-12-15 · Updated 2026-12-15_

## What it does

It computes pairwise nucleotide distances across aligned sequences and keeps links at or below a declared distance threshold:

- Supports **TN93** (Tamura-Nei 1993, the HIV-TRACE surveillance standard), **SNP count** (Hamming substitutions), and **p-distance** (uncorrected substitution proportion), computed in WebAssembly.
- Explicitly declares IUPAC ambiguity handling:
  - **Resolve (HIV-TRACE default):** overlapping IUPAC codes resolve to shared bases with zero difference.
  - **Average:** averages exact transition and transversion fractions over all concrete base pairs.
  - **Skip:** evaluates canonical `A`/`C`/`G`/`T` sites only (matching R `ape::dist.dna` pairwise deletion).
- Enforces a minimum comparable overlap in base pairs so short, barely overlapping amplicons are skipped and counted rather than scored.
- Supports convergent-site masking, including the bundled **WHO 2009 HXB2 SDRM mask** (43 protease and reverse-transcriptase codons, 129 nucleotides), so shared drug-resistance selection does not fabricate HIV-1 molecular links.

It takes either **aligned sequences** (`sequences`) or **mutation calls** (`calls`, using reference-projected alignments) and **gives a table** (`table`) of genetic links (`sequence_a`, `sequence_b`, `distance`, `overlap_bp`, `differences`). It sits under **Epidemiology**.

## How to use it

1. Connect either an aligned **Sequence data** step or a **Call mutations** step to **Genetic distance**.
2. Press **Configure…** and choose the distance metric, IUPAC ambiguity handling, maximum link threshold (for example, `0.015` for HIV-1 TN93 or `2`–`5` SNPs for acute outbreak genomes), minimum overlap, and optional convergent-site mask.
3. Press **Apply** and run the workflow.
4. Connect the links table directly to **Shape as a network** (`Links` mode on `sequence_a` and `sequence_b`) and then to **Network** or **Map**.

## What it will not do

- It does not prove direct person-to-person transmission or determine transmission direction. Genetic closeness can reflect unsampled intermediaries, slow viral evolution, or duplicate sampling of the same person.
- It does not align unaligned sequences. Pass unaligned sequences through **Call mutations** first, or supply a declared alignment.
- It does not infer a phylogenetic tree or estimate divergence times.

## History

### 2026-12-15 · Added (0.1.0)

Computes pairwise TN93, SNP, and p-distance links in the WebAssembly kernel with IUPAC ambiguity controls and optional WHO 2009 HXB2 SDRM masking.
