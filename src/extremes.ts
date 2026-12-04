/** THE LOWEST AND HIGHEST OF MANY VALUES, FOLDED, NEVER SPREAD (0.214; Copilot's review of PR #19 and the TODO's 66
 *  spreads). `Math.min(...values)` passes every value as an argument, and past about 120,000 in Chromium and Node
 *  (65,536 in Safari) the call throws "Maximum call stack size exceeded": a junction layer, a boundary's vertices and a
 *  group's rows all reach that. Fixed one place at a time three times before (network-preview.ts, static-map.ts,
 *  study-area.ts); these are the one way now. As Math.min and Math.max: Infinity and -Infinity for none, NaN if any is. */
export function lowest(values:Iterable<number>):number{
  let out=Infinity;
  for(const v of values){if(Number.isNaN(v))return NaN;if(v<out)out=v;}
  return out;
}
export function highest(values:Iterable<number>):number{
  let out=-Infinity;
  for(const v of values){if(Number.isNaN(v))return NaN;if(v>out)out=v;}
  return out;
}
