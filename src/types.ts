import type {EvidenceReference} from './evidence.js';
import type {Polygon, MultiPolygon, Point, Position} from 'geojson';
export type {Polygon, Position};
export type Boundary = Polygon | MultiPolygon;
export type Bounds = [number, number, number, number];
export type Scalar = string | number | boolean | null;

/** Which basemap an interactive map draws under everything else.
 *
 *  Declared HERE and not in the renderer: a type-only import of `catchment-map.js` pulled that
 *  module into the worker compile, which has no DOM library, and the build refused it. The
 *  renderer imports this instead. The `ofm-` entries are OpenFreeMap vector styles and need
 *  MapLibre; the others are raster XYZ and need nothing beyond Leaflet. */
/** The values, as DATA, because three places had each written their own copy of this list and the
 *  shortest one decided what a practitioner could keep. On 2026-10-20 the validator still allowed
 *  only none, osm and topo, so choosing an OpenFreeMap style was refused and rolled back -- which
 *  is why the practitioner reported not having OpenFreeMap three days after it was built and
 *  drawing. The union is derived from this, the validator reads it, and the renderer owes every
 *  member a label by a Record type that will not compile if one is missing. */
// The basemap vocabulary lives in its own module: it must be readable without Leaflet and it
// must be testable, and this file is neither a build entry point nor free of type-only consumers.
// Re-exported here because `BasemapChoice` is named across the node parameter types below.
export {BASEMAP_CHOICES,VECTOR_BASEMAP_CHOICES,isVectorBasemapChoice,basemapsFor,
  basemapAvailable,type BasemapChoice} from './basemaps.js';
// Imported as well as re-exported: a re-exported type is not in scope for the parameter types
// further down this file.
import type {BasemapChoice} from './basemaps.js';
import type {QueryPlan} from './query-builder.js';

export type AttributeType = 'text' | 'number' | 'integer' | 'boolean' | 'date' | 'datetime';
export interface AttributeDefinition {key:string; type:AttributeType; allowedValues?:Scalar[]; defaultValue?:Scalar; label?:string}
export interface FormField extends AttributeDefinition {label:string; required?:boolean}
/** A photo on a pin: a JPEG of at most 2,048 px, kept by its digest; no location or camera details are in it. */
export interface PinPhoto {sha256:string; mime:'image/jpeg'; bytes:number; width:number; height:number; addedAt:string; caption?:string}
export interface PointFeature {type:'Feature'; id:string; properties:Record<string,Scalar> & {name:string}; geometry:Point|null}
export interface PointCollection {type:'FeatureCollection'; features:PointFeature[];
  /** What one record is, where Point data's Describe columns… says it (0.231 item 7). */ record?:{one:string;many:string}}
export interface SpatialReference {datum:'WGS84'; geodeticCRS:'EPSG:4326'; geometryCRS:'OGC:CRS84'; axisOrder:'longitude-latitude'; units:'degree'}
/** The frame of a value that has been projected to metres mid-workflow. Deliberately NOT allowed
 *  in a saved node's params: `validateSpatialReference` still accepts the geographic one only, so
 *  a hand-edited workflow cannot declare its points projected and have the application believe it.
 *  A projected frame is produced by `reproject` at run time, on the value, where the coordinates
 *  that match the label were computed in the same step that wrote it. */
export interface ProjectedReference {datum:'WGS84'; geodeticCRS:'EPSG:4326'; geometryCRS:string; axisOrder:'easting-northing'; units:'metre'}
export type AnySpatialReference = SpatialReference | ProjectedReference;
export const isProjectedReference=(reference:AnySpatialReference|undefined):reference is ProjectedReference=>reference?.units==='metre';
export interface PointLayer extends PointCollection {sourceNodeId:string;
  /** THE PORT THIS LAYER ARRIVED AT, carried because the layer's identity and the wire disagree
   *  whenever a step sits between the source and the map: `clip_points_to_area` passes the
   *  original input's `sourceNodeId` through, so the drawn marks are stamped with the input while
   *  the edge names the clip. Reported 2026-11-23 -- bats clipped to DRC buried a mine pin that
   *  no reordering in Manage layers could lift, because the layer list keyed the stack by the
   *  edge and the marks by the input, and a layer the list cannot find is drawn on top. The port
   *  is the one name both sides agree on. */
  port?:string; label?:string; spatialReference?:AnySpatialReference; attributeDefinitions?:AttributeDefinition[];
  /** The source table's column the point ids were read from, when they were read from one. */
  idColumn?:string}
export type PointInput = PointLayer | {layers:PointLayer[]};
export interface SourceInfo {format:string; [key:string]:unknown}
/** `dataRef` is the digest of this node's payload, present when the payload is held once in the
 *  project's dataset store instead of inline in every workflow that uses it (experiment 122,
 *  phase two). It is written at the moment a practitioner reuses an input from a sibling workflow,
 *  and read only by the storage layer: a workflow in memory ALWAYS carries its `data`, hydrated
 *  before `validateWorkflow` sees it, so no widget, no execution path and no receipt knows the
 *  reference exists. Measured on the four 1854 cholera workflows: 131,552 bytes of the 401,576 in
 *  their input nodes were redundant copies, 263,104 against the double write.
 *
 *  Only the three ACQUIRED inputs carry it. `study_area` does not: a drawn boundary is a decision
 *  made per question, and the four cholera workflows hold three deliberately different Soho
 *  extents. See `SHAREABLE_INPUT_TYPES` in project.ts. */
export interface PointParams {label:string; data:PointCollection; dataRef?:string; spatialReference?:SpatialReference}
/** A column read as a different kind than the file held it, because a practitioner asked.
 *
 *  Experiment 117. The repair changes the records this node carries, so it is recorded on the
 *  node and stated in the run evidence. A workflow whose data has been altered and does not say
 *  so is the thing this application exists not to produce -- and the alteration is the same
 *  class of act as a unit conversion, which this project refuses to do silently. */
export interface ColumnRepair {column:string; to:'number'|'boolean'|'term'; cast:number; unreadable:string[]; at:string}
export interface ObservationParams extends PointParams {
  /** Read from a connected table at run time: x (longitude) and y (latitude) columns, CRS84. Experiment 178. */
  fromTable?:import('./table-points.js').TableMapping;
  fields?:FormField[]; attributeRules?:AttributeDefinition[]; sourceInfo?:SourceInfo; pinIdStrategy?:'uuid'|'sequential'; repairs?:ColumnRepair[];
  /** Each pin's photos, by the pin's record ID (experiment 09, 2026-11-22): digests and captions; the bytes are on the device. */
  pinPhotos?:Record<string,PinPhoto[]>;
  /** Values edited by hand in Data quality (experiment 214), applied after the repairs, to a copy. */
  edits?:import('./cell-edits.js').EditEntry[];
  /** WHAT THE POINTS ARE AND WHERE THEY CAME FROM, as Tabular data and Polygon input record it: a source note in Methods
   *  and a reference in References (2026-11-14: Hagelloch's cases were cited nowhere in the publication). */
  provenance?:import('./input-provenance.js').InputProvenance;
  /** What the records' columns mean, their scale and codes, and the data dictionary they came with: as Tabular data's
   *  (experiments 172, 211). Hagelloch's `class` is read here, which is why Point data has them too. */
  columns?:import('./column-metadata.js').ColumnDeclarations;
  dictionaryCheck?:import('./column-metadata.js').DictionaryCheck;
  dictionary?:import('./column-metadata.js').TableDictionary; dictionaryRef?:string;
  /** WHAT ONE RECORD IS, said in Describe columns… (0.231 item 7): a count of the records is named in it. */
  record?:{one:string;many:string}}
/** One committed extent of a study area: the shape, how it was drawn, and when it was kept. */
/** Where an acquired boundary came from, carried so the receipt can say whose line it is.
 *
 *  The practitioner, 2026-10-18: *"The fact that a polygon when we add the provenance is a claim
 *  to authenticity straight from the source we should not even attempt to simplify it."* The
 *  claim runs both ways. Admitting a boundary unmodified is only half of it; a receipt that
 *  cannot name the authority behind the line makes an unattributable claim. geoBoundaries gives
 *  the licence AND `boundarySource` -- the licence states the terms of reuse, the source states
 *  who drew it, and for a contested frontier only the second one answers anything.
 */
/** One published level an area was taken from: who drew it, under what terms, and where it was read. */
export interface BoundaryLevel {boundaryID:string;source:string;licence:string;licenceSource:string;yearRepresented:string;
  canonical:string;retrievedFrom:string;retrievedAt:string;cartographic?:BoundaryProvenance['cartographic']}
export interface BoundaryProvenance {
  /** The level's content-keyed identifier, e.g. COD-ADM2-63176286. */
  boundaryID:string;
  /** The unit's own identifier and name within that level. With several units these are joined,
   *  which is how they have always been written and how every reader of them still works. */
  unitID:string;
  unitName:string;
  /** EACH UNIT, STILL ITSELF. A54 asks to "select boundary members without forcing a union", and
   *  acquisition honours it -- `readUnits` keeps every unit whole and named. Application did not:
   *  several units became one MultiPolygon and one comma-joined `unitName`, so which ring was
   *  which stopped being recorded at the moment it entered the workflow. Nothing could then join
   *  a figure to a boundary, which is what a choropleth is.
   *
   *  The parts of `geometry` are in this order, so `units[i]` names part i. Optional because
   *  every study area saved before 2026-10-24 has none, and a boundary with one unit does not
   *  need it. */
  units?:{id:string;name:string;code?:string;
    /** Which of `levels` the unit was taken from, where the area holds more than one level. */
    level?:number}[];
  /** EVERY LEVEL THE AREA WAS TAKEN FROM, where there is more than one (0.215): a study area across a border holds
   *  units of two countries' levels, each with its own source and licence. The fields above are then the first
   *  level's identity, and its source, licence and licence source name every level's. Absent for one level. */
  levels?:BoundaryLevel[];
  /** The authority that drew it, e.g. "Referenciel Geographique Commun, OCHA DR Congo". */
  source:string;
  licence:string;
  licenceSource:string;
  /** The year the boundary represents, which is not the year it was published. */
  yearRepresented:string;
  /** What kind of unit the level holds, e.g. "territory, city". */
  canonical:string;
  /** The file the geometry was read from, and when. */
  retrievedFrom:string;
  retrievedAt:string;
  /** Vertices as published. A receipt can be checked against this. */
  vertices:number;
  /** A fingerprint of the geometry AS PUBLISHED.
   *
   *  The practitioner, 2026-10-18: *"When the user chooses to modify a bounding box from a known
   *  source like geoBoundaries, that modification should show up in the N3 receipts."* Dragging a
   *  vertex, or replacing the outline with a box, makes the shape no longer the source's -- and a
   *  receipt still citing that source would be attributing our line to them. CC BY requires
   *  indicating that changes were made, so this is a licence obligation as much as an honesty
   *  one. Comparing the current geometry against this is how the receipt knows which it is. */
  publishedHash:string;
  /** WHAT THE BOUNDARY REPAIR REMOVED (2026-11-09), by unit, kind and position, under `REPAIR_RULE`. `publishedHash` is
   *  taken after it, so an edit made later is still told apart; this is the change from the source as published. */
  repairs?:{unit:string; kind:'repeated'|'spike'; at:Position}[];
  /** OUTLINES DRAWN FOR A MAP AT THIS SCALE, not for measuring (Natural Earth's 1:50m countries; experiment 52, narrowed by
   *  the practitioner 2026-12-04). A step that measures or places points refuses them. */
  cartographic?:{scale:string};
}

export interface AreaRevision {at:string; geometry:Boundary; selectionMode:'bbox'|'polygon'|'circle'; restoredFrom?:number}

/** `revisions` is every extent this area has had, oldest first, the last being the current one.
 *
 *  A study area is not permanent -- the practitioner, 2026-10-17: *"it can be revisited and
 *  expanded"*, and experiment 01 has a step called "Correct, save, and revisit". But its IRI is
 *  node-scoped, `urn:fieldwork:area:<id>`, unlike every other area in this application, which
 *  mints per run. So a redrawn boundary kept the same identifier with different geometry, and two
 *  runs either side of a revision asserted one entity with two conflicting shapes and nothing
 *  saying it had changed.
 *
 *  One entry means the original. More means the area was revised, and the receipt can then answer
 *  the practitioner's two questions -- did we revise our study area, and when -- in PROV rather
 *  than in new vocabulary.
 *
 *  The GEOMETRY is kept, not only the date, because the practitioner asked for the versions to be
 *  selectable: *"so investigators can go back to previous assumptions"*. Restoring one does not
 *  rewrite the history -- it appends a new entry carrying the old shape and `restoredFrom`, so the
 *  record says "on this date we went back to the extent of that date" rather than quietly
 *  shortening the chain. An investigation that narrowed its area and then widened it again is
 *  exactly the emergent-strategy case this project means to keep. */
/** `country` is the ISO3 this area is in, said once here rather than again in every widget that
 *  needs it. An acquired boundary states it in its own identifier and this is left unset; a
 *  polygon somebody drew states nothing, and then this is where they say it. */
/** WHO DREW THIS SHAPE, when nothing can be fetched to reproduce it.
 *
 *  The practitioner, 2026-10-29, settling the seven study areas the worked-example audit counts as
 *  carrying a geometry with no declared source: *"For study area, it's easy -- any study area
 *  sourced from geoboundaries gets that provenance. Anything else will either be the user or
 *  someone else, depends on who created the study area if collaborative project."*
 *
 *  So a drawn extent's provenance is a PERSON, not a dataset, and that is the complete answer
 *  rather than a weaker one: a hand-drawn boundary cannot be re-fetched by anybody, and the
 *  strongest true statement about where it came from is who drew it and when.
 *
 *  It also applies to an ACQUIRED boundary that was then altered. `studyAreaN3` already refuses to
 *  attribute a modified shape to its source -- *"The source is cited for what this was derived
 *  from, not as the author of this shape"* -- and this is the author that sentence leaves unnamed.
 *
 *  `basis` travels with it so a receipt cannot overstate the name: see `src/identity.ts`, where
 *  `declared` means somebody typed it and nothing checked it. */
export type DrawnBy = {login:string; basis:import('./identity.js').IdentityBasis; at?:string};
export type AreaParams = {source:'drawn'; label:string; selectionMode:'bbox'|'polygon'|'circle'; geometry:Boundary|null; spatialReference?:SpatialReference; country?:string;
  /** The countries it lies in, one or more (experiment 204); `country` is the one-country form it replaces. */
  countries?:string[];
  /** WHAT ITS UNITS ARE CALLED, plural, said once as the country is (2026-11-20): "provinces". Figures read it as {units}.
   *  Where unstated, the boundary's own name for its level is used if it is one. */
  unitName?:string} & {
  /** THE COUNTRY OUTLINE, FOR CONTEXT (2026-11-23). The practitioner, of a province drawn with nothing around it:
   *  *"when we pick admin boundary other than ADM0 ... we can have the option to include the ADM0 boundary as well
   *  for context."* A province alone on a map is hard to place. Acquired with the units, from the same geoBoundaries
   *  release, as the SIMPLIFIED outline: 339 KB for DR Congo against 2.4 MB, and a context line needs no more. It is
   *  drawn, never measured against: nothing clips, counts or joins to it, and it carries its own licence because the
   *  country's terms are not the province's to inherit. */
  countryOutline?:{geometry:Boundary; provenance:BoundaryProvenance;
    /** An area across a border (0.216): the other countries' outlines, each with its own licence, in the order the
     *  area states them. Their parts follow the first country's in `geometry`. */
    others?:BoundaryProvenance[]};
} & {revisions?:AreaRevision[]; boundary?:BoundaryProvenance; drawnBy?:DrawnBy; /** The key the outline and its revisions are kept under in the payload store; written on save, read only by storage. */ areaRef?:string};
export interface Exclusion {sourceNodeId:string; featureId:string; signature:string; reason:string}
export type AreaUnit = 'm2'|'km2'|'ha'|'ft2'|'acre'|'mi2';
export interface Measurement {squareMetres:number; value:number; unit:AreaUnit; method:string}
export interface ParamsByType {
  mean_center:{label:string;zone:number;hemisphere:'north'|'south';weightField?:string};
  compare_point_sets:{label:string;zone:number;hemisphere:'north'|'south';centers?:boolean};
  comparison_map:{label:string};
  donut_geomask:{label:string;innerM:number;outerM:number;seed:number;radialDraw?:'distance'|'area';drawMoves?:boolean;
    /** False keeps the points out of no held water: the lakes the boundaries repository holds for a picked study area are
     *  used unless this says not (TODO item 42). */
    heldWater?:false};
  aggregate_points_to_h3_cell:{label:string;resolution:number;minOccupancy:number};
  buffer_area:{label:string;distanceM:number};
  table_input:{
    /** THE TEXT A SHORT TABLE WAS TYPED FROM (2026-11-23), kept beside the rows so reopening Configure... shows what
     *  was written rather than making the practitioner type it again to change one cell. Present only for a table
     *  made in the Type or paste tab. */
    typedText?:string;
    provenance?:import('./input-provenance.js').InputProvenance;/** A long read's value named otherwise: the file's column it is read from (2026-11-20). */ valueColumn?:string;label:string;
    /** Values edited by hand in Data quality (experiment 214), applied to a copy when the rows are handed on. */
    edits?:import('./cell-edits.js').EditEntry[];
    /** Where the table is fetched from, kept in place of its rows when the project leaves the device. Experiment 170. */
    remote?:import('./remote-table.js').RemoteTableSource;
    keys:string[];valueField:string;unit?:string;data:import('./data-table.js').DataTable;dataRef?:string;source?:import('./data-table.js').DataTableSource;
    /** WHAT ONE ROW IS, said in Describe columns… (0.231 item 7): a count of the rows is named in it. */
    record?:{one:string;many:string};
    /** Key columns whose DISTINCT values this input derives and carries.
     *
     *  P3 of experiment 115: the distinct values are a knob on the input widget, not a
     *  derivation in the middle of the graph. The constraint then lives where the data
     *  enters, which is where it can be acted on -- a practitioner who meets it at import
     *  can fix the file, one who meets it three steps downstream cannot. */
    distinctValuesFor?:string[];
    /** THE SELECTION A WIDE FILE WAS READ WITH, absent on a table read as long.
     *
     *  The stored table is long either way -- `keys` and `valueField` above describe it, and the
     *  rest of the application reads one shape. What this records is the shape the FILE was in
     *  and the columns taken from it, which the long fields cannot reconstruct: `keys` holds the
     *  subject keys plus `measureKey`, and the value columns have become values of that key, so
     *  reopening the editor without this would offer a melted table's columns against the
     *  original file's headers and preselect nothing.
     *
     *  Also what the receipt cites. A run that melted four columns into a measure key did
     *  something to the file it was given, and a reader of the receipt is entitled to know
     *  which columns were taken -- the more so because they are NAMED rather than inferred, so
     *  a column the file gained later is absent from the analysis by decision. */
    wide?:{keys:string[];valueFields:string[];measureKey:string;
      /** What each value column is called in the analysis, where that is not its column
       *  name. Keyed by column; a column absent here keeps its own. Recorded in the receipt,
       *  because a rename changes what a name means and a reader checking the numbers
       *  against the published file has to be able to follow it back. */
      measureNames?:Record<string,string>};
    /** THE FILE AS IT WAS PUBLISHED, kept so the melt can happen during the run.
     *
     *  Headers and cells exactly as parsed. With `convertOnRun` set, this is the node's TRUTH
     *  and `data` may be empty until a run computes it -- the state `core.ts` already allows for
     *  a Reproject node with no file.
     *
     *  Why a worked example wants it: the baked long tables in the South London bundle are
     *  52,619 bytes and the four CSVs they came from are 3,972. More than the size, it is that a
     *  melt done once in a dialog is invisible, and a melt done by the run is a step with a
     *  receipt -- which is what "prepared outside the application" meant and what this ends. */
    sourceTable?:{headers:string[];rows:string[][]};
    /** What the columns mean (experiment 172), and the last dictionary checked against the file. */
    columns?:import('./column-metadata.js').ColumnDeclarations;
    dictionaryCheck?:import('./column-metadata.js').DictionaryCheck;
    /** THE DATA DICTIONARY IMPORTED WITH THE TABLE (experiment 211): the file as read, every sheet, kept by its digest
     *  under `dictionaryRef` like the table's own source. The project lists it as one of its dictionaries. */
    dictionary?:import('./column-metadata.js').TableDictionary;
    dictionaryRef?:string;
    /** Where `sourceTable` is kept on the device: `source:` and the file's SHA-256. Kept out of the saved workflow
     *  like `dataRef` data, because a wide file of 92 columns did not fit in it (2026-11-04, NYC). */
    sourceRef?:string;
    /** Melt `sourceTable` on every run rather than reading the stored `data`. */
    convertOnRun?:boolean};
  /** A SCANNED OR PUBLISHED MAP, drawn under a workflow in the workflow's own projection.
   *
   *  `data` is the image as a data URI and `dataRef` its digest, which is the same pair
   *  `point_input` uses: `dehydrateWorkflow` lifts one copy into the payload store and every
   *  workflow that shows the same plate shares it. The field is called `data` for that reason
   *  rather than for elegance -- the machinery is generic and reusing it beats a second copy of
   *  it. See docs/experiments/143-a-georeferenced-plate-as-ground.md. */
  map_image_input:{label:string;data?:string;dataRef?:string;
    /** The image's own facts, so a figure can say what it drew without decoding it. */
    image:{width:number;height:number;bytes:number;sha256:string;filename?:string};
    /** West, south, east, north in CRS84. A north-up affine world file reduces to exactly this;
     *  a rotated one does not, and is refused rather than drawn as a box in the wrong place. */
    bounds:[number,number,number,number];
    /** 0 to 1. Ground is under everything, and a plate a practitioner wants to read through is
     *  the ordinary case rather than an edge one. */
    opacity?:number;
    source?:{title?:string;url?:string;licence?:string;note?:string};
    /** HOW IT WAS PLACED (experiment 201): from a world file, or by points matched between the image and today's map,
     *  kept so the placement can be read, repeated and corrected. `world` is the placement either way, in CRS84 with
     *  the origin at the top-left pixel's centre; where it carries rotation, `bounds` is the envelope of its corners. */
    placement?:'world-file'|'points';world?:import('./map-image.js').WorldFile;
    controlPoints?:import('./georeference.js').ControlPoint[];placementModel?:import('./georeference.js').PlacementModel;
    /** WHERE A GEOTIFF'S OWN TAGS PUT IT, and what it said of its projection (TODO 35): kept beside the placement a shift
     *  moved it to, so a reader sees that it was corrected, by how much, and on which pairs. */
    tagsWorld?:import('./map-image.js').WorldFile;tagsSaid?:string;tagsGeographic?:string;tagsDatum?:string;
    /** A worked example's features to find, in order (experiment 201). Written by the example, never by a click. */
    guide?:import('./georeference.js').GuidePoint[];
    /** The image a worked example offers, chosen only when the learner asks: served beside the application (`url`), or a
     *  file a curated example repository pins (`from`, 2026-11-13: Snow's Map 2), fetched and checked by its digest. */
    offered?:{url?:string;from?:{example:string;path:string};filename:string;credit:string;width?:number;height?:number}};
  /** Retired 2026-11-05; the params a saved one held, so it can be named when refused. */
  rate_ratio:{label:string;compared:string;reference:string;level:90|95|99;method:'log-normal'};
  /** Time to event (data-1, experiment 265): the subjects' start, end and event, follow-up's end, groups and days. */
  time_to_event:{label:string;startField?:string;endField?:string;eventField?:string;eventValues?:string[];followUpEnds?:string;groupBy?:string;riskAtDays?:number[]};
  rate:{label:string;/** Polygons: one record per polygon, its columns, such as a unit's land_km2 (TODO item 42). */source?:'points'|'table'|'polygons';
    /** How a table holds the two numbers: one row per measure (`long`, the default), or both on one row (`wide`). */
    tableForm?:'long'|'wide';measureKey?:string;
    /** A 95% interval for each proportion (0.220): the table becomes one row per group and statistic. */
    interval?:boolean;
    /** The cases whose outcome is not yet known, for a proportion (fepi-3, 0.236). */
    unresolvedField?:string;standardize?:import('./rate-standardize.js').StandardizeMethod;stratumField?:string;referenceStratumColumn?:string;referencePopulationColumn?:string;referenceEventsColumn?:string;numeratorField:string;denominatorField:string;groupBy?:string;bandWidth?:number;denominatorUnit:import('./rate.js').DenominatorUnit;rateKind:import('./rate.js').RateKind;multiplier:number;minimumDenominator:number;numeratorPeriod:string;denominatorVintage:string};
  /** RETIRED 2026-11-08 into Apply ruleset (experiment 188). Kept so a saved workflow holding one can be migrated. */
  derive_value:{label:string;keyColumn:string;left:string;operator:'minus'|'plus'|'times'|'dividedBy';right:string;name:string};
  /** `range`, when present, keeps the rows between two values instead of the ones named, both
   *  ends included; an empty end is open. `values` is kept so switching back loses nothing. */
  /** ONE ROW PER VALUE (experiment 246): the column whose cells list several values, and the separator between them. */
  one_row_per_value:{label:string;column?:string;separator?:string};
  /** DESCRIPTIVE STATISTICS (experiment 257): the columns to describe (absent: every column), the column whose groups
   *  each is described within, the column whose strata repeat that, and what a category's percent is of. */
  descriptive_statistics:{label:string;columns?:string[];by?:string;within?:string;percentOf?:'group'|'value';
    /** Percentiles beyond the quartiles, for columns of numbers (fepi-4, 0.236). */ percentiles?:number[]};
  /** POOL ESTIMATES ACROSS STUDIES (experiment 245): the columns naming each study and holding its events and total, an
   *  optional column to pool within, and the between-study variance estimator and interval, each stated in the receipt. */
  /** CLUSTERED BEYOND CHANCE, OVER AREAS (experiment 247): one numeric column, or events and a population standardised
   *  first, tested for Moran's I over the layer and local Moran per area; shuffles and their seed, stated in the receipt. */
  spatial_autocorrelation:{label:string;measure?:'value'|'rate';valueField?:string;eventsField?:string;populationField?:string;
    shuffles?:number;seed?:number;islands?:'nearest'|'leave-out';multiplicity?:'none'|'holm'|'fdr'};
  pool_estimates:{label:string;studyField?:string;eventsField?:string;totalField?:string;groupBy?:string;
    estimator?:import('./pool-estimates.js').PoolEstimator;hartungKnapp?:boolean;model?:import('./pool-estimates.js').PoolModel};
  select_rows:{label:string;keyColumn:string;values:string[];range?:{from:string;to:string};
    /** Keep every row but those holding one of `values` (experiment 182). */ leaveOut?:boolean;
    /** Each cell of `keyColumn` lists several values with this between them; a row matches when any one does. */
    separator?:string;
    /** THE FIRST n BY A VALUE (experiment 244, 2026-12-09): set, it is what the step keeps, and the values and range are
     *  not read. See `FirstRequest`. */
    first?:import('./select-rows.js').FirstRequest};
  /** Logistic or Poisson regression over a table's rows (experiment 167). Terms name columns of the table: the row's
   *  key columns and its value field alike. `order` is the column rows are sorted by for HAC errors. */
  regression:{label:string;family:'logistic'|'poisson'|'negbin'|'linear';outcome:string;cases?:string[];controls?:string[];
    exposure:{column:string;as:'numeric'|'categorical'|'spline'|'quantiles';reference?:string;df?:number;groups?:number;per?:number};
    /** ONE MODEL PER COLUMN (experiment 185): two or more exposure columns, the first being `exposure.column`, each
     *  entered as `exposure` says and fitted on its own rows. Absent or one column: the single model. */
    exposureColumns?:string[];
    /** WHAT THE STEP GIVES (experiment 247): the estimates, or each row with its fitted value and residual. */
    gives?:'estimates'|'rows';
    /** `perModel` (experiment 185): with several exposure columns, this variable FOLLOWS THE SHIFT, and model k is
     *  adjusted for `perModel[k]` in its place; `column` is then `perModel[0]`. */
    adjust:{column:string;as:'numeric'|'categorical'|'spline'|'quantiles';reference?:string;df?:number;groups?:number;perModel?:string[]}[];
    /** One strata column, or several taken together (experiment 182). */
    strata?:string|string[];offset?:string;errors:'wald'|'profile'|'overdispersed'|'hac';hacLag?:number;order?:string;level?:number;
    /** With one model per exposure column, each exposure's p adjusted over them all (stat-3); none when absent. */
    multiplicity?:'none'|'holm'|'fdr';
    /** One declared interaction: the exposure times this variable, which is one of `adjust` (ds-7). */
    interaction?:{modifier:string};
    /** The outcome alone, a count model with no exposure: its mean or rate, and for negative binomial its spread. */
    noExposure?:boolean};
  /** DETECT UNUSUAL COUNTS (2026-11-21): a table of counts per period, one series or one per `groupField`, and a method
   *  with its settings; see aberration.ts. */
  detect_unusual_counts:{label:string;timeField:string;groupField?:string;method:import('./aberration.js').DetectMethod;
    baseline?:number;alpha?:number;minSigma?:number;baselinePeriods?:number;k?:number;h?:number;reset?:boolean;lambda?:number;L?:number;
    periodsPerYear?:number;years?:number;window?:number};
  /** QUERY TABLES WITH SQL (experiment 248): a single SELECT over the tables connected, named by their steps' labels. */
  query_tables:{label:string;query?:string;
    /** How many tables it reads, 1 and up; absent is 1. */ tableCount?:number;
    /** The unit of a column the query makes, declared on the step. */ units?:Record<string,string>;
    /** The builder's form, kept so the dialog opens where it was left; the query alone runs. */ plan?:QueryPlan};
  append_rows:{label:string;nameSource?:boolean;sourceColumn?:string;firstLabel?:string;secondLabel?:string;newKey?:string;
    /** How many tables it stacks, 2 and up; absent is 2 (experiment 181). */ tableCount?:number;
    labels?:string[];labelsAreNumbers?:{unit:string};
    /** A table's own column stacked under the first table's name for it (2026-11-20). */
    stackUnder?:{table:number;column:string;as:string}[];
    /** Every table's value column stacked under this one name (2026-11-29). */
    valuesAs?:string};
  /** A POLYGON LAYER READ FROM A FILE, which nothing could do until 2026-10-28.
   *
   *  Seven node types emit `polygons` and every one of them DERIVES polygons from something else --
   *  points allocated to cells, a table joined to an area, a hull, a corridor, a stack of other
   *  layers. None was a source, so a layer that exists as a published file had no way in. South
   *  London's `geo/map2-water-supply-zones.geojson` had been in that repository since 2026-10-24
   *  and had reached a workflow never: the three territories Snow drew, of which the purple one,
   *  *"Area in which the pipes of both Companies are intermingled"*, is the zone where attributing
   *  supply by sub-district misclassifies. See docs/experiments/145-polygons-as-a-source.md for the
   *  admission review.
   *
   *  READ AS PUBLISHED. Nothing is clipped, simplified or reprojected on the way in. A file whose
   *  coordinates are not CRS84 degrees is refused rather than converted, because converting it
   *  silently would hand on a different shape from the one its author published. */
  /** LINES (experiment 229, 2026-11-22): routes, tracks and borders, read from a GPX, KML, KMZ or GeoJSON file, or made
   *  from two study areas as the stretch of the first's outline within `toleranceM` of the second's. See line-layer.ts. */
  /** ROUTES AND FLOWS DRAWN ON A MAP joined the file and the border on 2026-11-24, as pushpins place points. A
   *  drawn layer keeps its lines in `data`, as a file's does; nothing else differs, because the order of the
   *  positions already carries the direction a flow needs. */
  line_input:{label:string;inputMethod:'file'|'border'|'drawn';data?:LineLayer;file?:string;toleranceM?:number};
  polygon_input:{
    hidden?:string[];
    /** Cut each feature to the box the read was scoped to, dropping what falls wholly outside.
     *  Applied at run time rather than baked into the stored features, so the read stays
     *  untouched and the cut is a choice the receipt records. */
    clipToBox?:boolean;
    /** What the practitioner calls each feature, over whatever the file called it. Keyed by
     *  feature id. A map whose polygons are "Feature 37" names nothing a reader can use, and the
     *  file is not always carrying a property worth naming them by. */
    names?:Record<string,string>;
    /** Groups of features unioned into one, each keeping the group's first name. Two reaches of
     *  one river, or a dock drawn as four touching basins, are one thing a workflow counts once. */
    merges?:string[][];label:string;
    /** The features, as parsed. Empty until a file is imported, which is the state `core.ts`
     *  already allows for a raster or a network with no file. */
    data:{features:{id:string;name:string;geometry:import('./types.js').Boundary;
      properties:Record<string,Scalar>}[]};
    /** The digest of those features, when they were ACQUIRED rather than read from a file.
     *
     *  Measured 2026-10-28 on South London's water: 186 features at 45 vertices minimum are
     *  32,999 vertices and 788 kB of params, against a 5,226,496-byte store written twice per
     *  save -- 15% of the whole workspace for one layer. A traced layer is nothing like it:
     *  Snow's three territories are 367 vertices. So `data` in the workflow was right for every
     *  polygon layer that existed before acquisition did, and stops being right the moment a
     *  widget can read a region. An acquired layer goes to the payload store once and the
     *  workflow keeps this reference, which is what `network_input` already does and for the
     *  same reason -- see docs/experiments/121. A layer read from a file keeps neither. */
    dataRef?:string;
    /** Which property names each feature, chosen by the practitioner rather than guessed. Nothing
     *  here is inferred from a column name -- the same rule the records table states. */
    nameField?:string;
    /** What to call the layer where a reader toggles it. */
    layerName?:string;
    /** Where the file came from and on what terms, so a published boundary is not redistributed
     *  through a workflow without saying whose line it is. */
    provenance?:import('./input-provenance.js').InputProvenance;
    source?:{filename:string;bytes:number;sha256:string;features:number;
      /** The GeoPackage layer read, where the file was one (2026-12-08). */
      layer?:string};
    /** Where the features came from. `file` reads a GeoJSON layer as published; `extract` reads
     *  areas of the chosen kinds out of a published .osm.pbf the practitioner already holds,
     *  within the connected study area's bounds. Absent means `file`, which is every layer that
     *  existed before acquisition did. */
    /** `areas` (2026-11-21): no file read; each part of each connected study area is a feature, with its country and
     *  level, so one layer can cross a border (an outbreak in DR Congo, Uganda and South Sudan). */
    inputMethod?:'file'|'extract'|'areas';
    /** How many study-area inputs the `areas` source offers: `area`, then `area_2`, `area_3`… */
    areaInputCount?:number;
    /** Which kinds of area to read from an extract, and the threshold below which a feature is
     *  too small to be the study's own geometry. Both are stated, never inferred. */
    kinds?:readonly import('./osm-areas.js').AreaKind[];
    minVertices?:number;
    /** Metres beyond the study area's bounds, as the street network's download already uses.
     *  South London needed 5,000 because Teddington Lock sits 4,460 m outside its bounds. */
    marginM?:number;
    /** What was read and on what terms, kept beside the features it produced. */
    retrieval?:import('./osm-areas.js').AreaRetrieval};
  relate_table:{label:string;on:string;bring:string;
    /** One row per match where a key matches several rows (2026-11-12). Absent, the step stops and names the key. */
    several?:'each';
    /** The name the brought column is written under, where the first table has one called `bring` (experiment 200). */
    bringAs?:string;
    /** More columns of the second table, from the same matched row, each under its own name (2026-12-08). */
    alsoBring?:string[];
    /** The second table's key column where it is named differently, and names matched allowing for spelling (experiment 193). */
    rightOn?:string; spelling?:import('./spelling-match.js').SpellingSettings;
    /** A date matched to the period containing it, and the days it is shifted first (2026-11-06, experiment 180). */
    within?:{date:string;start:string;end:string}; shiftDays?:number;
    /** SEVERAL SHIFTS IN ONE STEP (experiment 185): one column per shift, every row kept, a shift with no value left
     *  empty and counted. Two or more turn it on; `shiftDays` is then unused. */
    shifts?:number[];
    /** More key columns, matched together with `on` (2026-11-05, experiment 179). */
    alsoOn?:string[];
    /** How key cells are compared, in `join_table_to_area`'s vocabulary and through the same
     *  `normaliseName`. Absent means `fuzzy`, which is that widget's default too. */
    normalisation?:'exact'|'fuzzy';
    /** The key column whose values name the numeric variables, so the join's effect is reported
     *  per variable. The same pivot `rate` names `measureKey`. */
    measureKey?:string;
    /** WHAT THE PRACTITIONER DECIDED about the rows that did not match. Required by the run where
     *  anything is unmatched -- the choice changes the totals, so the application does not make
     *  it. Carries a signature of the gap, so editing the data or the comparison lapses it. */
    unmatched?:import('./relate-table.js').UnmatchedDeclaration};
  /** A SPACE-TIME PERMUTATION SCAN (experiment 200, Detect). See `space-time-scan.ts`. */
  space_time_scan:{label:string;dateField:string;unit:'day'|'week';maxCaseShare:number;maxTimeShare:number;
    maxRadiusKm?:number;replications:number;seed:number;start?:string;end?:string;report?:number;
    /** Day by day, as the outbreak unfolded: a prospective scan each day on the cases known by then. */
    replay?:boolean};
  /** Experiment 216: the id and infected-by columns, the value written for "no source", and the date that orders children. */
  transmission_chains:{label:string; id?:string; parent?:string; none?:string; date?:string};
  group_table:{label:string;by:string[];
    /** Which aggregate: the sum this step has always computed, a minimum or maximum, or a count
     *  of rows. See
     *  `AGGREGATES` for why the rest of a SUMMARIZE command's vocabulary is absent. */
    aggregate?:import('./group-table.js').Aggregate;
    /** Total what is present, excluding empty cells. Declared, never assumed: the default is
     *  that a group holding an empty cell totals to nothing known. It EXCLUDES rather than
     *  zeroing — see `GroupRequest` for why those are different claims. */
    excludeMissing?:boolean;
    /** Each group's share of a total, %, within the kept columns named (experiment 191). */
    share?:{within:string[]};
    /** The column summarised, when not the table's value column: a key column of numbers. */
    total?:string;
    /** Every row kept, with its group's value beside it (experiment 244, 2026-12-09). See `GroupRequest`. */
    beside?:boolean};
  two_by_two:{label:string;exposureColumn:string;exposed:string;unexposed:string;outcomeColumn:string;caseValue:string;nonCaseValue:string;level:90|95|99;
    /** Each row is one subject, so a cell is how many rows agree. See `TwoByTwoRequest`. */
    rowsAreSubjects?:boolean;
    /** The rate layout: the outcome column's value holding the units at risk, `caseValue` then holding the events,
     *  and `nonCaseValue` unread. See `two-by-two-rates.ts`. */
    unitsAtRiskValue?:string;
    /** Every exposure compared, where there is more than one. `exposureColumn` stays the first of
     *  them, so the two values and the mapping read from a real column. */
    exposureColumns?:string[];
    /** A third column, one table per value (experiment 237, step 2). */
    stratumColumn?:string;
    /** Matched sets, one case and one control each (experiment 237, step 3). */
    matchColumn?:string;
    /** Ordered levels of the exposure column, each with its score, for the chi-square for trend (fepi-2). In the order the
     *  practitioner gave them; the trend reads them by score. */
    trendScores?:{value:string;score:number}[];
    /** The population's vaccine coverage, a percentage, for the screening method (0.236). */ populationCoverage?:number};
  /** WHAT KIND OF STUDY THIS IS, declared and never inferred.
   *
   *  The practitioner, 2026-10-28: *"Case control, cohort, cross-sectional studies carry with
   *  them pathways to specific epidemiology computations. So identifying the study design is
   *  key."* Experiment 154, and the audit in docs/audits/study-designs-and-our-computations.md
   *  that found the six this application actually serves.
   *
   *  THE PERIOD BELONGS HERE AND NOT ON A COMPUTATION. `rate` carries `numeratorPeriod` and
   *  `denominatorVintage` and `case_series` carries a period, all properties of one computation
   *  -- which is backwards for a study, and backwards for a machined title, whose <time> is the
   *  period of the STUDY. Declared as the practitioner writes it ("1854", "July-September 1854")
   *  because it is read by people; checking that a denominator's period COVERS a numerator's
   *  needs a structured period and is not built. */
  /** A chosen satellite product: a curated route and what Fieldwork has read about it. Experiment 179. */
  find_satellite_products:{label:string; question?:string; topic?:string; route?:string};
  /** A catalog search for the chosen product over the study area and dates, and the items kept. Experiment 179. */
  /** Experiment 179. The quality rule's operator, where the product's documents differ; absent: the reader's default. */
  /** RETIRED 2026-11-11 into Sample a raster, from satellite files (experiment 205). Kept so a saved workflow holding one
   *  can be migrated. */
  sample_satellite_files_at_points:{label:string; qaOperator?:'>='|'>'; layer?:string;
    qualityRule?:import('./satellite-areas.js').ModisQualityRule; placeColumn?:string; unit?:'K'|'°C'|'°F'};
  search_satellite_catalog:{label:string; from:string; until:string;
    /** Edges typed in the dialog, W/S/E/N, used when no Study area is connected. */
    box?:[number,number,number,number];
    search?:import('./satellite-catalog.js').CatalogSearch; kept?:string[];
    /** Where the search's items are kept in the payload store (experiment 182). Written on save. */ searchRef?:string};
  study_design:{label:string;design:StudyDesign;period:string;unitOfAnalysis:string;note:string;computations?:string[];answers?:Record<string,import('./study-design-questions.js').DesignAnswer>;table?:import('./study-design-questions.js').DeclaredTable;
    /** HOW MANY TO STUDY (2026-12-15): the calculation and every input typed for it. */ sampleSize?:import('./sample-size.js').SampleSizeParams};
  case_series:{label:string;source?:'points'|'table';dateField:string;dateKind:import('./case-series.js').DateKind;period:import('./case-series.js').Period;/** With `days`: how many days each period holds. */days?:number;weightField?:string;
    /** Split by a record column (experiment 210). */ splitBy?:string;
    /** From a table, each row one case rather than as many as its value (2026-11-15). */ rowAsCase?:boolean;
    /** With rowAsCase: the column naming each case, so a case in several rows counts once. */ caseId?:string;
    /** With rowAsCase: the column each record ends at, so it counts in every period it spans, and the date a blank end
     *  runs to (2026-12-08, staff in post). */ endField?:string; openUntil?:string;
    /** REPORTING COMPLETENESS (fepi-4, 0.236): the column naming each record's reporting unit; the register's column naming
     *  the units that should report, where a register is connected; and the target, a percentage (80, IDSR's, if unset). */
    unitField?:string; registerColumn?:string; completenessTarget?:number};
  summarize_combined_area:{label:string;zone:number;hemisphere:'north'|'south';yields?:'area';
    /** Dissolve by a column (gis-5): one polygon per value, with its parts and the sums of `sum`. */
    groupBy?:string;sum?:string[]};
  snap_to_network:{label:string;zone:number;hemisphere:'north'|'south';maxSnapM:number};
  /** `zone`, `hemisphere` and `maxSnapM` are OPTIONAL: they are needed only for origins this
   *  step has to attach to the network itself. Points arriving already snapped are used as
   *  they arrive and nothing is projected, so a run that never attaches anything never needs
   *  a zone. Refused at run time when an unattached origin turns up, not at edit time. */
  reachable_nodes:{label:string;minutes:number;speedMPerMin:number;direction:'outbound'|'inbound';travelMode:'walking'|'cycling'|'driving'|'other';zone?:number;hemisphere?:'north'|'south';maxSnapM?:number};
  reachable_corridor:{label:string;bufferM:number;zone:number;hemisphere:'north'|'south'};
  travel_time_band:{label:string;minutes:number};
  stack_polygons:{label:string};
  fill_interior_gaps:{label:string};
  /** A composition used as one step. The contract is pinned in the node -- ports, output
   *  type, version -- so a saved workflow validates and reports drift without the
   *  composition file being present, and `parameters` holds the public values it was run
   *  with. The first thing in a saved workflow to record a version. */
  /** One widget for every declared ruleset. The ports are the ruleset's, pinned here rather than
   *  looked up, so a saved workflow validates without the ruleset file being present — the same
   *  reason a micro_workflow pins its composition's ports. */
  /** `ruleset` is OPTIONAL because the palette offers one rule-application widget and the
   *  practitioner says what it should apply, from 2026-10-14. A node can therefore exist before
   *  it has been told anything, exactly as a drawn study area exists before its boundary is
   *  drawn; `executionPlan` refuses to run it by name. The alternative was a palette entry per
   *  ruleset, which grew with every ruleset and again with every version of one. */
  apply_ruleset:{label:string;
    ruleset?:{id:string;version:string;title:string;
      /** The sha256 of the ruleset's canonical JSON when it was chosen (0.229); absent on a pin saved before. */
      sha256?:string;
      inputs:[string,PortType][];output:PortType};
    /** WHAT THE CONNECTED RECORDS ARE, before a ruleset is chosen (0.221): set by the connection, never asked. */
    records?:'points'|'table'|'polygons';
    parameters:Record<string,number>;
    /** WHICH COLUMN FILLS EACH INPUT a published ruleset declares (experiment 200, 2026-11-12), keyed by the ruleset's
     *  predicate. Absent, the ruleset's own column name is read. Chosen in Configure…, and stated in the run's record. */
    bindings?:Record<string,string>;
    /** Facts the ruleset's `inputContract.expects` names that no connected port supplies.
     *
     *  Keyed by the PREDICATE the ruleset declares, never by a name this widget invents, so the
     *  widget stays domain-agnostic while the ruleset carries the domain. `fw:heatAlert` is the
     *  ruleset's word; "Heat alert" was a whole widget until 2026-10-25.
     *
     *  Values are strings because a declared fact is tri-state: "true", "false", or absent for
     *  not stated, which is what drives the companion `…Known` predicate. A boolean could not
     *  express the third case, and the third case is the one that matters -- an unstated
     *  condition is not a false one. */
    declaredFacts?:Record<string,string>;
    /** Rules the practitioner wrote, rather than a bundled ruleset chosen from a list.
     *
     *  Experiment 106's authored form, carried on the node the way a composition is: the node
     *  holds what it applies, so a saved workflow opens and runs without the rules having to
     *  exist anywhere else. When this is present it is what runs, and `ruleset` is the pin that
     *  gives the node its ports.
     *
     *  `fields` is what makes a generic ruleset possible at all: it says which attribute of a
     *  record means which predicate in the rules. Nothing is guessed from a column name. */
    authored?:{
      title:string;
      /** WHAT THE RULES DO, in the practitioner's own words (2026-12-12: "Rulesets should allow for descriptions (text
       *  field) of what it does to amplify understanding of what the ruleset widget does"). Optional; never written
       *  for them. */
      description?:string;
      /** What the rules must not be read as -- required of a bundled ruleset, required here. */
      mustNotBeReadAs:string;
      /** A numeric field must declare the unit it is measured in, as a QUDT IRI -- the same
       *  vocabulary the published rulesets use. Not optional: a number without a unit is not a
       *  measurement, and a rule comparing one to another is comparing two numbers and hoping. */
      fields:{attribute:string;predicate:string;kind:'number'|'boolean'|'term'|'date'|'datetime';label?:string;
        unit?:string;unitLabel?:string}[];
      /** The numbers a practitioner can change without rewriting a rule. Declared by the authored
       *  ruleset itself rather than borrowed from a bundled one: a step whose rules use no
       *  parameter declares none, and binding then has nothing to insist on. */
      parameters?:{name:string;meaning:string;unit?:string;unitLabel?:string;
        min?:number;max?:number;decimals?:number}[];
      /** A value is a literal, or `{setting:'threshold'}` -- a reference to one of the parameters
       *  above. The compiler turns that reference into the `{{threshold}}` placeholder the
       *  compiled rules carry, so the template syntax exists only in rule TEXT and never in the
       *  form a practitioner edits. A `'{{threshold}}'` string is still read, because rules
       *  authored before 2026-10-15 hold one. */
      rules:{any:{all:{field:string;comparator:string;value:string|number|boolean|{setting:string}}[]}[];
        then:import('./authored-rules.js').AuthoredConclusion[]}[];
      /** THE ORDER THE RULES READ THE RECORDS IN, where a rule reads the previous row (experiment 188, stage 4). */
      order?:import('./authored-rules.js').AuthoredOrder;
      /** A COLUMN'S DEFAULT where no rule gave it a value (experiment 192). One per column. */
      otherwise?:import('./authored-rules.js').AuthoredOtherwise[];
    }};
  micro_workflow:{label:string;
    composition:{id:string;nodeType:string;version:string;title:string;stage:string;
      inputs:[string,PortType][];output:PortType};
    parameters:Record<string,string|number|boolean>};
  summarize_hull:{label:string;zone:number;hemisphere:'north'|'south'};
  /** FROM A LIST (experiment 190): `mode` 'list' matches a table's facility names to registers, and `data` then holds
   *  the registers' facilities as points, kept on the device by digest. Absent: inside the study area, as before. */
  find_health_facilities:{mode?:'area'|'list';list?:import('./facility-matching.js').FacilityListSettings;
    registerRetrieved?:{registers:{id:string;title:string;licence:string;records:number;country?:string}[];at:string};
    label:string;
    /** Read inside a study area only, each where its source reads it (src/unread-settings.ts); absent, its default. */
    source?:'openstreetmap-live'|'hdx-hot-export'|'overture-places';kinds?:string[];requireName?:boolean;country?:string;minConfidence?:number;data:PointCollection|null;retrieved:{source:'openstreetmap-live'|'hdx-hot-export'|'overture-places';sourceLabel:string;licence:string;licenceIRI:string;sourceIRI:string;attribution:string;origin:string;kept:number;dropped:{kind:number;coordinates:number;name:number;outside?:number};at:string;scope:string;filename?:string;sha256?:string;bytes?:number;release?:string;belowConfidence?:number;unmappedCategory?:number;minConfidence?:number}|null};
  /** `pointId` names ONE feature to buffer; empty means every feature connected (2026-11-23, several points).
   *  `yields` is the union offer: an area dissolves the buffers into one scope, polygons keeps them apart. */
  buffer_point:{label:string;pointId:string;distanceM:number;yields?:'area'|'polygons'};
  /** A COLUMN'S TERMS LINKED TO WIKIDATA (experiment 232). `decisions` is the whole of what this step keeps: a
   *  person's judgement per distinct term, `null` where they looked and chose none. A run reads only this, so it
   *  touches no network and a saved workflow reproduces exactly. */
  /** LITERATURE FOR EACH TERM (experiment 232). The query is the settings; `search` keeps every search a person ran,
   *  with who and when, by digest under `searchRef`. A run reads the last and never searches. */
  find_literature_for_terms:{label:string;conceptColumn:string;termColumn:string;
    /** Each concept's MeSH headings, searched beside its terms where a source indexes by them (2026-12-08). */ meshColumn?:string;
    exclude?:string[];years?:{from?:number;to?:number};openAccessOnly?:boolean;language?:string;
    scope?:'title-abstract'|'everything';sources:import('./literature-query.js').LiteratureSource[];
    /** Cochrane systematic reviews only (2026-11-30). */ cochraneOnly?:boolean;
    /** Preprints, medRxiv's among them, kept unless left out (2026-11-30). */ preprints?:'include'|'exclude';
    search?:import('./literature-search.js').LiteratureHistory;searchRef?:string};
  /** APPRAISE WORKS (experiment 232): the decisions, each a person's with who and when, appended and never written over,
   *  kept in the payload store under `appraisalRef`. A run reads them and never reaches a network. */
  appraise_works:{label:string;includedOnly?:boolean;classMode?:import('./appraise-works.js').ClassMode;classificationsApplied?:number;appraisal?:import('./appraise-works.js').Appraisal;appraisalRef?:string;
    /** How many of the decisions the steps after are given, set by Apply; absent, every one. */
    applied?:number};
  /** ONE OF APPRAISE WORKS' MARTS (2026-11-30): which table to make from the works it appraised. */
  appraised_works_table:{label:string;mart:import('./appraise-marts.js').Mart};
  /** SHAPE AS A NETWORK (experiment 241): a table as a network's nodes or its links, every setting declared. */
  shape_table_as_network:{label:string}&import('./network-shape.js').NetworkSettings;
  map_terms_to_vocabulary:{label:string;column:string;
    /** WHICH PUBLISHED VOCABULARY the terms are mapped to. One today; the name says "a vocabulary" because adding
     *  GeoNames or a clinical code system is a value here rather than another widget. */
    vocabulary?:'wikidata';
    language?:string;linkColumn?:string;
    alsoQid?:boolean;alsoLabel?:boolean;kindFilter?:string;
    /** Also the MeSH heading Wikidata records for each chosen entity (2026-12-08). */ alsoMesh?:boolean;
    decisions:Record<string,import('./vocabulary-map.js').WikidataDecision>};
  /** TRAVEL TIME OVER GROUND (experiment 231): minutes to the nearest origin across a friction surface. `attribute`
   *  names the column the minutes are written into; `maxMinutes` stops the walk, where a microplan only cares up to
   *  an hour. There is no speed to set — the surface states what crossing the ground costs, which is why one is used. */
  travel_over_ground:{label:string;attribute:string;maxMinutes?:number};
  /** SAMPLE A RASTER AT POINTS OR OVER AREAS (experiment 205): one sampler for a Raster input or satellite files. */
  sample_raster:{label:string;attribute:string;valueUnit:string;
    /** How a value is read at a point: the cell containing it (the default), or between the four nearest cell centres,
     *  for a smooth field such as a geoid (experiment 198). */
    method?:'cell'|'bilinear';
    /** What is read: a Raster input (the default) or satellite files. Set by what is connected; the output follows. */
    source?:'raster'|'satellite-files';
    /** SEVERAL RASTERS, each its own port (raster, raster_2, ...), read in that order at points: a point takes its value
     *  from the first raster that holds one there (2026-12-09: eight cities' ground grids). Absent is one. */
    rasterCount?:number;
    /** Where a raster is read: at points (the default), or over areas, each area's cells totalled. */
    over?:'points'|'areas';
    /** Over areas, also each area's mean, smallest and largest cell value (2026-11-11). Off by default. */
    cellStatistics?:boolean;
    /** Over areas, how a cell counts (gis-4, 2026-12-25): whole where its centre is inside or on the area (the default,
     *  and every workflow saved before), or by the share of it the area covers. */
    cellWeight?:'centre'|'covered';
    /** THE VALUES WHOSE CELLS ARE COUNTED in each area (0.237): a `cells_<value>` and a `share_<value>` column each. */
    countValues?:number[];
    /** For satellite files (experiment 180): the quality rule at points, the layer, the rule over areas, the place column
     *  and the temperature unit, as the satellite sampler held them. */
    qaOperator?:'>='|'>'; layer?:string; qualityRule?:import('./satellite-areas.js').ModisQualityRule; placeColumn?:string;
    unit?:'K'|'°C'|'°F'};
  slr_extract_import:{label:string;datasetIRI:string;datasetVersion:string;baselinePeriod:string;citations:string[];basisKind:''|'workflow'|'confidence-pbox';familyValues:{withVerticalLandMotion:string;withoutVerticalLandMotion:string};sourceNote?:string};
  slr_site_assignment:{label:string};
  slr_threshold_comparison:{label:string;scenario:string;basis:string;family:string;year:string;quantile:string;elevationField:string;verticalDatum:string;elevationReference:''|'baseline-sea-surface'|'other-datum'};
  // From 2026-10-13 a transform, not a source: it takes points and returns points. `data`, `source`
  // and `provenance` remain OPTIONAL so a workflow saved before that date still parses; they are
  // the discriminator the migration reads, and nothing writes them any more.
  /** Keep the points that are in the area. `keepBoundary` decides the one case the predicate
   *  exists to name: a point exactly ON the outline is in that jurisdiction's edge, and folding
   *  it silently into either side would answer a question nobody asked. */
  clip_points_to_area:{label:string;keepBoundary:boolean;showExcluded:boolean;
    /** WHICH POLYGON KEPT A POINT, where the mask is a layer (2026-11-24). A layer is many masks, and "inside the
     *  buffer" loses what a border question is asking: WHICH stretch this facility is near. Unused with a study
     *  area, which has one mask and nothing to name. */
    insideAttribute?:string;
    /** THE POLYGON'S COLUMNS COPIED ONTO EACH POINT, and the points outside kept with them empty (gis-5, 2026-12-26).
     *  With a polygon layer only. */
    carryColumns?:string[];keepOutside?:boolean};
  /** Record linkage across point layers. Every threshold is a knob and every knob reaches the
   *  receipt: the practitioner, 2026-10-21, *"Thresholds are knobs and settings should show up in
   *  N3 receipts."* `decisions` holds the review band's human answers, each pinned to a signature
   *  of the pair it was made about, so editing either record lapses the judgement. */
  deduplicate_records:{label:string; pointInputCount?:number;
    /** Point linkage's settings, read for points only, the threshold for fuzzy names only (src/unread-settings.ts). */
    nameField?:string;
    /** What the records are. Absent means points, as every workflow before 2026-11-02. */
    format?:'points'|'table'; blockColumns?:string[]; blockMatch?:'exact'|'folded'; compareColumns?:string[];
    nameMatch:import('./deduplicate-points.js').NameMatch; fuzzyThreshold?:number;
    blockDistanceM?:number; nearDistanceM?:number; matchThreshold?:number; reviewThreshold?:number;
    decisions:import('./deduplicate-points.js').PairDecision[]};
  reproject:{label:string;zone:number;hemisphere:'north'|'south';data?:PointCollection;spatialReference?:SpatialReference;source?:import('./reproject.js').ReprojectSource;provenance?:import('./reproject.js').ReprojectProvenance};
  /** `maxNodes` is the graph ceiling, a knob rather than a fixed cap: the contract does not move
   *  with it (ports, output port type and behaviour are unchanged, only what is admitted changes) and
   *  the failure it guards is contained, because isochrone runs in a Worker with a timeout. 2,000 is
   *  the measured default; above about 3,000 is untested. */
  /** `pauseSeconds` is the minimum wait this practitioner wants between OSM requests. It can only
   *  raise the pause: the module takes the longest of the 60-second floor, the volume a response
   *  actually cost, and this. Being more respectful of a public service is always permitted;
   *  being less is not. */
  network_input:{provenance?:import('./input-provenance.js').InputProvenance;label:string;data:import('./catchments.js').Network;dataRef?:string;inputMethod?:'osm'|'file'|'extract'|'overture'|'detections'|'lines';marginM?:number;maxNodes?:number;pauseSeconds?:number;travelMode?:import('./catchments.js').NetworkTravelMode};
  voronoi:{label:string;zone:number;hemisphere:'north'|'south'};
  isochrone:{label:string;zone:number;hemisphere:'north'|'south';minutes:number;thresholds?:number[];fillHoles?:boolean;speedMPerMin:number;bufferM:number;maxSnapM:number;direction:'inbound'|'outbound'};
  clip_polygons:{label:string};
  summarize_points_to_polygon:{label:string;boundary:'include'|'exclude';valueField:string};
  /** `keyField` is the table column holding the name of a part. `normalisation` is declared
   *  rather than assumed, because folding punctuation is what takes South London from 23 of 32
   *  matches to 32 of 32 and a reader is owed the chance to disagree with it. */
  join_table_to_area:{label:string;keyField:string;normalisation:'exact'|'fuzzy';
    /** WHICH COLUMN OF A WIDE FILE IS MAPPED (2026-11-30). Unset: the file's first. Ignored for a table read long. */
    valueColumn?:string;
    /** A key column whose values are frames, so each part carries one value per frame. Experiment 168. */
    frameField?:string;
    /** A SECOND COLUMN TO CARRY, as the class each part belongs to rather than as a quantity.
     *
     *  Optional and unset by default: a join states a value, and a class is an extra claim the
     *  practitioner makes on purpose. Must name a key column other than the one matched on --
     *  matching and classifying on the same column would make every part its own class. */
    categoryField?:string};
  /** `populationYear` is which published WorldPop year the download button offers; it chooses a
   *  link, never the data, which arrives only when a file is prepared. */
  /** `source` 'satellite-files' (experiment 250): the files a catalog search found, read at the run over the study
   *  area's bounding window into one raster, at their own cells; `layer` is which of the product's layers. */
  raster_input:{provenance?:import('./input-provenance.js').InputProvenance;label:string;asset?:import('./raster.js').RasterAsset;populationYear?:string;
    source?:'file'|'satellite-files';layer?:string;
    /** Which country's population surface the download button offers, when the study area does
     *  not state one. It chooses a link, never the data. */
    populationCountry?:string};
  /** CONTOUR LINES (experiment 250): levels from `base` every `interval`, or typed in `levels`; every `majorEvery`-th
   *  a major line; `shape` how each line is drawn, `toleranceM` the simplification's tolerance in metres. */
  contour_lines:{label:string;interval:number;base:number;levels?:number[];majorEvery:number;
    shape:import('./contour-lines.js').ContourShape;toleranceM:number;
    /** SEVERAL RASTERS, each its own port (raster, raster_2, ...), traced at the same levels (2026-12-09: eight tide
     *  gauges' cities, eight ground grids). Absent is one. */
    rasterCount?:number;
    /** LEVELS FROM A TABLE (2026-12-09, the practitioner: the level "from the workflow"): each distinct number in this
     *  column of the table connected to `levels` is a level, so a level a step before computes moves the line. */
    levelColumn?:string;
    /** THE AREA BELOW EACH LEVEL, AS POLYGONS (2026-12-10, the practitioner: "Why not both extend contour lines and clip
     *  raster?"): the ground below a projected sea level, beside its line. Absent, lines. */
    yields?:'below';
    /** DEPTH IN BANDS (2026-12-10, the practitioner: "Depth, in bands"): with the area below each level, the area at least
     *  this many of the raster's units below it, twice as many, and so on while any ground is that low. Absent, one area. */
    bandStep?:number};
  clip_raster:{label:string;method:'cell-center'|'all-touched';marginPixels?:number;cutline?:{geometry:Boundary;selectionMode:'bbox'|'polygon'|'circle'};
    /** ONLY THE CELLS BELOW A LEVEL (2026-12-10), as well as inside the boundary: the level typed, or read from a column of
     *  the table on `levels`, chosen or found as Contour lines finds its own. A cell at the level is not below it. */
    below?:{level?:number;levelColumn?:string}};
  /** SEQUENCE DATA (experiment 259, Phase B): consensus nucleotide or protein sequences from a FASTA file. */
  sequence_input:{label:string;
    data?:import('./sequence-set.js').SequenceSet;
    dataRef?:string;
    sourceFasta?:string;
    alphabet?:import('./sequence-set.js').SequenceAlphabet;
    declaredAligned?:boolean;
    reference?:import('./sequence-set.js').SequenceReference;
    sourceInfo?:SourceInfo;
    provenance?:import('./input-provenance.js').InputProvenance};
  /** CALL MUTATIONS (experiment 259, Phase B): align consensus sequences to a declared reference and call AA mutations. */
  call_mutations:{label:string;
    referenceId?:'hxb2-pol'|'custom';
    customReferenceName?:string;
    customReferenceFasta?:string;
    genes?:import('./pairwise-align-and-call.js').GeneRegion[];
    ambiguousCodonPolicy?:import('./pairwise-align-and-call.js').AmbiguousCodonPolicy;
    band?:number;
    /** 1-based inclusive reference window projected for downstream genetic distance (default HXB2 pol 2253..3554). */
    projectionStart1?:number;
    projectionEnd1?:number};
  /** GENETIC DISTANCE (experiment 259, Phase B): pairwise TN93, SNP, or p-distance links with optional site masking. */
  genetic_distance:{label:string;
    metric?:import('./genetic-distance.js').DistanceMetric;
    ambiguityMode?:import('./genetic-distance.js').AmbiguityMode;
    maxDistance?:number;
    minOverlap?:number;
    maskPreset?:'none'|'hxb2-who-sdrm-2009';
    windowStart1?:number;
    windowEnd1?:number};
  /** PHYLOGENETIC TREE (experiment 259, Phase B): read a Newick or Auspice v2 tree into a tip table and SVG phylogram. */
  tree_input:{label:string;
    data?:import('./phylo-tree.js').PhyloTree;
    dataRef?:string;
    sourceText?:string;
    format?:import('./phylo-tree.js').TreeFormat;
    branchUnit?:import('./phylo-tree.js').BranchUnit;
    requireRooted?:boolean;
    colorBy?:string;
    sourceInfo?:SourceInfo;
    provenance?:import('./input-provenance.js').InputProvenance};
  places:PointParams; centers:PointParams; point_input:ObservationParams; study_area:AreaParams;
  alert:{active:boolean|null; date:string};
  // The unit is a knob because baking one in is how three widgets came to implement one
  // operation: `nearest` returned kilometres, `slr_site_assignment` metres, `access` minutes.
  // Metres and kilometres are the same measurement stated differently; minutes needs a speed and
  // stays with `access`. The unit travels on the output, because a distance without its unit is
  // not interpretable and `policy` compares it against a threshold.
  /** `candidateFilter` narrows which candidates the search considers, by their own attributes.
   *
   *  A knob rather than a widget, by the test experiment 107 derived: a knob is honest when the
   *  contract does not move with it. This leaves both ports and the output port type untouched and
   *  changes only which candidates are eligible, which is what a threshold does too. It is what
   *  `access` added over this widget, and holding it here means the exclusion and the search land
   *  in one receipt and cannot disagree about what was considered.
   *
   *  The comparators are `in` and `notIn` over a declared set, deliberately, and not an ordinal
   *  `>=`. Old Naledi asks for "evidence at least Contextual", which is an ordinal comparison on a
   *  categorical, and over a finite declared vocabulary that compiles to a set — `{Direct,
   *  Contextual}` — the same move by which OR compiles to one rule per disjunct. The authoring
   *  surface may offer "at least Contextual"; what is stored and executed is the set. */
  measure_distance:{unit:DistanceUnit; candidateFilter?:CandidateCondition[]; label?:string;
    /** Each point to the candidate it names rather than the nearest (0.217). */
    named?:NamedCandidate;
    /** Each point to EVERY candidate, one row a pair, and the output is then a table (2026-12-20): a displacement matrix
     *  where the candidates are the points a donut moved. In a straight line; not with `named` or a street network. */
    every?:boolean;
    /** With a street network connected: the speed a route's minutes are at, metres a minute (0.215). */
    speedMPerMin?:number;
    /** In a straight line, a leg's time as stated (0.229): a speed in km an hour or a time in minutes, a central figure
     *  with a low and a high where the sources give a range, and where the figure comes from. */
    statedTime?:StatedTime;
    /** Along a driving network, speeds set for D2's time, km an hour by road class (`other` for a class the engine's
     *  table does not list), in place of the engine's (0.229). Absent: the engine's speeds. */
    roadSpeedsKmh?:Record<string,number>};
  travel_time:{label:string; speedMPerMin:number};
  policy:{thresholdKm:number};
  measure_area:{unit:AreaUnit;label?:string};
  /** RETIRED 2026-10-21, kept the way every other retired widget is kept: the definition and its
   *  parameters stay so the registry entry resolves and a saved workflow that still names the type
   *  can be migrated rather than refused. Nothing adds one, nothing runs one. */
  coverage_check:{exclusions:Exclusion[]; pointInputCount?:number};
  map_output:{label:string;
    /** WHETHER EACH POLYGON GETS ITS OWN HUE (2026-11-23). The practitioner: *"polygons can be data bearing but the
     *  polygon can be just context for the points. If there are no points then we must be using the polygon data if
     *  there are any."* Absent is that rule: a hue per feature where the polygons are the subject, a neutral wash where
     *  points are drawn over them. `each` and `plain` say it outright. Shading by a VALUE is not this setting's
     *  business and is never suppressed: a table joined to the study area is data whatever else the map draws. */
    shadeFeatures?:'each'|'plain'; /** THE COLOURS A VALUE IS SHADED IN on a polygon layer (2026-12-09): absent is YlGnBu. */ polygonRamp?:'YlOrRd'|'viridis'|'Blues'; /** HOW A POLYGON LAYER'S VALUES ARE CLASSED (0.231 item 2, experiment 256): equal steps, at values given, or diverging at a centre (0.231 item 4). Absent is quantiles. */ polygonClasses?:import('./presentation.js').PolygonClassing; /** MARK EACH LINE'S DIRECTION with an arrowhead at its end (2026-11-24). A LineString is ordered, so this only shows what the data already states. Absent means lines DRAWN BY HAND are marked and lines read from a file are not; 'all' and 'none' override that. See `marksDirection`. */ lineArrows?:'all'|'none'; /** Study areas left out of this map, by name (2026-11-22): a Polygon layer of study areas keeps them all. */ leftOutAreas?:string[]; section?:import('./notes.js').FigureSection|'none';
    /** An enlarged part, or a locator, on the static figure (Map's manual, History: the inset), its box picked on the interactive map. */
    inset?:import('./map-inset.js').InsetSettings; pointInputCount?:number;
    /** How many polygon layers it takes, as `polygons`, `polygons_2` … (2026-11-13: Collect polygon layers retired). */
    polygonInputCount?:number;
    /** How many line layers the map draws, each its own port (experiment 243). */
    linesInputCount?:number;
    /** How many rasters, as `raster` to `raster_4` (Map's manual, History: panels, grid cells in panels). */
    rasterInputCount?:number;
    /** How raster panels are shown, chosen in Configure…; absent, each raster's stated unit decides (2026-11-17). */
    rasterShading?:import('./raster-panels.js').RasterShading;
    /** Maps side by side (Map's manual, History: panels): one panel per polygon layer, by its name, in a grid, on one scale. Absent: one map. */
    arrangement?:{grid:import('./catchment-output.js').PanelGrid;panels:import('./catchment-output.js').MapPanel[]};
    /** What the practitioner decided about each layer in Manage layers, keyed by layer id.
     *  Absent means "as it comes": a map nobody has opened that dialog on draws the default
     *  stack, and a layer wired afterwards arrives with its own default rather than at the
     *  bottom of a list made before it existed. */
    layers?:Record<string,import("./map-layer-list.js").LayerSetting>;
    /** The groups declared on this map, which layers are then added to. Declared rather than
     *  spelled: a group has an identity, so renaming it renames one thing. */
    layerGroups?:import("./map-layer-list.js").LayerGroupDeclaration[];
    /** How each point layer is drawn, keyed by the node that produced it -- a source keeps its
     *  symbol when layers are rewired or reordered. Absent means derived from the layer's
     *  position, which is what every map did before a practitioner could choose. */
    layerSymbols?:Record<string,{mark?:import('./presentation.js').LayerShape;colour?:string;size?:number;
      /** PROPORTIONAL SYMBOLS (experiment 210): the attribute whose value sets each mark's area. */ sizeBy?:string;
      /** COLOUR BY CLASS (2026-11-13, MERS's hospitals): the attribute whose value, classed, sets each mark's colour, every
       *  mark one size, so a mark near a large one is not hidden under it. */ colourBy?:string}>;
    /** WHICH ATTRIBUTE HOLDS EACH LAYER'S PIN CLASS, keyed by the source node the way
     *  `layerSymbols` is. The practitioner's term, 2026-10-29: *"We can call it pin class."* A
     *  layer whose records carry "water intake" and "tidal limit" is two kinds of thing on one
     *  map, and until this existed they were drawn identically and the class lived only in the
     *  popup. */
    pinClassField?:Record<string,string>;
    /** WHICH PROPERTY NAMES EACH LAYER'S MARKS ON THE FIGURE, keyed by source node the way
     *  `pinClassField` and `layerSymbols` are. Absent means the layer is drawn unnamed.
     *
     *  Nominated rather than guessed, which is the rule this application keeps everywhere a
     *  column could be read for meaning. And capped: `LABEL_CEILING` leaves a large layer
     *  unnamed, because a figure that printed 250 names is a figure nobody can read. */
    labelField?:Record<string,string>;
    /** A LINE FROM EACH POINT TO THE POINT IT NAMES, per layer, keyed by source node the way `pinClassField` is
     *  (experiment 200, step 4): `column` holds the named record's id and `matches` is the column it is found by.
     *  Hagelloch's cases: `infector`, found by `case_ID`. Both nominated, never guessed. */
    linkField?:Record<string,import('./map-links.js').LinkSetting>;
    /** Whether every point mark is drawn over a dark halo. On by default, because the reason it
     *  exists is a terrain basemap: a mark in the palette's own values over OpenTopoMap was hard
     *  to pick out. It is a checkbox rather than a rule because a map on a pale ground, or one
     *  going into a printed figure, may not want it. */
    markHalo?:boolean;
    /** How the country outline a study area carries is drawn here (0.216): line, thickness, colour, shade. */
    outlineStyle?:import('./outline-style.js').OutlineStyle;
    /** The borders between areas: thin, as always, or very thin, so a small area shows its colour (2026-12-08). */
    areaBorders?:import('./outline-style.js').AreaBorders;
    /** Where a `tile-extract` basemap came from. The spec travels; the tiles stay on the device. */
    tileExtract?:import('./tile-extract.js').TileExtractSpec;
    /** Which attribute names a polygon part where a reader clicks it. The key stays what joins it. */
    partLabel?:string;
    /** What a frame is, written by the practitioner: "Birth cohort". The frame's own name is the data's. */
    frameCaption?:string;
    inputMode?:'spatial'|'decisions'|'raster'|'polygons'|'network';/** How many map images the map draws as ground, each its own port (TODO 35). */ groundInputCount?:number;presentation?:'plot'|'interactive';contextPoints?:boolean;mapTitle?:string;mapSubtitle?:string;mapSourceNote?:string;showLegend?:boolean;basemap?:BasemapChoice}; table_output:{label:string; section?:import('./notes.js').FigureSection|'none'; pointInputCount?:number;
    /** How the table is presented: its title, precision, absent values, notes and source (Table 0.15.0). */ presentation?:import('./table-presentation.js').TablePresentation; inputMode?:'spatial'|'decisions'|'polygons'|'table'; totalsAsserted?:boolean;
    /** POINTS' COORDINATES IN METRES, in this UTM zone, where set; longitude and latitude as recorded otherwise. What
     *  Reproject points did as a step until it retired into this choice (0.169.0, docs/audits/reproject-retired.md). */
    coordinates?:{zone:number;hemisphere:'north'|'south'}};
  /** NETWORK (experiment 241): a nodes table and a links table drawn as nodes and links, each node where the nodes table
   *  places it. */
  network_output:{label:string;chartTitle?:string;section?:string;form?:import('./network-forms.js').NetworkForm};
  chart_output:{label:string; section?:import('./notes.js').FigureSection|'none';
    /** WHAT IS DRAWN: bars (the default), or who infected whom as chains over time (experiment 200, step 5), with the
     *  columns naming each case, its infector and its date. */
    figure?:'bars'|'tree'|'flow'|'pyramid'|'stacked'|'series'|import('./chart-points.js').PointForm;
    /** EVERY ROW A MARK (experiment 235): the columns the dots, range, heat map or two-number forms read. */
    points?:import('./chart-points.js').PointSettings;
    /** SERIES TOGETHER (2026-11-21): with figure 'series', each value of `panelsBy` drawn in one panel as bars, a line or a
     *  dashed line; only those given a mark are drawn, where any is. `signals`: the periods where the series `from` is 1,
     *  marked by a triangle on the series `on`, with a label in the legend. */
    seriesMarks?:Record<string,'bar'|'line'|'dashed'|''>;signals?:{from:string;on:string;label?:string};
    tree?:{id:string;parent:string;date:string;
      /** A written value meaning no source recorded, such as "none recorded" (2026-11-12). Empty is always none. */
      none?:string};
    /** ONE PANEL PER VALUE of this key column, stacked on a shared x axis, each with its own y scale (experiment 174).
     *  `panelMarks` names a mark per panel; `shade` marks a period across every panel. */
    panelsBy?:string;panelMarks?:Record<string,'bar'|'line'>;
    /** ONE PYRAMID PER VALUE of this further column, side by side on shared age bands (0.223, the practitioner, 2026-12-09:
     *  Kenya and Rwanda at two censuses each). Read only with figure 'pyramid'. */
    pyramidsBy?:string;
    /** A PYRAMID'S SCALE: counts (the default), or each bar a percent of its own pyramid's people, both sides together, so
     *  pyramids of different sizes compare (0.223). */
    pyramidScale?:'count'|'percent';
    /** One period across every panel, unlabelled: what `periods` replaced (2026-12-07). Read as one period with no label. */
    shade?:{from:string;to:string};
    /** PERIODS SHADED BEHIND A DATED CHART, each with the practitioner's label (experiment 244, 2026-12-07): bars, a curve,
     *  series together, stacked bars and panels. An empty end runs to the chart's edge. */
    periods?:{from:string;to:string;label:string}[];
    /** COLUMNS AS PANELS (2026-11-15): several number columns of one table, each its own panel on the shared axis, as
     *  Hagelloch's daily scan draws its p-value over the cases known. Ignored where `panelsBy` is set. */
    panelColumns?:string[];
    /** A LINE AT A STATED VALUE in a panel, dashed, with the practitioner's label: p = 0.05 on a p-value. */
    panelLines?:Record<string,{value:number;label:string}>;
    /** A LINE AT A STATED VALUE, THE MEAN OR THE MEDIAN across the bars of a single chart, labelled, with the bars past it
     *  marked where `markPast` is set (experiment 244, the first gap family, 2026-12-07): an alert threshold on an epidemic
     *  curve. The mean and median are of the values drawn. */
    level?:{at:'value'|'mean'|'median';value?:number;label:string;markPast?:boolean};
    /** A LINE THROUGH THE VALUES of a chart over dates (experiment 244, 2026-12-07): a moving average over `periods` bars,
     *  over those before (trailing) or centred, or the mean of each week, month or year. */
    trend?:{kind:'moving';periods:number;centred?:boolean}|{kind:'mean-by';unit:'week'|'month'|'year'};
    /** DATES MARKED ON A TIME AXIS, each with the practitioner's own label (experiment 210). */ markedDates?:{date:string;label:string}[];
    /** For an estimate that is a ratio: a log scale and a dashed line at 1, on unless turned off (experiment 181). */
    ratioScale?:'log'|'linear';referenceLine?:boolean;
    /** Which key column a table is charted against. Absent takes the table's first, which is the
     *  whole answer for a table with one key column -- a rate's is `group` -- and a stated
     *  choice for one with several. Nothing is guessed from a column's name. */
    keyColumn?:string;
    /** Retained so a workflow saved under the old modes keeps drawing what it drew. It is read
     *  LAST, after the connected port, which is what stopped it deciding which ports exist. */
    inputMode?:'decisions'|'polygons';renderer?:'html'|'vega-lite';mark?:'bar'|'point'|'line';orientation?:'horizontal'|'vertical';chartTitle?:string;subtitle?:string;xAxisTitle?:string;yAxisTitle?:string;colorByCategory?:boolean;sourceNote?:string;bandMeasure?:'cumulative'|'difference';
    /** Largest first, smallest first, or by category name, which is what it has always done and
     *  stays the default. Ignored where the categories are a sequence -- an epidemic curve's days
     *  mean something in the order they are in. */
    barOrder?:import('./results.js').BarOrder};
  output:{label?:string; view:'map'|'table'|'bars'};
  facilities:{dataset:string; radiusKm:number; sourceMode?:'connected'};
  /** A NAME LIKE EVERY OTHER STEP'S (0.234 item 10): this widget had no `label` at all, which is one reason it was
   *  never moved to the standard Inspector -- the standard opens with Name and there was no name to show. Optional, so
   *  a workflow saved before today still validates; `validateWorkflow` fills it, and every surface reads `label` or the
   *  widget's own title. */
  point_grid:{label?:string; spacingM:number};
  xpert:Record<string,never>; facility_audit:Record<string,never>;
  access:{minimumEvidence:'direct'|'contextual'|'inferential'; service:'onsite'|'anyKnown'; speedMPerMin:number};
  access_policy:{thresholdMin:number};
}
export type NodeType = keyof ParamsByType;
export type NodeSpec<K extends NodeType = NodeType> = {[T in K]:{type:T; params:ParamsByType[T] & {label?:string}}}[K];
/** The node types a saved workflow may still name and no canvas may still hold. A retired widget
 *  never runs, so loading one is a rewrite that must say so, or a refusal that names it. */
export type RetiredNodeType='places'|'centers'|'output'|'policy'|'access_policy'|'xpert'|'coverage_check'|'rate_ratio'|'derive_value'|'sample_satellite_files_at_points'|'stack_polygons'|'comparison_map'|'reproject'|'compare_point_sets';
/** A node type that still exists but whose contract changed, so a node saved under the old one is
 *  migrated to a different type. `reproject` was a Source holding an imported file; from
 *  2026-10-13 it is a points-to-points transform, and the saved nodes become the `point_input`
 *  they effectively were. Distinct from retirement, where the type is gone, and from a rename,
 *  where the contract is the same under a new name. */
export type RecontractedNodeType='reproject';

/** Node types that were renamed rather than retired: the operation is unchanged and the old
 *  identifier keeps resolving, so a saved workflow opens and runs. Distinct from a retirement,
 *  which refuses. Each entry is a public identifier that can never be removed, only kept
 *  resolving -- which is why the naming convention treats a name as a commitment made at D1 time
 *  and not a label adjusted later. */
export type RenamedNodeType='samples'|'nearest'|'observations'|'area'|'summarize_polygons'|'hex_aggregate'|'deduplicate_points';
/** A LEG'S TIME AS STATED (0.229 item 1): for a leg no street network times, a flight or a crossing by boat. */
export interface StatedTime {by:'speed'|'time'; central:number; low?:number; high?:number; source:string}
export const RENAMED_NODE_TYPES:Record<RenamedNodeType,NodeType>={samples:'point_grid',nearest:'measure_distance',observations:'point_input',area:'study_area',summarize_polygons:'summarize_points_to_polygon',hex_aggregate:'aggregate_points_to_h3_cell',deduplicate_points:'deduplicate_records'};

/** `carriedExclusions` is what a retirement could not translate. `coverage_check` let a reviewer
 *  exclude a record BY JUDGEMENT with a written reason; `clip_points_to_area`, which replaces its
 *  spatial half, has no such thing. The judgements ride along in the file and the Inspector says
 *  they are inert, because dropping them on open would be the silent rewrite retirement exists
 *  to prevent. */
export type WorkflowNode<K extends NodeType = NodeType> = NodeSpec<K> & {id:string; x:number; y:number; references?:EvidenceReference[]; sourceMigration?:{fromType:RetiredNodeType|RenamedNodeType|RecontractedNodeType; version:'1'; carriedExclusions?:Exclusion[]}};
export interface WorkflowEdge {id:string; from:string; to:string; port:string}
/** `projectId` and `workflowKey` were added 2026-10-19, when a project stopped being a word in
 *  the title bar and became an investigation that holds several workflows (experiment 122). A
 *  built-in worked example needs neither: its `exampleId` names it and `BUILT_IN_PROJECTS` in
 *  project.ts says which investigation it belongs to. A workflow a practitioner creates has no
 *  `exampleId`, so it carries the project it belongs to and the key it is stored under -- because
 *  the workspace map was keyed by a closed vocabulary of example ids, and a practitioner cannot
 *  mint one of those. `outputId` stays SINGULAR and per-workflow: one question, one answer. */
/** A WIDE READING A PERSON KEPT, for a table a step COMPUTES (2026-11-25).
 *
 *  A table read from a file keeps its reading on the table itself, because there is a stored table to keep it on. A
 *  table a step makes exists only as the product of a run, so the decision is kept against the step that makes it
 *  and applied to what it produces. Keyed by node id, and nothing else reads it: the run writes `DataTable.wide`
 *  from it, and every surface downstream reads that, which is the field they already read.
 *
 *  Here rather than in each step's params, because the decision is the same decision whichever step makes the
 *  table, and twenty widget types do not each need a copy of it. */
export interface WideReading {measureKey:string; subjectKeys:string[]}
export interface Workflow {schema:'fieldwork/workflow/1'; name:string; readWide?:Record<string,WideReading>; exampleId?:'blank'|'coverage'|'snow-deaths'|'snow-curve'|'snow-voronoi'|'snow-isochrone'|'snow-geoprivacy'|'snow-extent'|'rulesets'; nodes:WorkflowNode[]; edges:WorkflowEdge[]; projectId?:string; workflowKey?:string; outputId?:string; manifest?:import('./project-manifest.js').ProjectManifest}
// 'samples' was removed on 2026-10-12: it sat in this union and nowhere else, produced by
// nothing and consumed by nothing. Found by surveying the inventory sideways
// (docs/experiments/105-five-directions.md), and removed rather than counted, because a closed
// union with a dead member is a contract that claims a port type the application does not have.
export type DistanceUnit = 'metres'|'kilometres';
/** One condition on a candidate's own attributes. The same shape as the rule builder's authored
 *  condition (experiment 106), pointed at selection rather than at classification — a third caller
 *  for that form, after classification and the role binding experiment 61 proposes. */
export interface CandidateCondition {field:string; comparator:'in'|'notIn'; values:Scalar[]}
/** THE CANDIDATE EACH POINT NAMES (0.217): a column on the points matched to a column on the candidates, as Map's lines
 *  match `infector` to `case_ID`. Absent: the nearest candidate. */
export interface NamedCandidate {pointColumn:string; candidateColumn:string}
/** `ground` added 2026-10-27, and it is a BASE-CONTRACT CHANGE made on purpose.
 *
 *  A georeferenced plate is ink, not measurement. Giving it the `raster` type would make it
 *  connectable to `clip_raster` and `sample_raster`, and sampling a printed map returns the
 *  colour of a line -- a number with no referent, arrived at through a connection the application
 *  offered. D4 asks whether a wrong producer needs a hard stop; here it does, and a separate port
 *  type is the stop. See docs/experiments/143-a-georeferenced-plate-as-ground.md. */
import type {StudyDesign} from './study-design.js';
export type {StudyDesign};

/** LINES (experiment 229): a feature per route, track or stretch of border, longitude and latitude on WGS84. */
export interface LineFeature {type:'Feature';id:string;properties:{name:string;[key:string]:string|number};
  geometry:{type:'LineString';coordinates:[number,number][]}|{type:'MultiLineString';coordinates:[number,number][][]}}
export interface LineLayer {kind:'lines';features:LineFeature[];source:string;
  /** Routes along the streets, from Measure distance: a Map draws them thick, over a faint network (0.215). */
  routes?:true;
  /** What a file held besides lines: counted, not imported. */
  notLines?:{points:number;areas:number};
  /** CONTOUR LINES (experiment 250): each feature's `height` and `major` say its level; a Map draws them thin, the
   *  major lines thicker, and labels the major lines with their height. `interval` is null where levels were typed. */
  contours?:{interval:number|null;base:number;unit:string;majorEvery:number;levels:number}}
export type PortType = 'lines'|'points'|'table'|'alert'|'distances'|'decisions'|'area'|'facilities'|'gradedFacilities'|'access'|'coverage-check'|'raster'|'ground'|'polygons'|'network'|'mean-center'|'point-comparison'|'design'|'satellite-product'|'satellite-files'|'sequences';
export interface NodeDefinition {title:string; group:string; icon:string; color:string; description:string; inputs:[string,PortType][]; output:PortType|null}
export type Escape = (value:unknown)=>string;
export type SpatialRelation = 'Inside'|'Boundary'|'Outside'|'MissingLocation';
