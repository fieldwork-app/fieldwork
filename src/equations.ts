/** THE EQUATION A COMPUTATION USED, machined into a note for the Methods section.
 *
 *  The practitioner, 2026-10-30: *"The computation widgets, especially epi widgets, should emit
 *  equations of their computations, with corresponding citations. And these should show up on the
 *  Notes UI, under Methods."*
 *
 *  This is the claim experiment 141 made and could not demonstrate -- *"All of our computations
 *  have equations, and these can be automatically constructed in LaTeX for automatic rendering as
 *  notes"* -- and which [151](../docs/experiments/151-typesetting-an-equation-a-practitioner-wrote.md)
 *  left as the one thing that would make its renderer worth its bytes: *"The first machined
 *  equation is still unwritten."* Nothing new is needed to show one. `prose.ts` reads `$$...$$`
 *  out of a note and Temml typesets it, a machined note already targets a part of a write-up and
 *  links the node that produced it, and `notesPanel` already renders a machined note as markdown.
 *
 *  THREE DECISIONS, ALL OF THEM 141'S, APPLIED RATHER THAN RE-ARGUED.
 *
 *  **Both forms, symbolic and instantiated.** 141's probe of an MMWR issue found the genre prints
 *  the rate as plain inline text in a footnote and gives the interval no formula at all. So a
 *  symbolic equation alone restates a textbook; the same equation with this run's numbers
 *  substituted is what lets a reader check the arithmetic, and is the contribution
 *  [54](../docs/experiments/54-degrees-of-reproducibility.md) means by reproducibility. Every note
 *  below carries the symbolic form and then the instantiated one.
 *
 *  **The interval is the equation worth emitting.** The rate is spelled out in footnotes because a
 *  reader could reconstruct it unaided; the interval is replaced by a software citation. That is
 *  the step this application can supply, so an estimate's interval gets its own line and its own
 *  source.
 *
 *  **A citation is READ OFF A SOURCE OR IT IS ABSENT**, which is `conventionalLabel`'s rule in
 *  `epi-estimate.ts` applied to the second bibliographic field this project has needed. A method
 *  name filled from memory is how a wrong reference enters a teaching context, and a reference
 *  list is exactly where a reader stops checking. Two of the four interval methods here have a
 *  primary source that was looked up and recorded; two do not, and those say so. See
 *  `METHOD_REFERENCES`.
 *
 *  WHAT THIS DOES NOT DO, stated here because it is the thing a reader will assume it does. A
 *  renderer is faithful to the LaTeX it is given. Whether the LaTeX below states what Katz states
 *  is a different question, and the practitioner named the instrument for it on 2026-10-30:
 *  *"We just need to validate that what came from the source papers is what got translated into
 *  code, that's a computations audit."* No such audit exists. Every formula here was read off the
 *  implementation beside it -- `rate.ts:91`, `rate-ratio.ts:121` and `:127`, `two-by-two.ts:153`
 *  and after -- so it states what the code does, which is not the same as stating what the paper
 *  does. `TODO.md` carries the audit.
 */
import type {Citation,CitationStyle} from './input-provenance.js';
import {renderCitation} from './input-provenance.js';
import type {MachinedNote} from './notes.js';
import type {RateResult} from './rate.js';
import {unitSaid} from './rate.js';
import type {RateTwoByTwoResult} from './two-by-two-rates.js';
import type {TwoByTwoResult} from './two-by-two.js';
import type {EpiEstimate} from './epi-estimate.js';
import {DIAGNOSTIC_FORMULA,type DiagnosticMeasure} from './diagnostic-accuracy.js';

/** A METHOD, AND THE WORK IT COMES FROM WHERE ONE HAS BEEN READ.
 *
 *  Keyed by the method name an estimate already carries -- `Katz log`, `Wald log`, `Wald
 *  unpooled`, `log-normal` -- so nothing has to be named twice and a method added to an estimate
 *  without a reference here is visible as an absence rather than defaulting to somebody else's
 *  paper.
 *
 *  `citation` is null where no primary source has been read, and `uncited` then says why. That is
 *  not a gap to fill later by looking one up from memory: the two filled entries below were
 *  verified against the bibliographic record on 2026-10-30, and the two null ones are null
 *  because the search for a primary source found a standard construction in several
 *  implementations and no paper to attribute it to. Printing a plausible textbook in that slot
 *  would be the professional-looking-and-wrong failure this project names. */
export interface MethodReference {
  /** The work, in fields a style can render. */
  citation:Citation|null;
  /** The year the style prints. Beside the citation rather than inside it, because
   *  `renderCitation` takes the year from the provenance record -- see `renderMethodCitation`. */
  published?:string;
  /** Why there is no citation, where there is none. Read by the note, so a reader is told rather
   *  than left to notice that one method has a reference and another does not. */
  uncited?:string;
}

export const METHOD_REFERENCES:Record<string,MethodReference>={
  // A PROPORTION'S INTERVAL (2026-12-15, diagnostic accuracy's four measures; Rate's too): verified against Crossref's
  // records. Clopper and Pearson, Biometrika 26(4):404-413, 1934; Wilson, JASA 22(158):209-212, 1927.
  'exact (Clopper-Pearson)':{published:'1934',citation:{type:'article',
    authors:[{family:'Clopper',given:'C J'},{family:'Pearson',given:'E S'}],
    title:'The use of confidence or fiducial limits illustrated in the case of the binomial',
    container:'Biometrika',volume:'26',issue:'4',pages:'404-413',doi:'10.1093/biomet/26.4.404'}},
  'Wilson score':{published:'1927',citation:{type:'article',authors:[{family:'Wilson',given:'Edwin B'}],
    title:'Probable inference, the law of succession, and statistical inference',
    container:'Journal of the American Statistical Association',volume:'22',issue:'158',pages:'209-212',
    doi:'10.1080/01621459.1927.10502953'}},
  // Verified 2026-10-30 against the bibliographic record: Biometrics 34(3):469-474, 1978,
  // doi 10.2307/2530610. This is the interval `two-by-two.ts` computes for the risk ratio, and
  // the standard error it uses -- sqrt(1/a - 1/(a+b) + 1/c - 1/(c+d)) -- is Katz's.
  'Katz log':{published:'1978',citation:{type:'article',
    authors:[{family:'Katz',given:'D'},{family:'Baptista',given:'J'},
      {family:'Azen',given:'S P'},{family:'Pike',given:'M C'}],
    title:'Obtaining confidence intervals for the risk ratio in cohort studies',
    container:'Biometrics',volume:'34',issue:'3',pages:'469-474',
    doi:'10.2307/2530610'}},
  // Verified 2026-10-30: Annals of Human Genetics 19(4):251-253, 1955,
  // doi 10.1111/j.1469-1809.1955.tb01348.x. Woolf is the source of the log-odds standard error
  // sqrt(1/a + 1/b + 1/c + 1/d) that `two-by-two.ts` uses for the odds ratio -- and the same
  // construction `epi-estimate.ts` records a legacy program mislabelling as Breslow-Day, which is why
  // naming it here rather than calling it "Wald" alone is worth the line.
  'Wald log':{published:'1955',citation:{type:'article',
    authors:[{family:'Woolf',given:'B'}],
    title:'On estimating the relation between blood group and disease',
    container:'Annals of Human Genetics',volume:'19',issue:'4',pages:'251-253',
    doi:'10.1111/j.1469-1809.1955.tb01348.x'}},
  // Verified 2026-11-10 against the article page, journals.plos.org, doi 10.1371/journal.pmed.0020059: PLoS Medicine
  // 2(3):e59, 2005, open access under the Creative Commons Attribution License. The expected count it defines -- the
  // area's share of all cases times the day's cases -- and its Poisson likelihood ratio, tested by shuffling the dates
  // across the case locations, are what `space-time-scan.ts` computes.
  // THE TESTS OF ONE TABLE (experiment 237, step 1). Verified 2026-12-01 against Crossref's records, and PubMed's for
  // Mantel and Haenszel, whose Crossref record has neither authors nor pages. Fisher's exact test is attributed to his
  // 1935 paper, which works the exact test on a two-by-two; Crossref gives its first page only.
  'Pearson chi-square':{published:'1900',citation:{type:'article',authors:[{family:'Pearson',given:'K'}],
    title:'On the criterion that a given system of deviations from the probable in the case of a correlated system of variables is such that it can be reasonably supposed to have arisen from random sampling',
    container:'The London, Edinburgh, and Dublin Philosophical Magazine and Journal of Science',volume:'50',issue:'302',
    pages:'157-175',doi:'10.1080/14786440009463897'}},
  'Mantel-Haenszel chi-square':{published:'1959',citation:{type:'article',
    authors:[{family:'Mantel',given:'N'},{family:'Haenszel',given:'W'}],
    title:'Statistical aspects of the analysis of data from retrospective studies of disease',
    container:'Journal of the National Cancer Institute',volume:'22',issue:'4',pages:'719-748',doi:'10.1093/jnci/22.4.719'}},
  'Yates corrected chi-square':{published:'1934',citation:{type:'article',authors:[{family:'Yates',given:'F'}],
    title:'Contingency tables involving small numbers and the χ2 test',
    container:'Supplement to the Journal of the Royal Statistical Society',volume:'1',issue:'2',pages:'217-235',
    doi:'10.2307/2983604'}},
  'Fisher exact':{published:'1935',citation:{type:'article',authors:[{family:'Fisher',given:'R A'}],
    title:'The logic of inductive inference',container:'Journal of the Royal Statistical Society',volume:'98',issue:'1',
    pages:'39',doi:'10.2307/2342435'}},
  'mid-P exact':{published:'1961',citation:{type:'article',authors:[{family:'Lancaster',given:'H O'}],
    title:'Significance tests in discrete distributions',container:'Journal of the American Statistical Association',
    volume:'56',issue:'294',pages:'223-234',doi:'10.1080/01621459.1961.10482105'}},
  // ACROSS STRATA (experiment 237, step 2). Verified 2026-12-01 against Crossref (first pages only for the two Biometrics
  // papers) and PubMed for Breslow and Day's monograph.
  'Robins-Breslow-Greenland':{published:'1986',citation:{type:'article',
    authors:[{family:'Robins',given:'J'},{family:'Breslow',given:'N'},{family:'Greenland',given:'S'}],
    title:'Estimators of the Mantel-Haenszel variance consistent in both sparse data and large-strata limiting models',
    container:'Biometrics',volume:'42',issue:'2',pages:'311',doi:'10.2307/2531052'}},
  'Greenland-Robins':{published:'1985',citation:{type:'article',
    authors:[{family:'Greenland',given:'S'},{family:'Robins',given:'J M'}],
    title:'Estimation of a common effect parameter from sparse follow-up data',
    container:'Biometrics',volume:'41',issue:'1',pages:'55',doi:'10.2307/2530643'}},
  'Mantel-Haenszel chi-square, corrected':{published:'1959',citation:{type:'article',
    authors:[{family:'Mantel',given:'N'},{family:'Haenszel',given:'W'}],
    title:'Statistical aspects of the analysis of data from retrospective studies of disease',
    container:'Journal of the National Cancer Institute',volume:'22',issue:'4',pages:'719-748',doi:'10.1093/jnci/22.4.719'}},
  'Breslow-Day':{published:'1980',citation:{type:'article',authors:[{family:'Breslow',given:'N E'},{family:'Day',given:'N E'}],
    title:'Statistical methods in cancer research. Volume I: The analysis of case-control studies',
    container:'IARC Scientific Publications',volume:'32',pages:'5-338'}},
  'Breslow-Day-Tarone':{published:'1985',citation:{type:'article',authors:[{family:'Tarone',given:'R E'}],
    title:'On heterogeneity tests based on efficient scores',container:'Biometrika',volume:'72',issue:'1',pages:'91-95',
    doi:'10.1093/biomet/72.1.91'}},
  // MATCHED PAIRS (experiment 237, step 3). Verified 2026-12-01 against Crossref.
  'McNemar':{published:'1947',citation:{type:'article',authors:[{family:'McNemar',given:'Q'}],
    title:'Note on the sampling error of the difference between correlated proportions or percentages',
    container:'Psychometrika',volume:'12',issue:'2',pages:'153-157',doi:'10.1007/BF02295996'}},
  'McNemar, corrected':{published:'1947',citation:{type:'article',authors:[{family:'McNemar',given:'Q'}],
    title:'Note on the sampling error of the difference between correlated proportions or percentages',
    container:'Psychometrika',volume:'12',issue:'2',pages:'153-157',doi:'10.1007/BF02295996'}},
  'mid-P exact, discordant pairs':{published:'1961',citation:{type:'article',authors:[{family:'Lancaster',given:'H O'}],
    title:'Significance tests in discrete distributions',container:'Journal of the American Statistical Association',
    volume:'56',issue:'294',pages:'223-234',doi:'10.1080/01621459.1961.10482105'}},
  'space-time permutation':{published:'2005',citation:{type:'article',
    authors:[{family:'Kulldorff',given:'M'},{family:'Heffernan',given:'R'},{family:'Hartman',given:'J'},
      {family:'Assunção',given:'R'},{family:'Mostashari',given:'F'}],
    title:'A space-time permutation scan statistic for disease outbreak detection',
    container:'PLoS Medicine',volume:'2',issue:'3',pages:'e59',
    doi:'10.1371/journal.pmed.0020059'}},
  // NO PRIMARY SOURCE READ. A Wald interval on a difference of two binomial proportions is
  // textbook arithmetic that several implementations state identically and none attributes.
  'Wald unpooled':{citation:null,
    uncited:'A Wald interval on a difference of two proportions. No primary source has been read '
      +'for it: the construction is standard and the implementations consulted state it without '
      +'attributing it, so none is cited here rather than a plausible textbook being named.'},
  // NO PRIMARY SOURCE READ, same reason. `rate-ratio.ts` computes exp(ln RR +/- z*sqrt(1/a1 +
  // 1/a0)), which is what every implementation checked prints and which none attributes.
  'log-normal':{citation:null,
    uncited:'A log-normal interval on a ratio of two rates. No primary source has been read for '
      +'it: the construction is standard and the implementations consulted state it without '
      +'attributing it, so none is cited here.'},
};

/** THE STYLE A MACHINED NOTE PRINTS A METHOD REFERENCE IN.
 *
 *  Vancouver, because this is the genre the work sits in -- MMWR and the field-epidemiology
 *  weeklies -- and because a note is one line of prose rather than a reference list where the
 *  author has chosen a style. It is a constant rather than a parameter: when the write-up gains a
 *  style picker, this is the call site it governs, and a per-note choice would let two notes in
 *  one Methods section disagree. */
export const METHOD_CITATION_STYLE:CitationStyle='vancouver';

/** A method's reference as one rendered line, or undefined where there is nothing to print.
 *
 *  REUSES THE PROVENANCE RENDERER RATHER THAN SPELLING A SECOND ONE. `renderCitation` encodes
 *  three style manuals and refuses a citation with a gap in it instead of half-rendering one, and
 *  a method reference wants exactly that discipline. It takes an `InputProvenance`, so the record
 *  below is built to its shape and thrown away -- it is an adapter and never stored. `licence` is
 *  required there and means nothing for a journal article this application did not retrieve, so
 *  it says `none-applies`, which is that field's own word for it. A paper a method comes from is
 *  not an input, and nothing here files it as one. */
export function renderMethodCitation(method:string):string|undefined{
  const reference=METHOD_REFERENCES[method];
  if(!reference?.citation)return undefined;
  return renderCitation({licence:'none-applies',published:reference.published,
    citation:reference.citation},METHOD_CITATION_STYLE);
}

/** TeX specials, escaped so a column name is printed rather than parsed.
 *
 *  `deaths_seven_weeks` is an ordinary column name here and a subscript in TeX, and inside
 *  `\text{}` an unescaped underscore is an error rather than a character. A formula that fails to
 *  typeset keeps its source on the card and says why (`prose.ts`), so this would be visible --
 *  but it would be visible as a broken formula in a write-up, which is late. */
const tex=(value:string):string=>value.replace(/[\\{}$&#^_%~]/g,m=>
  m==='\\'?'\\backslash ':`\\${m}`);
/** A name as it appears inside a formula: upright, escaped, and spaced as written. */
const name=(value:string):string=>`\\text{${tex(value)}}`;
/** A number as a formula prints it: grouped in thousands, with the separator TeX needs in order
 *  not to read a comma as punctuation between arguments. */
const figure=(value:number,places=0):string=>
  value.toLocaleString('en-US',{minimumFractionDigits:places,maximumFractionDigits:places})
    .replace(/,/g,'{,}');
/** A computed value, to the precision the note is checking rather than the precision it has. */
const round=(value:number,places:number):string=>figure(
  Number(value.toFixed(places)),places);
/** THE SAME NUMBER IN PROSE, where the TeX separator would be read as what it is.
 *
 *  `figure` writes 166{,}810 because inside `$$` a bare comma is punctuation between arguments.
 *  Outside one it is six characters of TeX source in the middle of a sentence, which is what the
 *  first version of this module printed in two places -- caught by reading the note rather than
 *  by any assertion, which is the lesson experiment 141 recorded about its own drag gesture. */
const said=(value:number):string=>value.toLocaleString('en-US');

/** The method line a note ends with: WHICH estimators were used, never the works themselves.
 *
 *  The practitioner, 2026-10-31, reading South London's Methods: *"This is in the South London
 *  Notes, these are citations and should be in the References."* They are, and they were in both.
 *  This printed every method's full citation -- authors, journal, volume, pages, DOI -- inside
 *  the note, while `references.ts` assembled the same works into the References part from the
 *  same `cites` field. Two copies of one bibliography, and the inline one was most of a
 *  2,250-character note.
 *
 *  REFERENCES IS STRICTLY THE BETTER COPY, which is what settles where the duplication goes. It
 *  deduplicates a work cited by several workflows into one entry, records which workflows cite it
 *  in `citedBy`, and separates sources from methods so a venue can take one and not the other.
 *  None of that is possible from inside a single note, which can only ever see its own.
 *
 *  THE NAME STAYS, because it is not a citation. Which interval a number came from is a
 *  methodological fact a reader needs AT the number -- "Katz log" and "Wald log" give different
 *  bounds on the same data -- and a Methods section that named no estimator would be the opposite
 *  of the fix. What leaves is the bibliography, which is what a References part is for.
 *
 *  AND AN UNSOURCED METHOD IS STILL MARKED HERE, in three words rather than in a sentence. The
 *  full statement of what has not been read moves to References with the rest, but a reader
 *  meeting `Wald unpooled` among two cited methods would otherwise take it for a third -- the
 *  distinction `conventionalLabelSource` exists to keep, which was the whole reason the old line
 *  printed both outcomes. It still prints both; it prints them shorter. */
function references(methods:readonly string[]):string{
  const named=[...new Set(methods)].map(method=>
    renderMethodCitation(method)?method:`${method} (no primary source read)`);
  return named.length?`\n\nMethod: ${named.join(', ')}. The works are in References.`:'';
}

/** An estimate's interval, symbolic and then as bounds.
 *
 *  The bounds are printed rather than the substituted standard error. A reader checking the
 *  arithmetic of an interval needs the inputs and the answer; the intermediate quantity is the
 *  one thing they can recompute themselves, and printing it in full makes a formula a reader
 *  skips rather than reads. */
const intervalLines=(estimate:EpiEstimate,symbolic:string):string=>{
  // A RISK DIFFERENCE IS NOT ON THE SCALE OF A RATIO. Snow's is 0.004093, which at two decimals
  // is 0.00 and says nothing. The places follow the magnitude rather than the estimate's name,
  // so a measure added later gets a readable number without this deciding anything about it.
  const places=Math.abs(estimate.value??0)<0.01?6:2;
  return `\n\n$$${symbolic}$$\n\n$$= ${round(estimate.lower??0,places)} \\text{ to } `
    +`${round(estimate.upper??0,places)} \\quad (${estimate.level}\\%)$$`;
};

/** THE NOTE A RATE MACHINES.
 *
 *  A rate has no interval and therefore no method to cite: the multiplier is a scale and the
 *  division is arithmetic. That is stated rather than left as a blank reference line, because a
 *  note that cites nothing and says nothing about why reads as an oversight.
 *
 *  The instantiated form uses the OVERALL rate rather than one group's. A rate node computes one
 *  row per group -- 32 of them on Snow's sub-districts -- and a note that printed 32 equations
 *  would be a table, which this dialect does not carry and a Methods section does not want. The
 *  overall is the one figure the prose elsewhere quotes. */
/** AGE STANDARDIZATION IN THE NOTE (fepi-3): the method's equation, the reference's strata, the figure over every group
 *  beside the crude one, and the interval's method by name. */
function standardizedLines(result:RateResult,per:string):string{
  const o=result.options,f=result.standardizedOverall;
  if(!o.standardize||!f)return '';
  const by=o.stratumField??'';
  const bounds=(digits:number)=>f.lower!==undefined&&f.upper!==undefined?` (95% interval ${round(f.lower,digits)} to ${round(f.upper,digits)})`:'';
  if(o.standardize==='direct')return `\n\nStandardized directly by ${by}, against the reference's ${result.referenceStrata} strata: `
    +`each stratum's rate $d_i/n_i$ weighted by the reference's share of people in it, $w_i = N_i/\\sum N$:`
    +`\n\n$$\\text{DSR} = \\sum_i w_i \\frac{d_i}{n_i} \\times ${figure(o.multiplier)}$$\n\n`
    +(f.value===null?`Over every group, none: ${f.reason}`
      :`Over every group, ${round(f.value,3)} ${per}${bounds(3)}, against ${result.overall===null?'no crude rate':`${round(result.overall,3)} crude`}.`)
    +(o.interval?' The interval is Fay and Feuer\'s gamma interval, each stratum\'s events taken as Poisson.':'');
  return `\n\nStandardized indirectly by ${by}, against the reference's ${result.referenceStrata} strata: the reference's rate in each `
    +`stratum, $D_i/N_i$, applied to the ${o.denominatorField} here gives the events expected, and the figure is those observed over them:`
    +`\n\n$$\\frac{O}{E} = \\frac{\\sum_i d_i}{\\sum_i n_i D_i / N_i}$$\n\n`
    +(f.value===null?`Over every group, none: ${f.reason}`
      :`Over every group, ${round(f.observed??0,0)} observed and ${round(f.expected??0,3)} expected: ${round(f.value,3)}${bounds(3)}.`)
    +(o.interval?' The interval is the exact Poisson interval on the events observed, divided by those expected.':'');
}

export function rateEquationNote(result:RateResult,nodeId:string):MachinedNote|null{
  const {numeratorField,denominatorField,multiplier,denominatorUnit,rateKind}=result.options;
  // Nothing to instantiate. A rate whose denominator is zero has no value to substitute, and a
  // symbolic equation on its own is a textbook restatement -- which this would be emitting
  // without the half that makes it worth emitting.
  if(result.overallWithheld)return {kind:'machined',id:`${nodeId}:equation`,section:'Methods',fn:'method',nodeId,
    text:`Each group has its own ${rateKind==='proportion'?'proportion':'rate'}, ${numeratorField} divided by ${denominatorField}, `
      +`times ${multiplier.toLocaleString()}, in the table this step produces. ${result.overallWithheld}`};
  if(result.overall===null)return null;
  const per=`per ${said(multiplier)} ${unitSaid(multiplier,denominatorUnit)}`;
  const r=result.resolvedOverall;
  const text=`The ${rateKind==='proportion'?'proportion':'rate'} is `
    +`${numeratorField} divided by ${denominatorField}, times ${multiplier.toLocaleString()}:`
    +`\n\n$$\\text{rate} = \\frac{${name(numeratorField)}}{${name(denominatorField)}} `
    +`\\times ${figure(multiplier)}$$\n\n`
    +`Each group has its own rate, in the table this step produces. Totalled over all `
    +`${result.rows.length} of them \u2014 ${said(result.totalNumerator)} ${numeratorField} and `
    +`${said(result.totalDenominator)} ${denominatorField}:`
    +`\n\n$$\\frac{${figure(result.totalNumerator)}}{${figure(result.totalDenominator)}} `
    +`\\times ${figure(multiplier)} = ${round(result.overall,3)}$$\n\n`
    +`That is ${round(result.overall,3)} ${per}`
    +`, for the numerator over ${result.options.numeratorPeriod} against a denominator of `
    +`${result.options.denominatorVintage}.`
    // THE DENOMINATOR IS THE THING THAT MOVES THE NUMBER, which is the finding lab check 30
    // produced and which `two-by-two.ts` carries at the top of the file: two rates whose
    // arithmetic is identical are different quantities when they count different things.
    //
    // THE DECLARED UNIT IS NAMED AND NOTHING IS BRANCHED ON IT. An earlier version read better
    // for one value of `denominatorUnit` by testing for it, which is a worked example's
    // vocabulary compiled into a widget: the sentence would have been subtly wrong for every
    // unit nobody wrote the branch for, including the next one added to DENOMINATOR_UNITS.
    +` The unit is what makes this comparable or not: a ${rateKind} per ${denominatorUnit} and`
    +` one per anything else are different quantities even where the division looks the same.`
    // THE OUTCOMES NOT YET KNOWN (fepi-3), with its own equation: the denominator less the unresolved.
    +(r?.rate!=null&&r.unresolved!==null&&r.known!==null?`\n\n${said(r.unresolved)} of the ${said(result.totalDenominator)} ${denominatorField} `
      +`have no outcome yet (${result.options.unresolvedField}). Among the ${said(r.known)} whose outcome is known:`
      +`\n\n$$\\frac{${figure(result.totalNumerator)}}{${figure(result.totalDenominator)} - ${figure(r.unresolved)}} `
      +`\\times ${figure(multiplier)} = ${round(r.rate,3)}$$\n\n`
      +`That is ${round(r.rate,3)} ${per}. The first figure counts the unresolved as though none will be in ${numeratorField}, `
      +`the second leaves them out; while outcomes are pending, neither is the final figure.`
      :r?`\n\n${r.reason}`:'')
    +standardizedLines(result,per)
    +(result.options.standardize?'':`\n\nNo interval is computed here, so no method is cited: the division is arithmetic and the `
      +`multiplier is a scale rather than an estimator.`);
  return {kind:'machined',id:`${nodeId}:equation`,section:'Methods',fn:'method',text,nodeId};
}

/** THE NOTE THE TWO-BY-TWO'S RATE LAYOUT MACHINES.
 *
 *  Two equations, because they answer different questions and 141 found the literature prints
 *  only the first: the ratio, which a reader could reconstruct, and the interval, which MMWR
 *  replaces with a software citation. Written in $a_1$, $n_1$, $a_0$ and $n_0$, the letters the
 *  layout's figure carries. Moved from the retired Rate ratio widget on 2026-11-05. */
export function rateTwoByTwoEquationNote(result:RateTwoByTwoResult,nodeId:string):MachinedNote{
  const {exposed,unexposed,caseValue,unitsAtRiskValue,exposureColumn}=result.request;
  const {exposedEvents:a1,exposedUnitsAtRisk:n1,unexposedEvents:a0,unexposedUnitsAtRisk:n0}=result.cells;
  const of=(label:string)=>`${exposureColumn} "${label}"`;
  let text=`The rate ratio is ${exposed}'s rate over ${unexposed}'s. Both rates are per `
    +`${unitsAtRiskValue}, so the ratio is dimensionless. The cells, in the letters the formulas `
    +`are written in:`
    +`\n\n- $a_1$ = ${said(a1)} — ${of(exposed)}, ${caseValue}`
    +`\n- $n_1$ = ${said(n1)} — ${of(exposed)}, ${unitsAtRiskValue}`
    +`\n- $a_0$ = ${said(a0)} — ${of(unexposed)}, ${caseValue}`
    +`\n- $n_0$ = ${said(n0)} — ${of(unexposed)}, ${unitsAtRiskValue}`;
  const used:string[]=[];
  for(const estimate of result.estimates){
    used.push(estimate.method);
    text+=`\n\n**${estimate.reportedAs??estimate.name}**, ${estimate.method}:`
      +`\n\n$$\\mathrm{RR} = \\frac{a_1 / n_1}{a_0 / n_0}$$`;
    const {value,lower,upper}=estimate;
    if(value===null||lower===null||upper===null){
      text+=`\n\nNot computed: ${estimate.unavailable??''}`;
      continue;
    }
    const z=Math.abs(Math.log(upper/value))/Math.sqrt(1/a1+1/a0);
    text+=`\n\n$$\\mathrm{RR} = \\frac{${figure(a1)} / ${figure(n1)}}`
      +`{${figure(a0)} / ${figure(n0)}} = ${round(value,2)}$$\n\n`
      +`The ${estimate.level}% interval is computed on the log scale and transformed back, because a ratio `
      +`is not symmetric about its point estimate:`
      +`\n\n$$\\exp\\left(\\ln \\mathrm{RR} \\pm z \\sqrt{\\frac{1}{a_1} + \\frac{1}{a_0}}\\right)$$`
      +`\n\n$$\\exp\\left(\\ln ${round(value,4)} \\pm ${round(z,6)} `
      +`\\sqrt{\\frac{1}{${figure(a1)}} + \\frac{1}{${figure(a0)}}}\\right)`
      +` = ${round(lower,2)} \\text{ to } ${round(upper,2)}$$`;
  }
  if(result.reading?.design===null)text+=`\n\nNo study design was connected. The rate ratio keeps `
    +`its name: events over units at risk is a rate under any design, and a design decides only `
    +`whether one may be reported.`;
  text+=`\n\nThe interval describes sampling variation in these counts alone. It is not a p-value, and `
    +`nothing here adjusts for anything the two groups did not share.`
    +references(used);
  return {kind:'machined',id:`${nodeId}:equation`,section:'Methods',fn:'method',text,nodeId,
    cites:[...new Set(used)]};
}

/** One estimate's pair of equations, symbolic then instantiated, in the a/b/c/d letters. */
const SYMBOL:Record<string,string>={'risk ratio':'RR','odds ratio':'OR','risk difference':'RD',
  'prevalence ratio':'PR','prevalence odds ratio':'POR','prevalence difference':'PD',
  'ratio of row proportions':'ratio','cross-product ratio':'cross\\ product',
  'odds ratio, Mantel-Haenszel':'OR_{MH}','risk ratio, Mantel-Haenszel':'RR_{MH}',
  'odds ratio, matched pairs':'OR_{pairs}','prevalence odds ratio, matched pairs':'POR_{pairs}','ratio of discordant pairs':'discordant\\ ratio',
  'odds ratio, matched sets':'OR_{sets}','prevalence odds ratio, matched sets':'POR_{sets}',
  'prevalence odds ratio, Mantel-Haenszel':'POR_{MH}','prevalence ratio, Mantel-Haenszel':'PR_{MH}',
  'cross-product ratio, Mantel-Haenszel':'cross\\ product_{MH}','ratio of row proportions, Mantel-Haenszel':'ratio_{MH}',
  'odds ratio, conditional MLE':'OR_{\\mathrm{MLE}}','prevalence odds ratio, conditional MLE':'POR_{\\mathrm{MLE}}',
  'cross-product ratio, conditional MLE':'cross\\ product_{\\mathrm{MLE}}',
  'difference of row proportions':'difference'};

const estimateLines=(estimate:EpiEstimate,symbolic:string,instantiated:string):string=>
  `\n\n**${estimate.reportedAs??estimate.name}**, ${estimate.method}:`
  +(estimate.unavailable
    // AN UNAVAILABLE ESTIMATE KEEPS ITS EQUATION AND LOSES ITS NUMBERS, which is the shape
    // `estimateUnavailable` already has: the method is stated even when the value is null, so a
    // reader can tell "not computed" from "computed differently".
    ?`\n\n$$${symbolic}$$\n\nNot computed: ${estimate.unavailable}`
    :`\n\n$$${symbolic}$$\n\n$$${instantiated}$$`);

/** WHAT THE CONTRAST MEANS FOR THE CASES, AND THE TREND, IN THE SAME LETTERS (fepi-2's remainder, 0.236): the share of
 *  cases exposed always, the fractions the design licenses with the ratio they were read from, and the chi-square for
 *  trend over the scored levels. Only what the result holds: an older result without them adds nothing. */
function impactLines(result:TwoByTwoResult):string{
  let text='';
  const i=result.impact;
  if(i&&i.casesExposed!==null){
    const {exposedCases:a,unexposedCases:c}=result.cells;
    text+=`\n\n**Cases exposed**, the share of the cases in the exposed group:`
      +`\n\n$$\\frac{a}{a+c} = \\frac{${figure(a)}}{${figure(a+c)}} = ${round(i.casesExposed,4)}$$`;
    const pct=(v:number)=>`${round(v*100,1)}\\%`;
    const bounds=(m:{lower:number|null;upper:number|null})=>m.lower!==null&&m.upper!==null
      ?`, \\quad ${pct(Math.min(m.lower,m.upper))} \\text{ to } ${pct(Math.max(m.lower,m.upper))}`:'';
    for(const m of i.measures){
      const population=m.name.startsWith('population');
      if(m.name==='vaccine effectiveness, screening method'){
        // FARRINGTON'S SCREENING METHOD: from the cases and the population's coverage, not from a ratio.
        text+=`\n\n**${m.name}**, with PCV $= a/(a+c)$ the cases vaccinated and PPV the population's coverage (Farrington 1993):`
          +`\n\n$$\\mathrm{VE} = 1 - \\frac{\\mathrm{PCV}}{1-\\mathrm{PCV}} \\cdot \\frac{1-\\mathrm{PPV}}{\\mathrm{PPV}}`
          +` = ${pct(m.value)}${bounds(m)}$$`
          +(m.lower!==null&&m.upper!==null?`\n\nIts interval is ${m.intervalMethod}: $\\mathrm{logit}(\\mathrm{PCV}) \\pm z\\sqrt{1/a + 1/c}$.`:'')
          +(m.intervalUnavailable?`\n\n${m.intervalUnavailable}`:'');
        continue;
      }
      const formula=m.name.startsWith('attributable')?'\\mathrm{AF_e} = \\frac{R-1}{R}'
        :population?'\\mathrm{PAF} = \\frac{a}{a+c} \\cdot \\frac{R-1}{R}'
        :'\\mathrm{PF_e} = 1 - R';
      text+=`\n\n**${m.name}**, with $R$ the ${i.from}${population?' (Miettinen 1974)':''}`
        +`${m.lower!==null&&m.upper!==null?(!m.carriedFromRatio?`, its interval by the ${m.intervalMethod}, $1 - \\exp\\left(\\ln(1-\\mathrm{PAF}) \\pm z\\sqrt{V}\\right)$`:', its bounds carried through from the ratio\'s'):''}:`
        +`\n\n$$${formula} = ${pct(m.value)}${bounds(m)}$$`
        +(m.intervalUnavailable?`\n\n${m.intervalUnavailable}`:'');
    }
    if(i.unavailable)text+=`\n\nNo fraction is attributed: ${i.unavailable.charAt(0).toLowerCase()}${i.unavailable.slice(1)}`;
    if(i.screeningUnavailable)text+=`\n\n${i.screeningUnavailable}`;
  }
  const t=result.trend;
  if(t){
    text+=`\n\n**Dose-response** over ${t.levels.length} scored levels of ${t.column}, each level $k$ with its score $s_k$, `
      +`its cases $a_k$ and non-cases $b_k$, and $n_k = a_k + b_k$; $N$ every subject and $m_1$ every case. `
      +`Each level's odds against the lowest-scored, $(a_k b_0)/(b_k a_0)$: `
      +t.levels.map(l=>`${l.value} (score ${said(l.score)}) ${l.oddsRatio===null?'none':round(l.oddsRatio,2)}`).join('; ')+'.'
      +`\n\nThe chi-square for linear trend, the extended Mantel-Haenszel test (Mantel 1963), on 1 degree of freedom:`
      +`\n\n$$\\chi^2_{\\mathrm{trend}} = \\frac{\\left(\\sum_k a_k s_k - \\frac{m_1}{N}\\sum_k n_k s_k\\right)^2}`
      +`{\\frac{m_1 (N - m_1)}{N^2 (N-1)}\\left(N \\sum_k n_k s_k^2 - \\left(\\sum_k n_k s_k\\right)^2\\right)}`
      +(t.chiSquare===null?`$$\n\nNot computed: ${t.unavailable??''}`
        :` = ${round(t.chiSquare,2)}$$\n\n$p ${t.p===null?'not computed':t.p<0.0001?'< 0.0001':`= ${t.p.toFixed(4)}`}$.`);
  }
  return text;
}

/** THE NOTE A TWO-BY-TWO MACHINES.
 *
 *  IN THE LETTERS a, b, c, d, which is the vocabulary experiment 147 settled on the practitioner's
 *  ruling -- *"That's why labeling the 2x2 cells as a,b,c,d helps with the mapping to rate and
 *  ratio computations"* -- and which `two-by-two.ts:144` already destructures to internally and
 *  surfaces nowhere. Every measure below is a function of the same four letters, so stating them
 *  once makes three equations readable instead of three sets of long names, and it is the
 *  notation an FETP-trained reader was taught in.
 *
 *  THE CELLS ARE A LIST AND NOT A TABLE. 151 settled that a note carries no table: a table in a
 *  write-up is an artifact this application already makes, with its own provenance and its own
 *  receipt, and retyping one as prose would produce a table with none. The four cells as four
 *  bullets are prose about the letters rather than a second rendering of the table the node
 *  already draws. */
export function twoByTwoEquationNote(result:TwoByTwoResult,nodeId:string,
  /** IN SYMBOLS ONLY, for a step comparing several exposures: the numbers are in its table, one row per
   *  exposure, and are not retyped here. The practitioner, 2026-11-03: *"If there are many exposures
   *  perhaps it's best to present the notes as a table so it's more concise."* */
  symbolic=false):MachinedNote{
  const {exposed,unexposed,caseValue,nonCaseValue,exposureColumn}=result.request;
  const {exposedCases:a,exposedNonCases:b,unexposedCases:c,unexposedNonCases:d}=result.cells;
  const A=figure(a),B=figure(b),C=figure(c),D=figure(d);
  const ab=figure(result.exposedTotal),cd=figure(result.unexposedTotal);
  const of=(label:string)=>`${exposureColumn} "${label}"`;
  // Null where a/(a+b) is no quantity at all, which is what case-control sampling makes it.
  const proportion=result.reading?result.reading.rowProportion:'risk';
  if(symbolic){
    let text=`Every exposure on this step is computed from its own four cells, with these formulas. `
      +`Each exposure's cells and estimates are in the step's table.`
      +`\n\n- $a$ — exposed ("${exposed}"), ${caseValue}\n- $b$ — exposed ("${exposed}"), ${nonCaseValue}`
      +`\n- $c$ — unexposed ("${unexposed}"), ${caseValue}\n- $d$ — unexposed ("${unexposed}"), ${nonCaseValue}`;
    const used:string[]=[];
    const FORMULA:Record<string,[string,string]>={
      'risk ratio':['\\mathrm{RR} = \\frac{a/(a+b)}{c/(c+d)}','\\exp\\left(\\ln \\mathrm{RR} \\pm z \\sqrt{\\tfrac{1}{a} - \\tfrac{1}{a+b} + \\tfrac{1}{c} - \\tfrac{1}{c+d}}\\right)'],
      'odds ratio':['\\mathrm{OR} = \\frac{ad}{bc}','\\exp\\left(\\ln \\mathrm{OR} \\pm z \\sqrt{\\tfrac{1}{a} + \\tfrac{1}{b} + \\tfrac{1}{c} + \\tfrac{1}{d}}\\right)'],
      'risk difference':['\\mathrm{RD} = \\frac{a}{a+b} - \\frac{c}{c+d}','\\mathrm{RD} \\pm z \\sqrt{\\frac{p_1(1-p_1)}{a+b} + \\frac{p_0(1-p_0)}{c+d}}'],
    };
    for(const estimate of result.estimates){
      const formula=FORMULA[estimate.name];
      if(!formula)continue;
      used.push(estimate.method);
      let lines=`\n\n**${estimate.reportedAs??estimate.name}**, ${estimate.method}:\n\n$$${formula[0]}$$`
        +`\n\nwith a ${estimate.level}% interval\n\n$$${formula[1]}$$`;
      if(estimate.reportedAs)lines=lines.split(`\\mathrm{${SYMBOL[estimate.name]}}`).join(`\\mathrm{${SYMBOL[estimate.reportedAs]}}`);
      text+=lines;
    }
    const left=[...(result.reading?.withheld??[]),...(result.reading?.notEstimable??[])];
    if(left.length)text+=`\n\nNot reported under this design: ${left.join(', ')}.`;
    if(result.reading?.design===null)text+=`\n\nNo study design was connected, so these measures `
      +`are named by their arithmetic and not by what they measure.`;
    text+=references(used);
    return {kind:'machined',id:`${nodeId}:equation`,section:'Methods',fn:'method',text,nodeId,
      cites:[...new Set(used)]};
  }
  let text=`The four cells, in the letters every formula below is written in:`
    +`\n\n- $a$ = ${said(a)} — ${of(exposed)}, ${caseValue}`
    +`\n- $b$ = ${said(b)} — ${of(exposed)}, ${nonCaseValue}`
    +`\n- $c$ = ${said(c)} — ${of(unexposed)}, ${caseValue}`
    +`\n- $d$ = ${said(d)} — ${of(unexposed)}, ${nonCaseValue}`
    +(proportion===null?''
      :`\n\nThe ${proportion}s are $a/(a+b)$ and $c/(c+d)$:`
      +`\n\n$$\\frac{${A}}{${ab}} = ${round(result.riskExposed??0,5)} \\qquad `
      +`\\frac{${C}}{${cd}} = ${round(result.riskUnexposed??0,5)}$$`);

  const used:string[]=[];
  for(const estimate of result.estimates){
    // UNDER THE SURVEY'S DESIGN (data-2): no closed form in the cells, so the figure and its interval, and the design in
    // one paragraph after the measures.
    if(result.survey&&estimate.name.endsWith(', under the survey’s design')){
      used.push('Taylor linearization');
      const r=(v:number|null)=>v===null?'':round(v,estimate.name.startsWith('risk difference')?4:2);
      text+=`\n\n**${estimate.reportedAs??estimate.name}**, ${estimate.method}: `
        +(estimate.unavailable?`not computed: ${estimate.unavailable}`
          :`${r(estimate.value)}`+(estimate.lower!==null&&estimate.upper!==null?`, ${r(estimate.lower)} to ${r(estimate.upper)} (${estimate.level}%)`
            :`. ${estimate.intervalUnavailable??'Its interval was not computed.'}`))+'.';
      continue;
    }
    used.push(estimate.method);
    const before=text.length;
    if(estimate.name==='risk ratio')
      text+=estimateLines(estimate,
        '\\mathrm{RR} = \\frac{a/(a+b)}{c/(c+d)}',
        `\\mathrm{RR} = \\frac{${A}/${ab}}{${C}/${cd}} = ${round(estimate.value??0,2)}`)
        +(estimate.unavailable?'':intervalLines(estimate,
          '\\exp\\left(\\ln \\mathrm{RR} \\pm z \\sqrt{\\tfrac{1}{a} - \\tfrac{1}{a+b} '
          +'+ \\tfrac{1}{c} - \\tfrac{1}{c+d}}\\right)'));
    else if(estimate.name==='odds ratio')
      text+=estimateLines(estimate,
        '\\mathrm{OR} = \\frac{ad}{bc}',
        `\\mathrm{OR} = \\frac{${A} \\times ${D}}{${B} \\times ${C}} `
        +`= ${round(estimate.value??0,2)}`)
        +(estimate.unavailable?'':intervalLines(estimate,
          '\\exp\\left(\\ln \\mathrm{OR} \\pm z \\sqrt{\\tfrac{1}{a} + \\tfrac{1}{b} '
          +'+ \\tfrac{1}{c} + \\tfrac{1}{d}}\\right)'));
    else if(estimate.name==='risk difference')
      text+=estimateLines(estimate,
        '\\mathrm{RD} = \\frac{a}{a+b} - \\frac{c}{c+d}',
        `\\mathrm{RD} = \\frac{${A}}{${ab}} - \\frac{${C}}{${cd}} `
        +`= ${round(estimate.value??0,6)}`)
        // THE TWO RISKS ARE NAMED WHERE THEY ARE FIRST USED. An unpooled interval is the one
        // formula here that needs a symbol the cells do not give it, and a note that writes
        // $p_1$ without saying what it is has stopped being checkable.
        +(estimate.unavailable?'':`\n\nwith $p_1 = a/(a+b)$ and $p_0 = c/(c+d)$, each group `
          +`contributing its own variance rather than a pooled one:`
          +intervalLines(estimate,
            '\\mathrm{RD} \\pm z \\sqrt{\\frac{p_1(1-p_1)}{a+b} + \\frac{p_0(1-p_0)}{c+d}}'));
    else if(estimate.name==='odds ratio, Mantel-Haenszel'||estimate.name==='risk ratio, Mantel-Haenszel'){
      // ACROSS STRATA: each stratum i its own a, b, c, d and n; the sums run over the strata (experiment 237, step 2).
      const or=estimate.name.startsWith('odds');
      text+=`\n\n**${estimate.reportedAs??estimate.name}**, ${estimate.method} interval, over the strata of `
        +`${result.strata?.column??'the stratum column'}, each with its own $a_i, b_i, c_i, d_i$ and $n_i$:`
        +`\n\n$$${or?'\\mathrm{OR_{MH}} = \\frac{\\sum_i a_i d_i / n_i}{\\sum_i b_i c_i / n_i}'
          :'\\mathrm{RR_{MH}} = \\frac{\\sum_i a_i (c_i+d_i) / n_i}{\\sum_i c_i (a_i+b_i) / n_i}'}$$`
        +(estimate.unavailable?`\n\nNot computed: ${estimate.unavailable}`
          // THE BOUNDS IT HAS, and why the interval is not whole: never a zero for a bound not computed (Copilot's review of PR #16).
          :estimate.lower!==null&&estimate.upper!==null
            ?`\n\n$$= ${round(estimate.value??0,2)}, \\quad ${round(estimate.lower,2)} \\text{ to } ${round(estimate.upper,2)} \\quad (${estimate.level}\\%)$$`
            :`\n\n$$= ${round(estimate.value??0,2)}$$`
              +(estimate.lower!==null?` Lower bound ${round(estimate.lower,2)} (${estimate.level}%).`:'')
              +(estimate.upper!==null?` Upper bound ${round(estimate.upper,2)} (${estimate.level}%).`:'')
              +` ${estimate.intervalUnavailable??'Its interval was not computed.'}`);
    }
    else if(estimate.name==='odds ratio, matched pairs')
      // OVER THE PAIRS: b the pairs with only the case exposed, c those with only the control exposed (step 3).
      text+=`\n\n**${estimate.reportedAs??estimate.name}**, ${estimate.method}, over the pairs of ${result.matched?.column??'the matched sets'}, `
        +`with $b$ the pairs in which only the case was exposed and $c$ those in which only the control was:`
        +`\n\n$$\\mathrm{OR_{pairs}} = \\frac{b}{c}$$`
        +(estimate.unavailable?`\n\nNot computed: ${estimate.unavailable}`
          :`\n\n$$\\frac{${result.matched?.pairs.caseOnly}}{${result.matched?.pairs.controlOnly}} = ${round(estimate.value??0,2)}`
            +(estimate.lower!==null&&estimate.upper!==null
              ?`, \\quad ${round(estimate.lower,2)} \\text{ to } ${round(estimate.upper,2)} \\quad (${estimate.level}\\%)$$`
              // THE BOUNDS IT HAS AND WHY THE REST ARE NOT (Copilot's review of PR #16): the exact interval is computed at
              // 95% only, and at 90% or 99% the note says so as the result does.
              :`$$`+(estimate.lower!==null?` Lower bound ${round(estimate.lower,2)} (${estimate.level}%).`:'')
                +(estimate.upper!==null?` Upper bound ${round(estimate.upper,2)} (${estimate.level}%).`:'')
                +` ${estimate.intervalUnavailable??`Its ${estimate.level}% interval was not computed.`}`));
    else if(estimate.name==='odds ratio, matched sets')
      // OVER SETS OF ONE CASE AND SEVERAL CONTROLS (item 28): each set a stratum of its own.
      text+=`\n\n**${estimate.reportedAs??estimate.name}**, ${estimate.method}, over the sets of ${result.matched?.column??'the matched sets'}: `
        +`in set $i$, of $n_i$ people, $a_i$ is 1 where the case was exposed, $b_i$ the controls exposed, $c_i = 1 - a_i$ and $d_i$ the `
        +`controls not exposed:`
        +`\n\n$$\\mathrm{OR_{sets}} = \\frac{\\sum_i a_i d_i / n_i}{\\sum_i b_i c_i / n_i}$$`
        +(estimate.unavailable?`\n\nNot computed: ${estimate.unavailable}`
          :`\n\n$$= ${round(estimate.value??0,2)}`
            +(estimate.lower!==null&&estimate.upper!==null
              ?`, \\quad ${round(estimate.lower,2)} \\text{ to } ${round(estimate.upper,2)} \\quad (${estimate.level}\\%)$$`
              :`$$ ${estimate.intervalUnavailable??`Its ${estimate.level}% interval was not computed.`}`));
    else if(estimate.name in DIAGNOSTIC_FORMULA){
      // A TEST AGAINST ITS REFERENCE (2026-12-15): a proportion of one column or one row, and its interval.
      const f=DIAGNOSTIC_FORMULA[estimate.name as DiagnosticMeasure];
      const k=f.of==='a'?A:D,n=figure(f.over==='a+c'?a+c:f.over==='b+d'?b+d:f.over==='a+b'?a+b:c+d);
      text+=`\n\n**${estimate.name}**, ${estimate.method} interval:`
        +`\n\n$$\\mathrm{${f.symbol}} = \\frac{${f.of}}{${f.over}} = \\frac{${k}}{${n}}`
        +(estimate.value===null?`$$\n\nNot computed: ${estimate.unavailable??''}`
          :estimate.lower!==null&&estimate.upper!==null
            ?` = ${round(estimate.value,4)}, \\quad ${round(estimate.lower,4)} \\text{ to } ${round(estimate.upper,4)} \\quad (${estimate.level}\\%)$$`
            :` = ${round(estimate.value,4)}$$ ${estimate.intervalUnavailable??'Its interval was not computed.'}`);
    }
    else if(estimate.name==='odds ratio, conditional MLE')
      // AN EXACT ESTIMATE HAS NO CLOSED FORM: what it solves is written, and its value and bounds stated. psi is the
      // ratio sought, the expected a taken under the noncentral hypergeometric distribution with these margins.
      text+=`\n\n**${estimate.reportedAs??estimate.name}**, ${estimate.method} interval:`
        +`\n\n$$\\mathrm{OR_{\\mathrm{MLE}}}: \\; \\mathrm{E}[a \\mid a+b,\\, c+d,\\, a+c;\\, \\psi] = a$$`
        +(estimate.unavailable?`\n\nNot computed: ${estimate.unavailable}`
          :estimate.lower===null
            ?`\n\n$$= ${round(estimate.value??0,2)}$$ ${estimate.intervalUnavailable??'Its interval was not computed.'}`
            :`\n\n$$= ${round(estimate.value??0,2)}, \\quad ${round(estimate.lower,2)} \\text{ to } `
              +`${estimate.upper===null?'\\infty':round(estimate.upper,2)} \\quad (${estimate.level}\\%)$$`);
    // THE SAME ARITHMETIC UNDER ITS OWN SYMBOL, so a prevalence ratio is not written as an RR.
    if(estimate.reportedAs)text=text.slice(0,before)+text.slice(before)
      .split(`\\mathrm{${SYMBOL[estimate.name]}}`).join(`\\mathrm{${SYMBOL[estimate.reportedAs]}}`);
  }

  // THE TESTS (experiment 237, step 1), in the same letters, with n the four cells together. The chi-squares share a
  // denominator, the product of the four margins; each p is a chi-square's on one degree of freedom.
  const tests=(result.tests??[]).filter(test=>!test.unavailable);
  if(tests.length){
    const margins='(a+b)(c+d)(a+c)(b+d)';
    // BY THE TEST'S NAME, NOT ITS METHOD (Copilot's review of PR #16): the Mantel-Haenszel chi-square across strata shares
    // its method with the one-table test and is computed over the strata, each with its own letters, as the kernel's
    // stratified_mh_chi_square is. Both corrections stop at zero, as the kernel's do.
    const across=`\\sum_i \\frac{a_i d_i - b_i c_i}{n_i}`,
      variance=`\\sum_i \\frac{(a_i+b_i)(c_i+d_i)(a_i+c_i)(b_i+d_i)}{n_i^2(n_i-1)}`;
    const FORMULA:Record<string,string>={
      'chi-square, uncorrected':`\\chi^2 = \\frac{n(ad-bc)^2}{${margins}}`,
      'chi-square, Mantel-Haenszel':`\\chi^2_{\\mathrm{MH}} = \\frac{(n-1)(ad-bc)^2}{${margins}}`,
      'chi-square, corrected':`\\chi^2_{\\mathrm{Yates}} = \\frac{n\\left(\\max\\left(0,\\, \\lvert ad-bc\\rvert - n/2\\right)\\right)^2}{${margins}}`,
      'chi-square, Mantel-Haenszel, across strata':`\\chi^2_{\\mathrm{MH}} = \\frac{\\left(${across}\\right)^2}{${variance}}`,
      'chi-square, Mantel-Haenszel, across strata, corrected':
        `\\chi^2_{\\mathrm{MH}} = \\frac{\\left(\\max\\left(0,\\, \\left\\lvert ${across} \\right\\rvert - \\tfrac{1}{2}\\right)\\right)^2}{${variance}}`};
    text+=`\n\nThe tests against no association, with $n = a+b+c+d = ${said(a+b+c+d)}$:`;
    for(const test of tests){
      used.push(test.method);
      const p=(v:number)=>v<0.0001?'< 0.0001':`= ${v.toFixed(4)}`;
      const ps=[test.oneTailed===null?'':`one-tailed $p ${p(test.oneTailed)}$`,
        test.twoTailed===null?'':`two-tailed $p ${p(test.twoTailed)}$`].filter(Boolean).join(', ');
      text+=FORMULA[test.name]
        ?`\n\n**${test.name}**, ${test.method}:\n\n$$${FORMULA[test.name]} = ${round(test.statistic??0,2)}$$\n\n${ps}.`
        :`\n\n**${test.name}**, ${test.method}: ${ps}.`;
    }
    // EACH EXACT TEST AS THE KERNEL COMPUTES IT (Copilot's review of PR #16): the mid-P reported is one-tailed, the smaller
    // tail with this table's own probability at half, not the two-tailed ranking Fisher's two-tailed p uses; at (3,1,1,3)
    // that ranking would give 0.3714 where 0.1286 is reported. The matched tests are binomial, over the discordant pairs.
    const has=(method:string)=>tests.some(t=>t.method===method);
    if(has('Fisher exact')||has('mid-P exact'))
      text+=`\n\nThe exact tests read the tables sharing these margins, each with its hypergeometric probability. `
        +(has('Fisher exact')?`Fisher's one-tailed p is the smaller tail: the tables with $a$ at most this one's, or at least, `
          +`whichever sums to less. Fisher's two-tailed p sums every table as probable as this one or less. `:'')
        +(has('mid-P exact')?`The mid-P p is one-tailed: the smaller tail again, with this table's own probability counted at half.`:'');
    if(has('exact binomial, discordant pairs')||has('mid-P exact, discordant pairs'))
      text+=`\n\nOver the matched pairs the exact tests are binomial, on the discordant pairs alone: with $n = b + c$ of them, `
        +`each as likely to go either way, the two-sided p is twice the smaller tail of $b$, at most 1; the mid-P p counts `
        +`the probability of that smaller count itself at half.`;
  }
  const left=[...(result.reading?.withheld??[]),...(result.reading?.notEstimable??[])];
  if(left.length)text+=`\n\nNot reported under this design: ${left.join(', ')}.`;
  if(result.reading?.design===null)text+=`\n\nNo study design was connected, so these measures `
    +`are named by their arithmetic and not by what they measure.`;
  text+=impactLines(result);
  if(result.survey)text+=`\n\n${result.survey.sentence}`;
  else if(result.surveyNotEstimated)text+=`\n\n${result.surveyNotEstimated}`;
  if(result.strataLeftOut.length)
    text+=`\n\nThis table also holds `
      +`${result.strataLeftOut.map(v=>`"${v}"`).join(', ')} in ${exposureColumn}, which is in `
      +`neither group, so the letters above total ${said(result.total)} and not the table.`;
  text+=references(used);
  return {kind:'machined',id:`${nodeId}:equation`,section:'Methods',fn:'method',text,nodeId,
    cites:[...new Set(used)]};
}

/** THE NOTE, AS N3, for the receipt that already asserts the computation.
 *
 *  `relate-table.ts` has emitted its machined notes into its own receipt since 0.3.0, as
 *  `fw:machinedNote [ a fw:MachinedNote; fw:noteSection ...; fw:noteText ... ]`, and three more
 *  producers that did not would leave one widget's write-up prose in the graph and three
 *  widgets' outside it. The terms are `runtime.ttl`'s and already declared; nothing is coined
 *  here.
 *
 *  THE LATEX IS INSIDE `fw:noteText` AND IS NOT A SECOND PROPERTY. A note's text is what it says,
 *  and the formula is part of the sentence rather than an annotation on it -- which is the same
 *  reason the markup is markdown: what is stored is what was written. A reader wanting the
 *  formulas alone has `equationsIn`, which reads them back out of the text rather than needing
 *  them stored twice where the two copies could disagree. */
export function machinedNoteFacts(subject:string,notes:readonly MachinedNote[]):string{
  const quote=(value:string)=>JSON.stringify(value);
  // STANDALONE STATEMENTS, not a clause appended to the entity's own. `relate-table.ts` builds
  // its clause before the full stop that closes its one statement; these three receipts close
  // theirs before this runs -- `rate` emits a statement per group -- so a `;` continuation would
  // be appended after a `.` and the receipt would not parse. A separate triple with the same
  // predicate says the same thing and does not depend on where the caller stopped writing.
  // THE FUNCTION AND THE METHODS TRAVEL WITH THE NOTE, added 2026-10-30 so the shapes in
  // ontology/shapes/write-up.ttl have something to hold a receipt to. `fw:noteFunction` had been
  // named in an ontology comment since 2026-10-29 and declared nowhere, and the works a note
  // cited could only be recovered by matching its prose -- which breaks the first time a venue
  // changes citation style.
  const citation=(method:string):string=>{
    const rendered=renderMethodCitation(method);
    const uncited=METHOD_REFERENCES[method]?.uncited;
    // EITHER a reference OR the reason there is none, never neither and never both, which is
    // what `fw:MethodCitationShape` holds this to. The fallback is a sentence rather than
    // silence, for the reason `references()` prints one.
    const stated=rendered
      ?`fw:methodReference ${quote(rendered)}`
      :`fw:methodUncited ${quote(uncited||'No source has been read for this method.')}`;
    return `fw:citesMethod [ a fw:MethodCitation; fw:methodName ${quote(method)}; ${stated} ]`;
  };
  return notes.map(note=>`${subject} fw:machinedNote [ a fw:MachinedNote; `
    +`fw:noteSection ${quote(note.section)}; `
    +(note.fn?`fw:noteFunction ${quote(note.fn)}; `:'')
    +[...new Set(note.cites||[])].map(method=>`${citation(method)}; `).join('')
    +`fw:noteText ${quote(note.text)} ].\n`).join('');
}

/** THE NOTE THE SPACE-TIME SCAN MACHINES (experiment 200, Detect): the expected count and the score as Kulldorff and
 *  others define them, instantiated on the most likely cluster, and how its p-value was found. */
export function scanEquationNote(r:import('./space-time-scan.js').ScanResult,nodeId:string,dateField:string,
  limits:{maxCaseShare:number;maxTimeShare:number;maxRadiusKm?:number}):MachinedNote|null{
  const top=r.clusters[0];
  if(!top)return null;
  const n=r.totals.cases;
  const text=`Cases were scanned for clusters in place and time with the space-time permutation scan statistic, by ${r.period.unit} `
    +`of ${dateField}, ${r.period.start} to ${r.period.end}: ${said(n)} cases at ${said(r.totals.places)} places. For a circle of places $Z$ `
    +`and a run of ${r.period.unit}s $T$, the cases expected if place and time were unrelated are the circle's cases over the whole `
    +`period times the run's cases everywhere, over all cases:`
    +`\n\n$$\\mu = \\frac{C_{Z}\\,C_{T}}{N}$$\n\n`
    +`and the circle and run are scored by the log likelihood ratio, where $c$ cases are observed, $c > \\mu$:`
    +`\n\n$$\\log \\mathrm{LR} = c \\ln\\frac{c}{\\mu} + (N - c) \\ln\\frac{N - c}{N - \\mu}$$\n\n`
    +`The most likely cluster, ${top.start} to ${top.end} at ${said(top.places.length)} ${top.places.length===1?'place':'places'}, held `
    +`${said(top.observed)} cases where ${round(top.expected,2)} were expected:`
    +`\n\n$$${figure(top.observed)} \\ln\\frac{${figure(top.observed)}}{${round(top.expected,4)}} + ${figure(n-top.observed)} \\ln\\frac{${figure(n-top.observed)}}{${round(n-top.expected,4)}} = ${round(top.llr,3)}$$\n\n`
    +`Its p-value, ${round(top.pValue,3)}, is the share of ${said(r.replications)} shuffles of the dates across the cases, plus one, `
    +`whose highest score anywhere was at least as high (random stream ${r.randomStream}, seed ${r.seed}). Circles held at most `
    +`${Math.round(limits.maxCaseShare*100)}% of the cases${limits.maxRadiusKm?` within ${limits.maxRadiusKm} km`:''} and runs were at most `
    +`${r.longestRunUnits} ${r.period.unit}s long${limits.maxCaseShare===0.5&&limits.maxTimeShare===0.5&&!limits.maxRadiusKm?', SaTScan\u2019s defaults':''}.`;
  return {kind:'machined',id:`${nodeId}:equation`,section:'Methods',fn:'method',text,nodeId,cites:['space-time permutation']};
}

/** THE REPLAY'S NOTE: the same statistic, prospectively, once a day; and what a daily look does to the p-value. */
export function replayEquationNote(r:import('./space-time-scan.js').ScanReplay,nodeId:string,dateField:string):MachinedNote{
  const at=r.firstAt['0.05'];
  const text=`The outbreak was replayed day by day with the prospective space-time permutation scan statistic: each day, on the `
    +`cases with a ${dateField} up to that day, only runs ending that day were scored, with the expected count and log likelihood `
    +`ratio of the retrospective scan. `
    +(at?`The most likely cluster first had a p-value at or under 0.05 on ${at}.`:`On no day did the most likely cluster have a p-value at or under 0.05.`)
    +` Each day's p-value is from ${said(r.replications)} shuffles of the dates (seed ${r.seed}) and is that day's alone: `
    +`looking every day raises the chance of a false alarm, which was not corrected for. Cases are counted on the day of their `
    +`${dateField}, not the day they were reported.`;
  return {kind:'machined',id:`${nodeId}:equation`,section:'Methods',fn:'method',text,nodeId,cites:['space-time permutation']};
}
