/** THE STUDY DESIGN A WORKFLOW DECLARES, and how a computation finds it.
 *
 *  The practitioner, 2026-10-28: *"If we start with a study design the way we start with study
 *  area the workflow becomes more focused."* And 2026-10-31: *"There is a need to identify the
 *  study design in the relevant epi widget so the computations are tailored for the study
 *  design."* Experiment 154; the vocabulary comes from the audit in
 *  `docs/audits/study-designs-and-our-computations.md`.
 *
 *  A DECLARATION, NOT AN OPERATION. Nothing here computes. What it licenses is computed
 *  elsewhere, and the point of separating them is that one declaration governs every epi widget
 *  in a workflow -- decomposing it into a parameter on each would mean declaring it three times
 *  and permitting three answers.
 *
 *  FOUND BY WALKING UPSTREAM, which is what makes this a node rather than a field on the
 *  workflow. The D5 objection to a workflow-level field is that every consumer reaches for a
 *  global; a node has an id, a receipt and a place in the graph, and the walk is a real
 *  dependency even where it is not an edge. `declaredKinds(workflow,nodeId)` and
 *  `upstreamKeyValues` already walk this way for column kinds and column names.
 *
 *  AND IT REFUSES RATHER THAN CHOOSING. Two designs upstream of one computation is not a
 *  tie to be broken -- it is a question only the practitioner can answer, and picking the nearer
 *  one would be this application deciding what study somebody is running. The same shape
 *  `relateTable` already uses for an ambiguous key. The cost of the walk over an edge is exactly
 *  this: an edge would say which design governs a computation, and a walk has to decide.
 */
import type {ParamsByType,Workflow,WorkflowNode} from './types.js';
import type {TwoByTwoResult} from './two-by-two.js';
import {contradictingAnswers,contradictionSentences,designQuestions,samplingOf} from './study-design-questions.js';
import {SAMPLE_SIZES_FOR,sampleSize,sampleSizeSentence,underSampling,type SampleSizeParams} from './sample-size.js';
import {DIAGNOSTIC_MEASURES,PREDICTIVE_VALUES,diagnosticEstimates,predictiveValuesBecause,predictiveValuesStand} from './diagnostic-accuracy.js';

/** THE STUDY DESIGNS THIS APPLICATION SERVES, as a closed set.
 *
 *  Five, not the twenty-two of `docs/research/fieldwork-study-designs-v1.1.md`, which is a reading
 *  list. Each is one the 2026-10-28 audit found reachable with the widgets that exist; offering a
 *  sixth that licenses no computation would be a declaration doing no work.
 *
 *  Here rather than in `types.ts` because that file is types only and emits no JavaScript -- a
 *  runtime value there resolves to a module that does not exist. The vocabulary belongs beside
 *  the thing that gives it meaning anyway. */
/** A SIXTH, 2026-12-15: diagnostic accuracy, a test read against a reference standard (the practitioner: "when
 *  appropriate can we add sensitivity and specificity, PPV to 2x2 computation?"; "Agree with study design based
 *  approach"). It licenses the measures a two-by-two of a test gives, which none of the five does. */
/** A SEVENTH, 2026-12-16: bibliometric, a study of published works (experiment 261). The odd one out, and
 *  deliberately so -- the other six license a measure, and this one licenses none. What it does is REFUSE: a published
 *  work is not a person at risk, so the risk, odds and rate ratios, and the diagnostic measures, are not quantities
 *  this design has. A declaration whose whole effect is a refusal still does work, because the refusal is what a
 *  bibliometric map most often gets wrong. */
export const STUDY_DESIGNS=['cohort','case-control','cross-sectional','ecological','case-series','diagnostic-accuracy','bibliometric'] as const;
export type StudyDesign=typeof STUDY_DESIGNS[number];

/** What a design licenses, in the letters `two_by_two` is written in.
 *
 *  Stated here rather than inside the gate so that a surface can EXPLAIN a refusal rather than
 *  only perform one, which is the separation `citationGaps` keeps from `renderCitation`. Step 3
 *  of the sequence is `readUnderDesign`, below. */
export interface DesignLicence {
  /** What `a/(a+b)` is under this design, or null where it is not a quantity at all. */
  rowProportion:string|null;
  /** The estimates `two_by_two` may report, by the names `epi-estimate.ts` gives them. */
  estimates:readonly string[];
  /** What one row of the table counts. An ecological design counts groups, not people, and that
   *  is the distinction its measures are most often read past. */
  unitOfAnalysis:string;
  /** Said where a measure is withheld or renamed, in the practitioner's terms. */
  because:string;
}

export const DESIGN_LICENCES:Record<StudyDesign,DesignLicence>={
  'cohort':{rowProportion:'risk',
    estimates:['risk ratio','odds ratio','risk difference','odds ratio, conditional MLE','risk ratio, Mantel-Haenszel','odds ratio, Mantel-Haenszel','odds ratio, matched pairs','odds ratio, matched sets'],
    unitOfAnalysis:'person',
    // UNIT-NEUTRAL WORDING, because the unit is declared and may not be a person. Read off the
    // screen on 2026-10-31: South London's water-company workflow is a cohort of HOUSES -- Snow
    // knew the supplying company per house -- and this sentence said "samples people" directly
    // under a declared unit of analysis of "house". A licence that contradicts the declaration
    // beside it is worse than one that says less.
    because:'A cohort follows the subjects it sampled, so the row totals are the populations at '
      +'risk and a/(a+b) is a risk.'},
  // THE ONE THAT PREVENTS A WRONG NUMBER. In case-control sampling `a+b` and `c+d` are artefacts
  // of how many cases and controls somebody chose to sample, so `a/(a+b)` is not a risk, and a
  // risk ratio and a risk difference built on it are not estimable at all. Only `ad/bc` survives,
  // because the cross-product is invariant to how the two groups were sampled.
  'case-control':{rowProportion:null,
    estimates:['odds ratio','odds ratio, conditional MLE','odds ratio, Mantel-Haenszel','odds ratio, matched pairs','odds ratio, matched sets'],
    unitOfAnalysis:'person',
    because:'Case-control sampling fixes how many cases and controls there are, so a+b and c+d '
      +'are artefacts of the sampling and not populations at risk. The odds ratio survives '
      +'because the cross-product does not depend on them; a risk, a risk ratio and a risk '
      +'difference are not estimable.'},
  // THE ARITHMETIC KEEPS ITS VALUE AND LOSES ITS NAME, which the audit calls the worse of the two
  // failures because nothing looks amiss: a prevalence ratio printed as "Risk Ratio (RR)" is
  // right to three decimals and wrong about what it measures.
  'cross-sectional':{rowProportion:'prevalence',
    estimates:['prevalence ratio','prevalence odds ratio','prevalence difference','prevalence odds ratio, conditional MLE','prevalence ratio, Mantel-Haenszel','prevalence odds ratio, Mantel-Haenszel','prevalence odds ratio, matched pairs','prevalence odds ratio, matched sets'],
    unitOfAnalysis:'person',
    because:'A cross-sectional study measures every subject at one time, so a/(a+b) is a '
      +'prevalence rather than a risk. The arithmetic is the same and the names are not.'},
  'ecological':{rowProportion:'group-level proportion',
    estimates:['risk ratio','odds ratio','risk difference','odds ratio, conditional MLE','risk ratio, Mantel-Haenszel','odds ratio, Mantel-Haenszel','odds ratio, matched pairs','odds ratio, matched sets'],
    unitOfAnalysis:'group',
    because:'Exposure is known only for GROUPS, even where the cells count people, so every '
      +'measure here is a group-level quantity. A relation between group-level measures need not '
      +'hold between individuals.'},
  'case-series':{rowProportion:null,estimates:[],unitOfAnalysis:'person',
    because:'A case series has no comparison group, so there is no ratio to form.'},
  // THE ROWS ARE THE TEST, THE COLUMNS THE REFERENCE STANDARD: a true positive, false positive, false negative and true
  // negative. a/(a+b) is the positive predictive value, reported by name, so it is no "row proportion" here.
  'diagnostic-accuracy':{rowProportion:null,estimates:[...DIAGNOSTIC_MEASURES],unitOfAnalysis:'person',
    because:'A diagnostic accuracy study reads a test against a reference standard: the rows are the test\'s result, '
      +'positive then negative, and the columns the reference standard\'s, the condition present then absent. '
      +'Sensitivity and specificity are proportions within each column; the predictive values, within each row, '
      +'stand only where the table\'s prevalence is the population\'s.'},
  // NOTHING IS LICENSED, AND THAT IS THE DECLARATION. The unit is a published work, so there is no person at risk for
  // a denominator and no outcome for a numerator. `estimates` is empty, so `notEstimable` names every computed measure
  // and the Inspector says why rather than showing an empty box.
  'bibliometric':{rowProportion:null,estimates:[],unitOfAnalysis:'work',
    because:'A bibliometric study counts published works, not people. A published work is not a person at risk and a '
      +'publication share is not a disease burden, so there is no risk, odds or rate here to form a ratio of. What it '
      +'counts is works, authors, countries and citations.'},
};

/** THE ARITHMETIC BEHIND A LICENSED NAME. A prevalence ratio is computed exactly as a risk ratio
 *  is; only what it measures differs, so the three names map onto the three computations. */
const COMPUTED_AS:Record<string,string>={'prevalence ratio':'risk ratio',
  'prevalence odds ratio':'odds ratio','prevalence odds ratio, conditional MLE':'odds ratio, conditional MLE',
  'prevalence ratio, Mantel-Haenszel':'risk ratio, Mantel-Haenszel','prevalence odds ratio, Mantel-Haenszel':'odds ratio, Mantel-Haenszel',
  'prevalence odds ratio, matched pairs':'odds ratio, matched pairs','prevalence odds ratio, matched sets':'odds ratio, matched sets',
  'prevalence difference':'risk difference'};
const computedAs=(measure:string):string=>COMPUTED_AS[measure]??measure;
const COMPUTED=['risk ratio','odds ratio','risk difference','odds ratio, conditional MLE','risk ratio, Mantel-Haenszel','odds ratio, Mantel-Haenszel','odds ratio, matched pairs','odds ratio, matched sets'];

/** What the practitioner kept of what the design licenses. An absent `computations` is everything
 *  licensed, so a workflow saved before the choice existed reads as it always did. A name the
 *  design does not license cannot survive here, which is what a design change or an edited file
 *  would otherwise leave behind. */
/** A MEASURE THAT FOLLOWS ANOTHER'S BOX (experiment 237): the conditional MLE, the Mantel-Haenszel odds ratio and the
 *  matched odds ratio are reported where the odds ratio is, the Mantel-Haenszel risk ratio where the risk ratio is. The
 *  last two appear only where strata or matched sets are named, so a box of their own would offer nothing most of the
 *  time. */
export const FOLLOWS:Record<string,string>={
  'odds ratio, conditional MLE':'odds ratio','odds ratio, Mantel-Haenszel':'odds ratio','odds ratio, matched pairs':'odds ratio','odds ratio, matched sets':'odds ratio',
  'risk ratio, Mantel-Haenszel':'risk ratio',
  'prevalence odds ratio, conditional MLE':'prevalence odds ratio','prevalence odds ratio, Mantel-Haenszel':'prevalence odds ratio',
  'prevalence odds ratio, matched pairs':'prevalence odds ratio','prevalence odds ratio, matched sets':'prevalence odds ratio','prevalence ratio, Mantel-Haenszel':'prevalence ratio'};
/** The measures a practitioner ticks or unticks: what the design licenses, less those that follow another. */
type Answers=ParamsByType['study_design']['answers'];
/** HOW PEOPLE WERE ENROLLED, where a diagnostic accuracy study says (DA1): consecutive, chosen by their reference
 *  result, or not stated. */
export const enrolmentOf=(answers:Answers):string|undefined=>({'DA1.1':'consecutive','DA1.2':'by-reference'} as Record<string,string>)[answers?.DA1?.option??''];
/** WHAT THIS DECLARATION CAN ESTIMATE: the design's licence, less the predictive values where a diagnostic accuracy
 *  study's prevalence is not the population's. A design question decides it, so it is not a box to tick. */
const licensedFor=(design:StudyDesign,answers?:Answers):readonly string[]=>
  design==='diagnostic-accuracy'&&!predictiveValuesStand(enrolmentOf(answers))
    ?DESIGN_LICENCES[design].estimates.filter(name=>!PREDICTIVE_VALUES.includes(name)):DESIGN_LICENCES[design].estimates;
export const boxedMeasures=(design:StudyDesign,answers?:Answers):string[]=>licensedFor(design,answers).filter(name=>!FOLLOWS[name]);
export const includedMeasures=(params:Pick<ParamsByType['study_design'],'design'|'computations'>&{answers?:Answers}):string[]=>
  licensedFor(params.design,params.answers)
    .filter(name=>!params.computations||params.computations.includes(FOLLOWS[name]??name));

/** Computed measures this design cannot estimate at all, as distinct from ones somebody unticked. */
export const notEstimable=(design:StudyDesign,answers?:Answers):string[]=>{
  const reachable=DESIGN_LICENCES[design].estimates.map(computedAs);
  const predictive=design==='diagnostic-accuracy'&&!predictiveValuesStand(enrolmentOf(answers))?PREDICTIVE_VALUES:[];
  return [...COMPUTED.filter(name=>!FOLLOWS[name]&&!reachable.includes(name)),...predictive];
};
/** Why the predictive values are not reported, where a diagnostic accuracy study does not report them. */
export const notEstimableBecause=(design:StudyDesign,answers?:Answers):string|null=>
  design==='diagnostic-accuracy'&&!predictiveValuesStand(enrolmentOf(answers))?predictiveValuesBecause(enrolmentOf(answers)):null;

/** WHAT A DECLARED DESIGN LICENSES FROM A REGRESSION, kept apart from `DESIGN_LICENCES` so the two-by-two's list of
 *  measures does not grow a rate ratio it cannot compute. Experiment 176; the practitioner chose, 2026-11-04, a rate
 *  ratio under cohort and ecological designs only. Logistic follows the odds ratio's licences: a cross-sectional design
 *  names it the prevalence odds ratio, and a case series, with no comparison group, licenses neither. */
export type RegressionLicence={name:string}|{stops:string};
export const REGRESSION_LICENCES:Record<StudyDesign,{logistic:RegressionLicence;poisson:RegressionLicence}>={
  'cohort':{logistic:{name:'odds ratio'},poisson:{name:'rate ratio'}},
  'case-control':{logistic:{name:'odds ratio'},
    poisson:{stops:'A case-control study estimates odds ratios. Choose logistic regression: case-control sampling '
      +'fixes how many cases and controls there are, so there is no population for a rate to be of.'}},
  'cross-sectional':{logistic:{name:'prevalence odds ratio'},
    poisson:{stops:'A cross-sectional study measures each subject once, so there is no follow-up time for a rate. '
      +'Choose logistic regression, which reports a prevalence odds ratio.'}},
  'ecological':{logistic:{name:'odds ratio'},poisson:{name:'rate ratio'}},
  'case-series':{logistic:{stops:'A case series has no comparison group, so there is no ratio to estimate.'},
    poisson:{stops:'A case series has no comparison group, so there is no ratio to estimate.'}},
  'diagnostic-accuracy':{logistic:{stops:'A diagnostic accuracy study estimates sensitivity and specificity, and the predictive values, from a two-by-two of the test against its reference standard.'},poisson:{stops:'A diagnostic accuracy study estimates sensitivity and specificity, and the predictive values, from a two-by-two of the test against its reference standard.'}},
  // BOTH FAMILIES STOP. A count of works per year is a real thing to model, and a rate ratio of it is not: the
  // denominator would be the index's own growth, which is not a population and is itself the thing in question.
  'bibliometric':{logistic:{stops:'A bibliometric study counts published works, not people, so there is no risk, odds or rate to model. Count works, authors, countries and citations, and read a growth curve over publication years.'},
    poisson:{stops:'A bibliometric study counts published works, not people, so there is no risk, odds or rate to model. Count works, authors, countries and citations, and read a growth curve over publication years.'}},
};

/** WHAT A DECLARED DESIGN LICENSES FROM THE TWO-BY-TWO'S RATE LAYOUT: the rate ratio under the designs that license
 *  one from a Poisson regression, and nowhere else. Same designs, held equal by test; the reasons name the two-by-two's
 *  remedy rather than the regression's. The practitioner chose these designs on 2026-11-04 ("Cohort, ecological"), and
 *  on 2026-11-05 put the rate ratio in the two-by-two. */
export const RATE_RATIO_LICENCES:Record<StudyDesign,{name:string;because:string}|{stops:string}>={
  'cohort':{name:'rate ratio',because:'A cohort follows the subjects it sampled, so each group\'s units at risk are '
    +'the denominator of its rate.'},
  'case-control':{stops:'A case-control study estimates odds ratios: case-control sampling fixes how many cases and '
    +'controls there are, so there is no population for a rate to be of. Read the table as cases and non-cases.'},
  'cross-sectional':{stops:'A cross-sectional study measures each subject once, so there is no follow-up for a rate. '
    +'Read the table as cases and non-cases, which gives a prevalence ratio.'},
  'ecological':{name:'rate ratio',because:'Exposure is known only for GROUPS, so the rate ratio is a group-level '
    +'quantity. A relation between group-level measures need not hold between individuals.'},
  'case-series':{stops:'A case series has no comparison group, so there is no ratio to estimate.'},
  'diagnostic-accuracy':{stops:'A diagnostic accuracy study estimates sensitivity and specificity, and the predictive values, from a two-by-two of the test against its reference standard.'},
  // The two-by-two's own remedy, not the regression's: there is no table of exposed and unexposed to read at all.
  'bibliometric':{stops:'A bibliometric study counts published works, not people, so there are no units at risk for a '
    +'rate to be of. Count the works themselves, by year, author, country or journal.'},
};

/** The declaration's sentence for the rate layout: the design, period and unit as declared, and the rate-ratio
 *  licence's reason in place of the four-cell one, which speaks of a/(a+b) and is false of events over units at risk. */
export function rateRatioDesignSentence(declared:DeclaredDesign):string{
  const licence=RATE_RATIO_LICENCES[declared.design];
  // CUT WHEREVER IT SITS (Gemini's review of PR #65, note 4): this matched the four-cell reason only at the END of the
  // declared sentence, and since 2026-12-19 a contradicting answer's limitation is printed after it, so a contradicted
  // design kept the four-cell reason and the rate-ratio one side by side. What follows the reason is kept, after it.
  const at=declared.sentence.lastIndexOf(declared.licence.because);
  const head=at<0?declared.sentence:declared.sentence.slice(0,at).trimEnd();
  const rest=at<0?'':declared.sentence.slice(at+declared.licence.because.length).trim();
  return [head,'because' in licence?licence.because:'',rest].filter(Boolean).join(' ');
}

/** The rate ratio's name under a declared design, null when none is declared; a design that does not license one
 *  stops the step, saying why. */
export function rateRatioMeasure(declared:DeclaredDesign|undefined):string|null{
  if(!declared)return null;
  const licence=RATE_RATIO_LICENCES[declared.design];
  if('stops' in licence)throw new Error(licence.stops);
  return licence.name;
}

/** The measure a regression reports under a declared design: its licensed name, or null when no design is declared and
 *  the measure keeps its neutral name. A measure the design does not license stops the step, saying why: a run-time
 *  check, read from the same declaration the two-by-two reads. */
export function regressionMeasure(declared:DeclaredDesign|undefined,family:'logistic'|'poisson'|'negbin'|'linear'):string|null{
  // A linear model's difference is not a ratio any design names: it keeps its neutral name under every design.
  if(!declared||family==='linear')return null;
  // A negative binomial model's rate ratio is licensed as a Poisson model's is: the same measure, a wider spread.
  const licence=REGRESSION_LICENCES[declared.design][family==='negbin'?'poisson':family];
  if('stops' in licence)throw new Error(licence.stops);
  return licence.name;
}

/** What a declaration does to a two-by-two: the step that makes it more than a label.
 *
 *  Filtered HERE, once, before anything is worded, so the table, the sentence, the equation note,
 *  the receipt and the write-up cannot disagree about which measures were reported. */
export function readUnderDesign(result:TwoByTwoResult,declared:DeclaredDesign):TwoByTwoResult{
  // A TEST AGAINST ITS REFERENCE: the four proportions of the table, computed here and only here, so no other design's
  // two-by-two grows them; the tests of association stay, folded, as under every design.
  if(declared.design==='diagnostic-accuracy'){
    const estimates=diagnosticEstimates(result.cells,result.request.level).filter(e=>declared.included.includes(e.name));
    return {...result,estimates,reading:{design:declared.design,rowProportion:null,withheld:declared.withheld,
      notEstimable:notEstimable(declared.design,declared.answers)}};
  }
  // EVERY ESTIMATE OF A LICENSED NAME: the conditional MLE comes twice, with its Fisher and its mid-P interval.
  const estimates=declared.included.flatMap(measure=>result.estimates.filter(e=>e.name===computedAs(measure))
    .map(found=>measure===found.name?found:{...found,reportedAs:measure}));
  return {...result,estimates,reading:{design:declared.design,
    rowProportion:declared.licence.rowProportion,withheld:declared.withheld,
    notEstimable:notEstimable(declared.design)}};
}

/** THE NAMES A TWO-BY-TWO CARRIES WHEN NOTHING DECIDED WHAT IT MEASURES. `a/(a+b)` is a risk only
 *  under some designs, so printing "risk ratio" over an undeclared table asserts a design nobody
 *  chose: the failure the audit calls the worse of the two, because the number is right. These
 *  name the arithmetic alone. Decision 5 of the study design review, settled 2026-11-01. */
const UNDECLARED_NAME:Record<string,string>={'risk ratio':'ratio of row proportions',
  'odds ratio':'cross-product ratio','odds ratio, conditional MLE':'cross-product ratio, conditional MLE',
  'risk ratio, Mantel-Haenszel':'ratio of row proportions, Mantel-Haenszel','odds ratio, Mantel-Haenszel':'cross-product ratio, Mantel-Haenszel',
  'odds ratio, matched pairs':'ratio of discordant pairs','odds ratio, matched sets':'cross-product ratio over matched sets, Mantel-Haenszel',
  'risk difference':'difference of row proportions'};

/** Every measure stays, because an undeclared workflow must keep working. Only the names move. */
export const readUndeclared=(result:TwoByTwoResult):TwoByTwoResult=>({...result,
  estimates:result.estimates.map(e=>({...e,reportedAs:UNDECLARED_NAME[e.name]??e.name})),
  reading:{design:null,rowProportion:'row proportion',withheld:[],notEstimable:[]}});

/** SURVEILLANCE LEFT THIS LIST ON 2026-11-01. It says where data came from, and a study of any
 *  design can use such data, so it never competed with the designs: the fault natural experiment
 *  had. It is now a stage 2 source. A saved declaration of it is removed with its edges, which
 *  leaves the workflow undeclared, under the regime in AGENTS.md: nobody outside uses this yet. */
export function migrateSurveillanceDesign(workflow:Workflow):void{
  const gone=new Set(workflow.nodes.filter(n=>n?.type==='study_design'
    &&(n.params as {design?:string})?.design==='surveillance').map(n=>n.id));
  if(!gone.size)return;
  workflow.nodes=workflow.nodes.filter(n=>!gone.has(n.id));
  workflow.edges=workflow.edges.filter(e=>!gone.has(e.from)&&!gone.has(e.to));
}

export const isStudyDesign=(value:unknown):value is StudyDesign=>
  typeof value==='string'&&(STUDY_DESIGNS as readonly string[]).includes(value);

/** WHAT THE WALK FOUND, including the two answers that are not a design.
 *
 *  `absent` and `ambiguous` are kept apart deliberately: no design declared is a workflow nobody
 *  has told, and two designs declared is a workflow that has been told twice. One is reported and
 *  computes as before; the other is refused. Collapsing them into `null` would make a refusal
 *  look like silence. */
export type DesignFinding=
  {found:'one'; node:WorkflowNode<'study_design'>; design:StudyDesign; licence:DesignLicence}
  |{found:'absent'}
  |{found:'ambiguous'; nodeIds:string[]};

const designNodes=(w:Workflow):WorkflowNode<'study_design'>[]=>
  w.nodes.filter(n=>n.type==='study_design') as WorkflowNode<'study_design'>[];

/** Every node reachable by following edges BACKWARDS from `nodeId`, including it.
 *
 *  Upstream only, which is the decision recorded in `docs/directions.json`: a design declared
 *  downstream of a computation did not govern it, and reaching sideways would make two unrelated
 *  branches of one canvas share a declaration neither connected to. Cycle-safe by the visited
 *  set, because a canvas is a graph a practitioner drew and not one this code built. */
export function upstreamNodeIds(w:Workflow,nodeId:string):Set<string>{
  const seen=new Set<string>([nodeId]);
  const queue=[nodeId];
  while(queue.length){
    const to=queue.shift()!;
    for(const edge of w.edges)
      if(edge.to===to&&!seen.has(edge.from)){seen.add(edge.from);queue.push(edge.from);}
  }
  return seen;
}

/** THE DESIGN GOVERNING A COMPUTATION, or why there is not one.
 *
 *  A design wired to the consumer by an edge wins outright, because an edge is an explicit
 *  statement and the walk is an inference. Only where there is no edge does this fall back to
 *  the walk -- and only there can it be ambiguous, which is the honest cost of not requiring the
 *  edge everywhere. */
export function designFor(w:Workflow,nodeId:string):DesignFinding{
  const declared=designNodes(w);
  if(!declared.length)return {found:'absent'};
  const wired=w.edges.filter(e=>e.to===nodeId&&e.port==='design')
    .map(e=>declared.find(n=>n.id===e.from)).filter(Boolean) as WorkflowNode<'study_design'>[];
  const candidates=wired.length?wired
    :declared.filter(n=>upstreamNodeIds(w,nodeId).has(n.id));
  const distinct=[...new Set(candidates.map(n=>n.params.design))];
  if(!candidates.length)return {found:'absent'};
  // TWO NODES AGREEING IS NOT AMBIGUITY. A practitioner may declare the same design on two
  // branches that meet; what cannot be resolved is two DIFFERENT answers to one question.
  if(distinct.length>1)return {found:'ambiguous',nodeIds:candidates.map(n=>n.id)};
  const node=candidates[0];
  return {found:'one',node,design:node.params.design,licence:DESIGN_LICENCES[node.params.design]};
}

/** WHAT THE DECLARATION SAYS ABOUT COUNTING, for a step that counts (experiment 261's counting question).
 *
 *  Full and fractional counting give different networks from the same works: under full counting every pair in a
 *  group of n gets a whole link, so a work with two hundred authors contributes 19,900 of them and the hubs are
 *  consortia. The question asks which the study uses, and the network has the same setting -- so the answer is worth
 *  more than a sentence only if the two are made to agree.
 *
 *  Returns a setting only where the answer IS one. "Both, reported side by side" and "not sure" fit either network, so
 *  neither is returned: a step is stopped by a contradiction, never by an unanswered question. Undefined where no
 *  design is declared, where the design is not bibliometric (the question is not asked of it), and where the walk
 *  upstream finds two different designs -- an ambiguity is refused by `designFor` itself, which is where that belongs.
 *
 *  Here rather than in `study-design-questions.ts` because it reads a declaration through `designFor`, and that module
 *  is the one this one imports. */
const COUNTING_ANSWERS:Record<string,'full'|'fractional'>={'BIB2.1':'full','BIB2.2':'fractional'};
export function countingDeclaredFor(w:Workflow,nodeId:string):{counting:'full'|'fractional';nodeId:string}|undefined{
  const found=designFor(w,nodeId);
  if(found.found!=='one'||found.design!=='bibliometric')return undefined;
  const counting=COUNTING_ANSWERS[found.node.params.answers?.['BIB2']?.option??''];
  return counting?{counting,nodeId:found.node.id}:undefined;
}

/** WHETHER THE LATEST PERIOD IS COMPLETE, for a step that counts by period (S4; 0.234 item 4).
 *
 *  An incomplete last period reads as a decline, which is the one thing an epidemic curve must not say by accident.
 *  The question is put as "Is the latest period complete, given reporting delay?" and the answer travels here by the
 *  same walk the counting question uses, for the same reason: a declaration is reached through the graph.
 *
 *  THE QUESTION IS ASKED, NOT ASSUMED. S4 belongs to the surveillance section, and surveillance left the list of
 *  designs on 2026-11-01 -- "surveillance will be in stage 2 as a source" -- so S1 to S11 are put only where SRC
 *  answers that the data came from a surveillance system. Answers survive a change of source on purpose, so a stale
 *  S4 under a source that is no longer surveillance must not reach a run: `designQuestions` is asked whether the
 *  question was put at all, rather than the gate being written out a second time here and drifting from it.
 *
 *  All three answers are returned, "not sure" included, because it is not an absence: S4.3 withholds a claim of
 *  decline, which is a thing to say. Undefined where S4 was not asked, was not answered, or no design is declared --
 *  and where the walk finds two different designs, which `designFor` refuses on its own. */
const LATEST_PERIOD_ANSWERS:Record<string,'complete'|'incomplete'|'not-stated'>=
  {'S4.1':'complete','S4.2':'incomplete','S4.3':'not-stated'};
export function latestPeriodDeclaredFor(w:Workflow,nodeId:string):
    {latest:'complete'|'incomplete'|'not-stated';nodeId:string}|undefined{
  const found=designFor(w,nodeId);
  if(found.found!=='one')return undefined;
  if(!designQuestions(found.node.params).some(q=>q.id==='S4'))return undefined;
  const latest=LATEST_PERIOD_ANSWERS[found.node.params.answers?.['S4']?.option??''];
  return latest?{latest,nodeId:found.node.id}:undefined;
}

/** The refusal, worded where the licences are, so a surface can explain it rather than only perform it -- and so the
 *  two ways out are both named. A refusal that names one picks for the practitioner. */
export const countingDisagrees=(declared:'full'|'fractional',counted:'full'|'fractional'):string=>
  `The study design declares ${declared==='fractional'?'fractional':'full'} counting, and this network counts `
  +`${counted==='fractional'?'fractionally':'fully'}. Full and fractional counting give different networks from the `
  +`same works, so one of the two has to change: set "How shared groups are counted" to `
  +`"${declared==='fractional'?'Fractionally: a group of n gives each of its pairs 1/(n−1)':'Fully: each shared group adds 1 to the pair'}" `
  +`in Configure…, or change the answer to "How is a work credited to an author or a country?" in the study design.`;

/** The sentence a receipt and a machined note both use, so one declaration is not worded two
 *  ways -- the rule `twoByTwoSentence` and `rateRatioSentence` already keep. */
export const studyDesignSentence=(node:WorkflowNode<'study_design'>):string=>{
  const {design,period,unitOfAnalysis}=node.params;
  const licence=DESIGN_LICENCES[design];
  const unit=unitOfAnalysis.trim()||licence.unitOfAnalysis;
  // "a ecological study" -- read off the screen on 2026-10-31. The six are a closed set, so the
  // article is decided by the set rather than by a rule about vowels that would be wrong for a
  // seventh nobody has added.
  const article=design==='ecological'?'an':'a';
  return `Declared as ${article} ${design==='diagnostic-accuracy'?'diagnostic accuracy':design} study`
    +(period.trim()?`, ${period.trim()}`:'')
    +`. The unit of analysis is the ${unit}. ${licence.because}`
    // THE CONTRADICTION, IN THE SENTENCE EVERY ESTIMATE QUOTES (decision 3 revised, 2026-12-19), so no figure that names
    // this design leaves it behind.
    +contradictionSentences(node.params).map(t=>` ${t}`).join('');
};

/** HOW MANY TO STUDY, where the design offers the calculation kept (2026-12-15): its sentence, which carries every
 *  input beside the answer, and its facts. An unfinished calculation says what it still needs, and is not a number. */
export function plannedSample(params:Pick<ParamsByType['study_design'],'design'|'sampleSize'|'answers'>):{sentence:string|null;facts:string}|null{
  if(!params.sampleSize||!(SAMPLE_SIZES_FOR[params.design]??[]).includes(params.sampleSize.kind))return null;
  // UNDER THE SAMPLING ANSWERED: the receipt records the numbers the size was worked out from, and which sampling set them.
  const sampling=samplingOf(params.answers),held=underSampling(params.sampleSize as SampleSizeParams,sampling);
  const q=(v:unknown)=>JSON.stringify(String(v));
  const inputs=Object.entries(held.inputs).flatMap(([name,value])=>name==='effect'
    ?[['effectKind',(value as {kind:string}).kind],['effectValue',(value as {value:number}).value]]:[[name,value]]);
  let facts=`;\n  fw:sampleSizeCalculation ${q(held.kind)}`+(sampling?`;\n  fw:sampleSizeSampling ${q(sampling)}`:'')
    +inputs.map(([name,value])=>`;\n  fw:sampleSizeInput [ fw:inputName ${q(name)}; fw:inputValue ${q(value)} ]`).join('');
  try{
    const result=sampleSize(held as SampleSizeParams);
    facts+=result.kind==='survey'
      ?`;\n  fw:sampleSizeResult [ fw:sampleSizeMethod "survey proportion, finite population corrected"; fw:sampleSizeTotal "${result.total}"^^<http://www.w3.org/2001/XMLSchema#integer>; fw:perClusterSize "${result.perCluster}"^^<http://www.w3.org/2001/XMLSchema#integer> ]`
      :result.methods.map(m=>`;\n  fw:sampleSizeResult [ fw:sampleSizeMethod ${q(m.method)}; fw:firstGroupSize "${m.first}"^^<http://www.w3.org/2001/XMLSchema#integer>; `
        +`fw:secondGroupSize "${m.second}"^^<http://www.w3.org/2001/XMLSchema#integer>; fw:sampleSizeTotal "${m.total}"^^<http://www.w3.org/2001/XMLSchema#integer> ]`).join('');
    return {sentence:sampleSizeSentence(held as SampleSizeParams,result),facts};
  }catch(error){
    return {sentence:null,facts:facts+`;\n  fw:sampleSizeUnfinished ${q(error instanceof Error?error.message:String(error))}`};
  }
}

/** THE DECLARATION AS FACTS, so it is auditable rather than a comment on a canvas.
 *
 *  A declaration that left no trace in the evidence would be exactly the "ambient workflow state"
 *  D5 rejects: a reader of a receipt could not tell a result computed under a declared cohort
 *  from one computed under no declaration at all. What is asserted is what was declared and what
 *  that licenses -- never what was estimated, which belongs to the computation's own receipt.
 *
 *  `fw:licensedEstimate` is written once per estimate the design permits, INCLUDING none: a
 *  case series licenses no ratio, and a receipt that simply omitted the property would be
 *  indistinguishable from one written before the property existed. */
/** WHAT TRAVELS ON THE `design` PORT: the declaration, already worded, so a consumer reports it
 *  rather than re-wording it. The licence rides along because step 3 gates on it and a gate that
 *  had to look the design up again could disagree with the sentence beside it. */
export interface DeclaredDesign {
  kind:'study-design';
  /** The answers that contradict the declared design (A1.1, A1.2, CS3.1): the design still governs, and says so. */
  contradictedBy?:string[];
  design:StudyDesign;
  period:string;
  unitOfAnalysis:string;
  licence:DesignLicence;
  sentence:string;
  /** Of `licence.estimates`, what the practitioner kept and what they withheld. */
  included:string[];
  withheld:string[];
  /** The stage 2 answers, where one decides what is estimable: a diagnostic accuracy study's enrolment (DA1). */
  answers?:Answers;
}

export function studyDesignReceipt(node:WorkflowNode<'study_design'>,runId:string){
  const entity=`<urn:fieldwork:run:${runId}:output:${node.id}>`;
  const quote=(v:string)=>JSON.stringify(v);
  const licence=DESIGN_LICENCES[node.params.design];
  const unit=node.params.unitOfAnalysis.trim()||licence.unitOfAnalysis;
  const included=includedMeasures(node.params);
  const withheld=boxedMeasures(node.params.design,node.params.answers).filter(name=>!included.includes(name));
  const contradicted=contradictingAnswers(node.params);
  const facts=`@prefix fw: <urn:fieldwork:>.\n`
    +`${entity} a fw:StudyDesign;\n`
    +(`  fw:studyDesignKind ${quote(node.params.design)};\n`
    +(node.params.period.trim()?`  fw:studyPeriod ${quote(node.params.period.trim())};\n`:'')
    +`  fw:unitOfAnalysis ${quote(unit)}`)
    // EVERY CLAUSE AFTER THE FIRST OPENS WITH ITS SEPARATOR, as the ones below do: this one closed with
    // one instead, so a contradicted design wrote two in a row and no parser would read the receipt
    // (the review of PR #65, 2026-12-21).
    +contradicted.map(id=>`;\n  fw:designContradictedBy ${quote(id)}`).join('')
    +(licensedFor(node.params.design,node.params.answers).length
      ?`;\n`+licensedFor(node.params.design,node.params.answers).map(name=>`  fw:licensedEstimate ${quote(name)}`).join(';\n')
      :'')
    // A MEASURE WITHHELD ON PURPOSE IS A FACT ABOUT THE ANALYSIS, not a presentation choice, so a
    // reader can tell one nobody ran from one somebody decided to leave out.
    +withheld.map(name=>`;\n  fw:withheldEstimate ${quote(name)}`).join('')
    +designQuestions(node.params).flatMap(q=>{
      const answer=node.params.answers?.[q.id]?.option;
      return answer?answer.split(' ').map(id=>`;\n  fw:refinementAnswer ${quote(id)}`):[];
    }).join('')
    +(plannedSample(node.params)?.facts??'')
    +`.\n`;
  // THE SAME SHAPE EVERY OTHER RECEIPT HAS, including the empty fields. `receiptText` renders a
  // receipt by its kind and falls through to a RULE node's shape, which reads `conclusions` --
  // so a receipt that declared a new kind and omitted the field took the run down with
  // "Cannot read properties of undefined (reading 'map')". Found 2026-10-31 by running the
  // workflow rather than by any test: no unit test renders a receipt. `conclusions` is empty
  // because a declaration infers nothing, and saying that with an empty array is different from
  // not saying it.
  return {nodeId:node.id,kind:'declaration' as const,facts,rules:'',input:facts,conclusions:[],
    method:studyDesignSentence(node),
    design:node.params.design,period:node.params.period,unitOfAnalysis:unit,
    licenses:[...licensedFor(node.params.design,node.params.answers)],withheld};
}
