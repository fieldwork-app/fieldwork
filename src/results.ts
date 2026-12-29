import type {NodeEvidence,EvidenceReference} from './evidence.js';
import type {Boundary,Bounds,Exclusion,Measurement,ParamsByType,PointFeature,PointCollection,Position,Scalar,SpatialReference,AnySpatialReference,SpatialRelation,AttributeType,DistanceUnit} from './types.js';
import type {ReasonerQuad} from './worker-types.js';
import type {LayerSymbol,FillEncoding,FillClass} from './presentation.js';
export type Status='Review'|'NoFlag'|'Unknown';
export type Tier='Direct'|'Contextual'|'Inferential'|'None';
export type Service='Onsite'|'OnsiteOrReferral'|'ReferralOnly'|'Unknown';
export type Zone='Within5'|'Within15'|'Within30'|'Over30'|'Unknown';
export interface Facility {id:string; name:string; coordinates:Position; owner:string; serviceType:string; attributes?:Record<string,Scalar>}
export interface GradedFacility extends Facility {tier:Tier; service:Service; reference:string}
/** `attributes` carries the matched candidate's own fields.
 *
 *  Added 2026-10-12, when `access` was decomposed. Knowing WHICH candidate won is rarely enough:
 *  an explanation that says "nearest facility: X" and nothing about X's evidence level tells a
 *  reader less than the widget knew. The old `access` port type solved this by making the matched
 *  candidate a GradedFacility, which is a producer-named type; carrying the candidate's attributes
 *  solves it generally, for any candidate layer. */
export interface Sample {id:string; name:string; coordinates:Position; attributes?:Record<string,Scalar>}
// `distance` with its `unit`, not `distanceKm`: the unit is a parameter of `nearest`, so a row
// that did not carry it would leave every consumer guessing. `policy` refuses a unit its
// threshold is not stated in rather than converting silently.
/** `attributes` carries the SUBJECT's own fields, as `center.attributes` carries the matched
 *  candidate's. `access` carried both because its row type was built for one domain; a general row
 *  about a point should carry that point's own fields, or every consumer has to reach back to the
 *  input layer to find them.
 *
 *  `minutes` is filled only by `travel_time`, never by `nearest`. It is a derived measure under a
 *  stated assumption -- a straight-line distance walked at a constant speed -- and not a unit of
 *  distance, which is why it is a separate step and not a third value of `unit`. */
export interface NearestRow {id:string; name:string; coordinates:Position|null; distance:number|null; unit:DistanceUnit; center:Sample|null; reason?:string; minutes?:number|null;
  /** The minutes at the low and the high of a stated range (0.229). */ minutesLow?:number; minutesHigh?:number; attributes?:Record<string,Scalar>;
  /** Along the streets (0.215): the three route distance legs, in the row's unit (docs/glossary.md#route-distance-legs). */
  legs?:{d1:number;d2:number;d3:number};
  /** D2's time from the network (0.229): its segments' seconds at each road's speed, in minutes, and how much of D2, in
   *  the row's unit, was timed at a speed posted on the road. Only where every segment of D2 has a time. */
  d2Minutes?:number;d2AtPostedSpeed?:number}
export interface LayerSummary {sourceNodeId:string; label:string; count:number; port?:string}
export interface PointRow {id:string; recordId:string; sourceNodeId:string; layerLabel:string; attributeTypes:Record<string,AttributeType>; name:string; attributes:Record<string,Scalar>; coordinates:Position|null}
/** `fill` is the class the map RESOLVED this row to, by its own fillEncoding. The renderer draws
 *  the class; it does not read the variable. */
export interface MapRow extends PointRow {relation:SpatialRelation; status:Status; fill?:FillClass;
  /** This record's PIN CLASS, where its layer has a class field. The value as the record carries
   *  it -- never a label invented here. */
  pinClass?:string}
export interface CoverageRow extends MapRow {excluded:boolean; exclusionReason:string; signature:string; iri:string; decision:'Accept'|'Review'|'Excluded'}
/** `units` are the NAMED PARTS of an acquired boundary, carried on the value rather than left on
 *  the node that produced it. Without this a downstream widget can see 33 rings and no way to
 *  tell which is Streatham, which is why nothing could join a table to a study area: the names
 *  existed, in `BoundaryProvenance`, and stopped at the node. Index-aligned with the parts of
 *  `boundary` when it is a MultiPolygon. */
export interface AreaValue {boundary:Boundary; /** The country outline the study area carries, for context: drawn, never measured against (2026-11-23). */ contextOutline?:Boundary; units?:{id:string;name:string;code?:string;level?:number;country?:string}[]; /** The countries it states, ISO 3166-1 alpha-3 (0.215). */ countries?:string[]; areaId:string; geometryId:string; label:string; spatialReference?:SpatialReference; areaFacts?:string; measurement?:Measurement; bounds?:Bounds; ready?:boolean; source?:string; dataset?:string; kind?:'study-area'; rows?:never[]; centers?:never[]}
export interface CoverageValue extends Omit<AreaValue,'kind'|'rows'> {kind:'spatial-coverage'; rows:CoverageRow[]; centers:never[]; checkNodeId:string; areaNodeId:string; sourceNodeId:string|null; pointLayers:LayerSummary[]; reviewCount:number; excludedCount:number; canProceed:boolean; retainedLayers:{sourceNodeId:string; label:string; data:PointCollection}[]; retainedData:PointCollection; pointTable?:boolean}
export interface MapValue extends Omit<AreaValue,'kind'|'rows'> {kind:'spatial-map'; rows:MapRow[]; centers:never[];
  /** How each point layer is drawn, resolved once so the plot, the interactive map, the legend
   *  and the receipt cannot disagree about it. */
  layerSymbols?:Record<string,LayerSymbol>;
  /** What the fill channel stands for on this map, so the renderer draws classes rather than
   *  knowing the variable. */
  fillEncoding?:FillEncoding;
  /** Whether point marks are drawn over a dark halo, so they read on any basemap. */
  markHalo?:boolean;
  layerNames?:Record<string,string>; pointLayers:LayerSummary[]; sourceNodeId:string|null;
  /** The lines from each record to the record it names, and what each linked layer counted (see `map-links.ts`). */
  links?:import('./map-links.js').MapLink[]; linkCounts?:Record<string,import('./map-links.js').LinkCounts>}
export interface TableValue {kind:'point-table'; rows:PointRow[]; centers:never[]; spatialReference:AnySpatialReference; pointLayers:LayerSummary[]; pointTable?:boolean}
export interface Receipt {nodeId:string; references?:EvidenceReference[]; ruleset?:import('./rulesets.js').RulesetCitation; kind?:'computation'|'presentation'|'declaration'; facts:string; rules:string; input:string; conclusions:ReasonerQuad[]; source?:string; method?:string; measurement?:Measurement; areaId?:string; geometryId?:string; exclusions?:Exclusion[]}
export interface RegistryValue {boundary:Boundary; facilities:Facility[]; radiusKm:number; facilitySource?:{nodeId?:string; sourceInfo?:import('./types.js').SourceInfo; inputCount:number; missingLocationCount:number}}
/** Presentation fields shared by heterogeneous result tabs. Calculations use the narrower contracts above. */
export interface DisplayRow {
  id:string; name:string; coordinates:Position|null; status?:Status; explanation?:string;
  /** Enclosed area in square metres, for a decision about extent. Null when no widget measured
   *  one -- a polygon computed in degrees has no area, which is not an area of zero. */
  areaSquareMetres?:number|null;
  // `distanceKm` was removed on 2026-10-12. It sat here beside `distance` and `unit` after the
  // rename, so three display readers kept reading a field nothing wrote any more, typechecked
  // against this declaration, and got undefined — which threw on `.toFixed` and emptied the
  // decision table. A unit welded into a field name has to leave the type when it leaves the data.
  distance?:number|null; unit?:DistanceUnit; minutes?:number|null; center?:Sample & Partial<GradedFacility>|null;
  owner?:string; serviceType?:string; service?:Service; tier?:Tier; reference?:string; zone?:Zone;
  recordId?:string; sourceNodeId?:string; layerLabel?:string; fill?:FillClass; attributeTypes?:Record<string,AttributeType>; attributes?:Record<string,Scalar>;
  relation?:SpatialRelation; decision?:CoverageRow['decision']; excluded?:boolean; exclusionReason?:string; signature?:string;
}
/** `order` places a bin on a scale its label does not carry — a band's travel time, so
 *  far. Present on every bin or none: a partial order is refused rather than guessed. */
/** `categoryTitle` is the axis title the PRODUCER declares, because only the producer knows what
 *  its categories are. Without it a chart falls back to "Category", which is true of every chart
 *  and says nothing: an epidemic curve published with "Category" under its dates has not told the
 *  reader what it binned. Optional, so a producer that has nothing better to say omits it. */
/** A chart is a set of labelled categories with a number each. WHAT THAT NUMBER IS varies, and
 *  until 2026-10-28 nothing said so: every bar's magnitude is `count`, which is true for a
 *  frequency and false for a rate. `measure` states it, and `unit` carries the unit when the
 *  source declared one, so an axis can be titled with what it is showing rather than with
 *  "Recorded count" over deaths per 1,000 people.
 *
 *  `count` keeps its name, which is now a misnomer for the `value` measure. Renaming it reaches
 *  every chart producer, consumer and test; stating the measure beside it is what makes the
 *  figure honest, and the rename is recorded as debt rather than smuggled in here. */
export type BarOrder='category'|'largest'|'smallest';
export interface ChartSummary {field:'status'|'zone'|'tier'|'count'|'total'|'period'|'value'; caption:string; categoryTitle?:string; total:number;
  measure?:'record-count'|'numeric-total'|'value'; unit?:string;
  /** What the table calls its number, where it has no unit: the number axis's title (2026-12-08), never "Value". */
  valueTitle?:string;
  /** RECORDS READ, where they differ from the total: a weighted case series counts cases, and 616 deaths came from 43
   *  rows of Snow's table. Absent: the total is the number of records. Experiment 187. */
  records?:number;
  /** How the bars are ordered, where the practitioner chose. Carried on the summary rather than
   *  passed to each renderer so the screen and the write-up cannot disagree. Experiment 156's
   *  first assertion is that a stated order matches the drawn one.
   *
   *  Declared here rather than imported from `chart-output.ts`: that import pulled the HTML
   *  renderer into the worker compilation, which has no DOM. */
  barOrder?:BarOrder;
  /** Panels, in the order first met, when the chart is drawn one panel per value of a key column. `temporal` says the
   *  category axis is dates, so it is drawn as time. Experiment 174. */
  panels?:string[]; temporal?:boolean;
  /** ONE POPULATION PYRAMID PER VALUE of a further column, in the table's order, each bin carrying its `facet` (0.223). */
  facets?:string[]; facetedBy?:string;
  /** The column a split series was counted by, which its panels or stack are the values of (experiment 210). */ groupedBy?:string;
  /** A panel's meaning, from the table's declared columns, shown beside its name (experiment 172). */
  meanings?:Record<string,string>;
  /** AN ESTIMATE WITH ITS INTERVAL per bin, read from the table's declaration (experiment 181). `ratio` puts the
   *  no-difference line at 1 and makes a log scale the right one. */
  interval?:{estimate:string; level:number; ratio:boolean};
  /** The category axis is a number, as declared upstream, in this unit. */
  numericCategory?:{unit:string};
  /** EVERY ROW A MARK (experiment 235): dots through time, each subject's range, a heat map, or two numbers against
   *  each other. `bins` is empty where these are drawn. */
  points?:import('./chart-points.js').PointChart&{picks?:string[];pickTitle?:string};
  /** STILL BEING REPORTED (S4; 0.234 item 4): the latest period, where the study design declares it incomplete. Set by
   *  `seriesChart` from `CaseSeries.latestPeriod`, so the bar a reader would take for a fall is drawn as a count so
   *  far. Only `'incomplete'` sets it: a complete or unstated period marks nothing, so a mark always means something. */
  bins:{key:string; label:string; count:number; order?:number; panel?:string; facet?:string; missing?:true; incomplete?:true; lower?:number; upper?:number}[]}
export interface DisplayValue {
  /** The country outline the study area carries, for context: drawn under everything, never measured against (2026-11-23). */
  contextOutline?:Boundary;
  /** How the map draws that outline, from the live Map step (0.216). */
  outlineStyle?:import('./outline-style.js').OutlineStyle;
  areaBorders?:import('./outline-style.js').AreaBorders;
  polygonPresentation?:'plot'|'interactive';
  contextPoints?:PointCollection;
  polygons?:import('./catchments.js').Polygons;
  raster?:import('./raster.js').RasterGrid;
  /** How a single raster is shaded and keyed (2026-11-17); absent on a result from before, drawn the old way. */
  rasterScale?:import('./raster-panels.js').PanelScale;
  /** The hillshade drawn with it, when the Map asks for relief (2026-12-10). */
  rasterRelief?:import('./relief.js').DrawnRelief&{relief:import('./relief.js').Relief};
  /** A street network shown as itself. Carried here rather than converted to polygons, because
   *  the thing a practitioner is checking is the graph that was downloaded. */
  network?:import('./catchments.js').Network;
  chart?:ChartSummary;
  locationSource?:{nodeId?:string; kind:string};
  facilitySource?:RegistryValue['facilitySource'];
  kind?:'study-area'|'spatial-coverage'|'spatial-map'|'point-table'|'data-table'|'access'|'facility-evidence'|'raster-map'|'network-map'|'extent';
  rows:DisplayRow[]; centers:PointFeature[]; boundary?:Boundary; label?:string; areaId?:string; geometryId?:string;
  measurement?:Measurement; ready?:boolean; pointTable?:boolean; pointLayers?:LayerSummary[];
  checkNodeId?:string; areaNodeId?:string; reviewCount?:number; excludedCount?:number; canProceed?:boolean;
  eligibleCount?:number; candidateCount?:number; thresholdMin?:number; threshold?:number; alert?:ParamsByType['alert'];
  spatialReference?:SpatialReference; method?:string;
  /** The layers this map draws, ordered bottom to top, carrying the names and grouping the
   *  practitioner set in Manage layers. Every renderer reads this rather than naming layers at
   *  the point of drawing. */
  mapLayers?:import('./map-layer-list.js').MapLayer[];
}
export interface Output extends DisplayValue {nodeId:string; label:string; view:'map'|'table'|'bars'}
/** Something a run FOUND that the practitioner has to act on, carried per node so the widget that
 *  found it can say so. Not an error: the run completed and the outputs are real.
 *
 *  Two findings so far, and the difference between them is what the practitioner does about it.
 *  `unconnected` sites got no answer -- the leg to the network spends the whole budget -- so the
 *  counts are over fewer sites than were offered. `offNetwork` sites got an answer that assumes a
 *  straight line nobody has checked is walkable, so their results are optimistic rather than
 *  missing. Experiment 114. */
/** Something a node was supposed to declare and has not.
 *
 *  Reported, never fatal, on the practitioner's decision of 2026-10-15: provenance "can be flagged
 *  as an alert, not a blocker." General rather than sea-level-specific because the shape is: a
 *  named field, and what its absence costs a reader. Nothing about it is about projections. */
export interface DeclarationGap {field:string; says:string}
export interface RunAlert {nodeId:string;
  unconnected:import('./catchments.js').UnconnectedSite[];
  offNetwork:import('./catchments.js').OffNetworkSite[];
  gaps?:DeclarationGap[];
  /** What the records could not tell a step that applied rules to them. Distinct from `gaps`:
   *  a gap is something nobody DECLARED, an issue is something the data itself could not say. */
  dataIssues?:import('./authored-application.js').DataIssue[];
  /** ANSWERS THAT CONTRADICT A DECLARED DESIGN (decision 3 revised, 2026-12-19): each in the report's words. The report
   *  is written; the step is flagged so the contradiction is seen before what follows it. */
  contradictions?:string[]}
/** A study design's contradictions, raised only by the step that found them, as data issues are. */
export function contradictionsOf(value:unknown,nodeId:string):string[]{
  const held=value as {kind?:unknown;contradictions?:unknown;issuedBy?:unknown}|null|undefined;
  return held?.kind==='study-design'&&held.issuedBy===nodeId&&Array.isArray(held.contradictions)
    ?held.contradictions.filter((t):t is string=>typeof t==='string'):[];
}
/** Declaration gaps a value carries, read without knowing what the value is -- the same way
 *  `unconnectedSites` reads any value, so the run does not need to know which widgets declare. */
export function declarationGaps(value:unknown,nodeId?:string):DeclarationGap[]{
  // WHAT A RULESET FOUND UNSAID OF THE TABLE'S SOURCE (2026-12-13), attributed as data issues are: only the step that
  // found them raises them, though the value travels on.
  const held=value as {declarationGaps?:unknown;issuedBy?:unknown;projection?:{gaps?:unknown}}|null|undefined;
  const own=held?.declarationGaps!==undefined&&(nodeId===undefined||held.issuedBy===undefined||held.issuedBy===nodeId)
    ?held.declarationGaps:undefined;
  const carried=own??held?.projection?.gaps;
  return Array.isArray(carried)
    ?carried.filter((gap):gap is DeclarationGap=>
      typeof (gap as DeclarationGap)?.field==='string'&&typeof (gap as DeclarationGap)?.says==='string')
    :[];
}
/** Data issues a value carries, read the same way `declarationGaps` reads a value: without the
 *  run needing to know which widget produced it.
 *
 *  Attributed to the step that FOUND them, by name. A value travels on -- a classified table is
 *  read by the table output next to it -- and without this the same finding was raised on every
 *  node downstream of the one that could act on it. The reader stays generic; the value says
 *  whose finding it is. */
export function dataIssuesOf(value:unknown,nodeId:string):import('./authored-application.js').DataIssue[]{
  const entity=value as {dataIssues?:unknown;issuedBy?:unknown}|null|undefined;
  if(entity?.issuedBy!==nodeId)return [];
  return Array.isArray(entity.dataIssues)?entity.dataIssues as import('./authored-application.js').DataIssue[]:[];
}
/** `linkages` is what a deduplication found, keyed by the node that found it. A display node's
 *  result is in `outputs`; this is the first INTERMEDIATE result the interface has to show,
 *  because the review band is a question the widget asks and the answer belongs on the node
 *  rather than in whichever result tab happens to be open. */
export type StepSummary=Record<string,number|string|undefined>;
export interface WorkflowRun {alerts:RunAlert[]; evidence:NodeEvidence[]; provenanceN3:string; outputs:Output[]; trace:{nodeId:string; type:string; milliseconds:number}[]; receipts:Receipt[]; runId:string; engine:string; runAt:string;
  linkages?:Record<string,import('./deduplicate-points.js').DeduplicateResult>;
  /** STEPS UNDER CONSTRUCTION THAT COULD NOT BE COMPUTED: leading to no output, so they did not stop the run, and named
   *  here with why (experiment 182). */
  unfinished?:{nodeId:string; message:string}[];
  /** What each relate step did, keyed by the node that did it. The second intermediate result the
   *  interface has to show, and for a sharper reason than the first: the rows a relate drops are
   *  absent from the table it hands on, so the outcome cannot be read off the data. */
  relations?:Record<string,import('./relate-table.js').RelateOutcome>;
  /** WHAT A STEP COMPUTED, NAMED, so a dialog downstream can offer it (2026-11-24).
   *
   *  A Configure… dialog offers the features arriving on a port by reading the SOURCE node's own `params.data`.
   *  That works for a layer read from a file and fails for every computed one -- a border, a buffer, a clip -- whose
   *  features live only in the run's internal values. `outputs` was consulted as a fallback and holds only the
   *  workflow's OUTPUT nodes, so the lookup could never match an intermediate step. The result was a dialog saying
   *  "Run the workflow once and this step will offer the points by name" about a step where running changes nothing.
   *  Reported with a border on Geometry buffer: a text field still showing the MANILA placeholder with 32 stretches
   *  of the South Sudan--DR Congo border connected.
   *
   *  CAPPED, because this is held for the whole session beside everything else a run keeps, and a clip of 50,000
   *  points has nothing to offer a picker that a list of 500 does not. Over the cap the step is absent rather than
   *  truncated: half a list offered as the whole one is the silent loss this project refuses elsewhere, and the
   *  dialog can say the layer is too large to name instead. */
  computed?:Record<string,{features:{name:string;geometry:{type:string;coordinates:unknown}}[];total:number;columns?:string[]}>;
  /** WHAT EACH STEP CARRIES, counted by its output's shape (carried.ts, 0.215): the first line of its Inspector's Result. */
  carried?:Record<string,string>;
  /** What each process step made, in a few numbers (summarizeStep in core.ts), for its Result. */
  stepSummaries?:Record<string,StepSummary>;
  /** What each Join a table to the study area joined, by step: its parts, counts and what was left over. */
  joins?:Record<string,import('./area-join.js').AreaJoinResult>;
  /** Per Relate over several shifts (experiment 185): each column, its shift, and its matched and empty counts. */
  relateShifts?:Record<string,import('./relate-table.js').ShiftColumn[]>;
  /** NOTES THE WIDGETS MACHINED, by the node that machined them: the application's own account of
   *  what it did, written for a part of a write-up rather than for a panel. IMRAD is the body;
   *  a title and an abstract are front matter and are assembled from the whole workflow rather
   *  than owned by a node, so they are not values of a note's `section`.
   *
   *  The practitioner, 2026-10-28, on why transparency about a join is not a panel feature: *"this
   *  should be in fact a machined note from the widget."* Sibling of the quoted notes the South
   *  London repository carries -- Snow's own sentences are quoted, this is machined. */
  machined?:Record<string,import('./notes.js').MachinedNote[]>;
  /** THE SOURCES THE WORKFLOW CITED, read back from what its inputs declare. One per input that
   *  states its provenance, which experiment 141 found is the one section of a write-up a
   *  workflow can produce by itself. */
  derived?:import('./notes.js').DerivedNote[];
  /** THE PASSAGES KEPT IN APPRAISE WORKS, and the notes their readers wrote from them (experiment 240, step 4). */
  kept?:(import('./notes.js').QuotedNote|import('./notes.js').AuthoredNote)[];
  /** The table each step produced, by node id, for the steps that produced one.
   *
   *  Only an output widget makes a result tab, so without this a table computed in the middle of
   *  a chain has nowhere to be seen. Tables only -- they are bounded at MAX_TABLE_ROWS, and the
   *  other intermediate values are not. In memory for the open run; stripped from an exported
   *  receipt, which carries the facts rather than the data. */
  tables?:Record<string,import('./data-table.js').DataTable>;
  /** EACH POINT LAYER'S COLUMNS AND THEIR KINDS, by step (experiment 192): what a rules step downstream can read, kept
   *  without the layer itself. Read from its first 200 points. */
  pointColumns?:Record<string,{attribute:string;kind:'number'|'term'}[]>;
  /** THE STUDY AREAS STEPS MADE, by step (2026-11-21): a Combined area of DR Congo and South Sudan, for Point data to
   *  generate points in. Only areas a step computed; a Study area holds its own shape. */
  areas?:Record<string,{label:string;boundary:import('./types.js').Boundary}>;
  /** Each Street network built from a line layer in this run, by node: not saved on the step, so read from here. */
  builtNetworks?:Record<string,import('./catchments.js').Network>;
  /** The rasters each Contour lines step traced, by node, for its Configure… to trace again as the settings change. */
  contourRasters?:Record<string,ContourRaster>;
  /** EACH DONUT'S MOVES, by step, where the step puts its drawing in the notes (TODO item 43): every point where it was and
   *  where it was moved, paired in order, and the band. Never in a layer the step passes on. */
  donutMoves?:Record<string,DonutMoves>;
  /** The SVG phylogram each Phylogenetic tree step rendered in this run, by node (experiment 259). */
  phyloSvgs?:Record<string,string>;
  /** Each Phylogenetic tree step's tree in this run, by node, so a gallery can draw it for the width it is shown at
   *  (TODO item 43). */
  phyloTrees?:Record<string,import('./phylo-tree.js').PhyloTree>;
  /** Each Sequence data step's loaded SequenceSet summary for Inspector preview (experiment 259). */
  sequenceSummaries?:Record<string,import('./data-table.js').DataTable>}

/** One Move points in a donut step's moves: `before[i]` was moved to `after[i]`, between `innerM` and `outerM` metres. */
export interface DonutMoves{before:import('./types.js').Position[];after:import('./types.js').Position[];innerM:number;outerM:number}
/** THE RASTER A CONTOUR LINES STEP TRACED, held for its Configure… preview until the next run: the first raster
 *  connected, and the range of all of them, which sets the levels. Never kept on the device (src/kept-runs.ts). */
export interface ContourRaster{grid:import('./raster.js').RasterGrid;range:{min:number;max:number}|null;count:number}
