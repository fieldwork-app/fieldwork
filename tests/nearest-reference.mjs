/** THE NEAREST CANDIDATE AND DEDUPLICATION'S PAIRS AS TYPESCRIPT FOUND THEM until 2026-12-11 (src/nearest-neighbour.ts
 *  `nearestOf` and the pair loop of src/deduplicate-points.ts at ada4778d): one geodesic for every pair. Kept as the
 *  reference kernel/src/nearest.rs is held to: tests/nearest-kernel.test.mjs. Not used by the application. */
import {distanceKm} from '../build/nearest-neighbour.js';

export function nearestReference(from,candidates,positionOf){
  let best=null;
  for(const candidate of candidates){
    const position=positionOf(candidate);
    if(!position)continue;
    const kilometres=distanceKm(from,position);
    if(!best||kilometres<best.kilometres)best={candidate,kilometres};
  }
  return best;
}
/** Every pair i < j in different groups, with its metres, and the cross-group pairs over the distance. */
export function pairsReference(points,groups,blockDistanceM){
  const pairs=[];let blocked=0;
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
    if(groups[i]===groups[j])continue;
    const metres=distanceKm(points[i],points[j])*1000;
    if(metres>blockDistanceM){blocked++;continue;}
    pairs.push([i,j,metres]);
  }
  return {pairs,blocked};
}
