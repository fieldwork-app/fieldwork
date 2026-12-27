import test from 'node:test';
import assert from 'node:assert/strict';
import {fitRegression,regressionReceipt,regressionSentence} from '../build/regression.js';

/** REGRESSION UNDER A SURVEY'S DESIGN (data-2, 2026-12-27; stat-1's order, decided 2026-12-19: "the stratified cluster
 *  sandwich in the kernel, beside HAC"). Where the table declares a weight, a stratum or a cluster, the coefficients
 *  are the weighted fit's and their intervals the design's: Taylor linearization of the weighted score, t on the
 *  clusters less the strata less the coefficients beside the intercept. Twelve records in two strata, one of one cluster;
 *  every figure is svy 2026.1.1's (sample.glm.binary, count and continuous; Singleton "center"). */
const X=[0.5,1.2,2.0,0.3,1.8,2.6,0.9,1.4,3.1,0.2,2.2,1.0];
const B=[0,1,1,0,1,1,0,0,1,1,0,1],N=[1,2,4,0,3,5,1,2,6,0,4,2];
const Y=[1.1,2.3,3.9,0.8,3.1,4.8,2.0,2.2,5.9,0.4,4.1,2.5];
const W=[1.0,2.0,1.5,1.0,2.5,1.0,3.0,1.0,2.0,1.5,1.0,2.0];
const H=[...Array(9).fill('h0'),...Array(3).fill('h1')],C=['c0','c0','c0','c1','c1','c1','c2','c2','c2','c3','c3','c3'];
const rows=(edit=r=>r)=>X.map((x,i)=>edit({x,b:B[i],n:N[i],y:Y[i],w:String(W[i]),h:H[i],c:C[i]},i));
const survey={weight:'w',stratum:'h',cluster:'c'};
const exposure={column:'x',as:'numeric'};
const SPEC={logistic:{family:'logistic',outcome:'b',cases:['1'],controls:['0'],exposure,survey},
  poisson:{family:'poisson',outcome:'n',exposure,survey},linear:{family:'linear',outcome:'y',exposure,survey}};
const close=(a,b,tol,what)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${what}: ${a} against ${b}`);
// svy's slope: estimate, standard error, link-scale limits, p; df 1.
const SVY={logistic:[1.1275008552590622,1.082067539697309,-12.621470842503783,14.876472553021909,0.48691161957237916],
  poisson:[0.7746049486237088,0.06848393055196268,-0.09556589410749827,1.644775791354916,0.05613849719499447],
  linear:[1.7705669437421574,0.04502701935495271,1.1984444171584276,2.342689470325887,0.01618629208240353]};

for(const family of ['logistic','poisson','linear'])test(`a ${family} model under the design is svy's, its interval t on 1 degree of freedom`,()=>{
  const r=fitRegression(rows(),SPEC[family]);
  const [b,se,lo,hi,p]=SVY[family],e=r.estimates[0];
  close(e.coefficient,b,1e-8,'slope');close(e.se,se,1e-8,'standard error');close(e.p,p,1e-8,'p');
  const scale=family==='linear'?v=>v:Math.exp;
  close(e.lower,scale(lo),1e-8,'lower');close(e.upper,scale(hi),1e-8,'upper');
  assert.equal(r.errors,'the survey’s design (Taylor linearization, t on 1 degree of freedom)');
  assert.deepEqual({df:r.survey.degreesOfFreedom,clusters:r.survey.clusters,strata:r.survey.strata,lonely:r.survey.lonely},
    {df:2,clusters:4,strata:2,lonely:['h1']});
});

test('the sentence says the design, the degrees of freedom and the lonely stratum',()=>{
  const r=fitRegression(rows(),SPEC.poisson);
  const said=regressionSentence(r,{family:'poisson',outcome:'n',exposure,adjust:[],errors:'wald'});
  assert.match(said,/Fitted under the survey’s declared design \(weight w, stratum h, cluster c\)/);
  assert.match(said,/t on 1 degree of freedom: 4 clusters less 2 strata, less 1 coefficient beside the intercept/);
  assert.match(said,/h h1 has one cluster, centred on the overall mean/);
});

test('a record with no usable weight, stratum or cluster is left out, and counted',()=>{
  const r=fitRegression(rows((row,i)=>i===2?{...row,w:''}:i===5?{...row,c:''}:row),SPEC.linear);
  assert.equal(r.rows.used,10);assert.equal(r.rows.reasons['no usable weight, stratum or cluster'],2);
});

test('matched sets, absorbed strata and a negative binomial model say the design is not used; HAC chosen is said unused',()=>{
  const strata=fitRegression(rows(),{...SPEC.poisson,strata:'h'});
  assert.equal(strata.survey,undefined);assert.match(strata.surveyNotEstimated,/strata absorbed as fixed effects/);
  const nb=fitRegression(rows(),{...SPEC.poisson,family:'negbin'});
  assert.match(nb.surveyNotEstimated,/negative binomial/);
  const hac=fitRegression(rows(),{...SPEC.poisson,errors:{kind:'hac',lag:1}});
  assert.equal(hac.survey.settingNotUsed,'HAC');
  close(hac.estimates[0].se,SVY.poisson[1],1e-8,'the design\'s standard error, not HAC\'s');
  // No design declared: the model as before, on z.
  const plain=fitRegression(rows(),{...SPEC.poisson,survey:undefined});
  assert.equal(plain.survey,undefined);assert.equal(plain.errors,'model-based (Wald)');
});

test('the receipt holds the design and parses',async()=>{
  const {Parser}=await import('n3');
  const r=fitRegression(rows(),SPEC.linear);
  const receipt=regressionReceipt({id:'m'},r,{family:'linear',outcome:'y',exposure,adjust:[],errors:'wald'},'run','src',false);
  assert.match(receipt.facts,/fw:surveyClusterField "c"/);assert.match(receipt.facts,/fw:surveyClusterCount "4"/);
  assert.match(receipt.facts,/fw:surveyLonelyStratumCount "1"/);
  assert.ok(new Parser().parse(receipt.facts).length>10);
});
