/** The upper tail of the standard normal, P(Z > x), through the complementary error function. Shared by Regression's
 *  Wald p-values and Spatial autocorrelation's z by formula. */
export function normalUpper(x:number):number{
  // BELOW ZERO the tail is one less the tail above, and at the middle the fit's 0.500000015 is held to one half, so a
  // two-sided p is never above one (Gemini's review of PR #43, 2026-12-11).
  if(x<0)return 1-normalUpper(-x);
  // erfc by Numerical Recipes' Chebyshev fit, relative error below 1.2e-7.
  const t=1/(1+0.5*x/Math.SQRT2);
  const y=t*Math.exp(-(x*x/2)-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807
    +t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277)))))))));
  return Math.min(0.5,y/2);
}
