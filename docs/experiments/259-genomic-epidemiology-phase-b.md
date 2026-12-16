# 259 · Genomic epidemiology Phase B: sequences, mutations, genetic distance, and trees

_Created 2026-12-15 · Updated 2026-12-15_

**Status:** tried — Stage 1 practitioner decisions confirmed (2026-12-15), core `Apply ruleset` promotion prepared on `feat/apply-ruleset-tokens-and-scoring`, and Spikes 1–5 + Rust/WASM epi kernels + Validation Lab Checks 73–75 verified locally. Follows [Experiment 215](215-domain-packs-of-widgets-and-examples.md) (domain packs), [Experiment 249](249-hiv-and-tb-drug-resistance-by-place.md) (HIV and TB drug resistance by place), [Experiment 256](256-science-and-art-both-done-well.md) (science and art in figures), and [the genomic epidemiology research note](../research/genomic_epidemiology_worked_example.md).

## The question

Can Fieldwork move its genomic epidemiology worked examples (`example-2025-africa-hiv-drug-resistance` and `example-2014-west-africa-ebola-genomics`) from pre-tabulated summaries to **real sequence-native, offline, browser-side analysis** — reading FASTA sequences, calling pathogen mutations against a declared reference, scoring drug resistance transparently through `Apply ruleset`, computing DRM-masked pairwise genetic distances into `Shape table as network`, and displaying imported phylogenetic trees — with small bundle weight, hard epistemic guardrails, and verified parity in `validation-lab`?

## Architecture: two-stage promotion

Consistent with [Experiment 215](215-domain-packs-of-widgets-and-examples.md) and its 2026-12-15 audit (`docs/audits/which-steps-follow-an-input.md`, showing that shared steps across 148 workflows are table work while domain steps travel in cohesive groups):

1. **Core `Apply ruleset` promotion (general-purpose, promoted first):**
   - `containsToken` / `notContainsToken`: whole-token membership on `,`/`;`/`/`/`&`/whitespace-delimited text lists (prevents `M41L` from colliding with `M141L` or `RR22` with `RR220`).
   - `countTokens`: counts distinct listed tokens present in a text column (powers WHO SDRM counts per drug class, ANRS/Rega *"≥ 2 TAMs"*, and multi-code syndromic definitions).
   - `addPoints`: additive point-sum scoring for a dedicated score column (powers Stanford HIVdb drug-resistance scores with combination interactions, plus clinical scores such as qSOFA, CURB-65, and Wells).
   - All three run in direct evaluation and compile to exact SQLite queries in `As SQL` (verified on 277/277 real HIV-1 *pol* isolates and synthetic clinical-score fixtures).
2. **Genomic epidemiology domain pack (4 minimal primitives, ~53 KB total compiled ESM, zero external dependencies):**
   - **Sequence data (`sequence_input`)**: strict FASTA parser + `SequenceSet` payload stored via Fieldwork's existing IndexedDB `payload-store` (`dataRef`, chunked at `PART_CHARS = 16M`), plus `sequenceSummaryTable()` for immediate `Table`/`Descriptive statistics` QC.
   - **Call mutations (`call_mutations`)**: 9-mer seed + banded Gotoh affine-gap semi-global pairwise aligner to a declared reference panel (handles raw unaligned GenBank partial amplicons offline) + IUPAC-aware codon translation → standard `DataTable` feeding directly into `Apply ruleset`, `Group table`, `Chart`, and `Map`.
   - **Genetic distance (`genetic_distance`)**: Tamura-Nei 93 (`TN93`), `snp`, and `p-distance` with precomputed 16×16 IUPAC tables (`resolve`, `average`, `skip`) and first-class convergent-site masking (HXB2 WHO 2009 SDRM 43-codon / 129-nt mask) → thresholded link `DataTable` feeding directly into existing `Shape table as network` → `Network` and `Map`.
   - **Phylogenetic tree (`tree_input`)**: Newick and Nextstrain Auspice v2 JSON importer → `phyloTipTable()` (root-to-tip `DataTable` feeding `Relate a column` → `Regression` molecular clock → `Chart`) + lean native Experiment-256-compliant SVG phylogram.

### Visualization study (TODO `Gosling.js and similar tools`)

- **Gosling.js rejected as a runtime dependency:** Gosling.js bundles PixiJS + WebGL + HiGlass machinery (multi-MB, competing with Fieldwork's entire 7.29 MB startup load measured in Experiment 215) designed for human Mb/Gb chromosome browsers (Hi-C, bigWig, BAM tracks). WebGL canvases also break Experiment 256's vector SVG export, Notes/Story Map print legibility (≥ 14 px), and WCAG accessibility contracts.
- **Adopted instead:** Borrow the **linked-view mental model** (linking tree clades ↔ map ↔ epi curve ↔ mutation-site table by shared `sample_id`) while rendering with Fieldwork's existing `Chart`, `Map`, `Network`, and a **17.4 KB native SVG phylogram** whose every text label is guaranteed ≥ 14 px and uses Okabe-Ito palettes.

## Admission review (D1–D11)

**D1, the need.** Phase A worked examples (`example-2014-west-africa-ebola-genomics` and `example-2025-africa-hiv-drug-resistance`) rely on upstream tables whose mutation calls, resistance scores, and clusters cannot be reproduced or audited inside Fieldwork. Field epidemiologists and public-health laboratories routinely receive consensus FASTA files (e.g., HIV-1 *pol* Sanger sequences, viral outbreak consensus genomes) and Newick/Nextstrain trees that need auditable QC, transparent rule-based drug-resistance calling, convergent-site-masked clustering, and root-to-tip checks offline.

**D2, near matches.**

| Near match | Why it differs in meaning |
| --- | --- |
| Tabular data | Reads row-oriented CSV/TSV/XLSX; cannot validate FASTA alphabets, IUPAC mixtures, alignment length invariants, or Newick/Auspice topology |
| Apply ruleset (existing `contains` / `startsWith`) | Substring matching causes false positives (`M41L` matches `M141L`); prefix matching cannot distinguish `K103N` from `K103R`; categorical conflict detection forbids summing multiple mutation weights |
| Shape table as network | Builds graphs and cluster components from an edge table, which `genetic_distance` reuses directly rather than duplicating |
| Transmission chains | Draws who-infected-whom case trees from an epi line list, NOT evolutionary divergence phylograms from sequence branch lengths |

**D3, the distinctions (with honest enforcement levels).**

| Distinction | How it is held |
| --- | --- |
| FASTQ raw reads are not consensus FASTA | **hard stop**, held in `parseFasta`: leading `@` lines are refused with a plain-language explanation |
| Duplicate sequence IDs or tip names corrupt metadata joins and pairwise matrices | **hard stop**, held in `parseFasta`, `parseNewick`, and `parseAuspiceJson`: refused listing offending IDs |
| Illegal residues, dot gaps (`.`), and mixed DNA/RNA (`T` + `U`) are never silently stripped | **hard stop**, held in `parseFasta`: refused with sequence ID, 1-based position, and offending symbol |
| Equal-length ungapped sequences are not assumed aligned | **hard stop**, held in `assertAlignedNucleotide`: stays `alignmentStatus: 'unaligned'` until declared aligned |
| Unphased multi-position Sanger codons (e.g., `RTR` → `{V, I, M}`, `YAK` → `{Q, H, Y, *}`) can synthesize phantom chimeric mutations (`V75M`) or stops | **declared setting (`ambiguousCodonPolicy`)**: defaults to `'strict-phased'` (WHO CPR surveillance mode, flagging them in `ambiguousCodons`); `'permissive'` optional, stated in receipt. Found empirically on Steegen et al. `KT893038.1` RT:75 (`RTR`) and `KT893164.1` PR:18 (`YAK`) |
| Insertion/deletion tokens must not collide with amino-acid letters under case-insensitive rules | **hard stop**, held in `call_mutations` vocabulary: emits `T69ins` / `D67del` rather than `T69i` / `D67d` (which collided with benign Subtype C polymorphism `T69I` in `KT893069.1`) |
| Additive score columns must not mix with fixed categorical conclusions | **hard stop**, held in `evaluateAuthored` and `applyRulesetSql`: refused at validation and run time |
| A cladogram has no branch lengths; an unrooted tree has no meaningful root-to-tip distance | **hard stop**, held in `phyloTipTable`: refuses trees lacking branch lengths, and refuses trifurcating roots when `requireRooted: true`; negative branch lengths refused by default |
| Convergent HIV drug-resistance sites can create false transmission links | **declared setting (`siteMask`)** + **limitation**: HXB2 WHO 2009 SDRM 43-codon (129 nt) mask is first-class and recorded in receipts; forgetting to mask on non-HIV pathogens or custom genes is a limitation stated in the manual |
| Genetic closeness is not proven transmission; identical sequences (`TN93 = 0`) can reflect duplicate sampling or lab carry-over | **limitation**: stated in receipts, SVG footer (*"Branch lengths reflect sequence divergence, not direct transmission"*), and manual; never inferred as directionality |
| Collection date is not onset date; sequenced isolates are not a random sample | **limitation**: carried in receipts and worked-example Notes; sampling denominators remain required for rates |
| Tree inference (IQ-TREE / RAxML / BEAST) and short-read assembly (FASTQ → consensus) | **out-of-scope decision**: upstream bioinformatics steps remain outside the browser; Fieldwork reads assembled consensus FASTA and built trees |

**D4, conditions in their place.** Wrong input kinds are hard stops at port boundaries (`sequence-set`, `phylo-tree`, `data-table`). Malformed FASTA/Newick/Auspice inputs, duplicate IDs, negative branch lengths, unaligned sets passed to `genetic_distance`, and mixed `addPoints`/categorical columns are **run-time checks** that stop the step with a plain-language sentence.

**D5, qualifiers on the input.** Reference accession & gene coordinates, `ambiguousCodonPolicy` (`strict-phased` vs. `permissive`), distance metric (`tn93` / `snp` / `p-distance`), ambiguity mode (`resolve` / `average` / `skip`), threshold (`maxDistance`), `minOverlap`, `siteMask` (count & codon list), and tree `branchUnit` (never guessed from Newick) are declared settings carried into receipts.

**D6, the workflow end to end.**
- *HIV drug resistance & clustering:* `Sequence data` (277 GenBank HIV-1 *pol* FASTA) → `Call mutations` (against HXB2 `K03455.1`) → `Apply ruleset` (WHO 2009 SDRM + Stanford HIVdb `addPoints`) → `Relate a column` (join province & collection date) → `Total within groups` / `Rate` → `Map` & `Chart`; and `Call mutations` / aligned `Sequence data` → `Genetic distance` (TN93 `≤ 0.015`, WHO SDRM mask) → `Shape table as network` → `Network` & `Map`.
- *Outbreak phylogeny & clock:* `Phylogenetic tree` (Newick / Auspice JSON) → `Relate a column` (join collection date) → `Regression` (root-to-tip vs. date) → `Chart`, plus publication SVG tree in Notes/Story Map.

**D7, the names.** Proposed names (all pending practitioner name review): **Sequence data** (`sequence_input`), **Call mutations** (`call_mutations`), **Genetic distance** (`genetic_distance`), **Phylogenetic tree** (`tree_input`). No new widget is added for drug-resistance scoring (`Apply ruleset` hosts it).

**D8, the evidence tests the distinctions.** Measured across 5 TypeScript spikes plus the Rust/WASM epi kernel prototype (`fieldwork-spike-genomic-b1`, `cargo test` 150/150 passing, 45/45 JS unit + parity tests passing, `tsc --noEmit` 0 errors across app + workers) on real public-domain GenBank HIV-1 *pol* data (Steegen et al. 2016, `KT892975.1–KT893251.1`, 433 KB, 4,400 Sanger IUPAC mixed bases across 262/277 isolates) and Ebola-scale benchmarks:

| Spike / Primitive | Compiled size | Measured runtime & accuracy (TypeScript vs. Rust/WASM kernel) |
| --- | --- | --- |
| `sequence-set.ts` (FASTA + QC table) | 11.3 KB (TS) | 277 real HIV-1 *pol*: **20.1 ms**; 1,610×18,959 bp Ebola: **363 ms**, 2 IDB parts (`payload-store`), **0.73 MB** `.json.gz` |
| `pairwise-align-and-call.ts` + `kernel/src/sequence_align.rs` | 18.4 KB (TS) + **WASM** | 277 unaligned GenBank HIV-1 *pol* vs HXB2: align **1,369 ms → 295.9 ms (4.6×, 1.07 ms/isolate)**; end-to-end align + call **1,131 ms → 375.6 ms (3.0×)**; **277/277 bit-for-bit alignment & WHO 2009 SDRM parity** to Steegen Table 2. Ebola 10×18,959 bp: **988 ms → 204.9 ms (4.8×, 20.5 ms/genome)** |
| `Apply ruleset` (`containsToken`, `countTokens`, `addPoints`) | +~3 KB (TS) | WHO 2009 SDRM (**34.8 ms**) + HIVdb EFV/TDF scoring (**47.8 ms**): **277/277 exact matches** to Steegen CSV and **277/277 SQLite `As SQL` parity** |
| `genetic-distance.ts` + `kernel/src/genetic_distance.rs` | 11.4 KB (TS) + **WASM** | 277 Steegen (38,226 pairs × 1,302 bp, 129 SDRM nt masked, Sanger IUPAC+gaps): **190.1 ms → 90.5 ms (2.1×)**, exact parity across all 3 metrics × 3 ambiguity modes. 1,000×1,050 bp (499,500 pairs): canonical **1,614 ms → 334.9 ms (4.8×)**; Sanger IUPAC+gaps **2,925 ms → 1,412 ms (2.1×)** |
| `phylo-tree.ts` (Newick/Auspice + SVG) | 17.4 KB (TS) | 1,610-tip tree: parse **8.6 ms**, `phyloTipTable` **0.9 ms**, native SVG **6.7 ms** (214.7 KB, all text ≥ 14 px) |

**Rust/WASM kernel footprint:** Both `kernel/src/sequence_align.rs` (9-mer CSR seed index + rolling 2-row banded Gotoh semi-global aligner) and `kernel/src/genetic_distance.rs` (exact `/144` rational 16×16 IUPAC tables + 8-byte `u64` canonical XOR fast path + sparse present-mask histogram) compile in `#![no_std]` with **zero new crate dependencies**, growing `kernel/fieldwork-kernel.wasm` by only **+12,443 bytes (+12.15 KiB, 412,875 → 425,318 bytes, +3.0%)**.

Paired `validation-lab` checks (**Checks 73, 74, 75**) verify `call_mutations`, `genetic_distance` (TN93/SNP/DRM-masking), and `phylo_tree` (Newick/Auspice/root-to-tip) independently in Python (`scipy`/`numpy`/`networkx`).

**D9, effort.** Total compiled footprint of all four genomic primitives is **~59 KB** of ESM plus **+12.2 KiB** of raw WASM (~0.9% of Fieldwork's 7.29 MB startup load) with zero external JS or Rust packages. FASTA parsing, Newick/Auspice parsing, SVG tree rendering, and codon translation stay in TypeScript; only the compute-heavy banded Gotoh DP and $O(N^2 \cdot L)$ TN93 matrix sit in the Rust epi kernel. Every downstream table, chart, network, regression, and map step is already built.

**D10, worked examples.** Directly upgrades two catalogued worked examples (`example-2025-africa-hiv-drug-resistance` and `example-2014-west-africa-ebola-genomics`) from upstream summary tables to reproducible sequence-to-map workflows once admitted.

**D11, residual function.** Sequence parsing/alignment, reference-anchored codon calling, convergent-site-masked evolutionary distances, and phylogenetic tree parsing/rendering — none of which any existing Fieldwork step performs.

## What this does not establish

- **WebKit / mobile browser timing:** All spike benchmarks ran in Node 22 (V8); Chromium and WebKit main-thread / Web Worker timings for 1,610-genome Ebola alignments and 1,000-sequence TN93 need browser measurement before shipping.
- **Whole-genome alignment at 1,000+ viral genomes:** In Rust/WASM, aligning 18,959 bp Ebola genomes takes **20.5 ms/genome** (4.8× faster than TypeScript's 98.8 ms/genome), making small-to-medium outbreak sets (e.g., 50–200 genomes in 1–4 s) practical inside a Web Worker; aligning 1,610 × 19 kb Ebola genomes end-to-end would still take ~33 s and should show progress in a Web Worker or accept pre-aligned FASTA.
- **External bioinformatics tool parity in R / Stanford Sierra API:** `validation-lab` checks 73–75 run in CPython/Pyodide against independent Python re-implementations and Steegen et al.'s published Stanford CPR v6.0 calls (277/277); live parity against R's `ape::dist.dna` / `BioPython` / `hivtrace` CLI is owed where those packages are installed.
- **Full Stanford HIVdb ASI XML import:** Spike 3 verified the additive scoring engine on illustrative EFV and TDF rules; importing and version-pinning the full curated Stanford HIVdb / WHO TB mutation catalogue as a bundled ruleset pack is a separate data-curation step.
- **Practitioner usability:** None of the four new widgets' Configure… dialogs or the native SVG phylogram has been observed with a practitioner yet.

## Stage 1 decisions (confirmed 2026-12-15)

1. **Promotion order:** Promote the general-purpose `Apply ruleset` extensions (`containsToken`, `notContainsToken`, `countTokens`, `addPoints`) into core first (`Apply ruleset 0.26.0`), then admit the four genomic steps under the **Genomic epidemiology** domain pack ([Experiment 215](215-domain-packs-of-widgets-and-examples.md)).
2. **Default Sanger phasing policy:** Confirmed `'strict-phased'` as the default `ambiguousCodonPolicy` in `call_mutations` (WHO CPR mode: flags unphased multi-base codons like `RTR` and `YAK` in `ambiguousCodons` rather than calling chimeric mutations, with `'permissive'` opt-in recorded in the receipt).
3. **Widget names:** Approved all four domain-pack names — **Sequence data**, **Call mutations**, **Genetic distance**, and **Phylogenetic tree**.
4. **Gosling.js decision:** Confirmed rejecting Gosling.js in favor of the native Experiment-256 SVG phylogram plus Fieldwork's existing `Chart`, `Network`, and `Map`.

## What would close this

Merging `Apply ruleset 0.26.0` (Stage 1), wiring the four **Genomic epidemiology** pack widgets with their Rust/WASM kernels and manuals (Stage 2), passing Validation Lab Checks 73–75 with R `ape::dist.dna` second-opinion coverage on Check 74 (Stage 3), and upgrading the HIV drug resistance and West Africa Ebola worked examples to run end-to-end from FASTA and tree inputs (Stage 4).
