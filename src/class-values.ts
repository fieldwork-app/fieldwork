/** THE VALUES TYPED FOR A MAP'S CLASSES, "At values I give" (PR #59's review, 2026-12-15): split on every comma, 1,000
 *  was read as 0 and 1. A comma between a digit and exactly three digits is a thousands separator, as a population is
 *  written; any other comma, a semicolon or a space separates two values. The box shows back what was read. */
export function readClassValues(typed:string):number[]{
  const joined=typed.replace(/(\d),(?=\d{3}(?!\d))/g,'$1');
  return [...new Set(joined.split(/[,;\s]+/).filter(Boolean).map(Number).filter(Number.isFinite))].sort((a,b)=>a-b);
}
