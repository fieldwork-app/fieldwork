/** THE TWO-BY-TWO AS AN EPIDEMIOLOGIST READS IT, in its own markup.
 *
 *  The practitioner, 2026-10-31: *"So a 2x2 table is not a table in the data sense, but a table to
 *  represent an epidemiology tool complete with its standard formatting that epidemiologists
 *  understand."* [153](../docs/experiments/153-a-two-by-two-is-not-a-table.md) records the
 *  distinction and what modelling it as a data table cost: `two_by_two` declares `output:'table'`
 *  and fed a generic `table_output`, so the figure showed four bare counts while `caseTotal`,
 *  `nonCaseTotal`, `total`, `riskExposed` and `riskUnexposed` reached no surface anywhere, and the
 *  three estimates reached one -- as typeset mathematics inside the Methods note.
 *
 *  WHY THIS IS NOT A `TableView`. The letters have to sit ON the cells, and a `TableView` row is a
 *  map of column name to value: there is nowhere to put $a$ that is not either a second column or
 *  a string like `"a 844"`, and the second loses the number. Putting the instrument through the
 *  generic table path is the category error that produced the defect, so this draws its own.
 *
 *  THE LETTERS ARE THE JOIN, which is the whole reason for them. `equations.ts` writes every
 *  formula in $a$, $b$, $c$ and $d$ and justified carrying no table of its own on the grounds that
 *  the letters were "prose about the letters rather than a second rendering of the table the node
 *  already draws" -- while the table the node drew had neither letters nor margins. With both
 *  present, $\mathrm{RR} = (a/(a+b))/(c/(c+d))$ is checkable against cells a reader can see, which
 *  is the unit the practitioner asked for: the complete table, the equations, the substitutions.
 *
 *  OPTION A OF 153, TAKEN DELIBERATELY AND NOT SETTLING THE QUESTION. This draws whenever a value
 *  carries a `twoByTwo`, which leaves the port as `table` and breaks no wiring -- the arrangement
 *  `rate` and `case_series` already use for their charts. 153's Option B, a port and an output
 *  widget of its own, stays open; nothing here forecloses it, because this reads the result rather
 *  than the port.
 *
 *  Every number drawn here was computed by `computeTwoByTwo` and is reported, never recomputed:
 *  a second arithmetic for the same quantity is how two surfaces come to disagree.
 */
import type {Escape} from './types.js';
import type {TwoByTwoResult,TwoByTwoTest} from './two-by-two.js';
import {twoByTwoGrid,twoByTwoEstimateRows,SMALL_CELL} from './two-by-two.js';
import {exactQuantileWords} from './rate.js';
import {isRateLayout,rateTableMarkup,type RateTwoByTwoResult} from './two-by-two-rates.js';

const count=(value:number):string=>value.toLocaleString('en-US');

/** Enough digits to tell two risks apart without implying precision nobody has. A risk of 0.00503
 *  against 0.00094 needs five; rounding to two would print 0.01 and 0.00 and lose the comparison
 *  the whole table exists to make. */
const estimateValue=(value:number|null):string=>
  value===null?'—'
  :Math.abs(value)>=1?value.toLocaleString('en-US',{maximumFractionDigits:2})
  :value.toLocaleString('en-US',{maximumFractionDigits:5});

/** A cell: its letter above, its count below. The letter is marked up separately so a stylesheet
 *  can set it apart and a reader can still select the number on its own. */
const cell=(letter:string,value:number,esc:Escape,kind:'cell'|'margin'|'total'):string=>
  `<td class="tbt-${kind}"><span class="tbt-letter">${esc(letter)}</span>`
  +`<span class="tbt-value">${esc(count(value))}</span></td>`;

/** THE COMPLETE TABLE: four cells, four margins, and the total of the two named groups.
 *
 *  `N` is the two groups and not the source table, which is what `strataLeftOut` warns about and
 *  what putting it on the figure makes checkable -- South London's N is 186,787 against a table
 *  totalling 486,936, and a reader who cannot see N cannot notice the difference. */
export function twoByTwoTableMarkup(result:TwoByTwoResult,esc:Escape):string{
  const g=twoByTwoGrid(result);
  const head=[g.exposureColumn,...g.columnLabels,'Total']
    .map(name=>`<th scope="col">${esc(name)}</th>`).join('');
  const bodyRow=(index:0|1):string=>
    `<tr><th scope="row">${esc(g.rowLabels[index])}</th>`
    +cell(g.cells[index][0].letter,g.cells[index][0].value,esc,'cell')
    +cell(g.cells[index][1].letter,g.cells[index][1].value,esc,'cell')
    +cell(g.rowTotals[index].expression,g.rowTotals[index].value,esc,'margin')
    +`</tr>`;
  return `<table class="two-by-two"><thead><tr>${head}</tr></thead><tbody>`
    +bodyRow(0)+bodyRow(1)
    +`<tr class="tbt-margins"><th scope="row">Total</th>`
    +cell(g.columnTotals[0].expression,g.columnTotals[0].value,esc,'margin')
    +cell(g.columnTotals[1].expression,g.columnTotals[1].value,esc,'margin')
    +cell(g.total.expression,g.total.value,esc,'total')
    +`</tr></tbody></table>`;
}

/** THE ESTIMATES, EACH WITH ITS INTERVAL AND THE METHOD THAT PRODUCED IT.
 *
 *  The practitioner, 2026-10-31: *"And confidence intervals are reported where needed. Certain
 *  journals will even require them."* Reported rather than computed: `computeTwoByTwo` already
 *  returns the interval at the level the step declared, and `INTERVAL_LEVELS` offers 90, 95 and
 *  99, so the level is printed rather than assumed to be 95.
 *
 *  AN ESTIMATE WITHOUT AN INTERVAL SAYS WHY. `unavailable` carries the reason -- a zero cell
 *  leaves a log interval undefined -- and printing a blank there would read as "no effect" rather
 *  than "not computable", which is the distinction every absence in this project is held to.
 *
 *  THE METHOD IS NAMED BESIDE THE NUMBER, not relegated to a note. Katz log and Wald log give
 *  different bounds on the same cells, and an interval whose method a reader cannot see is an
 *  interval they cannot check. The works themselves are in References -- 151's ruling, and 152's.
 */
export function twoByTwoEstimatesMarkup(result:TwoByTwoResult|RateTwoByTwoResult,esc:Escape):string{
  const rows=twoByTwoEstimateRows(result).map(row=>{
    const interval=row.interval
      ?`${esc(estimateValue(row.interval.lower))} to ${esc(estimateValue(row.interval.upper))}`
      :`<span class="tbt-absent" title="not computable, not zero">${esc(row.unavailable
        ||'No interval.')}</span>`;
    const level=row.interval?`${row.interval.level}%`:'';
    return `<tr><th scope="row">${esc(row.name)}</th>`
      +`<td class="tbt-value">${esc(estimateValue(row.value))}</td>`
      +`<td class="tbt-interval">${interval}</td>`
      +`<td class="tbt-level">${esc(level)}</td>`
      +`<td class="tbt-method">${esc(row.method)}${row.exactQuantile?`<span class="tbt-quantile" data-exact-quantile>`
        +`${esc(exactQuantileWords(row.exactQuantile,estimateValue))}</span>`:''}</td></tr>`;
  }).join('');
  return `<table class="two-by-two-estimates"><thead><tr>`
    +`<th scope="col">Estimate</th><th scope="col">Value</th>`
    +`<th scope="col">Confidence interval</th><th scope="col">Level</th>`
    +`<th scope="col">Method</th></tr></thead><tbody>${rows}</tbody></table>`;
}

/** A p value to four places, and below 0.0001 as that bound: Snow's chi-square has a p with dozens of zeros, and a
 *  run of them says nothing a bound does not. */
export const pValueText=(p:number|null):string=>p===null?'—':p<0.0001?'< 0.0001':p.toFixed(4);
const statisticText=(value:number|null):string=>value===null?'—':value.toLocaleString('en-US',{maximumFractionDigits:value>=1?2:4});

/** THE TESTS, under the estimates (experiment 237, step 1): each statistic, its p values, and its method by name. */
export function twoByTwoTestsMarkup(tests:readonly TwoByTwoTest[],esc:Escape):string{
  const rows=tests.map(test=>test.unavailable
    ?`<tr><th scope="row">${esc(test.name)}</th><td colspan="3"><span class="tbt-absent" title="not computable, not zero">`
      +`${esc(test.unavailable)}</span></td><td class="tbt-method">${esc(test.method)}</td></tr>`
    :`<tr><th scope="row">${esc(test.name)}</th><td class="tbt-value">${esc(statisticText(test.statistic))}</td>`
      +`<td class="tbt-value">${esc(pValueText(test.oneTailed))}</td><td class="tbt-value">${esc(pValueText(test.twoTailed))}</td>`
      +`<td class="tbt-method">${esc(test.method)}</td></tr>`).join('');
  return `<table class="two-by-two-tests"><thead><tr>`
    +`<th scope="col">Test</th><th scope="col">Chi-square</th><th scope="col">p, one-tailed</th>`
    +`<th scope="col">p, two-tailed</th><th scope="col">Method</th></tr></thead><tbody>${rows}</tbody></table>`;
}

/** THE TESTS, FOLDED UNDER THE ESTIMATES (0.212 item 1; experiment 237): closed, so the estimates and their intervals
 *  are what the eye meets, and no p value stands above them. Where the smallest expected count is under 5 the label
 *  itself says Fisher's exact test applies. The receipt and the Methods note carry every test as before. */
function testsFold(result:TwoByTwoResult,esc:Escape):string{
  const smallest=result.expected?Math.min(...result.expected):null;
  const label='Statistical tests'+(smallest!==null&&smallest<SMALL_CELL?`: the smallest expected count is under ${SMALL_CELL}, so Fisher’s exact test applies`:'');
  return `<details class="two-by-two-tests-fold" data-tests><summary>${esc(label)}</summary>${twoByTwoTestsMarkup(result.tests!,esc)}</details>`;
}

/** THE STRATA (experiment 237, step 2): each stratum's four cells and its own odds and risk ratios, under the crude table. */
export function twoByTwoStrataMarkup(result:TwoByTwoResult,esc:Escape):string{
  const s=result.strata;if(!s)return '';
  const ratio=(v:number|null)=>v===null?'<span class="tbt-absent" title="a cell it divides by is zero">—</span>':esc(estimateValue(v));
  // EACH STRATUM'S RATIOS AS THE DESIGN REPORTS THE CRUDE ONES (Copilot's review of PR #16): a column only where the
  // crude measure is reported, and under its name there; no risk ratio under case-control.
  const shown=(name:string)=>result.estimates.find(e=>e.name===name);
  const columns=([['odds ratio','oddsRatio'],['risk ratio','riskRatio']] as const).flatMap(([name,key])=>{const e=shown(name);
    return e?[{label:e.reportedAs??e.name,key}]:[];});
  return `<table class="two-by-two-strata"><caption>By ${esc(s.column)}: ${s.strata.length} strata, ${s.informative} informative</caption>`
    +`<thead><tr><th scope="col">${esc(s.column)}</th><th scope="col">a</th><th scope="col">b</th><th scope="col">c</th>`
    +`<th scope="col">d</th>${columns.map(c=>`<th scope="col">${esc(c.label)}</th>`).join('')}</tr></thead><tbody>`
    +s.strata.map(x=>`<tr><th scope="row">${esc(x.value)}</th>`
      +[x.cells.exposedCases,x.cells.exposedNonCases,x.cells.unexposedCases,x.cells.unexposedNonCases].map(n=>`<td class="tbt-value">${count(n)}</td>`).join('')
      +columns.map(c=>`<td class="tbt-value">${ratio(x[c.key])}</td>`).join('')+`</tr>`).join('')
    +`</tbody></table>`;
}

/** THE PAIRS (experiment 237, step 3): the case's exposure against the control's, pair by pair. */
export function twoByTwoPairsMarkup(result:TwoByTwoResult,esc:Escape):string{
  const m=result.matched;if(!m)return '';
  const {exposed,unexposed}=result.request;
  // SETS WITH MORE THAN ONE CONTROL (item 28): by how many controls each holds, the case's exposure and the controls'.
  if(m.shape==='sets'){
    const sizes=Object.keys(m.byControls).map(Number).sort((a,b)=>a-b);
    const shapes=m.shapes,of=(k:number,pick:(s:typeof shapes[number])=>number)=>shapes.filter(s=>s.controls===k).reduce((t,s)=>t+pick(s),0);
    return `<table class="two-by-two-strata two-by-two-pairs"><caption>Sets by ${esc(m.column)}: ${count(m.included)} of ${count(m.sets)} sets, one case each</caption>`
      +`<thead><tr><th scope="col">controls in the set</th><th scope="col">sets</th><th scope="col">case ${esc(exposed)}</th>`
      +`<th scope="col">controls ${esc(exposed)}</th><th scope="col">controls ${esc(unexposed)}</th></tr></thead><tbody>`
      +sizes.map(k=>`<tr><th scope="row">${k}</th><td class="tbt-value">${count(m.byControls[k]!)}</td>`
        +`<td class="tbt-value">${count(of(k,s=>s.caseExposed?s.count:0))}</td>`
        +`<td class="tbt-value">${count(of(k,s=>s.exposedControls*s.count))}</td>`
        +`<td class="tbt-value">${count(of(k,s=>(s.controls-s.exposedControls)*s.count))}</td></tr>`).join('')
      +`</tbody></table>`;
  }
  return `<table class="two-by-two-strata two-by-two-pairs"><caption>Pairs by ${esc(m.column)}: ${count(m.included)} of ${count(m.sets)} sets</caption>`
    +`<thead><tr><th scope="col">case</th><th scope="col">control ${esc(exposed)}</th><th scope="col">control ${esc(unexposed)}</th></tr></thead><tbody>`
    +`<tr><th scope="row">${esc(exposed)}</th><td class="tbt-value">${count(m.pairs.both)}</td><td class="tbt-value">${count(m.pairs.caseOnly)}</td></tr>`
    +`<tr><th scope="row">${esc(unexposed)}</th><td class="tbt-value">${count(m.pairs.controlOnly)}</td><td class="tbt-value">${count(m.pairs.neither)}</td></tr>`
    +`</tbody></table>`;
}

/** WHAT THE CONTRAST MEANS FOR THE CASES (fepi-2): the share of cases exposed, and the fractions the reported ratio
 *  gives, each with its formula. Where no fraction is read, the reason is said in their place. */
export function twoByTwoImpactMarkup(result:TwoByTwoResult,esc:Escape):string{
  const i=result.impact;if(!i)return '';
  const pct=(v:number|null)=>v===null?'—':`${(100*v).toFixed(1)}%`;
  const rows=(i.casesExposed===null?'':`<tr><th scope="row">cases exposed</th><td class="tbt-value">${esc(pct(i.casesExposed))}</td>`
      +`<td class="tbt-interval"></td><td class="tbt-method">a / (a + c)</td></tr>`)
    +i.measures.map(m=>`<tr><th scope="row">${esc(m.name)}</th><td class="tbt-value">${esc(pct(m.value))}</td>`
      +`<td class="tbt-interval">${m.lower!==null&&m.upper!==null?`${esc(pct(m.lower))} to ${esc(pct(m.upper))}`
          +(!m.carriedFromRatio?` <span class="tbt-quantile" data-impact-interval-method>(${esc(m.intervalMethod)})</span>`:'')
        :`<span class="tbt-absent">${esc(m.intervalUnavailable??'No interval.')}</span>`}</td>`
      +`<td class="tbt-method">${esc(m.method)}</td></tr>`).join('');
  const screening=i.screeningUnavailable?`<tr><th scope="row">vaccine effectiveness, screening method</th><td colspan="3" data-impact-unavailable>${esc(i.screeningUnavailable)}</td></tr>`:'';
  return `<table class="two-by-two-impact" data-impact><caption>What it means for the cases</caption><thead><tr>`
    +`<th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Confidence interval</th><th scope="col">Formula</th></tr></thead>`
    +`<tbody>${rows}${screening}</tbody></table>`
    +(i.unavailable?`<p class="tbt-warning muted" data-impact-unavailable>${esc(i.unavailable)}</p>`:'');
}

/** THE LEVELS IN ORDER OF SCORE, AND THE CHI-SQUARE FOR TREND (fepi-2). */
export function twoByTwoTrendMarkup(result:TwoByTwoResult,esc:Escape):string{
  const t=result.trend;if(!t)return '';
  const {caseValue,nonCaseValue}=result.request;
  const ratioName=result.reading?.design===null?'cross-product ratio':'odds ratio';
  const reference=t.levels[0]?.value??'';
  return `<table class="two-by-two-trend" data-trend><caption>Dose-response over ${esc(t.column)}: ${t.levels.length} levels</caption>`
    +`<thead><tr><th scope="col">${esc(t.column)}</th><th scope="col">score</th><th scope="col">${esc(caseValue)}</th>`
    +`<th scope="col">${esc(nonCaseValue)}</th><th scope="col">${esc(ratioName)} against ${esc(reference)}</th></tr></thead><tbody>`
    +t.levels.map(l=>`<tr><th scope="row">${esc(l.value)}</th><td class="tbt-value">${esc(String(l.score))}</td>`
      +`<td class="tbt-value">${count(l.cases)}</td><td class="tbt-value">${count(l.nonCases)}</td>`
      +`<td class="tbt-value">${l.oddsRatio===null?'<span class="tbt-absent" title="a cell it divides by is zero">—</span>':esc(estimateValue(l.oddsRatio))}</td></tr>`).join('')
    +`</tbody></table>`
    +(t.chiSquare!==null
      ?`<p class="tbt-trend" data-trend-test>Chi-square for linear trend (extended Mantel-Haenszel): ${esc(statisticText(t.chiSquare))}, `
        +`p ${esc(pValueText(t.p))} on 1 degree of freedom.</p>`
      :`<p class="tbt-warning muted" data-trend-test>${esc(t.unavailable??'')}</p>`);
}

/** Said wherever the measures carry neutral names, so the names read as a state and not a style. */
export const NO_DESIGN='No study design is connected, so these measures are named by their arithmetic.';
/** What to do about it, which only the application needs: a draft does not print it (2026-11-19). */
export const NO_DESIGN_ACTION='Connect a study design to say what they measure.';

/** The instrument whole: the table, then the estimates, then whatever the computation warned
 *  about. The warnings are drawn rather than dropped because the one that matters most here --
 *  a stratum left out of the comparison -- is what makes N smaller than the table it came from. */
export function twoByTwoMarkup(result:TwoByTwoResult|RateTwoByTwoResult,esc:Escape,
  declared?:{design:string;unitOfAnalysis:string;sentence:string},unit?:string):string{
  const warnings=result.warnings.length
    ?`<p class="tbt-warning muted">${result.warnings.map(w=>esc(w)).join(' ')}</p>`:'';
  // THE DECLARED DESIGN, ABOVE THE NUMBERS RATHER THAN UNDER THEM. What a measure MEANS depends
  // on it -- a/(a+b) is a risk in a cohort, a prevalence in a cross-sectional survey and not a
  // quantity at all under case-control sampling -- so a reader needs it before they read the
  // cells, not after. Absent where nothing was declared: an undeclared design is not a cohort,
  // and a figure asserting one nobody chose would be worse than a figure asserting none.
  // WHAT THE CELLS COUNT, beside the design. This is the determinism failure the study-design
  // audit records: South London carries a rate ratio of 8.40 on HOUSES and a risk ratio of 5.35
  // on PEOPLE, both correct, and in the letters one computation took a+b as houses and the other
  // as people with nothing on either figure saying so. A letter is only as determinate as the
  // subject it counts, so the subject is printed where the letters are.
  const counts=unit?`<span class="tbt-unit">cells count ${esc(unit)}</span>`:'';
  const design=declared
    ?`<p class="tbt-design"><b>${esc(declared.design)}</b> \u00b7 unit of analysis: `
      +`${esc(declared.unitOfAnalysis)}${counts?' \u00b7 ':''}${counts}</p>`
    :(counts?`<p class="tbt-design">${counts}</p>`:'');
  const left=[...(result.reading?.withheld??[]),...(result.reading?.notEstimable??[])];
  const reported=result.estimates.length?twoByTwoEstimatesMarkup(result,esc)
    :`<p class="tbt-warning muted">No measure is reported under this design.</p>`;
  return `<div class="two-by-two-figure" data-figure="two-by-two">`
    +design
    // THE RATE LAYOUT HAS ITS OWN TABLE: events, units at risk and the rate, in a1, n1, a0, n0. Experiment 161, step 6.
    +(isRateLayout(result)?rateTableMarkup(result,esc):twoByTwoTableMarkup(result,esc)+twoByTwoStrataMarkup(result as TwoByTwoResult,esc)+twoByTwoPairsMarkup(result as TwoByTwoResult,esc))
    +reported
    +(isRateLayout(result)?'':twoByTwoImpactMarkup(result as TwoByTwoResult,esc)+twoByTwoTrendMarkup(result as TwoByTwoResult,esc))
    +(!isRateLayout(result)&&result.tests?.length?testsFold(result as TwoByTwoResult,esc):'')
    +(left.length?`<p class="tbt-warning muted">Not reported: ${esc(left.join(', '))}.</p>`:'')
    +(result.reading?.design===null&&!isRateLayout(result)?`<p class="tbt-warning muted" data-no-design>${esc(NO_DESIGN)} <span class="ui-only">${esc(NO_DESIGN_ACTION)}</span></p>`:'')
    +warnings
    +`</div>`;
}
