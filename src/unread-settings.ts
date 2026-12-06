/** SETTINGS A STEP KEEPS THAT ITS WAY OF WORKING NEVER READS (the features audit, features-9, 2026-12-06).
 *
 *  The audit found ten settings stored in pinned examples that nothing reads: Deduplicate records in table form keeping
 *  the distances and thresholds of point linkage, Find health facilities from a list keeping a source, kinds, a country
 *  (the Philippines, in Sierra Leone) and a confidence, and Point data keeping "sequential" pin IDs, which is what an
 *  absent setting means. A stored value reads as a choice somebody made, so a setting the step does not read is not
 *  kept. The practitioner, 2026-12-06: *"We have to fix the rest of these settings."*
 *
 *  One rule, used where a workflow is read and where a dialog saves. A value a later change of form would need again is
 *  filled from its default where that form reads it, never stored ahead of time. */
import type {ParamsByType} from './types.js';

/** Deduplicate records' point linkage, as a new step starts it. */
export const DEDUP_POINT_DEFAULTS={nameField:'name',fuzzyThreshold:0.88,blockDistanceM:500,nearDistanceM:50,matchThreshold:2,reviewThreshold:1} as const;
/** Find health facilities inside a study area, as a new step starts it. */
export const FACILITY_AREA_DEFAULTS={source:'openstreetmap-live' as const,kinds:['hospital','clinic'],requireName:true,country:'',minConfidence:0.7};

/** Point linkage's settings, each from the step or its default. */
export function dedupPointSettings(p:ParamsByType['deduplicate_records']){
  return {nameField:p.nameField??DEDUP_POINT_DEFAULTS.nameField,nameMatch:p.nameMatch,
    fuzzyThreshold:p.fuzzyThreshold??DEDUP_POINT_DEFAULTS.fuzzyThreshold,blockDistanceM:p.blockDistanceM??DEDUP_POINT_DEFAULTS.blockDistanceM,
    nearDistanceM:p.nearDistanceM??DEDUP_POINT_DEFAULTS.nearDistanceM,matchThreshold:p.matchThreshold??DEDUP_POINT_DEFAULTS.matchThreshold,
    reviewThreshold:p.reviewThreshold??DEDUP_POINT_DEFAULTS.reviewThreshold};
}
/** The study-area search's settings, each from the step or its default. */
export function facilityAreaSettings(p:ParamsByType['find_health_facilities']){
  return {source:p.source??FACILITY_AREA_DEFAULTS.source,kinds:p.kinds??[...FACILITY_AREA_DEFAULTS.kinds],
    requireName:p.requireName??FACILITY_AREA_DEFAULTS.requireName,country:p.country??FACILITY_AREA_DEFAULTS.country,
    minConfidence:p.minConfidence??FACILITY_AREA_DEFAULTS.minConfidence};
}

/** The settings a step stores that its form does not read, by name. */
export function unreadSettings(node:{type:string;params:unknown}):string[]{
  const p=(node.params??{}) as Record<string,unknown>,has=(k:string)=>p[k]!==undefined;
  const out:string[]=[];
  if(node.type==='deduplicate_records'){
    const table=p.format==='table';
    const unread=table?['pointInputCount','nameField','blockDistanceM','nearDistanceM','matchThreshold','reviewThreshold']
      :['blockColumns','blockMatch','compareColumns'];
    if(p.nameMatch!=='fuzzy')unread.push('fuzzyThreshold');
    out.push(...unread.filter(has));
  }
  if(node.type==='find_health_facilities'){
    if(p.mode==='list')out.push(...['source','kinds','requireName','country','minConfidence'].filter(has));
    else{
      // The confidence is Overture's; the country is read by the one source that needs it, the HOT country export.
      if(has('minConfidence')&&p.source!=='overture-places')out.push('minConfidence');
      if(has('country')&&p.source!=='hdx-hot-export')out.push('country');
    }
  }
  // ABSENT MEANS SEQUENTIAL (experiment 09): only UUIDs are a choice to keep.
  if(node.type==='point_input'&&p.pinIdStrategy==='sequential')out.push('pinIdStrategy');
  return out;
}

/** Removes them, and says which were removed. */
export function dropUnreadSettings(node:{type:string;params:unknown}):string[]{
  const gone=unreadSettings(node),p=node.params as Record<string,unknown>;
  for(const k of gone)delete p[k];
  return gone;
}
