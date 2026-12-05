import type {Polygon,Boundary} from './types.js';
import {repairBoundary,type VertexRepair} from './boundary-repair.js';
export {REPAIR_RULE,repairBoundary,type VertexRepair} from './boundary-repair.js';

/** Administrative boundaries from geoBoundaries, chosen by name rather than drawn.
 *
 *  Experiment [14](../docs/experiments/14-gadm-jurisdiction-assets.md) specified this on
 *  2026-10-06 and recorded that "polygon ingestion, jurisdiction selection widgets and GADM
 *  retrieval are not yet implemented". A54 asks to *"select boundary members without forcing a
 *  union"*. This is the acquisition half: which boundaries exist, how large they are, and the
 *  bytes for the ones chosen.
 *
 *  **Everything here follows what the API actually returned**, probed on 2026-10-17 and written
 *  up in [the probe](../docs/research/geoboundaries-probe-2026-10-17.md). Three findings shape
 *  this module:
 *
 *  - **The metadata endpoint carries no geometry.** It returns `admUnitCount`, vertex statistics
 *    and separate download links, so a practitioner can be shown how large a level is BEFORE
 *    anything is fetched. That is what makes "only the boundaries we need" possible.
 *  - **A level may not exist.** `NGA/ADM3` and `BRA/ADM3` return nothing. A picker cannot assume
 *    a hierarchy depth, so an absent level is a normal answer and not an error.
 *  - **The licence is per boundary, not per source.** Six distinct licences across eleven
 *    country-levels, three of them share-alike ODbL. `gbOpen` is a release policy, not a licence,
 *    so each selection carries its own `boundaryLicense` and the receipt can state it.
 *
 *  Nothing here fetches geometry on its own. The caller asks for the levels, shows the cost, and
 *  only then asks for the shapes. */

export const GEOBOUNDARIES_RELEASE='gbOpen';
const API='https://www.geoboundaries.org/api/current';

/** What one administrative level of one country is, before its geometry is downloaded. */
export interface BoundaryLevel {
  iso:string;
  level:string;
  /** Content-keyed by the service: "changes only if the underlying data changes", which is the
   *  anchor A53's versioned jurisdiction identity needs. */
  boundaryID:string;
  name:string;
  units:number;
  meanVertices:number;
  maxVertices:number;
  /** The year the boundary REPRESENTS, which is the frame vintage a rate refuses on when it
   *  disagrees with a numerator period. Levels within one country differ: the DRC is 2017, 2019
   *  and 2010 at ADM1, ADM2 and ADM3. */
  yearRepresented:string;
  licence:string;
  licenceSource:string;
  /** WHO drew the line. For a contested boundary this is the whole question, and a licence names
   *  the terms of reuse, not the authority. geoBoundaries returns it as `boundarySource`. */
  source:string;
  /** What kind of unit this level holds. COD ADM2 answers "territory, city" -- so Bunia (78 km2,
   *  a city) and Irumu (7,986 km2, a territory) are peers in one flat list, two orders of
   *  magnitude apart. The dataset declares the distinction; nothing was reading it. */
  canonical:string;
  geoJsonUrl:string;
  /** Each unit's code by its shapeID, where the level states it apart from the features (0.210, the world's countries):
   *  geoBoundaries' India ADM0 feature covers India and carries Puducherry's shapeName and shapeISO (IN-PY); its file,
   *  IND-ADM0-84047592, says India. */
  codes?:Record<string,string>;
  /** WHICH OF THE FEATURES' PROPERTIES name a unit, where they are not geoBoundaries' shapeID and shapeName; `noCode` is
   *  the value that means no code (Natural Earth's -99). */
  fields?:{id:string;name:string;code:string;noCode?:string};
  /** OUTLINES DRAWN FOR A MAP AT THIS SCALE (Natural Earth, 2026-12-04): drawn, and joined by code, never measured. */
  cartographic?:{scale:string}
}

import countries from '../examples/geoboundaries/countries.json';
import countryNames from '../ontology/country-names.json';

/** Every country geoBoundaries publishes, by ISO3 and name.
 *
 *  Bundled rather than fetched: the ALL/ADM0 response is 410 KB and this is the two fields a
 *  practitioner needs, 9 KB, snapshotted 2026-10-18. Only countries the SOURCE has are listed,
 *  so the picker cannot offer one that comes back empty.
 *
 *  The practitioner asked why a code was being typed at all: *"considering low friction, why do
 *  we not use a country dropdown or a predictive entry selector?"* Choosing WHICH country to
 *  study is a judgment; remembering that the DRC is COD is a lookup, and a lookup is friction
 *  with nothing behind it. */
export const COUNTRIES:readonly {iso:string;name:string}[]=countries.countries;

/** The ISO3 a practitioner meant, from a name or a code, or null.
 *
 *  Accepts the code directly, because somebody who knows it should not be made to scroll, and
 *  matches a name case- and space-insensitively. A prefix match is accepted only when it is
 *  unambiguous -- "Congo" matches two countries and must not silently pick one of them. */
/** THE COUNTRY ALIAS TABLE (ontology/country-names.json, and .ttl in the ontology): every country whose name differs
 *  between sources, by code. "South Korea" is the Republic of Korea, and the practitioner looking for the MERS outbreak
 *  typed it and was told no country matches. Any name in the table finds its code. */
export const COUNTRY_NAMES:readonly {iso3:string;iso2?:string;names:Record<string,string>;differ?:boolean}[]=countryNames.countries as unknown as {iso3:string;iso2?:string;names:Record<string,string>;differ?:boolean}[];
/** The names other than geoBoundaries' own, for the countries geoBoundaries publishes, once each: the picker lists by them. */
export const ALSO_CALLED:readonly {iso:string;name:string}[]=COUNTRY_NAMES.flatMap(c=>{
  const own=c.names.geoboundaries;if(!own)return [];
  return [...new Set(Object.entries(c.names).filter(([source,name])=>source!=='geoboundaries'&&name!==own).map(([,name])=>name))]
    .map(name=>({iso:c.iso3,name}));});
const ISO2=new Map(COUNTRY_NAMES.filter(c=>c.iso2).map(c=>[c.iso2!.toLowerCase(),c.iso3]));
/** The world's countries, one choice in the picker (0.210): held as ALL/ADM0 and ALL/ADM0-share-alike. */
export const WORLD_CHOICE={iso:'ALL',name:"The world's countries"} as const;
/** THE WORLD'S COUNTRIES FOR A WORLD MAP (the practitioner, 2026-12-04): Natural Earth's 1:50m countries, held as
 *  ALL/ADM0-natural-earth-50m. Drawn and joined by code, never measured (experiment 52, narrowed that day). */
export const WORLD_MAP_CHOICE={iso:'ALL-NE',name:"The world's countries, for a world map"} as const;
export const countryName=(iso:string)=>iso===WORLD_CHOICE.iso?WORLD_CHOICE.name:iso===WORLD_MAP_CHOICE.iso?WORLD_MAP_CHOICE.name
  :COUNTRIES.find(c=>c.iso===iso)?.name??iso;

/** THE COUNTRY A STUDY AREA STATES IT IS IN, or null where it states none.
 *
 *  Lives here, beside the country list, because more than one widget needs it: the population
 *  raster asks which country's surface to offer, and Find health facilities asks which country's
 *  export to download. The practitioner, 2026-10-23: *"I should not have to type 3 letter ISO
 *  code because the study area should already pass on that information."*
 *
 *  THE WHOLE SHAPE, not the first three characters. Taking a prefix turned "drawn-by-hand" into
 *  the country "DRA" -- a country that does not exist, attributed to data that would carry it
 *  onward with nothing downstream to show it. geoBoundaries identifiers are ISO3-ADM<level>-<id>,
 *  and that is what is required before a country is claimed. A polygon somebody drew states no
 *  country and gets none: guessing one from coordinates is wrong exactly where it matters, on a
 *  border, and wrong invisibly. */
export function iso3Of(provenance?:{boundaryID?:string}|null):string|null{
  const match=/^([A-Za-z]{3})-ADM\d/.exec(provenance?.boundaryID||'');
  return match?match[1].toUpperCase():null;
}

/** THE COUNTRY A STUDY AREA IS IN, however it came to be known.
 *
 *  The practitioner, 2026-10-23: *"Study Area should have country and connecting study area to
 *  raster should autopopulate country."* An acquired boundary states its country in its own
 *  identifier; a polygon somebody drew states nothing, and then the country is a thing they can
 *  say once, on the area, rather than again in every widget that needs it. Said explicitly it
 *  wins, because a practitioner correcting the application is not a conflict to resolve. */
// THE IDENTIFIER IS ON THE BOUNDARY ITSELF. A study area stores its acquired boundary as `boundary: BoundaryProvenance`,
// `boundaryID` directly on it; this read `boundary.provenance.boundaryID`, which no study area has ever had, so an area
// acquired as Botswana's districts stated no country to any widget (the practitioner, 2026-11-10: "The study area actually
// used adm1 from BWA so I definitely picked a country already in study area"). The nested shape is still read, in case.
export const countryOfArea=(params?:{country?:string;boundary?:{boundaryID?:string;provenance?:{boundaryID?:string}}}|null):string|null=>
  (params?.country&&/^[A-Z]{3}$/.test(params.country)?params.country:null)??iso3Of(params?.boundary)??iso3Of(params?.boundary?.provenance);

/** Every country the study area states, in the order stated. A workflow saved with one `country` reads as a list of
 *  one; an area acquired as administrative units states its boundary's own. */
export function countriesOfArea(params?:{countries?:unknown;country?:string;boundary?:{boundaryID?:string;provenance?:{boundaryID?:string};levels?:{boundaryID?:string}[]}}|null):string[]{
  if(Array.isArray(params?.countries)){
    const listed=params!.countries.filter((c):c is string=>typeof c==='string'&&/^[A-Z]{3}$/.test(c));
    if(listed.length)return [...new Set(listed)];
  }
  // AN AREA ACROSS A BORDER (0.215) states each level's country, in the order the levels were taken.
  const levels=(params?.boundary?.levels??[]).map(l=>iso3Of(l)).filter((c):c is string=>!!c);
  if(levels.length&&!(params?.country&&/^[A-Z]{3}$/.test(params.country)))return [...new Set(levels)];
  const one=countryOfArea(params as {country?:string;boundary?:{boundaryID?:string;provenance?:{boundaryID?:string}}});
  return one?[one]:[];
}

/** Other countries whose name contains what was typed. Empty when the choice is unmistakable.
 *
 *  "Congo" IS the Republic of the Congo's name, so resolving it is correct -- and the
 *  Democratic Republic of the Congo is a different country a thousand kilometres away. Refusing
 *  a correct match would be wrong; resolving it in silence is how experiment 47's warning comes
 *  true, that a name-keyed match "matches the wrong polygon silently". So the near misses are
 *  returned and the dialog names them. */
export function alsoMatching(typed:string,chosen:string):readonly string[]{
  const needle=typed.trim().toLowerCase();
  if(!needle)return [];
  const near=new Set([...COUNTRIES,...ALSO_CALLED].filter(c=>c.iso!==chosen&&c.name.toLowerCase().includes(needle)).map(c=>c.iso));
  return COUNTRIES.filter(c=>near.has(c.iso)).map(c=>c.name);
}

export function resolveCountry(typed:string):string|null{
  const needle=typed.trim().toLowerCase().replace(/\s+/g,' ');
  if(!needle)return null;
  if(needle.replace(/[’']/g,"'")===WORLD_MAP_CHOICE.name.toLowerCase())return WORLD_MAP_CHOICE.iso;
  if(needle.replace(/[’']/g,"'")===WORLD_CHOICE.name.toLowerCase()||needle==='the world'||needle==='world')return WORLD_CHOICE.iso;
  const byCode=COUNTRIES.find(c=>c.iso.toLowerCase()===needle);
  if(byCode)return byCode.iso;
  // Either code: "KR" is KOR. Only a country geoBoundaries publishes is returned, so nothing is offered that comes back empty.
  const byTwo=needle.length===2?ISO2.get(needle):undefined;
  if(byTwo&&COUNTRIES.some(c=>c.iso===byTwo))return byTwo;
  const names=[...COUNTRIES,...ALSO_CALLED];
  const exact=new Set(names.filter(c=>c.name.toLowerCase()===needle).map(c=>c.iso));
  if(exact.size===1)return [...exact][0];
  const prefix=new Set(names.filter(c=>c.name.toLowerCase().startsWith(needle)).map(c=>c.iso));
  return prefix.size===1?[...prefix][0]:null;
}


const text=(v:unknown)=>typeof v==='string'?v.trim():typeof v==='number'?String(v):'';
const count=(v:unknown)=>{const n=Number(v);return Number.isFinite(n)?n:0;};

/** One level's metadata, or null when the country does not publish that level.
 *
 *  Null is an ANSWER. Nigeria has no ADM3; a picker that treated that as a failure would make a
 *  normal fact look like a broken request. */
export function readLevel(iso:string,level:string,payload:unknown):BoundaryLevel|null{
  const record=Array.isArray(payload)?payload[0]:payload;
  if(!record||typeof record!=='object')return null;
  const r=record as Record<string,unknown>;
  const url=text(r.gjDownloadURL);
  if(!url||!text(r.boundaryID))return null;
  return {
    iso:text(r.boundaryISO)||iso,
    level:text(r.boundaryType)||level,
    boundaryID:text(r.boundaryID),
    name:text(r.boundaryName)||`${iso} ${level}`,
    units:count(r.admUnitCount),
    meanVertices:count(r.meanVertices),
    maxVertices:count(r.maxVertices),
    // "2010.0" is what COD/ADM3 returns: a year arriving as a float, which would reach a receipt
    // as a vintage and fail a string comparison against "2010" in silence.
    yearRepresented:text(r.boundaryYearRepresented).replace(/\.0+$/,''),
    licence:text(r.boundaryLicense)||'not stated',
    licenceSource:text(r.licenseSource),
    source:text(r.boundarySource)||'not stated',
    canonical:text(r.boundaryCanonical),
    geoJsonUrl:browserFetchableUrl(url),
  };
}

/** THE COUNTRY OUTLINE THAT GOES WITH A LEVEL, read from the same release (2026-11-23). The simplified geometry, which
 *  the service publishes beside the full one: DR Congo is 339 KB against 2.4 MB, and an outline drawn for context needs
 *  no more. Null where the record names no simplified file, rather than quietly falling back to the full one -- a
 *  context line is not worth a megabyte nobody asked for. */
export function readCountryOutline(iso:string,payload:unknown):{boundaryID:string;name:string;licence:string;
  licenceSource:string;source:string;yearRepresented:string;canonical:string;geoJsonUrl:string}|null{
  const record=Array.isArray(payload)?payload[0]:payload;
  if(!record||typeof record!=='object')return null;
  const r=record as Record<string,unknown>;
  const url=text(r.simplifiedGeometryGeoJSON);
  if(!url||!text(r.boundaryID))return null;
  return {boundaryID:text(r.boundaryID),name:text(r.boundaryName)||iso,
    licence:text(r.boundaryLicense)||'not stated',licenceSource:text(r.licenseSource),
    source:text(r.boundarySource)||'not stated',
    yearRepresented:text(r.boundaryYearRepresented).replace(/\.0+$/,''),
    canonical:text(r.boundaryCanonical),geoJsonUrl:browserFetchableUrl(url)};
}

/** True when a licence obliges anything derived from this boundary to carry the same terms.
 *
 *  Recorded per boundary because the project's own records said geoBoundaries was "CC BY 4.0 …
 *  attribution obligation only" and the service returns ODbL on the DRC and Uganda levels. A
 *  practitioner redistributing a pack needs to be told, not to find out. */
export const isShareAlike=(licence:string)=>/odbl|open database|share.?alike|cc.?by.?sa/i.test(licence);

export const levelUrl=(iso:string,level:string)=>
  `${API}/${GEOBOUNDARIES_RELEASE}/${encodeURIComponent(iso.toUpperCase())}/${encodeURIComponent(level)}/`;

/** The documented download URL is not fetchable from a browser; this is the one that is.
 *
 *  `gjDownloadURL` points at `github.com/<owner>/<repo>/raw/<ref>/<path>`, which answers a 302
 *  carrying an EMPTY `access-control-allow-origin`. A browser is blocked there and never follows
 *  the redirect: "Access to fetch at 'https://github.com/wmgeolab/geoBoundaries/raw/…' has been
 *  blocked by CORS policy." Measured 2026-10-17.
 *
 *  The files are Git LFS -- the raw host returns a 131-byte pointer, not the data -- and the
 *  redirect target is `media.githubusercontent.com/media/<owner>/<repo>/<ref>/<path>`, which
 *  serves the real 550 KB and sends `access-control-allow-origin: *`. The short ref in the
 *  documented URL works there unchanged.
 *
 *  Rewritten rather than proxied, because a proxy would put this project between a practitioner
 *  and their data for no reason other than a redirect's missing header. A URL that is not a
 *  github.com/raw link is returned untouched, so if the service moves its hosting this stops
 *  applying rather than corrupting the new one. */
export function browserFetchableUrl(url:string):string{
  const match=/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/raw\/(.+)$/.exec(url);
  return match?`https://media.githubusercontent.com/media/${match[1]}/${match[2]}/${match[3]}`:url;
}

/** The named units inside a downloaded level, each kept whole.
 *
 *  A54: members are NOT dissolved into one MultiPolygon. "Appending polygons into a MultiPolygon"
 *  loses which unit is which, and a joint investigation across a border is exactly the case where
 *  that matters. */
export interface BoundaryUnit {id:string; name:string; geometry:Polygon|Boundary;
  /** geoBoundaries' shapeISO: a country's ISO 3166-1 alpha-3, a subdivision's ISO 3166-2 where it has one (0.210). */
  code?:string;
  /** What the boundary repair removed from this unit as published, each vertex by kind and position. */
  repairs?:VertexRepair[]}


/** HOW A UNIT IS OFFERED IN THE PICKER: by its name, and, where that name repeats in the level, by where it is.
 *
 *  Found 2026-11-05 choosing New York City's five boroughs from geoBoundaries' 3,233 US counties: 444 names repeat
 *  (5 Richmonds, 2 Kings) and each unit carries only `shapeName` and `shapeID`, with no state. A list of names alone
 *  offered five identical "Richmond" entries. The position is the mean of the unit's vertices, to two decimals: enough
 *  to tell Staten Island (40.58 N, 74.17 W) from Richmond, Virginia, and a statement of where the shape lies rather
 *  than a claim about its centre. The VALUE is the unit's own id where ids are unique, so a choice survives a
 *  re-ordered list and a manual can name it. */
export function unitOptions(units:readonly BoundaryUnit[]):{value:string;label:string}[]{
  const names=new Map<string,number>();
  for(const u of units)names.set(u.name,(names.get(u.name)??0)+1);
  const uniqueIds=new Set(units.map(u=>u.id)).size===units.length;
  const where=(u:BoundaryUnit):string=>{
    const c=(u.geometry as {coordinates?:unknown}).coordinates;
    const flat:number[][]=[];
    const walk=(v:unknown):void=>{if(Array.isArray(v)&&typeof v[0]==='number')flat.push(v as number[]);
      else if(Array.isArray(v))v.forEach(walk);};
    walk(c);
    if(!flat.length)return '';
    const x=flat.reduce((a,p)=>a+p[0]!,0)/flat.length,y=flat.reduce((a,p)=>a+p[1]!,0)/flat.length;
    return ` \u00b7 ${Math.abs(y).toFixed(2)}\u00b0 ${y>=0?'N':'S'}, ${Math.abs(x).toFixed(2)}\u00b0 ${x>=0?'E':'W'}`;
  };
  return units.map((u,i)=>({value:uniqueIds?u.id:String(i),label:u.name+((names.get(u.name)??0)>1?where(u):'')}));
}

export function readUnits(level:BoundaryLevel,geojson:unknown):BoundaryUnit[]{
  const features=(geojson as {features?:unknown[]})?.features;
  if(!Array.isArray(features))return [];
  // A LEVEL THAT NAMES ITS OWN FIELDS (Natural Earth's ADM0_A3, NAME and ISO_A3_EH, 2026-12-04), read as it says.
  const own=level.fields;
  if(own)return features.flatMap(f=>{
    const feature=f as {properties?:Record<string,unknown>; geometry?:Boundary};
    if(!feature?.geometry)return [];
    // A code the level declares for a unit its source gives none (Kosovo's XKX, 2026-12-04) comes first.
    const p=feature.properties??{},id=text(p[own.id]),name=text(p[own.name]),code=level.codes?.[id]??text(p[own.code]);
    if(!id)return [];
    const {geometry,repairs}=repairBoundary(feature.geometry);
    return [{id,name:name||id,geometry,...(code&&code!==own.noCode?{code}:{}),...(repairs.length?{repairs}:{})}];
  });
  return features.flatMap((f,index)=>{
    const feature=f as {properties?:Record<string,unknown>; geometry?:Boundary};
    if(!feature?.geometry)return [];
    const p=feature.properties??{};
    // shapeName and shapeID are geoBoundaries' own fields. Falling back to a positional id keeps
    // a unit addressable when a file omits them rather than dropping it silently.
    const name=text(p.shapeName)||text(p.shapeGroup)||`${level.level} ${index+1}`;
    const {geometry,repairs}=repairBoundary(feature.geometry);
    const code=level.codes?.[text(p.shapeID)]??text(p.shapeISO);
    return [{id:text(p.shapeID)||`${level.boundaryID}-${index}`,name,geometry,...(code?{code}:{}),...(repairs.length?{repairs}:{})}];
  });
}

/** A BOUNDARY FILE THE PRACTITIONER ALREADY HAS, read as units the same way a downloaded level is.
 *
 *  The practitioner, 2026-10-24: *"Study area then for polygon input. I have mentioned before
 *  that a study area is actually a polygon input."* It is the second half of the direction
 *  `a-study-area-is-a-polygon`, stated 2026-10-22: the first half let Combined area take an area,
 *  and this is where polygons come IN. Of the five port types only `polygons` had no source
 *  widget, and the answer is not a sixth source -- a study area already holds several published
 *  outlines with provenance naming each, which is what a polygon layer is.
 *
 *  WHAT THIS CANNOT KNOW, and therefore does not claim. A downloaded level carries a licence, an
 *  authority and a year from geoBoundaries. A file from the practitioner's own machine carries
 *  none of that, and guessing would put words in a source's mouth. The level this builds states
 *  "not stated" for all three and names the file it came from, so a receipt citing it says where
 *  the line came from and that its terms were not declared here. */
export function localBoundaryLevel(filename:string,featureCount:number):BoundaryLevel{
  return {iso:'',level:'file',boundaryID:`local:${filename}`,name:filename,units:featureCount,
    meanVertices:0,maxVertices:0,yearRepresented:'not stated',licence:'not stated',
    licenceSource:'',source:`Local file supplied by the practitioner: ${filename}`,
    canonical:'as published in the file',geoJsonUrl:filename};
}

/** The units inside a file the practitioner chose, named by a property they name.
 *
 *  `readUnits` looks for geoBoundaries' own `shapeName` and `shapeID`. A file from anywhere else
 *  uses its own words -- the CSDS South London layer calls it `subdist` -- so the property is
 *  asked for rather than guessed, and a feature without it is still kept and still addressable by
 *  position. Dropping a boundary because its name column was called something else would lose
 *  geography over a spelling. */
export function unitsFromFile(geojson:unknown,nameProperty:string,boundaryID:string):BoundaryUnit[]{
  const features=(geojson as {features?:unknown[]})?.features;
  if(!Array.isArray(features))
    throw new Error('That file is not a GeoJSON FeatureCollection, so it holds no boundaries to read.');
  const units=features.flatMap((f,index)=>{
    const feature=f as {id?:unknown; properties?:Record<string,unknown>; geometry?:Boundary};
    const g=feature?.geometry as {type?:string}|undefined;
    // Points and lines are not boundaries. They are skipped rather than refused, so a mixed file
    // still yields its polygons and the count below says how many were left.
    if(!g||(g.type!=='Polygon'&&g.type!=='MultiPolygon'))return [];
    const p=feature.properties??{};
    const name=text(p[nameProperty])||text(p.name)||text(p.shapeName)||`feature ${index+1}`;
    const {geometry,repairs}=repairBoundary(feature.geometry as Boundary);
    return [{id:text(feature.id)||text(p[nameProperty])||`${boundaryID}-${index}`,name,geometry,...(repairs.length?{repairs}:{})}];
  });
  if(!units.length)
    throw new Error('That file has no Polygon or MultiPolygon features, so there is no boundary in it to use.');
  return units;
}

/** What choosing these units costs and obliges, for the practitioner to see before downloading. */
export function selectionSummary(level:BoundaryLevel,chosen:readonly BoundaryUnit[]):string{
  const vintage=level.yearRepresented?`represents ${level.yearRepresented}`:'states no year';
  const terms=isShareAlike(level.licence)
    ? `${level.licence} — SHARE-ALIKE: anything derived from this and redistributed carries the same terms`
    : level.licence;
  return `${chosen.length} of ${level.units} ${level.level} units · ${vintage} · ${terms}`;
}

/** The jurisdiction's own outline, exactly as its source published it.
 *
 *  The practitioner, 2026-10-18: *"selecting Bunia gave me a square not the jurisdictional
 *  polygon."* It did, and that was a shortcut I documented instead of fixing. A bounding box
 *  includes ground that is not in the jurisdiction at all, which for an outbreak investigation
 *  is the difference between a district and the land around it.
 *
 *  **It is used as it arrives.** `validateDrawnGeometry` once accepted one exterior ring of 3 to
 *  200 vertices and no holes -- decision A03 in [01](../docs/experiments/01-study-area.md),
 *  explicitly a DRAWING contract: "holes, antimeridian crossings, and polar latitudes ... are
 *  explicitly outside this drawing contract". Measured against real jurisdictions that ceiling
 *  rejected 147 of 189 DRC ADM2 units, and 22 more carried enclaves no vertex budget reaches
 *  (docs/research/vertex-contract-probe-2026-10-18.md).
 *
 *  The practitioner, 2026-10-18: *"we want to admit polygons as long as they do not overrun
 *  memory."* So the ceiling is a measured byte budget and an outline is admitted whole. What was
 *  admitted is still reported -- vertices, size, enclaves kept -- because the size of what a
 *  study area now holds is a number a practitioner should see, the standard
 *  `fw:circleAreaFraction` sets where "the approximation is a number rather than a footnote".
 *
 *  A MultiPolygon still keeps its largest part and says so. An island or an exclave is not
 *  carried, because one study area holds one outline, and losing it silently would be worse. */
export interface PublishedBoundary {
  /** Every ring as published: the exterior first, then any interior rings. */
  rings:[number,number][][];
  vertices:number;
  /** Interior rings -- enclaves. 22 of 189 DRC ADM2 units carry one. */
  holes:number;
  /** Parts not carried, because one study area holds one outline. */
  partsDropped:number;
  /** Every part, each its rings. `rings` is the largest, kept for callers that draw one. */
  parts:[number,number][][][];
  bytes:number;
}

/** A published outline, admitted whole. Nothing is thinned to meet a vertex count.
 *
 *  The practitioner, 2026-10-18: *"we want to admit polygons as long as they do not overrun
 *  memory."* Simplifying to 200 vertices preserved area to within 0.05% while moving up to 0.82%
 *  of a unit across its own edge, and the edge is where a cross-border question lives, so the
 *  thinning was not a cheaper version of the boundary but a different one. The size limit now
 *  lives in validateDrawnGeometry as a byte budget, which refuses an outline it cannot store
 *  rather than quietly reshaping it.
 */
export function publishedRings(geometry:unknown):PublishedBoundary|null{
  const g=geometry as {type?:string;coordinates?:unknown};
  const polygons:[number,number][][][]=g?.type==='MultiPolygon'
    ?(g.coordinates as [number,number][][][])
    :g?.type==='Polygon'?[g.coordinates as [number,number][][]]:[];
  if(!polygons.length)return null;
  const usable=polygons.filter(poly=>Array.isArray(poly[0])&&poly[0].length>=4);
  if(!usable.length)return null;
  // EVERY PART IS CARRIED. The largest part used to stand for the whole, because a study area held one outline; it has
  // held several since units became parts of a MultiPolygon, and one unit with several parts is the same case. Uganda
  // at ADM0 is 48 parts, the mainland and the islands of Lake Victoria among them; keeping only the mainland dropped
  // the Ssese Islands, found 2026-11-05.
  const parts=usable.map(poly=>poly.filter(r=>Array.isArray(r)&&r.length>=4));
  const rings=parts.reduce((a,b)=>b[0]!.length>a[0]!.length?b:a);
  const vertices=parts.reduce((sum,poly)=>sum+poly.reduce((n,r)=>n+r.length-1,0),0);
  return {rings,parts,vertices,holes:parts.reduce((n,poly)=>n+poly.length-1,0),partsDropped:0,
    bytes:JSON.stringify(parts).length};
}

/** What was admitted, for the practitioner to read before applying it. */
export function publishedNote(unit:string,b:PublishedBoundary):string{
  const parts=b.parts.length>1?` ${b.parts.length} separate parts, all carried.`:'';
  const holes=b.holes?` ${b.holes} interior ring${b.holes===1?'':'s'} kept, so enclaves stay outside the area.`:'';
  return `${unit}: the boundary as published, ${b.vertices} vertices, ${Math.round(b.bytes/1024)} KB.`
    +`${holes}${parts}`;
}

