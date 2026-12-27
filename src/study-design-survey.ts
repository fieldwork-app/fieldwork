/** WHETHER THE ANALYSIS ACCOUNTS FOR THE SAMPLING DESIGN, READ FROM THE DATA (Study design's X6, 0.237). The question
 *  was answered and nothing read it: "answering no and answering yes produce identical numbers" (the study design
 *  reach audit, 2026-12-17, 4a item 4). Since data-2, a weight, stratum or cluster declared in Describe columns…
 *  changes what Two-by-two and Regression estimate, so the answer is read against the steps this declaration governs
 *  and the tables they read (stat-1's order, decided 2026-12-19: "then Study design X6.1, which until then adds the
 *  limitation that Fieldwork's intervals are unadjusted").
 *
 *  - A step estimating under a declared design is said in Methods, with how: unless the practitioner wrote the method
 *    themselves, the method is the one the step uses.
 *  - A step whose intervals are not adjusted, where X6 says the design is in the data, is a limitation naming it.
 *  - Where any step estimates under the design, an answer that the analysis does not account for it, or that this is
 *    not stated, is not printed: its sentence and its limitation would be false. A step not under the design is still
 *    named. Where none is, the answer is printed as it was. */
import type {Workflow,WorkflowNode} from './types.js';
import {declaredUpstream,designOf} from './column-metadata.js';
import {designDeclared,surveyNotEstimated} from './two-by-two-survey.js';
import {regressionNotUnderSurvey} from './regression.js';

type Design={weight?:string;stratum?:string;cluster?:string};
export interface DesignReach {label:string; design:Design;
  /** Why the step estimates nothing under the design, in the report's words; absent where it does. */
  notAdjusted?:string}

const ESTIMATORS=new Set(['two_by_two','regression']);
const PREFIX=/^The table declares a survey’s design(; |, and )/;
const NOT_DECLARED='no column of the table it reads is declared a weight, stratum or cluster in Describe columns…';

/** Each step this declaration governs that can estimate under a survey's design, with the design its table declares. */
export function designReach(workflow:Pick<Workflow,'nodes'|'edges'>,designId:string):DesignReach[]{
  return workflow.edges.filter(e=>e.from===designId&&e.port==='design')
    .map(e=>workflow.nodes.find(n=>n.id===e.to)).filter((n):n is WorkflowNode=>!!n&&ESTIMATORS.has(n.type))
    .map(n=>{
      const design=designOf(declaredUpstream(workflow.nodes,workflow.edges,n.id));
      const label=(n.params as {label?:string}).label||(n.type==='regression'?'Regression':'Two-by-two table');
      if(!designDeclared(design))return {label,design,notAdjusted:NOT_DECLARED};
      const why=n.type==='two_by_two'
        ?surveyNotEstimated((n as WorkflowNode<'two_by_two'>).params)
        :regressionNotUnderSurvey((n as WorkflowNode<'regression'>).params);
      return why?{label,design,notAdjusted:why.replace(PREFIX,'').replace(/\.$/,'')}:{label,design};
    });
}

const list=(items:readonly string[])=>items.length<2?items.join(''):`${items.slice(0,-1).join(', ')} and ${items.at(-1)}`;
const named=(d:Design)=>list([d.weight&&`the weight ${d.weight}`,d.stratum&&`the stratum ${d.stratum}`,d.cluster&&`the cluster ${d.cluster}`]
  .filter((x):x is string=>!!x));

/** The Methods sentences for the steps under a design: one per design, naming its steps. */
export function underDesignSentences(reach:readonly DesignReach[]):string[]{
  const by=new Map<string,{design:Design;labels:string[]}>();
  for(const r of reach.filter(r=>!r.notAdjusted)){
    const key=JSON.stringify(r.design);
    by.set(key,{design:r.design,labels:[...(by.get(key)?.labels??[]),r.label]});
  }
  return [...by.values()].map(({design,labels})=>{const many=labels.length>1;
    return `Estimates in ${list(labels.map(l=>`"${l}"`))} account for the design by Taylor linearization, with ${named(design)} `
      +`declared on ${many?'their tables':'its table'}, clusters taken as drawn with replacement and no finite population correction.`;});
}

/** The limitations for the steps whose intervals are not adjusted. */
export const notAdjustedLimitations=(reach:readonly DesignReach[]):string[]=>
  reach.filter(r=>r.notAdjusted).map(r=>`In "${r.label}" the intervals are not adjusted for the design: ${r.notAdjusted}.`);
