/** A NETCDF COORDINATE AXIS AS A REGULAR GRID'S: its first value and its step. Evenly spaced to a millionth of a step at
 *  every node: a grid that is not regular has no single cell size. A missing value, or one value repeated (a step of 0),
 *  is not a regular axis (the independent review of 2026-12-02, worker-10). */
export function regularAxis(values:ArrayLike<number>,label:string):{first:number;step:number}{
  if(values.length<2)throw new Error(`The ${label} axis has fewer than two values.`);
  for(let i=0;i<values.length;i++)if(!Number.isFinite(values[i]))
    throw new Error(`The ${label} axis has no value at index ${i}, so it is not a regular grid. Only regular latitude-longitude grids are read.`);
  const step=(values[values.length-1]!-values[0]!)/(values.length-1);
  if(step===0)throw new Error(`The ${label} axis holds the same value throughout, so its cells have no size. Only regular latitude-longitude grids are read.`);
  for(let i=1;i<values.length;i++)if(Math.abs(values[i]!-values[0]!-i*step)>Math.abs(step)*1e-6+1e-9)
    throw new Error(`The ${label} axis is not evenly spaced (at index ${i}), so it is not a regular grid. Only regular latitude-longitude grids are read.`);
  return {first:values[0]!,step};
}
