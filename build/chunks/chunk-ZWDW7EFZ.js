import{b as F}from"./chunk-OMQFLRRW.js";import{h as j}from"./chunk-NFLCAI7Q.js";var U={"Katz log":{published:"1978",citation:{type:"article",authors:[{family:"Katz",given:"D"},{family:"Baptista",given:"J"},{family:"Azen",given:"S P"},{family:"Pike",given:"M C"}],title:"Obtaining confidence intervals for the risk ratio in cohort studies",container:"Biometrics",volume:"34",issue:"3",pages:"469-474",doi:"10.2307/2530610"}},"Wald log":{published:"1955",citation:{type:"article",authors:[{family:"Woolf",given:"B"}],title:"On estimating the relation between blood group and disease",container:"Annals of Human Genetics",volume:"19",issue:"4",pages:"251-253",doi:"10.1111/j.1469-1809.1955.tb01348.x"}},"Pearson chi-square":{published:"1900",citation:{type:"article",authors:[{family:"Pearson",given:"K"}],title:"On the criterion that a given system of deviations from the probable in the case of a correlated system of variables is such that it can be reasonably supposed to have arisen from random sampling",container:"The London, Edinburgh, and Dublin Philosophical Magazine and Journal of Science",volume:"50",issue:"302",pages:"157-175",doi:"10.1080/14786440009463897"}},"Mantel-Haenszel chi-square":{published:"1959",citation:{type:"article",authors:[{family:"Mantel",given:"N"},{family:"Haenszel",given:"W"}],title:"Statistical aspects of the analysis of data from retrospective studies of disease",container:"Journal of the National Cancer Institute",volume:"22",issue:"4",pages:"719-748",doi:"10.1093/jnci/22.4.719"}},"Yates corrected chi-square":{published:"1934",citation:{type:"article",authors:[{family:"Yates",given:"F"}],title:"Contingency tables involving small numbers and the \u03C72 test",container:"Supplement to the Journal of the Royal Statistical Society",volume:"1",issue:"2",pages:"217-235",doi:"10.2307/2983604"}},"Fisher exact":{published:"1935",citation:{type:"article",authors:[{family:"Fisher",given:"R A"}],title:"The logic of inductive inference",container:"Journal of the Royal Statistical Society",volume:"98",issue:"1",pages:"39",doi:"10.2307/2342435"}},"mid-P exact":{published:"1961",citation:{type:"article",authors:[{family:"Lancaster",given:"H O"}],title:"Significance tests in discrete distributions",container:"Journal of the American Statistical Association",volume:"56",issue:"294",pages:"223-234",doi:"10.1080/01621459.1961.10482105"}},"Robins-Breslow-Greenland":{published:"1986",citation:{type:"article",authors:[{family:"Robins",given:"J"},{family:"Breslow",given:"N"},{family:"Greenland",given:"S"}],title:"Estimators of the Mantel-Haenszel variance consistent in both sparse data and large-strata limiting models",container:"Biometrics",volume:"42",issue:"2",pages:"311",doi:"10.2307/2531052"}},"Greenland-Robins":{published:"1985",citation:{type:"article",authors:[{family:"Greenland",given:"S"},{family:"Robins",given:"J M"}],title:"Estimation of a common effect parameter from sparse follow-up data",container:"Biometrics",volume:"41",issue:"1",pages:"55",doi:"10.2307/2530643"}},"Mantel-Haenszel chi-square, corrected":{published:"1959",citation:{type:"article",authors:[{family:"Mantel",given:"N"},{family:"Haenszel",given:"W"}],title:"Statistical aspects of the analysis of data from retrospective studies of disease",container:"Journal of the National Cancer Institute",volume:"22",issue:"4",pages:"719-748",doi:"10.1093/jnci/22.4.719"}},"Breslow-Day":{published:"1980",citation:{type:"article",authors:[{family:"Breslow",given:"N E"},{family:"Day",given:"N E"}],title:"Statistical methods in cancer research. Volume I: The analysis of case-control studies",container:"IARC Scientific Publications",volume:"32",pages:"5-338"}},"Breslow-Day-Tarone":{published:"1985",citation:{type:"article",authors:[{family:"Tarone",given:"R E"}],title:"On heterogeneity tests based on efficient scores",container:"Biometrika",volume:"72",issue:"1",pages:"91-95",doi:"10.1093/biomet/72.1.91"}},McNemar:{published:"1947",citation:{type:"article",authors:[{family:"McNemar",given:"Q"}],title:"Note on the sampling error of the difference between correlated proportions or percentages",container:"Psychometrika",volume:"12",issue:"2",pages:"153-157",doi:"10.1007/BF02295996"}},"McNemar, corrected":{published:"1947",citation:{type:"article",authors:[{family:"McNemar",given:"Q"}],title:"Note on the sampling error of the difference between correlated proportions or percentages",container:"Psychometrika",volume:"12",issue:"2",pages:"153-157",doi:"10.1007/BF02295996"}},"mid-P exact, discordant pairs":{published:"1961",citation:{type:"article",authors:[{family:"Lancaster",given:"H O"}],title:"Significance tests in discrete distributions",container:"Journal of the American Statistical Association",volume:"56",issue:"294",pages:"223-234",doi:"10.1080/01621459.1961.10482105"}},"space-time permutation":{published:"2005",citation:{type:"article",authors:[{family:"Kulldorff",given:"M"},{family:"Heffernan",given:"R"},{family:"Hartman",given:"J"},{family:"Assun\xE7\xE3o",given:"R"},{family:"Mostashari",given:"F"}],title:"A space-time permutation scan statistic for disease outbreak detection",container:"PLoS Medicine",volume:"2",issue:"3",pages:"e59",doi:"10.1371/journal.pmed.0020059"}},"Wald unpooled":{citation:null,uncited:"A Wald interval on a difference of two proportions. No primary source has been read for it: the construction is standard and the implementations consulted state it without attributing it, so none is cited here rather than a plausible textbook being named."},"log-normal":{citation:null,uncited:"A log-normal interval on a ratio of two rates. No primary source has been read for it: the construction is standard and the implementations consulted state it without attributing it, so none is cited here."}},K="vancouver";function J(t){let n=U[t];if(n?.citation)return j({licence:"none-applies",published:n.published,citation:n.citation},K)}var W=t=>t.replace(/[\\{}$&#^_%~]/g,n=>n==="\\"?"\\backslash ":`\\${n}`),D=t=>`\\text{${W(t)}}`,c=(t,n=0)=>t.toLocaleString("en-US",{minimumFractionDigits:n,maximumFractionDigits:n}).replace(/,/g,"{,}"),i=(t,n)=>c(Number(t.toFixed(n)),n),d=t=>t.toLocaleString("en-US");function C(t){let n=[...new Set(t)].map(o=>J(o)?o:`${o} (no primary source read)`);return n.length?`

Method: ${n.join(", ")}. The works are in References.`:""}var H=(t,n)=>{let o=Math.abs(t.value??0)<.01?6:2;return`

$$${n}$$

$$= ${i(t.lower??0,o)} \\text{ to } ${i(t.upper??0,o)} \\quad (${t.level}\\%)$$`};function Y(t,n){let{numeratorField:o,denominatorField:s,multiplier:a,denominatorUnit:r,rateKind:$}=t.options;if(t.overallWithheld)return{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",nodeId:n,text:`Each group has its own ${$==="proportion"?"proportion":"rate"}, ${o} divided by ${s}, times ${a.toLocaleString()}, in the table this step produces. ${t.overallWithheld}`};if(t.overall===null)return null;let p=`per ${d(a)} ${F(a,r)}`,b=`The ${$==="proportion"?"proportion":"rate"} is ${o} divided by ${s}, times ${a.toLocaleString()}:

$$\\text{rate} = \\frac{${D(o)}}{${D(s)}} \\times ${c(a)}$$

Each group has its own rate, in the table this step produces. Totalled over all ${t.rows.length} of them \u2014 ${d(t.totalNumerator)} ${o} and ${d(t.totalDenominator)} ${s}:

$$\\frac{${c(t.totalNumerator)}}{${c(t.totalDenominator)}} \\times ${c(a)} = ${i(t.overall,3)}$$

That is ${i(t.overall,3)} ${p}, for the numerator over ${t.options.numeratorPeriod} against a denominator of ${t.options.denominatorVintage}. The unit is what makes this comparable or not: a ${$} per ${r} and one per anything else are different quantities even where the division looks the same.

No interval is computed here, so no method is cited: the division is arithmetic and the multiplier is a scale rather than an estimator.`;return{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:b,nodeId:n}}function I(t,n){let{exposed:o,unexposed:s,caseValue:a,unitsAtRiskValue:r,exposureColumn:$}=t.request,{exposedEvents:p,exposedUnitsAtRisk:b,unexposedEvents:v,unexposedUnitsAtRisk:R}=t.cells,y=u=>`${$} "${u}"`,f=`The rate ratio is ${o}'s rate over ${s}'s. Both rates are per ${r}, so the ratio is dimensionless. The cells, in the letters the formulas are written in:

- $a_1$ = ${d(p)} \u2014 ${y(o)}, ${a}
- $n_1$ = ${d(b)} \u2014 ${y(o)}, ${r}
- $a_0$ = ${d(v)} \u2014 ${y(s)}, ${a}
- $n_0$ = ${d(R)} \u2014 ${y(s)}, ${r}`,S=[];for(let u of t.estimates){S.push(u.method),f+=`

**${u.reportedAs??u.name}**, ${u.method}:

$$\\mathrm{RR} = \\frac{a_1 / n_1}{a_0 / n_0}$$`;let{value:_,lower:M,upper:x}=u;if(_===null||M===null||x===null){f+=`

Not computed: ${u.unavailable??""}`;continue}let N=Math.abs(Math.log(x/_))/Math.sqrt(1/p+1/v);f+=`

$$\\mathrm{RR} = \\frac{${c(p)} / ${c(b)}}{${c(v)} / ${c(R)}} = ${i(_,2)}$$

The ${u.level}% interval is computed on the log scale and transformed back, because a ratio is not symmetric about its point estimate:

$$\\exp\\left(\\ln \\mathrm{RR} \\pm z \\sqrt{\\frac{1}{a_1} + \\frac{1}{a_0}}\\right)$$

$$\\exp\\left(\\ln ${i(_,4)} \\pm ${i(N,6)} \\sqrt{\\frac{1}{${c(p)}} + \\frac{1}{${c(v)}}}\\right) = ${i(M,2)} \\text{ to } ${i(x,2)}$$`}return t.reading?.design===null&&(f+=`

No study design was connected. The rate ratio keeps its name: events over units at risk is a rate under any design, and a design decides only whether one may be reported.`),f+=`

The interval describes sampling variation in these counts alone. It is not a p-value, and nothing here adjusts for anything the two groups did not share.`+C(S),{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:f,nodeId:n,cites:[...new Set(S)]}}var E={"risk ratio":"RR","odds ratio":"OR","risk difference":"RD","prevalence ratio":"PR","prevalence odds ratio":"POR","prevalence difference":"PD","ratio of row proportions":"ratio","cross-product ratio":"cross\\ product","odds ratio, Mantel-Haenszel":"OR_{MH}","risk ratio, Mantel-Haenszel":"RR_{MH}","odds ratio, matched pairs":"OR_{pairs}","prevalence odds ratio, matched pairs":"POR_{pairs}","ratio of discordant pairs":"discordant\\ ratio","prevalence odds ratio, Mantel-Haenszel":"POR_{MH}","prevalence ratio, Mantel-Haenszel":"PR_{MH}","cross-product ratio, Mantel-Haenszel":"cross\\ product_{MH}","ratio of row proportions, Mantel-Haenszel":"ratio_{MH}","odds ratio, conditional MLE":"OR_{\\mathrm{MLE}}","prevalence odds ratio, conditional MLE":"POR_{\\mathrm{MLE}}","cross-product ratio, conditional MLE":"cross\\ product_{\\mathrm{MLE}}","difference of row proportions":"difference"},A=(t,n,o)=>`

**${t.reportedAs??t.name}**, ${t.method}:`+(t.unavailable?`

$$${n}$$

Not computed: ${t.unavailable}`:`

$$${n}$$

$$${o}$$`);function Q(t,n,o=!1){let{exposed:s,unexposed:a,caseValue:r,nonCaseValue:$,exposureColumn:p}=t.request,{exposedCases:b,exposedNonCases:v,unexposedCases:R,unexposedNonCases:y}=t.cells,f=c(b),S=c(v),u=c(R),_=c(y),M=c(t.exposedTotal),x=c(t.unexposedTotal),N=e=>`${p} "${e}"`,z=t.reading?t.reading.rowProportion:"risk";if(o){let e=`Every exposure on this step is computed from its own four cells, with these formulas. Each exposure's cells and estimates are in the step's table.

- $a$ \u2014 exposed ("${s}"), ${r}
- $b$ \u2014 exposed ("${s}"), ${$}
- $c$ \u2014 unexposed ("${a}"), ${r}
- $d$ \u2014 unexposed ("${a}"), ${$}`,g=[],T={"risk ratio":["\\mathrm{RR} = \\frac{a/(a+b)}{c/(c+d)}","\\exp\\left(\\ln \\mathrm{RR} \\pm z \\sqrt{\\tfrac{1}{a} - \\tfrac{1}{a+b} + \\tfrac{1}{c} - \\tfrac{1}{c+d}}\\right)"],"odds ratio":["\\mathrm{OR} = \\frac{ad}{bc}","\\exp\\left(\\ln \\mathrm{OR} \\pm z \\sqrt{\\tfrac{1}{a} + \\tfrac{1}{b} + \\tfrac{1}{c} + \\tfrac{1}{d}}\\right)"],"risk difference":["\\mathrm{RD} = \\frac{a}{a+b} - \\frac{c}{c+d}","\\mathrm{RD} \\pm z \\sqrt{\\frac{p_1(1-p_1)}{a+b} + \\frac{p_0(1-p_0)}{c+d}}"]};for(let m of t.estimates){let h=T[m.name];if(!h)continue;g.push(m.method);let w=`

**${m.reportedAs??m.name}**, ${m.method}:

$$${h[0]}$$

with a ${m.level}% interval

$$${h[1]}$$`;m.reportedAs&&(w=w.split(`\\mathrm{${E[m.name]}}`).join(`\\mathrm{${E[m.reportedAs]}}`)),e+=w}let k=[...t.reading?.withheld??[],...t.reading?.notEstimable??[]];return k.length&&(e+=`

Not reported under this design: ${k.join(", ")}.`),t.reading?.design===null&&(e+=`

No study design was connected, so these measures are named by their arithmetic and not by what they measure.`),e+=C(g),{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:e,nodeId:n,cites:[...new Set(g)]}}let l=`The four cells, in the letters every formula below is written in:

- $a$ = ${d(b)} \u2014 ${N(s)}, ${r}
- $b$ = ${d(v)} \u2014 ${N(s)}, ${$}
- $c$ = ${d(R)} \u2014 ${N(a)}, ${r}
- $d$ = ${d(y)} \u2014 ${N(a)}, ${$}`+(z===null?"":`

The ${z}s are $a/(a+b)$ and $c/(c+d)$:

$$\\frac{${f}}{${M}} = ${i(t.riskExposed??0,5)} \\qquad \\frac{${u}}{${x}} = ${i(t.riskUnexposed??0,5)}$$`),q=[];for(let e of t.estimates){q.push(e.method);let g=l.length;if(e.name==="risk ratio")l+=A(e,"\\mathrm{RR} = \\frac{a/(a+b)}{c/(c+d)}",`\\mathrm{RR} = \\frac{${f}/${M}}{${u}/${x}} = ${i(e.value??0,2)}`)+(e.unavailable?"":H(e,"\\exp\\left(\\ln \\mathrm{RR} \\pm z \\sqrt{\\tfrac{1}{a} - \\tfrac{1}{a+b} + \\tfrac{1}{c} - \\tfrac{1}{c+d}}\\right)"));else if(e.name==="odds ratio")l+=A(e,"\\mathrm{OR} = \\frac{ad}{bc}",`\\mathrm{OR} = \\frac{${f} \\times ${_}}{${S} \\times ${u}} = ${i(e.value??0,2)}`)+(e.unavailable?"":H(e,"\\exp\\left(\\ln \\mathrm{OR} \\pm z \\sqrt{\\tfrac{1}{a} + \\tfrac{1}{b} + \\tfrac{1}{c} + \\tfrac{1}{d}}\\right)"));else if(e.name==="risk difference")l+=A(e,"\\mathrm{RD} = \\frac{a}{a+b} - \\frac{c}{c+d}",`\\mathrm{RD} = \\frac{${f}}{${M}} - \\frac{${u}}{${x}} = ${i(e.value??0,6)}`)+(e.unavailable?"":`

with $p_1 = a/(a+b)$ and $p_0 = c/(c+d)$, each group contributing its own variance rather than a pooled one:`+H(e,"\\mathrm{RD} \\pm z \\sqrt{\\frac{p_1(1-p_1)}{a+b} + \\frac{p_0(1-p_0)}{c+d}}"));else if(e.name==="odds ratio, Mantel-Haenszel"||e.name==="risk ratio, Mantel-Haenszel"){let T=e.name.startsWith("odds");l+=`

**${e.reportedAs??e.name}**, ${e.method} interval, over the strata of ${t.strata?.column??"the stratum column"}, each with its own $a_i, b_i, c_i, d_i$ and $n_i$:

$$${T?"\\mathrm{OR_{MH}} = \\frac{\\sum_i a_i d_i / n_i}{\\sum_i b_i c_i / n_i}":"\\mathrm{RR_{MH}} = \\frac{\\sum_i a_i (c_i+d_i) / n_i}{\\sum_i c_i (a_i+b_i) / n_i}"}$$`+(e.unavailable?`

Not computed: ${e.unavailable}`:e.lower!==null&&e.upper!==null?`

$$= ${i(e.value??0,2)}, \\quad ${i(e.lower,2)} \\text{ to } ${i(e.upper,2)} \\quad (${e.level}\\%)$$`:`

$$= ${i(e.value??0,2)}$$`+(e.lower!==null?` Lower bound ${i(e.lower,2)} (${e.level}%).`:"")+(e.upper!==null?` Upper bound ${i(e.upper,2)} (${e.level}%).`:"")+` ${e.intervalUnavailable??"Its interval was not computed."}`)}else e.name==="odds ratio, matched pairs"?l+=`

**${e.reportedAs??e.name}**, ${e.method}, over the pairs of ${t.matched?.column??"the matched sets"}, with $b$ the pairs in which only the case was exposed and $c$ those in which only the control was:

$$\\mathrm{OR_{pairs}} = \\frac{b}{c}$$`+(e.unavailable?`

Not computed: ${e.unavailable}`:`

$$\\frac{${t.matched?.pairs.caseOnly}}{${t.matched?.pairs.controlOnly}} = ${i(e.value??0,2)}`+(e.lower!==null&&e.upper!==null?`, \\quad ${i(e.lower,2)} \\text{ to } ${i(e.upper,2)} \\quad (${e.level}\\%)$$`:"$$"+(e.lower!==null?` Lower bound ${i(e.lower,2)} (${e.level}%).`:"")+(e.upper!==null?` Upper bound ${i(e.upper,2)} (${e.level}%).`:"")+` ${e.intervalUnavailable??`Its ${e.level}% interval was not computed.`}`)):e.name==="odds ratio, conditional MLE"&&(l+=`

**${e.reportedAs??e.name}**, ${e.method} interval:

$$\\mathrm{OR_{\\mathrm{MLE}}}: \\; \\mathrm{E}[a \\mid a+b,\\, c+d,\\, a+c;\\, \\psi] = a$$`+(e.unavailable?`

Not computed: ${e.unavailable}`:e.lower===null?`

$$= ${i(e.value??0,2)}$$ ${e.intervalUnavailable??"Its interval was not computed."}`:`

$$= ${i(e.value??0,2)}, \\quad ${i(e.lower,2)} \\text{ to } ${e.upper===null?"\\infty":i(e.upper,2)} \\quad (${e.level}\\%)$$`));e.reportedAs&&(l=l.slice(0,g)+l.slice(g).split(`\\mathrm{${E[e.name]}}`).join(`\\mathrm{${E[e.reportedAs]}}`))}let O=(t.tests??[]).filter(e=>!e.unavailable);if(O.length){let e="(a+b)(c+d)(a+c)(b+d)",g="\\sum_i \\frac{a_i d_i - b_i c_i}{n_i}",T="\\sum_i \\frac{(a_i+b_i)(c_i+d_i)(a_i+c_i)(b_i+d_i)}{n_i^2(n_i-1)}",k={"chi-square, uncorrected":`\\chi^2 = \\frac{n(ad-bc)^2}{${e}}`,"chi-square, Mantel-Haenszel":`\\chi^2_{\\mathrm{MH}} = \\frac{(n-1)(ad-bc)^2}{${e}}`,"chi-square, corrected":`\\chi^2_{\\mathrm{Yates}} = \\frac{n\\left(\\max\\left(0,\\, \\lvert ad-bc\\rvert - n/2\\right)\\right)^2}{${e}}`,"chi-square, Mantel-Haenszel, across strata":`\\chi^2_{\\mathrm{MH}} = \\frac{\\left(${g}\\right)^2}{${T}}`,"chi-square, Mantel-Haenszel, across strata, corrected":`\\chi^2_{\\mathrm{MH}} = \\frac{\\left(\\max\\left(0,\\, \\left\\lvert ${g} \\right\\rvert - \\tfrac{1}{2}\\right)\\right)^2}{${T}}`};l+=`

The tests against no association, with $n = a+b+c+d = ${d(b+v+R+y)}$:`;for(let h of O){q.push(h.method);let w=B=>B<1e-4?"< 0.0001":`= ${B.toFixed(4)}`,P=[h.oneTailed===null?"":`one-tailed $p ${w(h.oneTailed)}$`,h.twoTailed===null?"":`two-tailed $p ${w(h.twoTailed)}$`].filter(Boolean).join(", ");l+=k[h.name]?`

**${h.name}**, ${h.method}:

$$${k[h.name]} = ${i(h.statistic??0,2)}$$

${P}.`:`

**${h.name}**, ${h.method}: ${P}.`}let m=h=>O.some(w=>w.method===h);(m("Fisher exact")||m("mid-P exact"))&&(l+=`

The exact tests read the tables sharing these margins, each with its hypergeometric probability. `+(m("Fisher exact")?"Fisher's one-tailed p is the smaller tail: the tables with $a$ at most this one's, or at least, whichever sums to less. Fisher's two-tailed p sums every table as probable as this one or less. ":"")+(m("mid-P exact")?"The mid-P p is one-tailed: the smaller tail again, with this table's own probability counted at half.":"")),(m("exact binomial, discordant pairs")||m("mid-P exact, discordant pairs"))&&(l+=`

Over the matched pairs the exact tests are binomial, on the discordant pairs alone: with $n = b + c$ of them, each as likely to go either way, the two-sided p is twice the smaller tail of $b$, at most 1; the mid-P p counts the probability of that smaller count itself at half.`)}let L=[...t.reading?.withheld??[],...t.reading?.notEstimable??[]];return L.length&&(l+=`

Not reported under this design: ${L.join(", ")}.`),t.reading?.design===null&&(l+=`

No study design was connected, so these measures are named by their arithmetic and not by what they measure.`),t.strataLeftOut.length&&(l+=`

This table also holds ${t.strataLeftOut.map(e=>`"${e}"`).join(", ")} in ${p}, which is in neither group, so the letters above total ${d(t.total)} and not the table.`),l+=C(q),{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:l,nodeId:n,cites:[...new Set(q)]}}function Z(t,n){let o=a=>JSON.stringify(a),s=a=>{let r=J(a),$=U[a]?.uncited,p=r?`fw:methodReference ${o(r)}`:`fw:methodUncited ${o($||"No source has been read for this method.")}`;return`fw:citesMethod [ a fw:MethodCitation; fw:methodName ${o(a)}; ${p} ]`};return n.map(a=>`${t} fw:machinedNote [ a fw:MachinedNote; fw:noteSection ${o(a.section)}; `+(a.fn?`fw:noteFunction ${o(a.fn)}; `:"")+[...new Set(a.cites||[])].map(r=>`${s(r)}; `).join("")+`fw:noteText ${o(a.text)} ].
`).join("")}function X(t,n,o,s){let a=t.clusters[0];if(!a)return null;let r=t.totals.cases,$=`Cases were scanned for clusters in place and time with the space-time permutation scan statistic, by ${t.period.unit} of ${o}, ${t.period.start} to ${t.period.end}: ${d(r)} cases at ${d(t.totals.places)} places. For a circle of places $Z$ and a run of ${t.period.unit}s $T$, the cases expected if place and time were unrelated are the circle's cases over the whole period times the run's cases everywhere, over all cases:

$$\\mu = \\frac{C_{Z}\\,C_{T}}{N}$$

and the circle and run are scored by the log likelihood ratio, where $c$ cases are observed, $c > \\mu$:

$$\\log \\mathrm{LR} = c \\ln\\frac{c}{\\mu} + (N - c) \\ln\\frac{N - c}{N - \\mu}$$

The most likely cluster, ${a.start} to ${a.end} at ${d(a.places.length)} ${a.places.length===1?"place":"places"}, held ${d(a.observed)} cases where ${i(a.expected,2)} were expected:

$$${c(a.observed)} \\ln\\frac{${c(a.observed)}}{${i(a.expected,4)}} + ${c(r-a.observed)} \\ln\\frac{${c(r-a.observed)}}{${i(r-a.expected,4)}} = ${i(a.llr,3)}$$

Its p-value, ${i(a.pValue,3)}, is the share of ${d(t.replications)} shuffles of the dates across the cases, plus one, whose highest score anywhere was at least as high (random stream ${t.randomStream}, seed ${t.seed}). Circles held at most ${Math.round(s.maxCaseShare*100)}% of the cases${s.maxRadiusKm?` within ${s.maxRadiusKm} km`:""} and runs were at most ${t.longestRunUnits} ${t.period.unit}s long${s.maxCaseShare===.5&&s.maxTimeShare===.5&&!s.maxRadiusKm?", SaTScan\u2019s defaults":""}.`;return{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:$,nodeId:n,cites:["space-time permutation"]}}function ee(t,n,o){let s=t.firstAt["0.05"],a=`The outbreak was replayed day by day with the prospective space-time permutation scan statistic: each day, on the cases with a ${o} up to that day, only runs ending that day were scored, with the expected count and log likelihood ratio of the retrospective scan. `+(s?`The most likely cluster first had a p-value at or under 0.05 on ${s}.`:"On no day did the most likely cluster have a p-value at or under 0.05.")+` Each day's p-value is from ${d(t.replications)} shuffles of the dates (seed ${t.seed}) and is that day's alone: looking every day raises the chance of a false alarm, which was not corrected for. Cases are counted on the day of their ${o}, not the day they were reported.`;return{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:a,nodeId:n,cites:["space-time permutation"]}}export{U as a,K as b,J as c,Y as d,I as e,Q as f,Z as g,X as h,ee as i};
//# sourceMappingURL=chunk-ZWDW7EFZ.js.map
