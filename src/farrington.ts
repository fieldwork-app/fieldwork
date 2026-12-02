/** FARRINGTON FLEXIBLE AND THE CDC'S HISTORICAL LIMITS (0.212 item 4; TODO, the practitioner, 2026-11-21: "Farrington
 *  for syndromic surveillance"). Both compare a period with the same season in earlier years, which the EARS methods,
 *  CUSUM and EWMA, reading only the recent past, cannot.
 *
 *  - Farrington flexible: Noufaily A, Enki DG, Farrington P, Garthwaite P, Andrews N, Charlett A. An improved algorithm
 *    for outbreak detection in multiple surveillance systems. Statistics in Medicine 2013;32(7):1206-1222. After
 *    Farrington CP, Andrews NJ, Beale AD, Catchpole MA. A statistical algorithm for the early detection of outbreaks of
 *    infectious disease. JRSS A 1996;159(3):547-563. A quasi-Poisson model of the same weeks in the past b years (and,
 *    with seasonal periods, of the rest of those years in blocks), refitted with the outlying weeks weighted down, a
 *    trend kept only where it is significant and does not extrapolate past the data, and an upper limit on the 2/3
 *    power scale (Farrington) or a negative binomial quantile (Noufaily).
 *  - Historical limits: Stroup DF, Williamson GD, Herndon JL, Karon JM. Detection of aberrations in the occurrence of
 *    notifiable diseases surveillance data. Statistics in Medicine 1989;8(3):323-329. The last four weeks' count against
 *    fifteen four-week counts of the past five years.
 *
 *  Ported from the R package surveillance 1.25.0 (farringtonFlexible, algo.farrington.*, algo.cdc), read as R prints
 *  them on 2026-12-02, so the two can be compared number for number. One difference is stated rather than hidden: a year
 *  is exactly `periodsPerYear` periods back, as surveillance's own mode for a series without dates; with dates it
 *  realigns to the same weekday, which moves a reference week by one about every six years of 53-week years. */

export interface FarringtonSettings {
  /** Periods in a year: 52 for weeks, 12 for months. */ periodsPerYear:number;
  /** Years of the past read (5). */ years:number;
  /** Periods either side of the same week in each past year (3). */ window:number;
  /** The false-alarm rate the upper limit is set for (0.05). */ alpha:number;
  /** Seasonal blocks fitted from the rest of each past year (1, none; Noufaily recommends 10). */ seasonalPeriods:number;
  /** The most recent periods left out of the model (the window, 3; Noufaily recommends 26). */ recentLeftOut:number;
  /** 'delta', Farrington's limit on the 2/3 power scale; 'nbPlugin', Noufaily's negative binomial quantile. */ limit:'delta'|'nbPlugin';
  /** No signal unless at least `cases` were counted in the last `periods` periods (5 in 4). */ fewest:{cases:number;periods:number};
  /** Down-weight outlying past weeks above this Anscombe residual (2.58), then refit. */ reweightAbove:number;
  /** A time trend is tried, and kept only where its p value is under this (0.05) and it does not extrapolate. */ trendP:number;
}
export const FARRINGTON_DEFAULTS:FarringtonSettings={periodsPerYear:52,years:5,window:3,alpha:0.05,seasonalPeriods:1,recentLeftOut:3,
  limit:'delta',fewest:{cases:5,periods:4},reweightAbove:2.58,trendP:0.05};
/** Noufaily and others' recommendation (2013), as surveillance's documentation gives it. */
export const NOUFAILY_SETTINGS:Partial<FarringtonSettings>={seasonalPeriods:10,recentLeftOut:26,limit:'nbPlugin'};

export interface FarringtonRow {expected:number|null; upper:number|null; score:number|null; signal:boolean|null; phi:number|null; trend:boolean|null}

// ── NUMERICAL HELPERS, each written here and checked against R in tests/farrington.test.mjs ─────────────────────────
/** log Γ(x), Lanczos (g = 7, nine terms), relative error near 1e-15. */
export function logGamma(x:number):number{
  const c=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,
    12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
  if(x<0.5)return Math.log(Math.PI/Math.abs(Math.sin(Math.PI*x)))-logGamma(1-x);
  x-=1;let a=c[0]!;const t=x+7.5;
  for(let i=1;i<9;i++)a+=c[i]!/(x+i);
  return 0.5*Math.log(2*Math.PI)+(x+0.5)*Math.log(t)-t+Math.log(a);
}
/** The regularized incomplete beta I_x(a, b), by Lentz's continued fraction (Numerical Recipes 6.4). */
function incompleteBeta(x:number,a:number,b:number):number{
  if(x<=0)return 0;if(x>=1)return 1;
  const front=Math.exp(logGamma(a+b)-logGamma(a)-logGamma(b)+a*Math.log(x)+b*Math.log(1-x));
  const cf=(x:number,a:number,b:number)=>{const tiny=1e-300;let c=1,d=1-(a+b)*x/(a+1);if(Math.abs(d)<tiny)d=tiny;d=1/d;let h=d;
    for(let m=1;m<=500;m++){const m2=2*m;
      let num=m*(b-m)*x/((a+m2-1)*(a+m2));d=1+num*d;if(Math.abs(d)<tiny)d=tiny;c=1+num/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;h*=d*c;
      num=-(a+m)*(a+b+m)*x/((a+m2)*(a+m2+1));d=1+num*d;if(Math.abs(d)<tiny)d=tiny;c=1+num/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;
      const del=d*c;h*=del;if(Math.abs(del-1)<1e-15)break;}
    return h;};
  return x<(a+1)/(a+b+2)?front*cf(x,a,b)/a:1-front*cf(1-x,b,a)/b;
}
/** Two-sided p of a t statistic on df degrees of freedom, as 2 * pt(-|t|, df). */
export function tTwoSided(t:number,df:number):number{
  if(!(df>0)||!Number.isFinite(t))return NaN;
  return incompleteBeta(df/(df+t*t),df/2,0.5);
}
/** The smallest count whose cumulative probability reaches p, with R's fuzz (1 − 64ε). */
function quantileFromPmf(p:number,logPmf:(k:number)=>number):number{
  const target=p*(1-64*Number.EPSILON);let total=0;
  for(let k=0;k<1e7;k++){total+=Math.exp(logPmf(k));if(total>=target)return k;}
  return Infinity;
}
/** qnbinom(p, size, prob) and qpois(p, lambda). */
export const negativeBinomialQuantile=(p:number,size:number,prob:number)=>quantileFromPmf(p,k=>
  logGamma(k+size)-logGamma(size)-logGamma(k+1)+size*Math.log(prob)+k*Math.log1p(-prob));
export const poissonQuantile=(p:number,lambda:number)=>quantileFromPmf(p,k=>k*Math.log(lambda)-lambda-logGamma(k+1));

/** A small symmetric positive-definite inverse, by Gauss-Jordan with partial pivoting. */
function inverse(A:number[][]):number[][]{
  const n=A.length,M=A.map((r,i)=>[...r,...Array.from({length:n},(_,j)=>i===j?1:0)]);
  for(let c=0;c<n;c++){
    let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r]![c]!)>Math.abs(M[p]![c]!))p=r;
    [M[c],M[p]]=[M[p]!,M[c]!];const piv=M[c]![c]!;
    if(Math.abs(piv)<1e-300)throw new Error('singular');
    for(let j=0;j<2*n;j++)M[c]![j]!/=piv;
    for(let r=0;r<n;r++)if(r!==c){const f=M[r]![c]!;if(f)for(let j=0;j<2*n;j++)M[r]![j]!-=f*M[c]![j]!;}
  }
  return M.map(r=>r.slice(n));
}

interface Fit {beta:number[];mu:number[];w:number[];unscaled:number[][];dispersion:number;df:number;hat:number[];converged:boolean}
/** A quasi-Poisson GLM with a log link, as R's glm.fit computes it: start at y + 0.1, iterate IRLS until the deviance
 *  changes by under 1e-8 relative, at most 25 times. The working weights and the unscaled covariance are those of the
 *  last iteration, as R keeps them; the dispersion is summary.glm's, sum w (y − μ)²/μ over the residual degrees of
 *  freedom, with those weights. */
function quasiPoisson(X:number[][],y:number[],prior:number[]):Fit{
  const n=y.length,p=X[0]!.length;
  let mu=y.map(v=>v+0.1),eta=mu.map(Math.log),dev=Infinity,converged=false;
  const deviance=(m:number[])=>2*y.reduce((t,v,i)=>t+prior[i]!*((v>0?v*Math.log(v/m[i]!):0)-(v-m[i]!)),0);
  let w:number[]=[],XtWXinv:number[][]=[],beta:number[]=[];
  for(let it=0;it<25;it++){
    const z=eta.map((e,i)=>e+(y[i]!-mu[i]!)/mu[i]!);w=mu.map((m,i)=>prior[i]!*m);
    const A=Array.from({length:p},()=>new Array(p).fill(0)),bv=new Array(p).fill(0);
    for(let i=0;i<n;i++)for(let a=0;a<p;a++){bv[a]+=w[i]!*X[i]![a]!*z[i]!;for(let b=0;b<p;b++)A[a]![b]+=w[i]!*X[i]![a]!*X[i]![b]!;}
    XtWXinv=inverse(A);beta=XtWXinv.map(r=>r.reduce((t,v,j)=>t+v*bv[j]!,0));
    eta=X.map(r=>r.reduce((t,v,j)=>t+v*beta[j]!,0));mu=eta.map(Math.exp);
    const d=deviance(mu);
    if(Math.abs(d-dev)/(Math.abs(d)+0.1)<1e-8){converged=true;dev=d;break;}
    dev=d;
  }
  const df=n-p;
  const dispersion=w.reduce((t,wi,i)=>t+wi*((y[i]!-mu[i]!)/mu[i]!)**2,0)/df;
  const hat=X.map((r,i)=>w[i]!*r.reduce((t,v,a)=>t+v*r.reduce((s,u,b)=>s+XtWXinv[a]![b]!*u,0),0));
  return {beta,mu,w,unscaled:XtWXinv,dispersion,df,hat,converged};
}

/** The weeks a time point's model reads, and their seasonal block, as surveillance's blocks() and
 *  algo.farrington.data.glm, for a series without dates: indices from 1. */
function referenceData(k:number,s:FarringtonSettings,observed:readonly number[]):{index:number;block:number}[]{
  const {periodsPerYear:f,years:b,window:w,seasonalPeriods:p}=s;
  const blocks:(number|null)[]=new Array(observed.length+1).fill(null);
  const refs=Array.from({length:b+1},(_,j)=>k-j*f);// k, k − f, …, newest first
  if(refs[b]!-w<1)throw new Error('too short');
  for(let i=k-w;i<=k;i++)blocks[i]=p;
  for(let i=1;i<=b;i++){
    const ref=refs[i]!;for(let x=ref-w;x<=ref+w;x++)blocks[x]=p;
    if(p!==1){
      const period=refs[i-1]!-2*w-1-ref;
      if(period<p-(2*w+1))throw new Error('Too many seasonal periods for this window.');
      const len=Math.floor(period/(p-1)),rest=period%(p-1);
      const lengths=[0,...Array.from({length:p-1},(_,j)=>len+(j<rest?1:0))],cum=lengths.map((_,j)=>lengths.slice(0,j+1).reduce((a,c)=>a+c,0));
      for(let j=1;j<=p-1;j++)for(let x=ref+w+1+cum[j-1]!;x<=ref+w+1+cum[j]!-1;x++)blocks[x]=j;
    }
  }
  for(let i=k-s.recentLeftOut;i<=k;i++)blocks[i]=null;
  const out:{index:number;block:number}[]=[];
  for(let i=1;i<=observed.length;i++)if(blocks[i]!==null&&blocks[i]!==undefined&&Number.isFinite(observed[i-1]))out.push({index:i,block:blocks[i]!});
  return out;
}

/** One time point's model: fitted, reweighted, the trend kept or dropped, and its prediction at k. */
function modelAt(k:number,s:FarringtonSettings,observed:readonly number[]):{fit:number;se:number;phi:number;trend:boolean}|null{
  const data=referenceData(k,s,observed),y=data.map(d=>observed[d.index-1]!);
  const levels=[...new Set(data.map(d=>d.block))].sort((a,b)=>a-b),seasonal=s.seasonalPeriods!==1;
  const row=(index:number,block:number,trend:boolean)=>[1,...(trend?[index]:[]),...(seasonal?levels.slice(1).map(l=>block===l?1:0):[])];
  // AS SURVEILLANCE DOES IT, a quirk kept so the two agree (found 2026-12-02): after reweighting, its fitted model's working
  // weights are replaced by the reweighting weights ω, so summary.glm and predict.glm, which the trend test and the
  // prediction's standard error use, take the dispersion as Σ ω (y − μ)²/μ² over the residual degrees of freedom rather
  // than Σ ω μ (y − μ)²/μ. φ itself, for the limit, is the fitted one. At week 268 of the test series the first is 0.17
  // and φ 2.80: a trend is kept more readily, and the limit's allowance for the prediction's uncertainty is smaller.
  const fitOnce=(trend:boolean):{fit:Fit;phi:number;X:number[][]}|null=>{
    const X=data.map(d=>row(d.index,d.block,trend));
    let fit:Fit;try{fit=quasiPoisson(X,y,y.map(()=>1));}catch{return null;}
    if(!fit.converged)return null;
    let phi=Math.max(fit.dispersion,1);
    if(s.reweightAbove!==Infinity){
      const anscombe=y.map((v,i)=>1.5*(v**(2/3)*fit.mu[i]!**(-1/6)-fit.mu[i]!**0.5)/Math.sqrt(phi*(1-fit.hat[i]!)));
      const gamma=anscombe.length/anscombe.reduce((t,a)=>t+(a>s.reweightAbove?a**-2:1),0);
      const omega=anscombe.map(a=>a>s.reweightAbove?gamma*a**-2:gamma);
      try{fit=quasiPoisson(X,y,omega);}catch{return null;}
      phi=Math.max(fit.dispersion,1);
      fit={...fit,dispersion:omega.reduce((t,o,i)=>t+o*((y[i]!-fit.mu[i]!)/fit.mu[i]!)**2,0)/fit.df};
    }
    return {fit,phi,X};
  };
  const predict=(m:{fit:Fit},trend:boolean)=>{const x0=row(k,s.seasonalPeriods,trend);
    const eta=x0.reduce((t,v,j)=>t+v*m.fit.beta[j]!,0);
    const varEta=m.fit.dispersion*x0.reduce((t,v,a)=>t+v*x0.reduce((u,q,b)=>u+m.fit.unscaled[a]![b]!*q,0),0);
    return {eta,seEta:Math.sqrt(varEta)};};
  let m=fitOnce(true),trend=true;
  if(!m){m=fitOnce(false);trend=false;if(!m)return null;}
  if(trend){
    const {eta}=predict(m,true),coef=m.fit.beta[1]!,se=Math.sqrt(m.fit.dispersion*m.fit.unscaled[1]![1]!);
    const significant=tTwoSided(coef/se,m.fit.df)<s.trendP,noExtrapolation=Math.exp(eta)<=Math.max(...y);
    if(!(s.years>=3&&significant&&noExtrapolation)){trend=false;m=fitOnce(false);if(!m)return null;}
  }
  const {eta,seEta}=predict(m,trend);
  return s.limit==='delta'?{fit:Math.exp(eta),se:Math.exp(eta)*seEta,phi:m.phi,trend}:{fit:eta,se:seEta,phi:m.phi,trend};
}

/** Farrington flexible over a series, period by period; rows before enough years are null. */
export function farrington(observed:readonly number[],settings:Partial<FarringtonSettings>={}):FarringtonRow[]{
  const s={...FARRINGTON_DEFAULTS,...settings,fewest:{...FARRINGTON_DEFAULTS.fewest,...settings.fewest}};
  const z=normalQ(1-s.alpha),first=s.periodsPerYear*s.years+s.window+1;
  return observed.map((y,i)=>{
    const k=i+1,none:FarringtonRow={expected:null,upper:null,score:null,signal:null,phi:null,trend:null};
    if(k<first)return none;
    const model=modelAt(k,s,observed);
    if(!model)return none;
    let upper:number,score:number,expected:number;
    if(s.limit==='delta'){
      const mu0=model.fit,tau=model.phi+model.se**2/mu0,se=Math.sqrt(4/9*mu0**(1/3)*tau);
      upper=(mu0**(2/3)+z*se)**1.5;score=(y-mu0)/(upper-mu0);expected=mu0;
    }else{
      const mu0=Math.exp(model.fit);
      upper=model.phi>1?negativeBinomialQuantile(1-s.alpha,mu0/(model.phi-1),1/model.phi):poissonQuantile(1-s.alpha,mu0);
      // As surveillance computes it: the score's centre is the prediction on its own, link, scale.
      score=(y-model.fit)/(upper-model.fit);expected=mu0;
    }
    const recent=observed.slice(Math.max(0,i-s.fewest.periods+1),i+1).reduce((a,b)=>a+b,0);
    const enough=recent>=s.fewest.cases;
    return {expected:enough?expected:null,upper:enough?upper:null,score,signal:enough&&score>1&&y!==0,phi:model.phi,trend:model.trend};
  });
}

export interface HistoricalSettings {/** 52: weekly only, as the method is defined. */ periodsPerYear:number; /** Years (5). */ years:number; /** Four-week blocks either side (1). */ m:number; /** Two-sided rate (0.025). */ alpha:number}
export const HISTORICAL_DEFAULTS:HistoricalSettings={periodsPerYear:52,years:5,m:1,alpha:0.025};
export interface HistoricalRow {count:number|null; mean:number|null; upper:number|null; signal:boolean|null}
/** The CDC's historical limits, as surveillance's algo.cdc: the last four weeks' count against the fifteen four-week
 *  counts around the same weeks in the past five years, upper limit mean + z(1 − α/2) sd √(1 + 1/15). */
export function historicalLimits(observed:readonly number[],settings:Partial<HistoricalSettings>={}):HistoricalRow[]{
  const s={...HISTORICAL_DEFAULTS,...settings};
  if(s.periodsPerYear!==52)throw new Error('Historical limits are defined for weekly counts: 52 periods a year.');
  const offsets:number[]=[];for(let x=-s.m*4-3;x<=s.m*4;x++)offsets.push(x);
  const z=normalQ(1-s.alpha/2);
  return observed.map((_,i)=>{
    const t=i+1;
    if(t-s.years*s.periodsPerYear-s.m*4-3<1||t<4)return {count:null,mean:null,upper:null,signal:null};
    const idx:number[]=[];for(let j=-s.years;j<=-1;j++)for(const o of offsets)idx.push(t+j*s.periodsPerYear+o);
    idx.sort((a,b)=>a-b);
    const blocks:number[]=[];for(let b=0;b<idx.length;b+=4)blocks.push(idx.slice(b,b+4).reduce((a,x)=>a+observed[x-1]!,0));
    const mean=blocks.reduce((a,b)=>a+b,0)/blocks.length,sd=Math.sqrt(blocks.reduce((a,b)=>a+(b-mean)**2,0)/(blocks.length-1));
    const upper=mean+z*sd*Math.sqrt(1+1/blocks.length),count=observed.slice(i-3,i+1).reduce((a,b)=>a+b,0);
    return {count,mean,upper,signal:count>upper};
  });
}

/** The standard normal quantile, by Wichura's AS 241 (PPND16), to about 1e-16, as R's qnorm. */
export function normalQ(p:number):number{
  const q=p-0.5;
  if(Math.abs(q)<=0.425){const r=0.180625-q*q;
    return q*(((((((2509.0809287301226727*r+33430.575583588128105)*r+67265.770927008700853)*r+45921.953931549871457)*r+13731.693765509461125)*r+1971.5909503065514427)*r+133.14166789178437745)*r+3.387132872796366608)
      /(((((((5226.495278852545925*r+28729.085735721942674)*r+39307.89580009271061)*r+21213.794301586595867)*r+5394.1960214247511077)*r+687.1870074920579083)*r+42.313330701600911252)*r+1);}
  let r=q<0?p:1-p;r=Math.sqrt(-Math.log(r));let x:number;
  if(r<=5){r-=1.6;x=(((((((7.7454501427834140764e-4*r+0.0227238449892691845833)*r+0.24178072517745061177)*r+1.27045825245236838258)*r+3.64784832476320460504)*r+5.7694972214606914055)*r+4.6303378461565452959)*r+1.42343711074968357734)
    /(((((((1.05075007164441684324e-9*r+5.475938084995344946e-4)*r+0.0151986665636164571966)*r+0.14810397642748007459)*r+0.68976733498510000455)*r+1.6763848301838038494)*r+2.05319162663775882187)*r+1);}
  else{r-=5;x=(((((((2.01033439929228813265e-7*r+2.71155556874348757815e-5)*r+0.0012426609473880784386)*r+0.026532189526576123093)*r+0.29656057182850489123)*r+1.7848265399172913358)*r+5.4637849111641143699)*r+6.6579046435011037772)
    /(((((((2.04426310338993978564e-15*r+1.4215117583164458887e-7)*r+1.8463183175100546818e-5)*r+7.868691311456132591e-4)*r+0.0148753612908506148525)*r+0.13692988092273580531)*r+0.59983220655588793769)*r+1);}
  return q<0?-x:x;
}
