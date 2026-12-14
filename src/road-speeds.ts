/** THE STREET ENGINE'S ROAD CLASSES AND SPEEDS (0.229, TODO item 1), apart from the engine so a surface that names
 *  them does not load it. */
/** Road classes by the number the street engine gives them (its `ROAD_CLASSES`, in Graphways' speed table's order). */
export const ROAD_CLASSES=['motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary',
  'secondary_link','tertiary','tertiary_link','unclassified','residential','living_street','service','track','road'] as const;
/** Graphways' driving speeds by road class, km an hour, in the order of `ROAD_CLASSES` (its `Profile::default`, at
 *  bf2184f), and its speed for any other class. Said wherever a time is read from them; the engine holds the same. */
export const ROAD_SPEEDS_KMH=[110,60,90,45,65,45,55,40,45,35,45,30,10,20,20,50] as const;
export const OTHER_ROAD_KMH=50;
/** Not in a network built for driving: Graphways leaves service roads and tracks out, as OSMnx's `drive` network does,
 *  so their speeds are never used and never said (tests/engine-build.test.mjs). */
export const NOT_DRIVEN:readonly string[]=['service','track'];
/** The classes a driving network holds, in the table's order: the ones whose speed can be set. */
export const DRIVEN_CLASSES=ROAD_CLASSES.filter(c=>!NOT_DRIVEN.includes(c));
/** A SPEED, km an hour, as a speed set in Configure… must be (review of PR #50): a number above nothing and below no
 *  limit. Infinity gave 0 seconds; 0, a negative or not a number fell back to the engine's speed while the receipt said
 *  "residential 0 (set here)". */
export const isSpeed=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>0;
/** The speeds set that are not speeds, each as "residential 0", for the step to say before it runs. */
export const notSpeeds=(set:Readonly<Record<string,unknown>>|undefined)=>
  Object.entries(set??{}).filter(([,v])=>!isSpeed(v)).map(([c,v])=>`${c==='other'?'any other road':c.replace(/_/g,' ')} ${typeof v==='string'?JSON.stringify(v):String(v)}`);
/** The engine's speed for a class, km an hour; `other` for any class the table does not list. */
export const engineSpeedKmh=(roadClass:string)=>roadClass==='other'?OTHER_ROAD_KMH:ROAD_SPEEDS_KMH[ROAD_CLASSES.indexOf(roadClass as typeof ROAD_CLASSES[number])]??OTHER_ROAD_KMH;
/** The speeds, as a reader is told them: the engine's, or those set in Configure… (0.229), each set one marked. */
export const roadSpeedsWords=(set:Readonly<Record<string,number>>={})=>{
  const one=(c:string,label:string)=>`${label} ${set[c]??engineSpeedKmh(c)}${set[c]!==undefined&&set[c]!==engineSpeedKmh(c)?' (set here)':''}`;
  return DRIVEN_CLASSES.map(c=>one(c,c.replace(/_/g,' '))).join(', ')+`, ${one('other','any other road')} km an hour`;
};
/** Whether any speed set differs from the engine's. */
export const speedsChanged=(set:Readonly<Record<string,number>>|undefined)=>
  !!set&&Object.entries(set).some(([c,v])=>v!==engineSpeedKmh(c));
