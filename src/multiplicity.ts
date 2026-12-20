/** ADJUSTED p, FOR MANY TESTS AT ONCE (audit finding stat-3; decided 2026-12-19). Two adjustments, each a standard one:
 *  Holm's step-down, which holds the chance of any false positive among the tests at the level; and Benjamini and
 *  Hochberg's, which holds the expected share of false positives among those labelled. `none` keeps each test's own p,
 *  as every step did until then, and stays the default so a saved workflow runs as before.
 *
 *  A missing p (an area or a model with none) is left missing and not counted among the tests. Checked against
 *  statsmodels' `multipletests` in tests/multiplicity.test.mjs. */
export type Multiplicity='none'|'holm'|'fdr';
export const MULTIPLICITY_NAMES:Readonly<Record<Multiplicity,string>>={none:'none',holm:'Holm',fdr:'Benjamini-Hochberg'};

export function adjustedP(p:readonly number[],method:Multiplicity):number[]{
  if(method==='none')return [...p];
  const order=p.map((v,i)=>[v,i] as const).filter(([v])=>Number.isFinite(v)).sort((a,b)=>a[0]-b[0]);
  const m=order.length,out=p.map(()=>NaN);
  if(method==='holm'){
    // STEP DOWN: the k-th smallest times (m - k), never below the one before, never above 1.
    let running=0;
    order.forEach(([v,i],k)=>{running=Math.max(running,Math.min(1,(m-k)*v));out[i]=running;});
  }else{
    // STEP UP: the k-th smallest times m / k, never above the one after, never above 1.
    let running=1;
    for(let k=m-1;k>=0;k--){const [v,i]=order[k]!;running=Math.min(running,Math.min(1,v*m/(k+1)));out[i]=running;}
  }
  return out;
}
