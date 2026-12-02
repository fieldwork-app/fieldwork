import{h as B}from"./chunk-NFLCAI7Q.js";var P={"Katz log":{published:"1978",citation:{type:"article",authors:[{family:"Katz",given:"D"},{family:"Baptista",given:"J"},{family:"Azen",given:"S P"},{family:"Pike",given:"M C"}],title:"Obtaining confidence intervals for the risk ratio in cohort studies",container:"Biometrics",volume:"34",issue:"3",pages:"469-474",doi:"10.2307/2530610"}},"Wald log":{published:"1955",citation:{type:"article",authors:[{family:"Woolf",given:"B"}],title:"On estimating the relation between blood group and disease",container:"Annals of Human Genetics",volume:"19",issue:"4",pages:"251-253",doi:"10.1111/j.1469-1809.1955.tb01348.x"}},"Pearson chi-square":{published:"1900",citation:{type:"article",authors:[{family:"Pearson",given:"K"}],title:"On the criterion that a given system of deviations from the probable in the case of a correlated system of variables is such that it can be reasonably supposed to have arisen from random sampling",container:"The London, Edinburgh, and Dublin Philosophical Magazine and Journal of Science",volume:"50",issue:"302",pages:"157-175",doi:"10.1080/14786440009463897"}},"Mantel-Haenszel chi-square":{published:"1959",citation:{type:"article",authors:[{family:"Mantel",given:"N"},{family:"Haenszel",given:"W"}],title:"Statistical aspects of the analysis of data from retrospective studies of disease",container:"Journal of the National Cancer Institute",volume:"22",issue:"4",pages:"719-748",doi:"10.1093/jnci/22.4.719"}},"Yates corrected chi-square":{published:"1934",citation:{type:"article",authors:[{family:"Yates",given:"F"}],title:"Contingency tables involving small numbers and the \u03C72 test",container:"Supplement to the Journal of the Royal Statistical Society",volume:"1",issue:"2",pages:"217-235",doi:"10.2307/2983604"}},"Fisher exact":{published:"1935",citation:{type:"article",authors:[{family:"Fisher",given:"R A"}],title:"The logic of inductive inference",container:"Journal of the Royal Statistical Society",volume:"98",issue:"1",pages:"39",doi:"10.2307/2342435"}},"mid-P exact":{published:"1961",citation:{type:"article",authors:[{family:"Lancaster",given:"H O"}],title:"Significance tests in discrete distributions",container:"Journal of the American Statistical Association",volume:"56",issue:"294",pages:"223-234",doi:"10.1080/01621459.1961.10482105"}},"Robins-Breslow-Greenland":{published:"1986",citation:{type:"article",authors:[{family:"Robins",given:"J"},{family:"Breslow",given:"N"},{family:"Greenland",given:"S"}],title:"Estimators of the Mantel-Haenszel variance consistent in both sparse data and large-strata limiting models",container:"Biometrics",volume:"42",issue:"2",pages:"311",doi:"10.2307/2531052"}},"Greenland-Robins":{published:"1985",citation:{type:"article",authors:[{family:"Greenland",given:"S"},{family:"Robins",given:"J M"}],title:"Estimation of a common effect parameter from sparse follow-up data",container:"Biometrics",volume:"41",issue:"1",pages:"55",doi:"10.2307/2530643"}},"Mantel-Haenszel chi-square, corrected":{published:"1959",citation:{type:"article",authors:[{family:"Mantel",given:"N"},{family:"Haenszel",given:"W"}],title:"Statistical aspects of the analysis of data from retrospective studies of disease",container:"Journal of the National Cancer Institute",volume:"22",issue:"4",pages:"719-748",doi:"10.1093/jnci/22.4.719"}},"Breslow-Day":{published:"1980",citation:{type:"article",authors:[{family:"Breslow",given:"N E"},{family:"Day",given:"N E"}],title:"Statistical methods in cancer research. Volume I: The analysis of case-control studies",container:"IARC Scientific Publications",volume:"32",pages:"5-338"}},"Breslow-Day-Tarone":{published:"1985",citation:{type:"article",authors:[{family:"Tarone",given:"R E"}],title:"On heterogeneity tests based on efficient scores",container:"Biometrika",volume:"72",issue:"1",pages:"91-95",doi:"10.1093/biomet/72.1.91"}},McNemar:{published:"1947",citation:{type:"article",authors:[{family:"McNemar",given:"Q"}],title:"Note on the sampling error of the difference between correlated proportions or percentages",container:"Psychometrika",volume:"12",issue:"2",pages:"153-157",doi:"10.1007/BF02295996"}},"McNemar, corrected":{published:"1947",citation:{type:"article",authors:[{family:"McNemar",given:"Q"}],title:"Note on the sampling error of the difference between correlated proportions or percentages",container:"Psychometrika",volume:"12",issue:"2",pages:"153-157",doi:"10.1007/BF02295996"}},"mid-P exact, discordant pairs":{published:"1961",citation:{type:"article",authors:[{family:"Lancaster",given:"H O"}],title:"Significance tests in discrete distributions",container:"Journal of the American Statistical Association",volume:"56",issue:"294",pages:"223-234",doi:"10.1080/01621459.1961.10482105"}},"space-time permutation":{published:"2005",citation:{type:"article",authors:[{family:"Kulldorff",given:"M"},{family:"Heffernan",given:"R"},{family:"Hartman",given:"J"},{family:"Assun\xE7\xE3o",given:"R"},{family:"Mostashari",given:"F"}],title:"A space-time permutation scan statistic for disease outbreak detection",container:"PLoS Medicine",volume:"2",issue:"3",pages:"e59",doi:"10.1371/journal.pmed.0020059"}},"Wald unpooled":{citation:null,uncited:"A Wald interval on a difference of two proportions. No primary source has been read for it: the construction is standard and the implementations consulted state it without attributing it, so none is cited here rather than a plausible textbook being named."},"log-normal":{citation:null,uncited:"A log-normal interval on a ratio of two rates. No primary source has been read for it: the construction is standard and the implementations consulted state it without attributing it, so none is cited here."}},F="vancouver";function D(e){let n=P[e];if(n?.citation)return B({licence:"none-applies",published:n.published,citation:n.citation},F)}var U=e=>e.replace(/[\\{}$&#^_%~]/g,n=>n==="\\"?"\\backslash ":`\\${n}`),j=e=>`\\text{${U(e)}}`,c=(e,n=0)=>e.toLocaleString("en-US",{minimumFractionDigits:n,maximumFractionDigits:n}).replace(/,/g,"{,}"),i=(e,n)=>c(Number(e.toFixed(n)),n),l=e=>e.toLocaleString("en-US");function C(e){let n=[...new Set(e)].map(o=>D(o)?o:`${o} (no primary source read)`);return n.length?`

Method: ${n.join(", ")}. The works are in References.`:""}var O=(e,n)=>{let o=Math.abs(e.value??0)<.01?6:2;return`

$$${n}$$

$$= ${i(e.lower??0,o)} \\text{ to } ${i(e.upper??0,o)} \\quad (${e.level}\\%)$$`};function K(e,n){let{numeratorField:o,denominatorField:s,multiplier:a,denominatorUnit:r,rateKind:h}=e.options;if(e.overall===null)return null;let p=`per ${l(a)} ${r}`,b=`The ${h==="proportion"?"proportion":"rate"} is ${o} divided by ${s}, times ${a.toLocaleString()}:

$$\\text{rate} = \\frac{${j(o)}}{${j(s)}} \\times ${c(a)}$$

Each group has its own rate, in the table this step produces. Totalled over all ${e.rows.length} of them \u2014 ${l(e.totalNumerator)} ${o} and ${l(e.totalDenominator)} ${s}:

$$\\frac{${c(e.totalNumerator)}}{${c(e.totalDenominator)}} \\times ${c(a)} = ${i(e.overall,3)}$$

That is ${i(e.overall,3)} ${p}, for the numerator over ${e.options.numeratorPeriod} against a denominator of ${e.options.denominatorVintage}. The unit is what makes this comparable or not: a ${h} per ${r} and one per anything else are different quantities even where the division looks the same.

No interval is computed here, so no method is cited: the division is arithmetic and the multiplier is a scale rather than an estimator.`;return{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:b,nodeId:n}}function V(e,n){let{exposed:o,unexposed:s,caseValue:a,unitsAtRiskValue:r,exposureColumn:h}=e.request,{exposedEvents:p,exposedUnitsAtRisk:b,unexposedEvents:v,unexposedUnitsAtRisk:R}=e.cells,y=m=>`${h} "${m}"`,f=`The rate ratio is ${o}'s rate over ${s}'s. Both rates are per ${r}, so the ratio is dimensionless. The cells, in the letters the formulas are written in:

- $a_1$ = ${l(p)} \u2014 ${y(o)}, ${a}
- $n_1$ = ${l(b)} \u2014 ${y(o)}, ${r}
- $a_0$ = ${l(v)} \u2014 ${y(s)}, ${a}
- $n_0$ = ${l(R)} \u2014 ${y(s)}, ${r}`,T=[];for(let m of e.estimates){T.push(m.method),f+=`

**${m.reportedAs??m.name}**, ${m.method}:

$$\\mathrm{RR} = \\frac{a_1 / n_1}{a_0 / n_0}$$`;let{value:x,lower:M,upper:w}=m;if(x===null||M===null||w===null){f+=`

Not computed: ${m.unavailable??""}`;continue}let _=Math.abs(Math.log(w/x))/Math.sqrt(1/p+1/v);f+=`

$$\\mathrm{RR} = \\frac{${c(p)} / ${c(b)}}{${c(v)} / ${c(R)}} = ${i(x,2)}$$

The ${m.level}% interval is computed on the log scale and transformed back, because a ratio is not symmetric about its point estimate:

$$\\exp\\left(\\ln \\mathrm{RR} \\pm z \\sqrt{\\frac{1}{a_1} + \\frac{1}{a_0}}\\right)$$

$$\\exp\\left(\\ln ${i(x,4)} \\pm ${i(_,6)} \\sqrt{\\frac{1}{${c(p)}} + \\frac{1}{${c(v)}}}\\right) = ${i(M,2)} \\text{ to } ${i(w,2)}$$`}return e.reading?.design===null&&(f+=`

No study design was connected. The rate ratio keeps its name: events over units at risk is a rate under any design, and a design decides only whether one may be reported.`),f+=`

The interval describes sampling variation in these counts alone. It is not a p-value, and nothing here adjusts for anything the two groups did not share.`+C(T),{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:f,nodeId:n,cites:[...new Set(T)]}}var E={"risk ratio":"RR","odds ratio":"OR","risk difference":"RD","prevalence ratio":"PR","prevalence odds ratio":"POR","prevalence difference":"PD","ratio of row proportions":"ratio","cross-product ratio":"cross\\ product","odds ratio, Mantel-Haenszel":"OR_{MH}","risk ratio, Mantel-Haenszel":"RR_{MH}","odds ratio, matched pairs":"OR_{pairs}","prevalence odds ratio, matched pairs":"POR_{pairs}","ratio of discordant pairs":"discordant\\ ratio","prevalence odds ratio, Mantel-Haenszel":"POR_{MH}","prevalence ratio, Mantel-Haenszel":"PR_{MH}","cross-product ratio, Mantel-Haenszel":"cross\\ product_{MH}","ratio of row proportions, Mantel-Haenszel":"ratio_{MH}","odds ratio, conditional MLE":"OR_{\\mathrm{MLE}}","prevalence odds ratio, conditional MLE":"POR_{\\mathrm{MLE}}","cross-product ratio, conditional MLE":"cross\\ product_{\\mathrm{MLE}}","difference of row proportions":"difference"},A=(e,n,o)=>`

**${e.reportedAs??e.name}**, ${e.method}:`+(e.unavailable?`

$$${n}$$

Not computed: ${e.unavailable}`:`

$$${n}$$

$$${o}$$`);function W(e,n,o=!1){let{exposed:s,unexposed:a,caseValue:r,nonCaseValue:h,exposureColumn:p}=e.request,{exposedCases:b,exposedNonCases:v,unexposedCases:R,unexposedNonCases:y}=e.cells,f=c(b),T=c(v),m=c(R),x=c(y),M=c(e.exposedTotal),w=c(e.unexposedTotal),_=t=>`${p} "${t}"`,H=e.reading?e.reading.rowProportion:"risk";if(o){let t=`Every exposure on this step is computed from its own four cells, with these formulas. Each exposure's cells and estimates are in the step's table.

- $a$ \u2014 exposed ("${s}"), ${r}
- $b$ \u2014 exposed ("${s}"), ${h}
- $c$ \u2014 unexposed ("${a}"), ${r}
- $d$ \u2014 unexposed ("${a}"), ${h}`,g=[],$={"risk ratio":["\\mathrm{RR} = \\frac{a/(a+b)}{c/(c+d)}","\\exp\\left(\\ln \\mathrm{RR} \\pm z \\sqrt{\\tfrac{1}{a} - \\tfrac{1}{a+b} + \\tfrac{1}{c} - \\tfrac{1}{c+d}}\\right)"],"odds ratio":["\\mathrm{OR} = \\frac{ad}{bc}","\\exp\\left(\\ln \\mathrm{OR} \\pm z \\sqrt{\\tfrac{1}{a} + \\tfrac{1}{b} + \\tfrac{1}{c} + \\tfrac{1}{d}}\\right)"],"risk difference":["\\mathrm{RD} = \\frac{a}{a+b} - \\frac{c}{c+d}","\\mathrm{RD} \\pm z \\sqrt{\\frac{p_1(1-p_1)}{a+b} + \\frac{p_0(1-p_0)}{c+d}}"]};for(let u of e.estimates){let N=$[u.name];if(!N)continue;g.push(u.method);let q=`

**${u.reportedAs??u.name}**, ${u.method}:

$$${N[0]}$$

with a ${u.level}% interval

$$${N[1]}$$`;u.reportedAs&&(q=q.split(`\\mathrm{${E[u.name]}}`).join(`\\mathrm{${E[u.reportedAs]}}`)),t+=q}let S=[...e.reading?.withheld??[],...e.reading?.notEstimable??[]];return S.length&&(t+=`

Not reported under this design: ${S.join(", ")}.`),e.reading?.design===null&&(t+=`

No study design was connected, so these measures are named by their arithmetic and not by what they measure.`),t+=C(g),{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:t,nodeId:n,cites:[...new Set(g)]}}let d=`The four cells, in the letters every formula below is written in:

- $a$ = ${l(b)} \u2014 ${_(s)}, ${r}
- $b$ = ${l(v)} \u2014 ${_(s)}, ${h}
- $c$ = ${l(R)} \u2014 ${_(a)}, ${r}
- $d$ = ${l(y)} \u2014 ${_(a)}, ${h}`+(H===null?"":`

The ${H}s are $a/(a+b)$ and $c/(c+d)$:

$$\\frac{${f}}{${M}} = ${i(e.riskExposed??0,5)} \\qquad \\frac{${m}}{${w}} = ${i(e.riskUnexposed??0,5)}$$`),k=[];for(let t of e.estimates){k.push(t.method);let g=d.length;if(t.name==="risk ratio")d+=A(t,"\\mathrm{RR} = \\frac{a/(a+b)}{c/(c+d)}",`\\mathrm{RR} = \\frac{${f}/${M}}{${m}/${w}} = ${i(t.value??0,2)}`)+(t.unavailable?"":O(t,"\\exp\\left(\\ln \\mathrm{RR} \\pm z \\sqrt{\\tfrac{1}{a} - \\tfrac{1}{a+b} + \\tfrac{1}{c} - \\tfrac{1}{c+d}}\\right)"));else if(t.name==="odds ratio")d+=A(t,"\\mathrm{OR} = \\frac{ad}{bc}",`\\mathrm{OR} = \\frac{${f} \\times ${x}}{${T} \\times ${m}} = ${i(t.value??0,2)}`)+(t.unavailable?"":O(t,"\\exp\\left(\\ln \\mathrm{OR} \\pm z \\sqrt{\\tfrac{1}{a} + \\tfrac{1}{b} + \\tfrac{1}{c} + \\tfrac{1}{d}}\\right)"));else if(t.name==="risk difference")d+=A(t,"\\mathrm{RD} = \\frac{a}{a+b} - \\frac{c}{c+d}",`\\mathrm{RD} = \\frac{${f}}{${M}} - \\frac{${m}}{${w}} = ${i(t.value??0,6)}`)+(t.unavailable?"":`

with $p_1 = a/(a+b)$ and $p_0 = c/(c+d)$, each group contributing its own variance rather than a pooled one:`+O(t,"\\mathrm{RD} \\pm z \\sqrt{\\frac{p_1(1-p_1)}{a+b} + \\frac{p_0(1-p_0)}{c+d}}"));else if(t.name==="odds ratio, Mantel-Haenszel"||t.name==="risk ratio, Mantel-Haenszel"){let $=t.name.startsWith("odds");d+=`

**${t.reportedAs??t.name}**, ${t.method} interval, over the strata of ${e.strata?.column??"the stratum column"}, each with its own $a_i, b_i, c_i, d_i$ and $n_i$:

$$${$?"\\mathrm{OR_{MH}} = \\frac{\\sum_i a_i d_i / n_i}{\\sum_i b_i c_i / n_i}":"\\mathrm{RR_{MH}} = \\frac{\\sum_i a_i (c_i+d_i) / n_i}{\\sum_i c_i (a_i+b_i) / n_i}"}$$`+(t.unavailable?`

Not computed: ${t.unavailable}`:t.lower!==null&&t.upper!==null?`

$$= ${i(t.value??0,2)}, \\quad ${i(t.lower,2)} \\text{ to } ${i(t.upper,2)} \\quad (${t.level}\\%)$$`:`

$$= ${i(t.value??0,2)}$$`+(t.lower!==null?` Lower bound ${i(t.lower,2)} (${t.level}%).`:"")+(t.upper!==null?` Upper bound ${i(t.upper,2)} (${t.level}%).`:"")+` ${t.intervalUnavailable??"Its interval was not computed."}`)}else t.name==="odds ratio, matched pairs"?d+=`

**${t.reportedAs??t.name}**, ${t.method}, over the pairs of ${e.matched?.column??"the matched sets"}, with $b$ the pairs in which only the case was exposed and $c$ those in which only the control was:

$$\\mathrm{OR_{pairs}} = \\frac{b}{c}$$`+(t.unavailable?`

Not computed: ${t.unavailable}`:`

$$\\frac{${e.matched?.pairs.caseOnly}}{${e.matched?.pairs.controlOnly}} = ${i(t.value??0,2)}`+(t.lower!==null&&t.upper!==null?`, \\quad ${i(t.lower,2)} \\text{ to } ${i(t.upper,2)} \\quad (${t.level}\\%)`:"")+"$$"):t.name==="odds ratio, conditional MLE"&&(d+=`

**${t.reportedAs??t.name}**, ${t.method} interval:

$$\\mathrm{OR_{\\mathrm{MLE}}}: \\; \\mathrm{E}[a \\mid a+b,\\, c+d,\\, a+c;\\, \\psi] = a$$`+(t.unavailable?`

Not computed: ${t.unavailable}`:t.lower===null?`

$$= ${i(t.value??0,2)}$$ ${t.intervalUnavailable??"Its interval was not computed."}`:`

$$= ${i(t.value??0,2)}, \\quad ${i(t.lower,2)} \\text{ to } ${t.upper===null?"\\infty":i(t.upper,2)} \\quad (${t.level}\\%)$$`));t.reportedAs&&(d=d.slice(0,g)+d.slice(g).split(`\\mathrm{${E[t.name]}}`).join(`\\mathrm{${E[t.reportedAs]}}`))}let z=(e.tests??[]).filter(t=>!t.unavailable);if(z.length){let t="(a+b)(c+d)(a+c)(b+d)",g={"Pearson chi-square":`\\chi^2 = \\frac{n(ad-bc)^2}{${t}}`,"Mantel-Haenszel chi-square":`\\chi^2_{\\mathrm{MH}} = \\frac{(n-1)(ad-bc)^2}{${t}}`,"Yates corrected chi-square":`\\chi^2_{\\mathrm{Yates}} = \\frac{n\\left(\\lvert ad-bc\\rvert - n/2\\right)^2}{${t}}`};d+=`

The tests against no association, with $n = a+b+c+d = ${l(b+v+R+y)}$:`;for(let $ of z){k.push($.method);let S=N=>N<1e-4?"< 0.0001":`= ${N.toFixed(4)}`,u=[$.oneTailed===null?"":`one-tailed $p ${S($.oneTailed)}$`,$.twoTailed===null?"":`two-tailed $p ${S($.twoTailed)}$`].filter(Boolean).join(", ");d+=g[$.method]?`

**${$.name}**, ${$.method}:

$$${g[$.method]} = ${i($.statistic??0,2)}$$

${u}.`:`

**${$.name}**, ${$.method}: ${u}.`}d+=`

The exact tests sum the hypergeometric probabilities of the tables sharing these margins: Fisher's, those as probable as this one or less; mid-P, the same with half this table's own probability.`}let L=[...e.reading?.withheld??[],...e.reading?.notEstimable??[]];return L.length&&(d+=`

Not reported under this design: ${L.join(", ")}.`),e.reading?.design===null&&(d+=`

No study design was connected, so these measures are named by their arithmetic and not by what they measure.`),e.strataLeftOut.length&&(d+=`

This table also holds ${e.strataLeftOut.map(t=>`"${t}"`).join(", ")} in ${p}, which is in neither group, so the letters above total ${l(e.total)} and not the table.`),d+=C(k),{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:d,nodeId:n,cites:[...new Set(k)]}}function Y(e,n){let o=a=>JSON.stringify(a),s=a=>{let r=D(a),h=P[a]?.uncited,p=r?`fw:methodReference ${o(r)}`:`fw:methodUncited ${o(h||"No source has been read for this method.")}`;return`fw:citesMethod [ a fw:MethodCitation; fw:methodName ${o(a)}; ${p} ]`};return n.map(a=>`${e} fw:machinedNote [ a fw:MachinedNote; fw:noteSection ${o(a.section)}; `+(a.fn?`fw:noteFunction ${o(a.fn)}; `:"")+[...new Set(a.cites||[])].map(r=>`${s(r)}; `).join("")+`fw:noteText ${o(a.text)} ].
`).join("")}function G(e,n,o,s){let a=e.clusters[0];if(!a)return null;let r=e.totals.cases,h=`Cases were scanned for clusters in place and time with the space-time permutation scan statistic, by ${e.period.unit} of ${o}, ${e.period.start} to ${e.period.end}: ${l(r)} cases at ${l(e.totals.places)} places. For a circle of places $Z$ and a run of ${e.period.unit}s $T$, the cases expected if place and time were unrelated are the circle's cases over the whole period times the run's cases everywhere, over all cases:

$$\\mu = \\frac{C_{Z}\\,C_{T}}{N}$$

and the circle and run are scored by the log likelihood ratio, where $c$ cases are observed, $c > \\mu$:

$$\\log \\mathrm{LR} = c \\ln\\frac{c}{\\mu} + (N - c) \\ln\\frac{N - c}{N - \\mu}$$

The most likely cluster, ${a.start} to ${a.end} at ${l(a.places.length)} ${a.places.length===1?"place":"places"}, held ${l(a.observed)} cases where ${i(a.expected,2)} were expected:

$$${c(a.observed)} \\ln\\frac{${c(a.observed)}}{${i(a.expected,4)}} + ${c(r-a.observed)} \\ln\\frac{${c(r-a.observed)}}{${i(r-a.expected,4)}} = ${i(a.llr,3)}$$

Its p-value, ${i(a.pValue,3)}, is the share of ${l(e.replications)} shuffles of the dates across the cases, plus one, whose highest score anywhere was at least as high (random stream ${e.randomStream}, seed ${e.seed}). Circles held at most ${Math.round(s.maxCaseShare*100)}% of the cases${s.maxRadiusKm?` within ${s.maxRadiusKm} km`:""} and runs were at most ${e.longestRunUnits} ${e.period.unit}s long${s.maxCaseShare===.5&&s.maxTimeShare===.5&&!s.maxRadiusKm?", SaTScan\u2019s defaults":""}.`;return{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:h,nodeId:n,cites:["space-time permutation"]}}function I(e,n,o){let s=e.firstAt["0.05"],a=`The outbreak was replayed day by day with the prospective space-time permutation scan statistic: each day, on the cases with a ${o} up to that day, only runs ending that day were scored, with the expected count and log likelihood ratio of the retrospective scan. `+(s?`The most likely cluster first had a p-value at or under 0.05 on ${s}.`:"On no day did the most likely cluster have a p-value at or under 0.05.")+` Each day's p-value is from ${l(e.replications)} shuffles of the dates (seed ${e.seed}) and is that day's alone: looking every day raises the chance of a false alarm, which was not corrected for. Cases are counted on the day of their ${o}, not the day they were reported.`;return{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:a,nodeId:n,cites:["space-time permutation"]}}export{P as a,F as b,D as c,K as d,V as e,W as f,Y as g,G as h,I as i};
//# sourceMappingURL=chunk-L5H4LMVX.js.map
