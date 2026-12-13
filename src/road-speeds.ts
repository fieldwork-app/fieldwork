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
/** The speeds, as a reader is told them. */
export const roadSpeedsWords=()=>ROAD_CLASSES.flatMap((c,i)=>NOT_DRIVEN.includes(c)?[]:[`${c.replace(/_/g,' ')} ${ROAD_SPEEDS_KMH[i]}`]).join(', ')
  +`, any other road ${OTHER_ROAD_KMH} km an hour`;
