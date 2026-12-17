/** STAGE 2: WHAT IS ASKED ONCE A DESIGN IS SELECTED. Experiment 159.
 *
 *  The refinement tables of `docs/research/study-design-decision-tree-2026-11-01.md`, carried as
 *  data so that a question, its caveats and its sentences are read in one place. That report holds
 *  the evidence and the strength of each; correct a question there and here together. The option
 *  wording is constructed and untested, which the report says for every table.
 *
 *  `SRC` is not in the report's tables. It is where surveillance went on 2026-11-01, when it
 *  left the list of designs: *"surveillance will be in stage 2 as a source"*. */
import type {ParamsByType} from './types.js';

export interface DesignOption {
  id:string;
  label:string;
  /** What choosing this carries. Shown once it is chosen. */
  caveat?:string;
  /** The sentence for the Methods note, with `‹slots›` for the practitioner to fill. */
  sentence?:string;
  /** "Not sure / not stated": a stated unknown, which is a different fact from no answer. */
  unknown?:boolean;
  /** What that unknown withholds, where the question names it. */
  reading?:string;
}
export interface DesignQuestion {
  id:string; section:string; text:string; options:DesignOption[];
  /** Several options may hold at once. */
  multi?:boolean;
  /** WHAT A SHARED QUESTION NEEDS OF THE DESIGN IT IS ASKED UNDER. Only for `section:'any'` and the sampling
   *  sections, where `section` says "every design" and the evidence behind the question says something narrower. */
  needs?:DesignFeature;
}

/** WHAT A DESIGN HAS, so a shared question can state what it requires instead of being asked always.
 *
 *  The practitioner, 2026-12-16: *"Each type of study should probably get their own set of questions. I am not sure
 *  if in bibliometric studies sampling is a thing."*
 *
 *  The shared questions were a decision and not a default: the decision tree is built on three separate records -- the
 *  design, who allocated exposure, and how time is structured -- which is why `A1` and `T1` are not per design. But
 *  `section:'any'` was written wider than the evidence that put them there. The tree says `A1` is asked of "every
 *  design THAT COMPARES AN EXPOSURE", and `G1` applies to "every design THAT REPORTS A MEASURE". Six designs have
 *  both, so for them this changes nothing; a bibliometric study has neither.
 *
 *  Stated as what a design HAS rather than as a list of designs to skip, so that the next design declares its own
 *  nature once instead of being added to six exclusion lists -- and so that a question says what it depends on.
 *
 *  Not made per-design instead: `SRC`, `A1` and `T1` would then be copied seven times, and `A1`'s caveats cite Craig,
 *  Dunning and DiNardo. The next correction to them would have to be made in seven places or silently drift in six. */
export type DesignFeature=
  /** An exposure is compared, so who allocated it and how time is structured are questions with answers. */
  'exposure'
  /** An epidemiological measure is reported, so whether the outcome spreads bears on it. */
  |'measure'
  /** Subjects drawn from a population, so how the sample was drawn is a question. A corpus retrieved by a query has
   *  no sampling frame and no design effect, so it is not one. */
  |'subjects'
  /** The shared source question fits. A design whose own questions ask where the records came from does not want it
   *  twice: experiment 159 already removed that repetition once, where the table page held the sources. */
  |'shared-source';

const ALL_FEATURES:readonly DesignFeature[]=['exposure','measure','subjects','shared-source'];
/** Keyed by design, as `SECTION_OF` is, because `StudyDesign` lives in the module that imports this one. */
const FEATURES_OF:Record<string,readonly DesignFeature[]>={'cohort':ALL_FEATURES,'case-control':ALL_FEATURES,
  'cross-sectional':ALL_FEATURES,'ecological':ALL_FEATURES,'case-series':ALL_FEATURES,
  'diagnostic-accuracy':ALL_FEATURES,
  // THE SEVENTH HAS NONE OF THE FOUR, so it is asked only the six of its own section. A published work has no
  // exposure to allocate, no risk window, no outcome that can spread, and no sampling frame; and BIB1 asks where the
  // records came from in the words an index uses. Experiment 261.
  'bibliometric':[]};
const has=(design:string,feature:DesignFeature):boolean=>(FEATURES_OF[design]??ALL_FEATURES).includes(feature);
/** `option` is one option id, or several separated by spaces where the question is `multi`. */
export interface DesignAnswer {option:string; fills?:Record<string,string>}

export interface DeclaredCell {
  /** What this cell counts. A cell and its total may count different things. */
  counts?:string;
  source?:string;
  /** Worked out from other cells rather than collected, so it has no source of its own. */
  derived?:boolean;
}

/** THE 2x2 THE DESIGN IS ABOUT, in the practitioner's words, declared before any data need exist.
 *  The practitioner, 2026-11-01: *"start mapping to ABCD as early as study design."* */
export interface DeclaredTable {
  exposed?:string; unexposed?:string; outcome?:string; noOutcome?:string;
  /** What exposure is known for, which describes the whole table. Exposure may be known only for
   *  places while the cells count the people in them. */
  exposureKnownFor?:string;
  /** What each cell and total holds, keyed by `TABLE_CELLS`. Words and never counts: a study not
   *  yet begun has none, and the practitioner said so on 2026-11-01, reading this page. */
  cells?:Record<string,DeclaredCell>;
}

/** A DESIGN IS A STATEMENT ABOUT WHICH TOTALS THE STUDY FIXED, which is why it licenses what it
 *  does. Only the two designs South London declares, for now: the practitioner, 2026-11-01, "One
 *  at a time, South London first." `note` says what the table cannot show on its face. */
export const DESIGN_TABLES:Partial<Record<string,{fixed:'rows'|null;note:string}>>={
  'cohort':{fixed:'rows',note:'A cohort fixes the row totals: the groups it followed. So a/(a+b) is a risk.'},
  'ecological':{fixed:null,note:'Exposure is known only for groups, so name each row as the group it '
    +'is. Nobody in a row is known to have been exposed, and the comparison is between groups.'},
};
export const TABLE_CELLS=['a','b','a+b','c','d','c+d'] as const;

/** Is this cell described? It needs what it counts, and a source unless it was worked out. */
export const cellDescribed=(cell?:DeclaredCell):boolean=>
  Boolean(cell?.counts?.trim()&&(cell.derived||cell.source?.trim()));

const joined=(keys:readonly string[]):string=>keys.length<2?keys[0]!
  :`${keys.slice(0,-1).join(', ')} and ${keys[keys.length-1]}`;

/** Cells that share a description read once, which is what makes six cells one short paragraph. */
function grouped(table:DeclaredTable,valueOf:(cell:DeclaredCell)=>string|undefined):[string,string[]][]{
  const groups=new Map<string,string[]>();
  for(const key of TABLE_CELLS){
    const value=table.cells?.[key]?valueOf(table.cells[key]!)?.trim():'';
    if(value)(groups.get(value)??groups.set(value,[]).get(value)!).push(key);
  }
  return [...groups];
}

export function tableSentences(table?:DeclaredTable):string[]{
  if(!table)return [];
  const named=table.exposed?.trim()&&table.unexposed?.trim()&&table.outcome?.trim()
    ?[`Exposed was ${table.exposed!.trim()}, unexposed was ${table.unexposed!.trim()}, and the `
      +`outcome was ${table.outcome!.trim()}.`]:[];
  const known=table.exposureKnownFor?.trim()?[`Exposure was known for ${table.exposureKnownFor.trim()}.`]:[];
  const counted=grouped(table,c=>c.counts).map(([what,keys])=>
    `${joined(keys)} ${keys.length>1?'count':'counts'} ${what}.`);
  const from=grouped(table,c=>c.derived?undefined:c.source).map(([source,keys])=>
    `${joined(keys)} came from ${source}.`);
  const worked=grouped(table,c=>c.derived?'yes':undefined).map(([,keys])=>
    `${joined(keys)} ${keys.length>1?'were':'was'} worked out from other cells.`);
  return [...named,...known,...counted,...from,...worked];
}

export const DESIGN_QUESTIONS:DesignQuestion[]=[
  {id: "SRC", section: "any", needs: "shared-source", text: "Where did the data come from?", options: [{id: "SRC.1", label: "A surveillance system", sentence: "Data came from ‹system›, a surveillance system.", caveat: "Brings the surveillance questions below"}, {id: "SRC.2", label: "A survey", sentence: "Data came from a survey, ‹survey›.", caveat: "Brings the question of how the sample was drawn"}, {id: "SRC.3", label: "A registry", sentence: "Data came from a registry, ‹registry›.", caveat: "Say what the registry covers and how complete it is"}, {id: "SRC.4", label: "Vital records", sentence: "Data came from vital records, ‹records›.", caveat: "Coding and coverage of registration apply"}, {id: "SRC.5", label: "Records kept for another purpose", sentence: "Data came from ‹records›, kept for ‹purpose›.", caveat: "They were not made for this question"}, {id: "SRC.6", label: "Collected for this study", sentence: "Data were collected for this study by ‹method›."}, {id: "SRC.7", label: "Constructed for teaching", sentence: "Data were constructed for teaching.", caveat: "These are not real observations"}, {id: "SRC.8", label: "Not sure / not stated", caveat: "No claim about the source", unknown: true}]},
  {id: "A1", section: "any", needs: "exposure", text: "Who or what decided which units were exposed?", options: [{id: "A1.1", label: "Investigators, by randomisation", caveat: "Stop, under decision 3: this is outside the five observational designs, so the design above should not be declared", sentence: "Exposure was allocated by the investigators, by randomisation. This is outside the five observational designs."}, {id: "A1.2", label: "Investigators, not by randomisation", caveat: "Stop, under decision 3. The basis must be named", sentence: "Exposure was allocated by the investigators on the basis of ‹basis›. This is outside the five observational designs."}, {id: "A1.3", label: "Outside the investigators, by a true chance mechanism", caveat: "Being selected may affect the outcome by another route (DiNardo)", sentence: "Exposure was allocated outside the investigators' control by ‹mechanism›."}, {id: "A1.4", label: "Outside the investigators, by an explicit rule or boundary", caveat: "Units may manipulate their position, and a score alone is not enough (DiNardo; Craig 2017)", sentence: "Exposure was allocated outside the investigators' control by the rule ‹rule›."}, {id: "A1.5", label: "Outside the investigators, argued as-if random", caveat: "Outside control is not as-if random. Balance on measured variables cannot show balance on unmeasured ones", sentence: "Exposure was allocated outside the investigators' control by ‹process›, argued to be unrelated to other causes of the outcome because ‹argument›. This is an argument and not a demonstration."}, {id: "A1.6", label: "Outside the investigators, selective", caveat: "Selection is the norm (Craig 2012). Name the selection and the method for it", sentence: "Exposure was allocated outside the investigators' control by ‹decision-maker›, who selected on ‹basis›."}, {id: "A1.7", label: "Subjects' own choice or habit", caveat: "An ordinary observational comparison", sentence: "Exposure followed subjects' own choice or habit."}, {id: "A1.8", label: "No exposure compared", caveat: "Typical of case series", sentence: "No exposure was compared."}, {id: "A1.9", label: "Not sure / not stated", caveat: "The design stands; causal wording is withheld", unknown: true, reading: "causal wording"}]},
  {id: "A2", section: "any", needs: "exposure", multi: true, text: "What supports the allocation claim? Choose all that apply.", options: [{id: "A2.1", label: "Assignment process documented", caveat: "Qualitative, and it does the main work", sentence: "Allocation was documented from ‹allocation source›."}, {id: "A2.2", label: "Groups compared before exposure", caveat: "Measured variables only", sentence: "Before exposure, groups were compared on ‹variables›."}, {id: "A2.3", label: "Negative control or placebo date or place", caveat: "A pass does not prove validity, and a signal does not give the bias's form or size", sentence: "A negative control, ‹control›, was examined."}, {id: "A2.4", label: "None", caveat: "The claim stands as asserted", sentence: "No check of the allocation claim was made."}, {id: "A2.5", label: "Not sure / not stated", caveat: "No support is recorded", unknown: true, reading: "a claim of support for the allocation"}]},
  {id: "A3", section: "any", needs: "exposure", text: "Should this be called a natural experiment? The term has more than one definition, so the note names which.", options: [{id: "A3.1", label: "Do not use the term"}, {id: "A3.2", label: "Yes, in the broad sense", caveat: "Broad means exposure was outside the investigators' control. It does not license causal language", sentence: "This is a natural experiment in the broad sense, exposure being outside the investigators' control (Craig et al. 2025). It is not thereby a natural experiment in the narrow sense, which requires random or as-if random assignment (Dunning 2008)."}, {id: "A3.3", label: "Yes, in the narrow sense", caveat: "Narrow means random or as-if random assignment, and the argument must be stated", sentence: "This is a natural experiment in the narrow sense, assignment being as-if random (Dunning 2008) because ‹narrow argument›."}, {id: "A3.4", label: "Not sure / not stated", caveat: "The term is not printed", unknown: true, reading: "the term natural experiment"}]},
  {id: "T1", section: "any", needs: "exposure", text: "How is time structured?", options: [{id: "T1.1", label: "One period"}, {id: "T1.2", label: "Before and after, no comparison group", caveat: "Any concurrent change is confounded with the exposure change", sentence: "‹Measure› was compared before and after ‹event›, with no comparison group."}, {id: "T1.3", label: "Before and after, with a comparison group", caveat: "Name why trends would have run parallel. Passing a pre-trend test does not show it", sentence: "‹Measure› was compared before and after ‹event› against ‹comparison›, assuming parallel trends because ‹reason›."}, {id: "T1.4", label: "Repeated series, at least three points before and after", caveat: "Assumes the pre-trend continues; vulnerable to co-interventions and population change", sentence: "A series of ‹n› points was compared across ‹event›."}, {id: "T1.5", label: "Not sure / not stated", caveat: "No change is attributed to the event", unknown: true, reading: "a change attributed to the event"}]},
  {id: "EX1", section: "any", needs: "exposure", text: "How were the exposures chosen?", options: [{id: "EX1.1", label: "One exposure, named in advance", sentence: "One exposure was named in advance."}, {id: "EX1.2", label: "A few, each named in advance", sentence: "The exposures compared were named in advance."}, {id: "EX1.3", label: "Everything available was compared", caveat: "A result from a screen raises a question, and needs other evidence to answer it", sentence: "Every available exposure was compared, as a screen and not a test of a named hypothesis."}, {id: "EX1.4", label: "Not sure / not stated", caveat: "Read every result as a screen", unknown: true, reading: "a test of a named hypothesis"}]},
  {id: "C1", section: "cohort", text: "Do eligibility, exposure assignment and start of follow-up share one date?", options: [{id: "C1.1", label: "All coincide", caveat: "No alignment caveat", sentence: "Eligibility, exposure and follow-up began together at ‹time zero›."}, {id: "C1.2", label: "Follow-up starts after assignment", caveat: "Left truncation", sentence: "Follow-up began after exposure was assigned."}, {id: "C1.3", label: "Exposure defined by events after follow-up starts, time counted as exposed or excluded", caveat: "Immortal time: rate or hazard ratio is biased, and is not offered as an effect", sentence: "Exposure was defined after follow-up began, and ‹time› was ‹counted as exposed | excluded›."}, {id: "C1.4", label: "Same, with person-time split by actual exposure", caveat: "A time-dependent ratio is reportable. It avoids immortal time but rests on a constant hazard ratio and does not align eligibility and assignment (Hernán et al. 2025)", sentence: "Person-time was split by exposure as it occurred."}, {id: "C1.5", label: "Not sure / not stated", caveat: "Causal reading withheld", unknown: true}]},
  {id: "C2", section: "cohort", text: "Is every subject observed for the full risk window?", options: [{id: "C2.1", label: "Yes, fixed horizon, fixed membership", caveat: "Risk, risk ratio and risk difference at that horizon", sentence: "All subjects were followed for ‹horizon›."}, {id: "C2.2", label: "No, membership fixed but follow-up varies", caveat: "Person-time or survival methods; give risk at a named horizon", sentence: "Follow-up varied, so person-time was used."}, {id: "C2.3", label: "No, people enter and leave", caveat: "Rates only, no risk", sentence: "People entered and left the population, so a rate is reported and no risk."}, {id: "C2.4", label: "Not sure / not stated", caveat: "Risk not named", unknown: true}]},
  {id: "C3", section: "cohort", text: "How many were lost, by exposure group, and why?", options: [{id: "C3.1", label: "None or almost none", caveat: "Horizon risk reportable", sentence: "‹n› of ‹N› were lost to follow-up."}, {id: "C3.2", label: "Lost, reasons explained by measured factors", caveat: "Assumption cannot be proven over MNAR", sentence: "‹n› were lost; loss was assumed to depend on measured factors."}, {id: "C3.3", label: "Lost, related to unmeasured risk", caveat: "Sensitivity bounds needed", sentence: "‹n› were lost, plausibly in relation to risk."}, {id: "C3.4", label: "Not sure / not stated", caveat: "Report counts if any; treat as MNAR at planning", unknown: true}]},
  {id: "C4", section: "cohort", text: "Were subjects already exposed when follow-up began?", options: [{id: "C4.1", label: "No, exposure began when follow-up began", caveat: "This estimates the effect of starting exposure", sentence: "All subjects began exposure at time zero."}, {id: "C4.2", label: "Yes, and the question is about continuing or stopping", caveat: "Valid for that contrast only", sentence: "The contrast is ‹continuing | stopping›, not starting, exposure."}, {id: "C4.3", label: "Yes, and the question is what starting exposure does, assuming its effect is constant", caveat: "Assumption must be stated", sentence: "Some subjects were already exposed; the effect was assumed constant over time."}, {id: "C4.4", label: "Yes, and the question is what starting exposure does, though its effect may change over time", caveat: "Result describes survivors", sentence: "Some subjects were already exposed, so the result describes those who remained."}, {id: "C4.5", label: "Not sure / not stated", caveat: "The effect of starting exposure is not named", unknown: true}]},
  {id: "CC1", section: "case-control", text: "Were cases new or existing?", options: [{id: "CC1.1", label: "New", sentence: "Cases were incident."}, {id: "CC1.2", label: "Existing", caveat: "Prevalence odds ratio; reads as a rate ratio only if duration does not depend on exposure", sentence: "Cases were prevalent, so the odds ratio is a prevalence odds ratio."}, {id: "CC1.3", label: "Not sure / not stated", caveat: "13 of 150 unclear in Knol", unknown: true, reading: "what the odds ratio estimates"}]},
  {id: "CC2", section: "case-control", text: "Did cases arise from a fixed group or a population with people entering and leaving?", options: [{id: "CC2.1", label: "Fixed", sentence: "Cases arose in a fixed cohort, ‹cohort›."}, {id: "CC2.2", label: "Entering and leaving", sentence: "Cases arose in a dynamic population, ‹population›."}, {id: "CC2.3", label: "Not sure / not stated", caveat: "2 of 102 dynamic studies unclear", unknown: true}]},
  {id: "CC3", section: "case-control", text: "When were controls sampled?", options: [{id: "CC3.1", label: "Survivors at end of follow-up (fixed)", caveat: "Cohort odds ratio; rarity question follows. Censoring must also be unrelated to exposure (Knol 2008, p. 1074). Any further condition in Greenland and Thomas 1982, a closed paper, is a gap", sentence: "Controls were sampled from those free of the outcome at the end of follow-up. The odds ratio estimates the cohort odds ratio and approximates the risk ratio only if the outcome is rare; the outcome was ‹rare | not rare | not established›."}, {id: "CC3.2", label: "Everyone at baseline, case-cohort (fixed)", caveat: "Risk ratio; censoring unrelated to exposure (Knol); overlap needs special formulas (Kerr). Cox-type analysis not covered", sentence: "Controls were sampled from the cohort at baseline, so the odds ratio estimates the risk ratio if censoring is unrelated to exposure."}, {id: "CC3.3", label: "From those at risk at each case's time, analysed with time matching (fixed or dynamic)", caveat: "Rate ratio. Constant hazard ratio per Kerr, none further per Knol", sentence: "Controls were sampled from those at risk at each case's time. The odds ratio reads as a rate ratio if the hazard ratio is constant; otherwise it is a weighted mean of hazard ratios."}, {id: "CC3.4", label: "Over the same period, not time matched (dynamic)", caveat: "Rate ratio given stable exposure distribution. Violation biases toward the null", sentence: "Controls were sampled over the period without time matching. The odds ratio reads as a rate ratio if the exposure distribution was stable; this was ‹assumed | not established›."}, {id: "CC3.5", label: "Not sure / not stated", caveat: "32 of 102 dynamic studies in Knol", unknown: true, reading: "a reading of the odds ratio"}]},
  {id: "CC4", section: "case-control", text: "Were controls matched, and on what?", options: [{id: "CC4.1", label: "No"}, {id: "CC4.2", label: "Yes, on ‹factors›, adjusted by any valid method", caveat: "Matching does not remove confounding. A matched analysis is not required, only adjustment (Pearce 2016). CDC's field text is firmer: matched data typically necessitate a matched analysis, such as conditional logistic regression (Jackson and Griffin, Field Epidemiology Manual ch. 7), and ch. 8 says the analysis must account for matching. Both agree matching alone does not remove confounding. The two-by-two is a crude table, so it cannot perform either", sentence: "Controls were matched on ‹factors›, which were adjusted for in the analysis."}, {id: "CC4.3", label: "Yes, not adjusted", caveat: "Crude odds ratio is usually biased toward unity (Pearce: true 2.00, crude 1.68). Controls cannot estimate a population attributable fraction (STROBE, Box 2)", sentence: "Controls were matched on ‹factors›, which were not adjusted for; the crude estimate is shown."}, {id: "CC4.4", label: "Not sure / not stated", caveat: "Adjustment status unknown", unknown: true}]},
  {id: "CC5", section: "case-control", text: "Was exposure measured the same way and period for cases and controls?", options: [{id: "CC5.1", label: "Yes, from records made before onset", caveat: "Lower recall concern", sentence: "Exposure came from ‹records› made before ‹index time›."}, {id: "CC5.2", label: "Yes, by report after the outcome", caveat: "Recall bias", sentence: "Exposure was reported after the outcome, so recall may differ between cases and controls."}, {id: "CC5.3", label: "No", caveat: "Differential measurement", sentence: "Exposure was measured differently in cases and controls."}, {id: "CC5.4", label: "Not sure / not stated", caveat: "Comparability unknown", unknown: true}]},
  {id: "CC6", section: "case-control", text: "Where did controls come from?", options: [{id: "CC6.1", label: "Random sample of the source population", caveat: "In theory best, hard to enrol (SS1978 L6 §2, Step 8)", sentence: "Controls were a random sample of ‹population›."}, {id: "CC6.2", label: "Neighbours, same practice or hospital, or friends", caveat: "Common alternatives, which may be less representative (same source). Controls must not have the disease", sentence: "Controls were ‹neighbours | patients at a named site | friends› of cases, chosen because ‹reason›."}, {id: "CC6.3", label: "Not sure / not stated", caveat: "Representativeness unknown", unknown: true}]},
  {id: "X1", section: "cross-sectional", text: "Could the outcome have changed the exposure as measured?", options: [{id: "X1.1", label: "No, exposure fixed before disease", caveat: "Time order secure", sentence: "Exposure, ‹exposure›, was fixed before the outcome."}, {id: "X1.2", label: "Exposure dated from records", caveat: "Time order assessable; partly cohort-like in information", sentence: "Exposure timing was reconstructed from ‹records›."}, {id: "X1.3", label: "Yes, current exposure the outcome could alter", caveat: "Association only", sentence: "The outcome could have altered the measured exposure, so this is an association."}, {id: "X1.4", label: "Not sure / not stated", caveat: "Treated as association", unknown: true}]},
  {id: "X2", section: "cross-sectional", text: "Could exposure change how long someone stays a case?", options: [{id: "X2.1", label: "No", caveat: "Discussion against incidence possible, assumption stated", sentence: "Exposure was assumed not to affect duration of the outcome."}, {id: "X2.2", label: "Yes", caveat: "Prevalence reflects incidence and duration together; direction is an inference", sentence: "Exposure may affect duration, so prevalence does not stand for incidence."}, {id: "X2.3", label: "Not sure / not stated", caveat: "No statement about incidence", unknown: true}]},
  {id: "X3", section: "cross-sectional", text: "Is the outcome common among the unexposed, and which ratio is wanted?", options: [{id: "X3.1", label: "Rare", caveat: "Ratios nearly agree; say which", sentence: "The ‹ratio› is reported; the outcome was rare."}, {id: "X3.2", label: "Common, prevalence ratio chosen", caveat: "Check convergence where modelled. Not an incidence measure, and it can cross 1 under differential exit (Thompson)", sentence: "The prevalence ratio is reported because the outcome was common."}, {id: "X3.3", label: "Common, prevalence odds ratio kept", caveat: "Do not read as a prevalence ratio or a risk", sentence: "The prevalence odds ratio is reported; it is further from 1 than the prevalence ratio."}, {id: "X3.4", label: "Common, prevalence odds ratio read as an incidence rate ratio", caveat: "Needs stationarity and equal disease duration in exposed and unexposed (Strömberg), which Axelson and Thompson doubt. The basis must be named", sentence: "The prevalence odds ratio is read as an incidence rate ratio, assuming a stable population and equal disease duration: ‹basis›."}, {id: "X3.5", label: "Not sure / not stated", caveat: "Both shown, neither favoured", unknown: true}]},
  {id: "X4", section: "sampling", text: "How was the sample drawn?", options: [
    {id: "X4.1", label: "Simple random", caveat: "Binomial interval; no design effect", sentence: "A simple random sample of ‹n› was drawn from ‹frame›."},
    {id: "X4.2", label: "Systematic: every kth from a list", caveat: "Read as simple random unless the list repeats a pattern every k", sentence: "A systematic sample of ‹n›, every ‹k›th, was drawn from ‹frame›."},
    {id: "X4.3", label: "Stratified", caveat: "Strata sampled separately; the design effect can be below 1; weights are needed where strata were sampled at different rates", sentence: "A stratified sample of ‹n› was drawn from ‹frame›, by ‹strata›."},
    {id: "X4.4", label: "Cluster", caveat: "Groups sampled, then people in them; the design effect is usually above 1", sentence: "A cluster sample of ‹n› was drawn, in ‹number› ‹clusters›."},
    {id: "X4.5", label: "Multistage: clusters, then people within them", caveat: "Often within strata; the design effect is usually above 1", sentence: "A multistage sample of ‹n› was drawn: ‹stages›."},
    {id: "X4.6", label: "Convenience", caveat: "Describes the sample only", sentence: "This was a convenience sample, so prevalence describes the sample only."},
    {id: "X4.7", label: "Not sure / not stated", caveat: "No population inference", unknown: true, reading: "an estimate for the population sampled"}]},
  {id: "X6", section: "sampling-design", text: "Does the analysis account for the sampling design?", options: [
    {id: "X6.1", label: "Yes: the weights, strata and clusters are in the data", caveat: "Design-based interval and design effect; for associations state whether weighted", sentence: "Estimates account for the design by ‹method›."},
    {id: "X6.2", label: "No: the design variables are absent", caveat: "Point prevalence may not represent the population; interval unadjusted", sentence: "The analysis does not account for the design, so its intervals are not adjusted for it."},
    {id: "X6.3", label: "Not sure / not stated", caveat: "Interval unadjusted", unknown: true, reading: "an interval adjusted for the design"}]},
  {id: "X5", section: "cross-sectional", text: "On which ratio are differences between strata judged?", options: [{id: "X5.1", label: "Prevalence ratio", caveat: "Modification on one ratio does not imply it on the other (Strömberg 1995; Thompson Tables 4-5)", sentence: "Differences between strata were judged on the prevalence ratio."}, {id: "X5.2", label: "Prevalence odds ratio", caveat: "As above", sentence: "Differences between strata were judged on the prevalence odds ratio."}, {id: "X5.3", label: "Both shown", caveat: "Conflict stated, if any", sentence: "Differences between strata are shown on both ratios."}, {id: "X5.4", label: "Not sure / not stated", caveat: "No claim of modification or confounding", unknown: true}]},
  {id: "E1", section: "ecological", text: "What is the claim about?", options: [{id: "E1.1", label: "The effect of a population intervention, the causal link being established elsewhere", caveat: "The ecological fallacy is moot only on that condition, and group analysis is then preferred (Morgenstern 1982, p. 1342). Confounding between groups and time trends remain", sentence: "The claim concerns the effect of ‹intervention› on rates across ‹group›; the underlying link is established by ‹source›."}, {id: "E1.2", label: "Group rates, with cause not established", caveat: "The target is the group, but the data do not establish cause. This option is constructed from Morgenstern's condition", sentence: "The claim concerns rates across ‹group›, and it does not establish a cause."}, {id: "E1.3", label: "Individual risk", caveat: "Hypothesis-generating; no individual ratio. Schwartz limits this to cases where the group variable is an aggregate (E8)", sentence: "The claim concerns individuals, and these data are group-level, so a relation between groups is reported as a lead and not as an individual effect."}, {id: "E1.4", label: "Individual risk, exposure not normally measurable per person", caveat: "WHO's first exception. The fallacy still applies; no individual ratio", sentence: "The claim concerns individuals. ‹Exposure› is not normally measured per person, so the relation between groups is reported as the available evidence and not as an individual ratio."}, {id: "E1.5", label: "Size of an effect already established at individual level", caveat: "WHO's second exception. Establishment rests on the named source and not on these data", sentence: "An effect established by ‹source› is quantified over time across ‹group›."}, {id: "E1.6", label: "Individual risk, group variable argued as an instrument", caveat: "Four conditions (Loney and Nagelkerke). Geographic comparisons are harder to justify", sentence: "‹Group variable› is argued to act as an instrument for ‹exposure› because ‹argument›. This is an argument and not a demonstration."}, {id: "E1.7", label: "Not sure / not stated", caveat: "Treated as individual", unknown: true}]},
  {id: "E2", section: "ecological", text: "Is the within-group exposure distribution known?", options: [{id: "E2.1", label: "Known, narrow", caveat: "Group mean may stand as a stated proxy", sentence: "Exposure varied little within ‹group›: ‹range›."}, {id: "E2.2", label: "Known, wide", caveat: "Report the distribution; consider a hybrid design", sentence: "Exposure varied within ‹group›: ‹range›."}, {id: "E2.3", label: "Not known", caveat: "Exposure is area-level only; no conversion of a group slope to an individual ratio", sentence: "Exposure within ‹group› was not known."}, {id: "E2.4", label: "Not sure / not stated", caveat: "As above", unknown: true}]},
  {id: "E3", section: "ecological", text: "Were group-level confounders measured at the same level and period?", options: [{id: "E3.1", label: "Measured and adjusted", caveat: "Ecologic adjustment does not guarantee individual-level control: a confounder at one level may not be one at the other (Morgenstern 1982, p. 1340)", sentence: "‹Confounders› were adjusted for across ‹group›."}, {id: "E3.2", label: "Measured, not adjusted", caveat: "\"Adjusted\" not available as a label", sentence: "‹Confounders› were measured and not adjusted for."}, {id: "E3.3", label: "Not measured", caveat: "Confounding by group open", sentence: "Confounders across ‹group› were not measured."}, {id: "E3.4", label: "Not sure / not stated", caveat: "No adjustment claimed", unknown: true}]},
  {id: "E4", section: "ecological", text: "Does the group match the exposure, with a stable population?", options: [{id: "E4.1", label: "Yes", caveat: "State the proxy", sentence: "‹Group› was taken to represent exposure."}, {id: "E4.2", label: "Partly, mixed strata", caveat: "Report or exclude the mixed stratum, and say which", sentence: "‹Mixed stratum›: ‹reported separately | excluded›, and not controlled for."}, {id: "E4.3", label: "No", caveat: "Proxy; migration and lag concerns", sentence: "‹Group› is a proxy for exposure."}, {id: "E4.4", label: "Not sure / not stated", caveat: "Proxy assumed", unknown: true}]},
  {id: "E5", section: "ecological", text: "Is an individual-level result available?", options: [{id: "E5.1", label: "Agrees", caveat: "Triangulation", sentence: "Individual-level results agree: ‹source›."}, {id: "E5.2", label: "Contradicts", caveat: "Fallacy confirmed under Idrovo's proposal", sentence: "Individual-level results contradict this: ‹source›."}, {id: "E5.3", label: "None", caveat: "Fallacy possible", sentence: "No individual-level result was available."}, {id: "E5.4", label: "Not sure / not stated", caveat: "Possible", unknown: true}]},
  {id: "E6", section: "ecological", text: "Was the outcome counted alike across groups?", options: [{id: "E6.1", label: "Yes, same definition and recording system", caveat: "Differences in diagnosis may remain", sentence: "‹Outcome› was counted under one definition, ‹definition›, across ‹groups›."}, {id: "E6.2", label: "Known differences", caveat: "Group contrast may reflect recording", sentence: "‹Outcome› was recorded differently across ‹groups›: ‹difference›."}, {id: "E6.3", label: "Not sure / not stated", caveat: "No claim that recording was alike", unknown: true}]},
  {id: "E7", section: "ecological", text: "How were the groups formed?", options: [{id: "E7.1", label: "Existing areas or units, unrelated to the outcome", caveat: "Grouping may still follow an unmeasured risk factor", sentence: "Groups were existing ‹units›."}, {id: "E7.2", label: "By exposure or a correlate of it", caveat: "Correlation is inflated; report a regression, not a correlation (Morgenstern 1982, p. 1342)", sentence: "Groups were formed by ‹exposure›."}, {id: "E7.3", label: "By the outcome or a correlate of it", caveat: "Group estimates are more biased than individual ones (same source)", sentence: "Groups were formed by ‹outcome›, which biases the group estimates."}, {id: "E7.4", label: "Not sure / not stated", caveat: "Grouping process unknown", unknown: true}]},
  {id: "E8", section: "ecological", text: "What does the group variable measure?", options: [{id: "E8.1", label: "An average of an individual attribute, standing in for individuals", caveat: "The ecological fallacy is live", sentence: "‹Variable› stands in for an attribute of individuals."}, {id: "E8.2", label: "An integral variable: it affects virtually all members, and varies between groups but not within them, such as a law, altitude or a disaster", caveat: "Not a substitute for an individual study, and individual analysis may be impossible (Susser 1994, p. 826). It may be a cause in its own right (Schwartz 1994, pp. 820-821)", sentence: "‹Variable› is an integral property of ‹group›, shared by virtually all their members."}, {id: "E8.3", label: "A derived variable taken as a group property: built from members' attributes, but acting on each member through the group, such as vaccination coverage", caveat: "A proportion can be more than an average, as herd immunity shows (Susser 1994, p. 826). It has an individual effect only over and above the member's own attribute", sentence: "‹Variable› is derived from members and is taken to act on them as a group property."}, {id: "E8.4", label: "A group measure of a physical or chemical exposure, such as air pollution or water supply", caveat: "Usually a proxy for individual exposure, not a group property (Diez-Roux 1998, p. 218). Treat it as standing in for individuals", sentence: "‹Variable› is a group measure of a physical exposure, used as a proxy for individual exposure."}, {id: "E8.5", label: "Testing that context acts on individuals", caveat: "Needs both levels; group data alone cannot show it", sentence: "The effect of ‹context› on individuals cannot be separated from composition with group data alone."}, {id: "E8.6", label: "Not sure / not stated", caveat: "Treated as standing in for individuals", unknown: true}]},
  {id: "CS1", section: "case-series", text: "Is there a written case definition applied alike to all?", options: [{id: "CS1.1", label: "Yes", sentence: "Cases met ‹definition›."}, {id: "CS1.2", label: "No", caveat: "Frequency may reflect the definition", sentence: "No single case definition was applied."}, {id: "CS1.3", label: "Not applicable", caveat: "Say why", sentence: "A case definition was not applicable because ‹reason›."}, {id: "CS1.4", label: "Unclear / not sure / not stated", caveat: "As No", unknown: true}]},
  {id: "CS2", section: "case-series", text: "Were cases consecutive and complete across dated limits?", options: [{id: "CS2.1", label: "Yes", caveat: "Proportions apply to that site and period", sentence: "All ‹n› cases at ‹site› from ‹date› to ‹date› were included."}, {id: "CS2.2", label: "No", caveat: "Selected cases; no pooled proportion", sentence: "Cases were selected by ‹basis›."}, {id: "CS2.3", label: "Not applicable", caveat: "Say why", sentence: "Consecutive inclusion was not applicable because ‹reason›."}, {id: "CS2.4", label: "Unclear / not sure / not stated", caveat: "Treated as selected", unknown: true}]},
  {id: "CS3", section: "case-series", text: "Is there a denominator or comparator?", options: [{id: "CS3.1", label: "Internal", caveat: "The study is comparative, so reconsider the design", sentence: "A comparison within the data was found; the design should be reconsidered."}, {id: "CS3.2", label: "External or historical", caveat: "Informal comparison; confounding", sentence: "The comparison with ‹source› is informal."}, {id: "CS3.3", label: "None", caveat: "No relative wording, no \"increased risk\"", sentence: "There is no denominator, so counts and proportions among cases are reported."}, {id: "CS3.4", label: "Not sure / not stated", caveat: "No rate", unknown: true}]},
  {id: "CS4", section: "case-series", text: "What claim is made?", options: [{id: "CS4.1", label: "A signal or hypothesis", caveat: "Legitimate use: Herrick, AIDS, thalidomide", sentence: "This series is reported as a signal."}, {id: "CS4.2", label: "Descriptive", caveat: "None beyond CS2", sentence: "This series is descriptive."}, {id: "CS4.3", label: "An effect", caveat: "Requires Murad's causal items; expect very low certainty", sentence: "An effect is claimed from an uncontrolled series on the basis of ‹items›."}, {id: "CS4.4", label: "Not sure / not stated", caveat: "Descriptive assumed", unknown: true}]},
  {id: "S1", section: "surveillance", text: "Did the case definition, test, reporter set or reporting system change in the period?", options: [{id: "S1.1", label: "No", sentence: "The case definition was unchanged, ‹period›."}, {id: "S1.2", label: "Yes, dated and quantified", caveat: "Split or adjust", sentence: "The definition changed on ‹date›; the series was ‹split | adjusted›."}, {id: "S1.3", label: "Yes, not quantified", caveat: "Segments; no pooled trend", sentence: "The definition changed on ‹date›, so no trend is given across that date."}, {id: "S1.4", label: "Not sure / not stated", caveat: "Counts \"as reported\"", unknown: true}]},
  {id: "S2", section: "surveillance", text: "Is completeness known?", options: [{id: "S2.1", label: "Estimated externally, for this disease and place", caveat: "Show raw and adjusted. Capture-recapture does not address cases never ascertained", sentence: "Completeness was estimated at ‹value› by ‹source›."}, {id: "S2.2", label: "Borrowed from another disease or country", caveat: "Advised against (Gibbons); illustrative only", sentence: "Completeness was taken from ‹source›, another ‹disease | country›, so the adjustment is illustrative."}, {id: "S2.3", label: "Blanks only", caveat: "Internal measure only", sentence: "‹n›% of ‹field› were blank."}, {id: "S2.4", label: "Not sure / not stated", caveat: "Minimum count, no incidence claim", unknown: true}]},
  {id: "S3", section: "surveillance", text: "Is a comparable denominator available?", options: [{id: "S3.1", label: "Comparable with the counts across strata and period, from a source consistent over time", caveat: "Rate. The source may be a separate system (German, D.2.g)", sentence: "Rates use ‹denominator›, comparable with the counts across ‹strata› and ‹period›."}, {id: "S3.2", label: "Comparable only in part, or its source changed in the period", caveat: "Approximate; no comparison across the affected strata and no trend across the change", sentence: "Rates use ‹denominator›, which is not comparable across ‹strata or period›, and are approximate."}, {id: "S3.3", label: "None", caveat: "Counts only", sentence: "No denominator was available, so counts are reported."}, {id: "S3.4", label: "Not sure / not stated", caveat: "Counts only", unknown: true}]},
  {id: "S4", section: "surveillance", text: "Is the latest period complete, given reporting delay?", options: [{id: "S4.1", label: "Complete", sentence: "Reporting was complete to ‹date›."}, {id: "S4.2", label: "Incomplete, delay known", caveat: "Nowcast with uncertainty, or censor bins", sentence: "Recent periods are incomplete; ‹method› was applied."}, {id: "S4.3", label: "Not sure / not stated", caveat: "No \"decline\" claim", unknown: true}]},
  {id: "S5", section: "surveillance", text: "Has a signal been checked against data and process?", options: [{id: "S5.1", label: "Checked, none found", caveat: "\"Unexplained increase\", still not \"outbreak\"", sentence: "Data and process checks found no explanation."}, {id: "S5.2", label: "Artefact found", caveat: "Report the artefact: publicity, batch reporting, duplicates, misdiagnosis, laboratory error, population change or another named cause", sentence: "The increase was traced to ‹artefact›."}, {id: "S5.3", label: "Response begun, checks pending", caveat: "Acting as if real is not asserting a real rise (CDC, L5 §5)", sentence: "A response began on ‹date› while the increase was unverified; no rise is asserted."}, {id: "S5.4", label: "No cases reported", caveat: "Absence is more likely real if testing went on, though how much testing is enough stays open (Groseclose and Buckeridge 2017, Table 2, rubella)", sentence: "No cases were reported; ‹n› tests were requested."}, {id: "S5.5", label: "No signal claimed", caveat: "Not applicable"}, {id: "S5.6", label: "Not sure / not stated", caveat: "No claim", unknown: true}]},
  {id: "S6", section: "surveillance", text: "What date orders the curve?", options: [{id: "S6.1", label: "Onset, interval justified", caveat: "Shape is suggestive only. For an epidemic curve, half an incubation or latency period or less (Manual ch. 6)", sentence: "The curve is by onset, in ‹interval›s, because ‹reason›."}, {id: "S6.2", label: "Report date", caveat: "Shows reporting", sentence: "The curve is by report date, so it shows reporting and not onset."}, {id: "S6.3", label: "Mixed", caveat: "Separate curves", sentence: "Dates are mixed: ‹kinds›."}, {id: "S6.4", label: "Not sure / not stated", caveat: "Date kind unknown", unknown: true}]},
  {id: "S7", section: "surveillance", text: "What was the period compared against?", options: [{id: "S7.1", label: "Same season in past years", caveat: "For seasonal diseases (L5 §5); the same period a year earlier (Manual ch. 3)", sentence: "‹Period› was compared with the same season in ‹years›."}, {id: "S7.2", label: "Earlier weeks, months or years", caveat: "For diseases without a seasonal pattern (L5 §5); the period just before (Manual ch. 3)", sentence: "‹Period› was compared with ‹earlier period›."}, {id: "S7.3", label: "A neighbouring area", caveat: "Area recording may differ", sentence: "‹Area› was compared with ‹neighbouring area›."}, {id: "S7.4", label: "None", caveat: "No rise can be stated", sentence: "No comparison period was used, so no rise or fall is stated."}, {id: "S7.5", label: "Not sure / not stated", caveat: "No rise or fall stated", unknown: true}]},
  {id: "S8", section: "surveillance", text: "What is this system for?", options: [{id: "S8.1", label: "Immediate action on cases", caveat: "Timeliness matters most; complete data may not", sentence: "This system exists to guide immediate action on ‹condition›."}, {id: "S8.2", label: "Measuring burden and trends", caveat: "Stable sensitivity matters most", sentence: "This system exists to measure ‹condition› over time."}, {id: "S8.3", label: "Early detection of outbreaks", caveat: "Timeliness and sensitivity; expect false alerts", sentence: "This system exists to detect outbreaks of ‹condition›, so alerts may be false."}, {id: "S8.4", label: "Evaluating a programme or policy", caveat: "Needs a comparison (T1)", sentence: "This system was used to evaluate ‹programme›."}, {id: "S8.5", label: "A basis for research", caveat: "Records were kept for another purpose (D1)", sentence: "This system's records were used for research on ‹question›."}, {id: "S8.6", label: "Not sure / not stated", caveat: "Fitness for this use not claimed", unknown: true}]},
  {id: "S9", section: "surveillance", text: "Does the system represent the population under surveillance?", options: [{id: "S9.1", label: "Known, by place, person and clinical form", caveat: "State coverage", sentence: "Coverage was ‹coverage›."}, {id: "S9.2", label: "Known gaps", caveat: "Groups can be undercounted through misclassification: American Indian race was underreported in linked studies (same source, p. 72)", sentence: "‹Group› is undercounted because ‹reason›."}, {id: "S9.3", label: "Not sure / not stated", caveat: "No claim about groups or places missing", unknown: true}]},
  {id: "S10", section: "surveillance", text: "Are locations accurate enough for this map?", options: [{id: "S10.1", label: "Checked, with error rate", caveat: "State it", sentence: "‹n›% of addresses were corrected or missing."}, {id: "S10.2", label: "Not checked", caveat: "In Montreal 10% of addresses had errors and 5% were missing, and correction moved cases a median 1.1 km (same source, p. 72)", sentence: "Addresses were not checked, so points may be misplaced at neighbourhood scale."}, {id: "S10.3", label: "Not sure / not stated", caveat: "No claim at fine scale", unknown: true}]},
  {id: "S11", section: "surveillance", text: "How did cases reach the system?", options: [{id: "S11.1", label: "Passive: providers report routinely", caveat: "Easy, cheap and sustainable, but cases are missed (MOPECE 4, 3rd ed., PDF p. 22)", sentence: "Cases were reported passively by ‹providers›, so some cases were missed."}, {id: "S11.2", label: "Active: staff searched the sources", caveat: "A fuller count, best where every case matters, as after contamination of a water supply", sentence: "Cases were found by active search of ‹sources›."}, {id: "S11.3", label: "Sentinel: selected reporting units", caveat: "Shows trends in a chosen sample, not totals", sentence: "Cases came from sentinel sites, ‹sites›, so this shows a trend and not a total."}, {id: "S11.4", label: "Syndromic: pre-diagnostic data", caveat: "Fast alerting; not confirmed cases", sentence: "These are syndromes before diagnosis, not confirmed cases."}, {id: "S11.5", label: "Not sure / not stated", caveat: "Completeness not claimed", unknown: true}]},
  // HOW PEOPLE CAME INTO A DIAGNOSTIC ACCURACY STUDY (2026-12-15), which decides whether the predictive values stand.
  {id: "DA1", section: "diagnostic-accuracy", text: "How did people come into the study?", options: [
    {id: "DA1.1", label: "As they came: consecutively, or at random", caveat: "The table's prevalence is that of the people tested, so the predictive values are reported", sentence: "People were enrolled consecutively from ‹setting›, so the table's prevalence is that of the people tested."},
    {id: "DA1.2", label: "Chosen by their reference result: a number with the condition and a number without", caveat: "The prevalence is the study's choice: sensitivity and specificity stand, the predictive values are not estimable", sentence: "People were chosen by their reference result, ‹number with› with the condition and ‹number without› without, so the table's prevalence was set by the study."},
    {id: "DA1.3", label: "Not sure or not stated", unknown: true, reading: "the positive and negative predictive values"}]},
  {id: "G1", section: "any", needs: "measure", text: "Can the outcome spread from person to person, or cluster within groups?", options: [{id: "G1.1", label: "No"}, {id: "G1.2", label: "Yes", caveat: "An individual measure may change with prevalence, so it may not carry to another setting or time", sentence: "‹Outcome› can spread between people, so this estimate may depend on prevalence during ‹period›."}, {id: "G1.3", label: "Yes, but the exposure studied is a common source", caveat: "Secondary spread can still add cases", sentence: "‹Outcome› can spread between people; the exposure studied is a common source, ‹source›."}, {id: "G1.4", label: "No spread, but outcomes cluster within ‹group›", caveat: "Intervals assuming independence are too narrow", sentence: "Outcomes cluster within ‹group›, so the intervals shown may be too narrow."}, {id: "G1.5", label: "Not sure / not stated", caveat: "No claim of independence", unknown: true, reading: "a claim that outcomes were independent"}]},
  /** THE SIX A BIBLIOMETRIC WORKFLOW IS ASKED, experiment 261. Each carries a standard: BIBLIO for reporting,
   *  PRISMA-S for the search, the Leiden Manifesto for what impact may be read as, and Perianes-Rodriguez 2016 for
   *  what fractional counting does to a co-authorship network. The option wording is constructed and untested, as it
   *  is for every question here. */
  {id: "BIB1", section: "bibliometric", multi: true, text: "Which indexes were searched, and when? Choose all that apply.", options: [{id: "BIB1.1", label: "OpenAlex", sentence: "OpenAlex was searched on ‹date› with the query ‹query›.", caveat: "Coverage is uneven by language, discipline and region, and it changes between snapshots"}, {id: "BIB1.2", label: "PubMed or Europe PMC", sentence: "Europe PMC was searched on ‹date› with the query ‹query›.", caveat: "Biomedical coverage, so research outside that scope is missing by construction"}, {id: "BIB1.3", label: "Crossref", sentence: "Crossref was searched on ‹date› with the query ‹query›.", caveat: "A registration agency, so what is here is what a member deposited"}, {id: "BIB1.4", label: "A list assembled by hand", sentence: "A list of ‹n› works was assembled by hand from ‹source›.", caveat: "Say how it was assembled: it cannot be reproduced from a query"}, {id: "BIB1.5", label: "Limited by language or document type", sentence: "The search was limited to ‹languages› and to ‹document types›.", caveat: "A language limit is a coverage decision and is reported as one"}, {id: "BIB1.6", label: "Not sure / not stated", caveat: "No claim about what the corpus covers", unknown: true, reading: "a claim that the corpus is complete"}]},
  {id: "BIB2", section: "bibliometric", text: "How is a work credited to an author or a country?", options: [{id: "BIB2.1", label: "Full counting: each one gets a whole work", caveat: "Entity totals add to more than the number of works, and large consortia dominate", sentence: "Each author and country was credited with a whole work (full counting), so the totals exceed ‹n› works."}, {id: "BIB2.2", label: "Fractional counting: a work is shared 1/k", caveat: "Shares are decimals and add back to the corpus size, which reads as an error unless it is said", sentence: "Each work was shared equally among its ‹k› authors (fractional counting), so the shares add back to ‹n› works."}, {id: "BIB2.3", label: "Both, reported side by side", caveat: "Say which one each figure uses", sentence: "Both full and fractional counts are reported side by side."}, {id: "BIB2.4", label: "Not sure / not stated", caveat: "A total cannot be read as a count of works", unknown: true, reading: "what an entity total counts"}]},
  {id: "BIB3", section: "bibliometric", text: "What is counted as impact?", options: [{id: "BIB3.1", label: "Publication counts only, no citations", caveat: "The cleanest answer, and it says nothing about uptake", sentence: "Publication counts are reported; no citation measure is."}, {id: "BIB3.2", label: "Citations from one source, in a fixed window", caveat: "Recent years are right-censored: a work has had less time to be cited", sentence: "Citations were counted from ‹source› within ‹window› of publication."}, {id: "BIB3.3", label: "Citations from one source, age-normalised", caveat: "Normalising needs the reference set named", sentence: "Citations from ‹source› were normalised against ‹reference set›."}, {id: "BIB3.4", label: "Cumulative raw citations, every year together", caveat: "Older works are advantaged by their age alone", sentence: "Cumulative citations from ‹source› are reported without normalisation."}, {id: "BIB3.5", label: "Not sure / not stated", caveat: "No claim about uptake", unknown: true, reading: "a comparison of citation counts"}]},
  {id: "BIB4", section: "bibliometric", text: "How were records and entities resolved?", options: [{id: "BIB4.1", label: "Persistent identifiers: DOI, ORCID, ROR", caveat: "The strongest, and works without one are left out of the matched set", sentence: "Records were matched on DOI, authors on ORCID and institutions on ROR."}, {id: "BIB4.2", label: "DOI plus the index's own identifiers", caveat: "An index identifier is not stable across snapshots", sentence: "Records were matched on DOI and on ‹index› identifiers."}, {id: "BIB4.3", label: "Names, where no identifier was available", caveat: "Name matching merges different people and splits one person", sentence: "‹n› entities were matched by name alone."}, {id: "BIB4.4", label: "Not sure / not stated", caveat: "No claim that two rows are the same work or person", unknown: true, reading: "a claim that entities were resolved"}]},
  {id: "BIB5", section: "bibliometric", text: "What does a country mean in this study?", options: [{id: "BIB5.1", label: "Where the authors are affiliated", caveat: "An affiliation is not where the research was done", sentence: "A country is an author's affiliation country, not the setting the research was about."}, {id: "BIB5.2", label: "Where the research was done", caveat: "Say how the setting was determined: it is rarely in the record", sentence: "A country is the setting the research was about, determined from ‹method›."}, {id: "BIB5.3", label: "Both, kept apart", caveat: "The two side by side are what an equity reading needs", sentence: "Affiliation country and study setting are reported separately."}, {id: "BIB5.4", label: "Not sure / not stated", caveat: "A country map carries no claim about where the research was done", unknown: true, reading: "what a country on the map means"}]},
  {id: "BIB6", section: "bibliometric", text: "Were retractions and preprints checked?", options: [{id: "BIB6.1", label: "Checked, and retracted works excluded", sentence: "Retractions were checked against ‹source› on ‹date›, and ‹n› retracted works were excluded.", caveat: "Say the date: a work can be retracted after the search"}, {id: "BIB6.2", label: "Checked, and kept with a flag", sentence: "‹n› retracted works were kept and flagged, and ‹n preprints› preprints are reported separately.", caveat: "A retracted work keeps its DOI and keeps being cited"}, {id: "BIB6.3", label: "Not checked", caveat: "Retracted work may be counted as current evidence", sentence: "Retractions were not checked."}, {id: "BIB6.4", label: "Not sure / not stated", caveat: "No claim that the corpus is current evidence", unknown: true, reading: "a claim that the corpus holds no retracted work"}]}
];

const SECTION_OF:Record<string,string>={'cohort':'cohort','case-control':'case-control',
  'cross-sectional':'cross-sectional','ecological':'ecological','case-series':'case-series','diagnostic-accuracy':'diagnostic-accuracy',
  'bibliometric':'bibliometric'};
const SURVEILLANCE_SOURCE='SRC.1';
const SURVEY_SOURCE='SRC.2';
/** HOW THE SAMPLE WAS DRAWN, as How many to study reads it (the practitioner, 2026-12-15: "Do we also need to add
 *  sampling design?"; "Yes"). Systematic reads as simple random; cluster and multistage share their clusters. */
export type Sampling='simple'|'stratified'|'clustered'|'convenience';
const SAMPLING_OF:Record<string,Sampling>={'X4.1':'simple','X4.2':'simple','X4.3':'stratified','X4.4':'clustered',
  'X4.5':'clustered','X4.6':'convenience'};
export const samplingOf=(answers?:Record<string,DesignAnswer>):Sampling|undefined=>SAMPLING_OF[answers?.X4?.option??''];
/** Asked of a cross-sectional study, and of any study whose data came from a survey. */
const asksSampling=(params:Params):boolean=>has(params.design,'subjects')
  &&(params.design==='cross-sectional'||params.answers?.SRC?.option===SURVEY_SOURCE);
const INVESTIGATOR_ALLOCATION=['A1.1','A1.2'];
/** DECISION 3: A STOP. The five are observational, so a study whose investigators allocated exposure
 *  is not one of them, whatever its sampling looks like. Nothing is declared and the workflow keeps
 *  running under neutral names. Settled 2026-11-01: "Stop for now". */
export const investigatorAllocated=(params:Pick<Params,'answers'>):boolean=>
  INVESTIGATOR_ALLOCATION.includes(params.answers?.A1?.option??'');
const OUTSIDE_ALLOCATION=['A1.3','A1.4','A1.5','A1.6'];

type Params=Pick<ParamsByType['study_design'],'design'|'answers'|'table'>;

const NOT_SURVEILLANCE='SRC.9';

/** WHERE THE TABLE ALREADY HOLDS THE SOURCES, ONE QUESTION REMAINS: is any of it surveillance? Each
 *  cell has said where it comes from, and one answer could not cover two sources anyway. Found
 *  walking South London, where this page repeated the one before it.
 *
 *  A case-control study has two sources, and CC6 already asks about the controls. */
const worded=(q:DesignQuestion,design:string):DesignQuestion=>
  q.id!=='SRC'?q:DESIGN_TABLES[design]?{...q,text:'Does any of this come from a surveillance system?',
    options:[{...q.options[0]!,label:'Yes'},{id:NOT_SURVEILLANCE,label:'No'},q.options[q.options.length-1]!]}
  :design!=='case-control'?q:{...q,text:'Where did the cases come from?',
    options:q.options.map(o=>o.sentence?{...o,sentence:o.sentence.replace(/^Data (came|were)/,
      (_,verb)=>'Cases '+verb)}:o)};

/** THE QUESTIONS THIS DECLARATION ASKS. Answers to other designs' questions stay stored and are
 *  simply not asked, so switching design and back loses nothing. A2 and A3 follow from A1: a
 *  claim about allocation needs support, and only allocation outside the investigators can be
 *  called a natural experiment, which is why neither is asked before A1 is answered. */
export function designQuestions(params:Params):DesignQuestion[]{
  // DECISION 3's STOP, and it is about an allocated exposure, so it cannot be reached by a design that compares none.
  // Without this guard a stale A1 answer would reopen the two questions under such a design.
  if(has(params.design,'exposure')&&investigatorAllocated(params))
    return DESIGN_QUESTIONS.filter(q=>q.id==='SRC'||q.id==='A1').map(q=>worded(q,params.design));
  const fromSurveillance=params.answers?.SRC?.option===SURVEILLANCE_SOURCE;
  const outside=OUTSIDE_ALLOCATION.includes(params.answers?.A1?.option??'');
  // A SHARED QUESTION IS ASKED WHERE WHAT IT NEEDS IS THERE. `needs` is checked first, so a design without the
  // feature is asked none of them however its other answers stand -- answers survive a change of design on purpose,
  // and a stale survey answer must not bring the sampling questions back under a design that samples nothing.
  return DESIGN_QUESTIONS.filter(q=>q.needs&&!has(params.design,q.needs)?false
    :q.id==='A2'||q.id==='A3'?outside
    :q.section==='sampling'?asksSampling(params)
    :q.section==='sampling-design'?asksSampling(params)&&['stratified','clustered'].includes(samplingOf(params.answers)??'')
    :q.section==='any'||q.section===SECTION_OF[params.design]
    ||(q.section==='surveillance'&&fromSurveillance&&has(params.design,'shared-source'))).map(q=>worded(q,params.design));
}

/** Every option an answer holds, in the order the question lists them. */
export const chosenOptions=(q:DesignQuestion,answer?:DesignAnswer):DesignOption[]=>{
  const ids=answer?.option.split(' ')??[];
  return q.options.filter(o=>ids.includes(o.id));
};
export const chosenOption=(q:DesignQuestion,answer?:DesignAnswer):DesignOption|undefined=>
  chosenOptions(q,answer)[0];

/** The blanks in a sentence, by the words between their marks. */
export const slotsIn=(sentence:string):string[]=>
  [...new Set([...sentence.matchAll(/‹([^‹›]*)›/g)].map(m=>m[1]!))];

/** BLANKS THE TABLE PAGE ALREADY ANSWERED, so "group" is typed once. Only where the word means the
 *  same thing: the outcome named in the table is a phrase and does not read as a sentence's subject,
 *  so it is not reused. An answer of the practitioner's own always wins. */
export function inheritedFill(slot:string,table?:DeclaredTable):string{
  return /^groups?$/.test(slot)?table?.exposureKnownFor?.trim()??'':'';
}

/** A blank nobody filled stays visible as `‹slot›`: a note must not read as complete when it is
 *  not, and inventing a default would put words in the practitioner's mouth. */
const filled=(sentence:string,fills:Record<string,string>={},table?:DeclaredTable):string=>
  sentence.replace(/‹([^‹›]*)›/g,(whole,slot:string)=>
    fills[slot]?.trim()||inheritedFill(slot,table)||whole);

/** The sentence one answer contributes, or null where it contributes none. */
export function answerSentence(q:DesignQuestion,answer?:DesignAnswer,table?:DeclaredTable):string|null{
  const sentences=chosenOptions(q,answer).flatMap(option=>option.unknown
    ?[`"${q.text}" was answered not sure or not stated, so `
      +`${option.reading??'any reading that depends on it'} is not given.`]
    :option.sentence?[filled(option.sentence,answer?.fills,table)]:[]);
  return sentences.length?sentences.join(' '):null;
}

/** The blanks an answer still leaves open. */
export function openSlots(q:DesignQuestion,answer?:DesignAnswer,table?:DeclaredTable):string[]{
  return [...new Set(chosenOptions(q,answer).flatMap(o=>o.sentence?slotsIn(o.sentence):[]))]
    .filter(slot=>!answer?.fills?.[slot]?.trim()&&!inheritedFill(slot,table));
}

/** Every sentence this declaration's answers make, in the order the questions are asked. */
/** WHAT THE ANSWERS CARRY, as Limitations. Experiment 261's section 1b asks each question for "a Methods sentence,
 *  and a Limitations entry when the answer is 'not sure / not stated' or names a known bias", and the caveats have
 *  been on the options since 159 -- shown while choosing, and then nowhere. An answer that narrows what a result means
 *  narrowed it only on the screen where it was given.
 *
 *  ONLY THE CAVEAT, and not the `reading` beside it. An `unknown` option carries both, and `answerSentence` already
 *  writes the reading into Methods -- "was answered not sure or not stated, so causal wording is not given". Writing
 *  it again here would say the same thing twice in two places, which the first version of this did.
 *
 *  An UNANSWERED question carries nothing: it is open, which the checklist reports, and an open question is not a
 *  caveat. An answer to a question the design does not ask carries nothing either, because `designQuestions` decides
 *  which are asked and this reads only those.
 *
 *  The caveats are written without a full stop, as options shown beside a radio button; the full stop is added here,
 *  and a test holds every option to that so a limitation reads as a sentence. */
export const refinementLimitations=(params:Params):string[]=>{
  const said=designQuestions(params).flatMap(q=>chosenOptions(q,params.answers?.[q.id])
    .map(o=>o.caveat?.trim()).filter(Boolean).map(caveat=>`${caveat}.`));
  return [...new Set(said)] as string[];
};

export const refinementSentences=(params:Params):string[]=>
  [...tableSentences(params.table),
    ...designQuestions(params).flatMap(q=>answerSentence(q,params.answers?.[q.id],params.table)??[])];
