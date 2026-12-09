import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {readStata} from '../build/stata.js';
import {fitRegression,specFrom} from '../build/regression.js';

/** LONDON'S OZONE AND DEATHS, 2002-2006 (Bhaskaran and others 2013, the 0.222 regression work): the paper's three rate
 *  ratios per 10 µg/m³, crude, then adjusted for season and trend by a cubic B-spline of time with 35 degrees of
 *  freedom, then also for temperature in tenths. Quasi-Poisson: Wald intervals scaled by the Pearson dispersion. The
 *  targets are statsmodels 0.15's GLM on the same file, with patsy's bs, which is R's; the paper prints 0.991
 *  (0.987-0.994), 1.007 (1.003-1.010) and 1.003 (0.999-1.006). Needs Regression to take a ratio per 10 units, a spline
 *  over a date, a column cut into groups at its quantiles, and 46 columns. */
const FILE=new URL('../../example-2002-london-ozone/data/londondataset2002_2006.dta',import.meta.url);
const skip=existsSync(FILE)?false:'the London example is not checked out beside this repository';

const rows=()=>{
  const t=readStata(new Uint8Array(readFileSync(FILE)));
  return t.rows.map(r=>Object.fromEntries(t.headers.map((h,i)=>[h,r[i]])));
};
const base={family:'poisson',outcome:'numdeaths',exposure:{column:'ozone',as:'numeric',per:10},adjust:[],errors:'overdispersed'};
const models=[
  ['crude',[],-0.00936368922041799,0.001766441502715913],
  ['season and trend',[{column:'date',as:'spline',df:35}],0.006608466614902945,0.0015988429168320509],
  ['and temperature',[{column:'date',as:'spline',df:35},{column:'temperature',as:'quantiles',groups:10}],0.002660343334711504,0.0016495959017879171],
];
for(const [name,adjust,b,se] of models){
  test(`London's ozone, ${name}: the rate ratio per 10 µg/m³ is statsmodels'`,{skip},()=>{
    const r=fitRegression(rows(),specFrom({...base,adjust}));
    const e=r.estimates[0];
    assert.equal(r.rows.used,1826);
    assert.ok(Math.abs(Math.log(e.ratio)-b)<1e-7,`${Math.log(e.ratio)} against ${b}`);
    assert.ok(Math.abs(e.se-se)/se<1e-5,`${e.se} against ${se}`);
  });
}
