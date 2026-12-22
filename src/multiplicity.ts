/** ADJUSTED p, FOR MANY TESTS AT ONCE (audit finding stat-3; decided 2026-12-19). Two adjustments, each a standard one:
 *  Holm's step-down, which holds the chance of any false positive among the tests at the level; and Benjamini and
 *  Hochberg's, which holds the expected share of false positives among those labelled. `none` keeps each test's own p,
 *  as every step did until then, and stays the default so a saved workflow runs as before.
 *
 *  A missing p (an area or a model with none) is left missing and not counted among the tests. Checked against
 *  statsmodels' `multipletests` in the kernel's own tests and in tests/multiplicity.test.mjs. */
import {kernel} from './kernel.js';
export type Multiplicity='none'|'holm'|'fdr';
export const MULTIPLICITY_NAMES:Readonly<Record<Multiplicity,string>>={none:'none',holm:'Holm',fdr:'Benjamini-Hochberg'};

/** In the kernel (kernel/src/multiplicity.rs; the practitioner, 2026-12-20: "The stats and epi improvements should likely
 *  be in the Rust kernel"): this hands it the p-values and reads the adjusted ones back. */
export function adjustedP(p:readonly number[],method:Multiplicity):number[]{
  if(method==='none')return [...p];
  if(!p.length)return [];
  if(!kernel.multiplicity_prepare(p.length))throw new Error(`The kernel could not take ${p.length} p-values in memory.`);
  let f=new Float64Array(kernel.memory.buffer);
  const at=kernel.multiplicity_ptr(0)/8;
  p.forEach((v,i)=>{f[at+i]=Number.isFinite(v)?v:NaN;});
  const code=kernel.multiplicity_run(method==='holm'?1:2);
  if(code<0)throw new Error(`The kernel refused to adjust the p-values (code ${code}).`);
  f=new Float64Array(kernel.memory.buffer);
  return Array.from(f.subarray(kernel.multiplicity_ptr(1)/8,kernel.multiplicity_ptr(1)/8+p.length));
}
