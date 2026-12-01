import{h as z}from"./chunk-NFLCAI7Q.js";var P={"Katz log":{published:"1978",citation:{type:"article",authors:[{family:"Katz",given:"D"},{family:"Baptista",given:"J"},{family:"Azen",given:"S P"},{family:"Pike",given:"M C"}],title:"Obtaining confidence intervals for the risk ratio in cohort studies",container:"Biometrics",volume:"34",issue:"3",pages:"469-474",doi:"10.2307/2530610"}},"Wald log":{published:"1955",citation:{type:"article",authors:[{family:"Woolf",given:"B"}],title:"On estimating the relation between blood group and disease",container:"Annals of Human Genetics",volume:"19",issue:"4",pages:"251-253",doi:"10.1111/j.1469-1809.1955.tb01348.x"}},"Pearson chi-square":{published:"1900",citation:{type:"article",authors:[{family:"Pearson",given:"K"}],title:"On the criterion that a given system of deviations from the probable in the case of a correlated system of variables is such that it can be reasonably supposed to have arisen from random sampling",container:"The London, Edinburgh, and Dublin Philosophical Magazine and Journal of Science",volume:"50",issue:"302",pages:"157-175",doi:"10.1080/14786440009463897"}},"Mantel-Haenszel chi-square":{published:"1959",citation:{type:"article",authors:[{family:"Mantel",given:"N"},{family:"Haenszel",given:"W"}],title:"Statistical aspects of the analysis of data from retrospective studies of disease",container:"Journal of the National Cancer Institute",volume:"22",issue:"4",pages:"719-748",doi:"10.1093/jnci/22.4.719"}},"Yates corrected chi-square":{published:"1934",citation:{type:"article",authors:[{family:"Yates",given:"F"}],title:"Contingency tables involving small numbers and the \u03C72 test",container:"Supplement to the Journal of the Royal Statistical Society",volume:"1",issue:"2",pages:"217-235",doi:"10.2307/2983604"}},"Fisher exact":{published:"1935",citation:{type:"article",authors:[{family:"Fisher",given:"R A"}],title:"The logic of inductive inference",container:"Journal of the Royal Statistical Society",volume:"98",issue:"1",pages:"39",doi:"10.2307/2342435"}},"mid-P exact":{published:"1961",citation:{type:"article",authors:[{family:"Lancaster",given:"H O"}],title:"Significance tests in discrete distributions",container:"Journal of the American Statistical Association",volume:"56",issue:"294",pages:"223-234",doi:"10.1080/01621459.1961.10482105"}},"space-time permutation":{published:"2005",citation:{type:"article",authors:[{family:"Kulldorff",given:"M"},{family:"Heffernan",given:"R"},{family:"Hartman",given:"J"},{family:"Assun\xE7\xE3o",given:"R"},{family:"Mostashari",given:"F"}],title:"A space-time permutation scan statistic for disease outbreak detection",container:"PLoS Medicine",volume:"2",issue:"3",pages:"e59",doi:"10.1371/journal.pmed.0020059"}},"Wald unpooled":{citation:null,uncited:"A Wald interval on a difference of two proportions. No primary source has been read for it: the construction is standard and the implementations consulted state it without attributing it, so none is cited here rather than a plausible textbook being named."},"log-normal":{citation:null,uncited:"A log-normal interval on a ratio of two rates. No primary source has been read for it: the construction is standard and the implementations consulted state it without attributing it, so none is cited here."}},H="vancouver";function B(e){let n=P[e];if(n?.citation)return z({licence:"none-applies",published:n.published,citation:n.citation},H)}var U=e=>e.replace(/[\\{}$&#^_%~]/g,n=>n==="\\"?"\\backslash ":`\\${n}`),L=e=>`\\text{${U(e)}}`,r=(e,n=0)=>e.toLocaleString("en-US",{minimumFractionDigits:n,maximumFractionDigits:n}).replace(/,/g,"{,}"),c=(e,n)=>r(Number(e.toFixed(n)),n),d=e=>e.toLocaleString("en-US");function j(e){let n=[...new Set(e)].map(i=>B(i)?i:`${i} (no primary source read)`);return n.length?`

Method: ${n.join(", ")}. The works are in References.`:""}var _=(e,n)=>{let i=Math.abs(e.value??0)<.01?6:2;return`

$$${n}$$

$$= ${c(e.lower??0,i)} \\text{ to } ${c(e.upper??0,i)} \\quad (${e.level}\\%)$$`};function J(e,n){let{numeratorField:i,denominatorField:o,multiplier:t,denominatorUnit:s,rateKind:m}=e.options;if(e.overall===null)return null;let p=`per ${d(t)} ${s}`,b=`The ${m==="proportion"?"proportion":"rate"} is ${i} divided by ${o}, times ${t.toLocaleString()}:

$$\\text{rate} = \\frac{${L(i)}}{${L(o)}} \\times ${r(t)}$$

Each group has its own rate, in the table this step produces. Totalled over all ${e.rows.length} of them \u2014 ${d(e.totalNumerator)} ${i} and ${d(e.totalDenominator)} ${o}:

$$\\frac{${r(e.totalNumerator)}}{${r(e.totalDenominator)}} \\times ${r(t)} = ${c(e.overall,3)}$$

That is ${c(e.overall,3)} ${p}, for the numerator over ${e.options.numeratorPeriod} against a denominator of ${e.options.denominatorVintage}. The unit is what makes this comparable or not: a ${m} per ${s} and one per anything else are different quantities even where the division looks the same.

No interval is computed here, so no method is cited: the division is arithmetic and the multiplier is a scale rather than an estimator.`;return{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:b,nodeId:n}}function V(e,n){let{exposed:i,unexposed:o,caseValue:t,unitsAtRiskValue:s,exposureColumn:m}=e.request,{exposedEvents:p,exposedUnitsAtRisk:b,unexposedEvents:v,unexposedUnitsAtRisk:x}=e.cells,y=h=>`${m} "${h}"`,f=`The rate ratio is ${i}'s rate over ${o}'s. Both rates are per ${s}, so the ratio is dimensionless. The cells, in the letters the formulas are written in:

- $a_1$ = ${d(p)} \u2014 ${y(i)}, ${t}
- $n_1$ = ${d(b)} \u2014 ${y(i)}, ${s}
- $a_0$ = ${d(v)} \u2014 ${y(o)}, ${t}
- $n_0$ = ${d(x)} \u2014 ${y(o)}, ${s}`,S=[];for(let h of e.estimates){S.push(h.method),f+=`

**${h.reportedAs??h.name}**, ${h.method}:

$$\\mathrm{RR} = \\frac{a_1 / n_1}{a_0 / n_0}$$`;let{value:R,lower:T,upper:w}=h;if(R===null||T===null||w===null){f+=`

Not computed: ${h.unavailable??""}`;continue}let N=Math.abs(Math.log(w/R))/Math.sqrt(1/p+1/v);f+=`

$$\\mathrm{RR} = \\frac{${r(p)} / ${r(b)}}{${r(v)} / ${r(x)}} = ${c(R,2)}$$

The ${h.level}% interval is computed on the log scale and transformed back, because a ratio is not symmetric about its point estimate:

$$\\exp\\left(\\ln \\mathrm{RR} \\pm z \\sqrt{\\frac{1}{a_1} + \\frac{1}{a_0}}\\right)$$

$$\\exp\\left(\\ln ${c(R,4)} \\pm ${c(N,6)} \\sqrt{\\frac{1}{${r(p)}} + \\frac{1}{${r(v)}}}\\right) = ${c(T,2)} \\text{ to } ${c(w,2)}$$`}return e.reading?.design===null&&(f+=`

No study design was connected. The rate ratio keeps its name: events over units at risk is a rate under any design, and a design decides only whether one may be reported.`),f+=`

The interval describes sampling variation in these counts alone. It is not a p-value, and nothing here adjusts for anything the two groups did not share.`+j(S),{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:f,nodeId:n,cites:[...new Set(S)]}}var C={"risk ratio":"RR","odds ratio":"OR","risk difference":"RD","prevalence ratio":"PR","prevalence odds ratio":"POR","prevalence difference":"PD","ratio of row proportions":"ratio","cross-product ratio":"cross\\ product","difference of row proportions":"difference"},A=(e,n,i)=>`

**${e.reportedAs??e.name}**, ${e.method}:`+(e.unavailable?`

$$${n}$$

Not computed: ${e.unavailable}`:`

$$${n}$$

$$${i}$$`);function Y(e,n,i=!1){let{exposed:o,unexposed:t,caseValue:s,nonCaseValue:m,exposureColumn:p}=e.request,{exposedCases:b,exposedNonCases:v,unexposedCases:x,unexposedNonCases:y}=e.cells,f=r(b),S=r(v),h=r(x),R=r(y),T=r(e.exposedTotal),w=r(e.unexposedTotal),N=a=>`${p} "${a}"`,O=e.reading?e.reading.rowProportion:"risk";if(i){let a=`Every exposure on this step is computed from its own four cells, with these formulas. Each exposure's cells and estimates are in the step's table.

- $a$ \u2014 exposed ("${o}"), ${s}
- $b$ \u2014 exposed ("${o}"), ${m}
- $c$ \u2014 unexposed ("${t}"), ${s}
- $d$ \u2014 unexposed ("${t}"), ${m}`,g=[],$={"risk ratio":["\\mathrm{RR} = \\frac{a/(a+b)}{c/(c+d)}","\\exp\\left(\\ln \\mathrm{RR} \\pm z \\sqrt{\\tfrac{1}{a} - \\tfrac{1}{a+b} + \\tfrac{1}{c} - \\tfrac{1}{c+d}}\\right)"],"odds ratio":["\\mathrm{OR} = \\frac{ad}{bc}","\\exp\\left(\\ln \\mathrm{OR} \\pm z \\sqrt{\\tfrac{1}{a} + \\tfrac{1}{b} + \\tfrac{1}{c} + \\tfrac{1}{d}}\\right)"],"risk difference":["\\mathrm{RD} = \\frac{a}{a+b} - \\frac{c}{c+d}","\\mathrm{RD} \\pm z \\sqrt{\\frac{p_1(1-p_1)}{a+b} + \\frac{p_0(1-p_0)}{c+d}}"]};for(let u of e.estimates){let M=$[u.name];if(!M)continue;g.push(u.method);let E=`

**${u.reportedAs??u.name}**, ${u.method}:

$$${M[0]}$$

with a ${u.level}% interval

$$${M[1]}$$`;u.reportedAs&&(E=E.split(`\\mathrm{${C[u.name]}}`).join(`\\mathrm{${C[u.reportedAs]}}`)),a+=E}let k=[...e.reading?.withheld??[],...e.reading?.notEstimable??[]];return k.length&&(a+=`

Not reported under this design: ${k.join(", ")}.`),e.reading?.design===null&&(a+=`

No study design was connected, so these measures are named by their arithmetic and not by what they measure.`),a+=j(g),{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:a,nodeId:n,cites:[...new Set(g)]}}let l=`The four cells, in the letters every formula below is written in:

- $a$ = ${d(b)} \u2014 ${N(o)}, ${s}
- $b$ = ${d(v)} \u2014 ${N(o)}, ${m}
- $c$ = ${d(x)} \u2014 ${N(t)}, ${s}
- $d$ = ${d(y)} \u2014 ${N(t)}, ${m}`+(O===null?"":`

The ${O}s are $a/(a+b)$ and $c/(c+d)$:

$$\\frac{${f}}{${T}} = ${c(e.riskExposed??0,5)} \\qquad \\frac{${h}}{${w}} = ${c(e.riskUnexposed??0,5)}$$`),q=[];for(let a of e.estimates){q.push(a.method);let g=l.length;a.name==="risk ratio"?l+=A(a,"\\mathrm{RR} = \\frac{a/(a+b)}{c/(c+d)}",`\\mathrm{RR} = \\frac{${f}/${T}}{${h}/${w}} = ${c(a.value??0,2)}`)+(a.unavailable?"":_(a,"\\exp\\left(\\ln \\mathrm{RR} \\pm z \\sqrt{\\tfrac{1}{a} - \\tfrac{1}{a+b} + \\tfrac{1}{c} - \\tfrac{1}{c+d}}\\right)")):a.name==="odds ratio"?l+=A(a,"\\mathrm{OR} = \\frac{ad}{bc}",`\\mathrm{OR} = \\frac{${f} \\times ${R}}{${S} \\times ${h}} = ${c(a.value??0,2)}`)+(a.unavailable?"":_(a,"\\exp\\left(\\ln \\mathrm{OR} \\pm z \\sqrt{\\tfrac{1}{a} + \\tfrac{1}{b} + \\tfrac{1}{c} + \\tfrac{1}{d}}\\right)")):a.name==="risk difference"&&(l+=A(a,"\\mathrm{RD} = \\frac{a}{a+b} - \\frac{c}{c+d}",`\\mathrm{RD} = \\frac{${f}}{${T}} - \\frac{${h}}{${w}} = ${c(a.value??0,6)}`)+(a.unavailable?"":`

with $p_1 = a/(a+b)$ and $p_0 = c/(c+d)$, each group contributing its own variance rather than a pooled one:`+_(a,"\\mathrm{RD} \\pm z \\sqrt{\\frac{p_1(1-p_1)}{a+b} + \\frac{p_0(1-p_0)}{c+d}}"))),a.reportedAs&&(l=l.slice(0,g)+l.slice(g).split(`\\mathrm{${C[a.name]}}`).join(`\\mathrm{${C[a.reportedAs]}}`))}let D=(e.tests??[]).filter(a=>!a.unavailable);if(D.length){let a="(a+b)(c+d)(a+c)(b+d)",g={"Pearson chi-square":`\\chi^2 = \\frac{n(ad-bc)^2}{${a}}`,"Mantel-Haenszel chi-square":`\\chi^2_{\\mathrm{MH}} = \\frac{(n-1)(ad-bc)^2}{${a}}`,"Yates corrected chi-square":`\\chi^2_{\\mathrm{Yates}} = \\frac{n\\left(\\lvert ad-bc\\rvert - n/2\\right)^2}{${a}}`};l+=`

The tests against no association, with $n = a+b+c+d = ${d(b+v+x+y)}$:`;for(let $ of D){q.push($.method);let k=M=>M<1e-4?"< 0.0001":`= ${M.toFixed(4)}`,u=[$.oneTailed===null?"":`one-tailed $p ${k($.oneTailed)}$`,$.twoTailed===null?"":`two-tailed $p ${k($.twoTailed)}$`].filter(Boolean).join(", ");l+=g[$.method]?`

**${$.name}**, ${$.method}:

$$${g[$.method]} = ${c($.statistic??0,2)}$$

${u}.`:`

**${$.name}**, ${$.method}: ${u}.`}l+=`

The exact tests sum the hypergeometric probabilities of the tables sharing these margins: Fisher's, those as probable as this one or less; mid-P, the same with half this table's own probability.`}let F=[...e.reading?.withheld??[],...e.reading?.notEstimable??[]];return F.length&&(l+=`

Not reported under this design: ${F.join(", ")}.`),e.reading?.design===null&&(l+=`

No study design was connected, so these measures are named by their arithmetic and not by what they measure.`),e.strataLeftOut.length&&(l+=`

This table also holds ${e.strataLeftOut.map(a=>`"${a}"`).join(", ")} in ${p}, which is in neither group, so the letters above total ${d(e.total)} and not the table.`),l+=j(q),{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:l,nodeId:n,cites:[...new Set(q)]}}function W(e,n){let i=t=>JSON.stringify(t),o=t=>{let s=B(t),m=P[t]?.uncited,p=s?`fw:methodReference ${i(s)}`:`fw:methodUncited ${i(m||"No source has been read for this method.")}`;return`fw:citesMethod [ a fw:MethodCitation; fw:methodName ${i(t)}; ${p} ]`};return n.map(t=>`${e} fw:machinedNote [ a fw:MachinedNote; fw:noteSection ${i(t.section)}; `+(t.fn?`fw:noteFunction ${i(t.fn)}; `:"")+[...new Set(t.cites||[])].map(s=>`${o(s)}; `).join("")+`fw:noteText ${i(t.text)} ].
`).join("")}function Z(e,n,i,o){let t=e.clusters[0];if(!t)return null;let s=e.totals.cases,m=`Cases were scanned for clusters in place and time with the space-time permutation scan statistic, by ${e.period.unit} of ${i}, ${e.period.start} to ${e.period.end}: ${d(s)} cases at ${d(e.totals.places)} places. For a circle of places $Z$ and a run of ${e.period.unit}s $T$, the cases expected if place and time were unrelated are the circle's cases over the whole period times the run's cases everywhere, over all cases:

$$\\mu = \\frac{C_{Z}\\,C_{T}}{N}$$

and the circle and run are scored by the log likelihood ratio, where $c$ cases are observed, $c > \\mu$:

$$\\log \\mathrm{LR} = c \\ln\\frac{c}{\\mu} + (N - c) \\ln\\frac{N - c}{N - \\mu}$$

The most likely cluster, ${t.start} to ${t.end} at ${d(t.places.length)} ${t.places.length===1?"place":"places"}, held ${d(t.observed)} cases where ${c(t.expected,2)} were expected:

$$${r(t.observed)} \\ln\\frac{${r(t.observed)}}{${c(t.expected,4)}} + ${r(s-t.observed)} \\ln\\frac{${r(s-t.observed)}}{${c(s-t.expected,4)}} = ${c(t.llr,3)}$$

Its p-value, ${c(t.pValue,3)}, is the share of ${d(e.replications)} shuffles of the dates across the cases, plus one, whose highest score anywhere was at least as high (random stream ${e.randomStream}, seed ${e.seed}). Circles held at most ${Math.round(o.maxCaseShare*100)}% of the cases${o.maxRadiusKm?` within ${o.maxRadiusKm} km`:""} and runs were at most ${e.longestRunUnits} ${e.period.unit}s long${o.maxCaseShare===.5&&o.maxTimeShare===.5&&!o.maxRadiusKm?", SaTScan\u2019s defaults":""}.`;return{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:m,nodeId:n,cites:["space-time permutation"]}}function G(e,n,i){let o=e.firstAt["0.05"],t=`The outbreak was replayed day by day with the prospective space-time permutation scan statistic: each day, on the cases with a ${i} up to that day, only runs ending that day were scored, with the expected count and log likelihood ratio of the retrospective scan. `+(o?`The most likely cluster first had a p-value at or under 0.05 on ${o}.`:"On no day did the most likely cluster have a p-value at or under 0.05.")+` Each day's p-value is from ${d(e.replications)} shuffles of the dates (seed ${e.seed}) and is that day's alone: looking every day raises the chance of a false alarm, which was not corrected for. Cases are counted on the day of their ${i}, not the day they were reported.`;return{kind:"machined",id:`${n}:equation`,section:"Methods",fn:"method",text:t,nodeId:n,cites:["space-time permutation"]}}export{P as a,H as b,B as c,J as d,V as e,Y as f,W as g,Z as h,G as i};
//# sourceMappingURL=chunk-KXOMLBRU.js.map
