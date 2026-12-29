/** The Rust epi kernel, loaded once. Experiment 161.
 *
 *  Top-level await so every caller can stay synchronous: a measure is arithmetic, and making each
 *  one async would change every step above it for nothing. The bytes are embedded, so there is no
 *  fetch that can fail offline. If this cannot instantiate the module fails to load, which is
 *  right: a kernel that quietly returned nothing would be worse than an application that stops. */
import {KERNEL_BASE64} from './kernel-bytes.js';
import {setKernel} from './kernel-handle.js';

type Cells=(a:number,b:number,c:number,d:number)=>number;
type Bound=(a:number,b:number,c:number,d:number,z:number)=>number;
export interface Kernel {
  risk_ratio:Cells; odds_ratio:Cells; risk_difference:Cells; rate_ratio:Cells;
  risk_ratio_ci_lower:Bound; risk_ratio_ci_upper:Bound;
  odds_ratio_ci_lower:Bound; odds_ratio_ci_upper:Bound;
  risk_difference_ci_lower:Bound; risk_difference_ci_upper:Bound;
  rate_ratio_ci_lower:Bound; rate_ratio_ci_upper:Bound;
  /** One table's tests (experiment 237, step 1): the three chi-squares, the chi-square's p with one degree of freedom,
   *  and the exact tests' tails. */
  pearson_chi_square:Cells; mantel_haenszel_chi_square:Cells; yates_chi_square:Cells;
  chi_square_p_value(value:number):number;
  fisher_exact_one_tailed:Cells; fisher_exact_two_tailed:Cells; mid_p_exact_one_tailed:Cells;
  /** The conditional maximum-likelihood odds ratio, and its exact intervals at a level given as a fraction. */
  conditional_odds_ratio:Cells;
  /** Ordered levels of one exposure (fepi-2): set each level's score, cases and non-cases in turn from 0, then read the
   *  extended Mantel-Haenszel chi-square for linear trend, its p on one degree of freedom, and each level's odds against
   *  the first. `trend_set_row` returns 0 for a row out of turn, past the memory the kernel can grow to, or not finite and non-negative. */
  trend_reset():void; trend_set_row(index:number,score:number,cases:number,controls:number):number;
  trend_chi_square(count:number):number; trend_p_value(count:number):number; trend_odds_ratio(index:number,count:number):number;
  /** Strata (experiment 237, step 2): set each table, then read the figures across the first `count`. */
  stratified_set_table(index:number,a:number,b:number,c:number,d:number):number;
  stratified_mh_odds_ratio(count:number):number; stratified_mh_odds_ratio_ci_lower(count:number,z:number):number;
  stratified_mh_odds_ratio_ci_upper(count:number,z:number):number;
  stratified_mh_risk_ratio(count:number):number; stratified_mh_risk_ratio_ci_lower(count:number,z:number):number;
  stratified_mh_risk_ratio_ci_upper(count:number,z:number):number;
  stratified_mh_chi_square_uncorrected(count:number):number; stratified_mh_chi_square_corrected(count:number):number;
  stratified_breslow_day_odds_ratio(count:number):number; stratified_breslow_day_tarone_odds_ratio(count:number):number;
  chi_square_p_value_df(value:number,df:number):number;
  /** The chi-square quantile (fepi-3): the value below which a share p lies, on df degrees of freedom. */
  chi_square_quantile(p:number,df:number):number;
  /** AGE STANDARDIZATION (fepi-3, kernel/src/standardize.rs): set each stratum in turn from 0, the study's events and
   *  people beside the reference's (its events NaN where only direct standardization is read), then read across the
   *  first `count`. Direct: the rate per person, its Poisson variance, and Fay and Feuer's gamma bounds. Indirect: the
   *  events expected, observed over expected, and its exact Poisson bounds. `level` is a fraction. NaN where a figure
   *  cannot be read. */
  standardize_reset():void;
  standardize_set_stratum(index:number,events:number,people:number,referenceEvents:number,referencePeople:number):number;
  standardize_direct_rate(count:number):number; standardize_direct_variance(count:number):number;
  standardize_direct_lower(count:number,level:number):number; standardize_direct_upper(count:number,level:number):number;
  standardize_expected(count:number):number; standardize_ratio(count:number):number;
  standardize_ratio_lower(count:number,level:number):number; standardize_ratio_upper(count:number,level:number):number;
  /** TIME TO EVENT (data-1, experiment 265, kernel/src/survival.rs): add each subject (group, days, 1 for the event), then
   *  read one group's Kaplan–Meier curve, a row per distinct day: 0 day, 1 at risk, 2 events, 3 censored, 4 survival, 5 and
   *  6 the exponential Greenwood limits at `z` (NaN where survival is 0 or 1). The log-rank chi-square between groups 0 to
   *  k - 1, on k - 1 degrees of freedom. -1 or NaN where nothing can be read. */
  survival_reset():void; survival_add(group:number,days:number,event:number):number;
  survival_curve(group:number,z:number):number; survival_row(row:number,column:number):number;
  survival_logrank(groups:number):number;
  /** Matched pairs (experiment 237, step 3), from the two discordant counts: case only exposed, control only exposed. */
  /** A frequency's 95% interval as a proportion: exact below a total of 300, Wilson from 300. NaN for counts that are not
   *  whole. Rate's interval (0.220). */
  frequency_ci_lower(frequency:number,total:number):number; frequency_ci_upper(frequency:number,total:number):number;
  matched_odds_ratio_exact_lower(b:number,c:number,level:number):number; matched_odds_ratio_exact_upper(b:number,c:number,level:number):number;
  matched_mcnemar_uncorrected(b:number,c:number):number; matched_mcnemar_corrected(b:number,c:number):number;
  matched_sets_reset():void; matched_sets_add(controls:number,exposedControls:number,caseExposed:number,count:number):number;
  matched_sets_mh_odds_ratio():number; matched_sets_mh_odds_ratio_bound(z:number,upper:number):number;
  matched_sets_mh_chi_square(corrected:number):number; matched_sets_count():number;
  matched_exact_two_sided(b:number,c:number):number; matched_exact_mid_p_two_sided(b:number,c:number):number;
  conditional_odds_ratio_fisher_lower:Bound; conditional_odds_ratio_fisher_upper:Bound;
  conditional_odds_ratio_mid_p_lower:Bound; conditional_odds_ratio_mid_p_upper:Bound;
  // Regression, experiment 167: a design set row by row, fitted, then read back.
  glm_reset(rows:number,cols:number):number; glm_set_x(row:number,col:number,value:number):number;
  glm_set_row(row:number,outcome:number,offset:number,stratum:number):number;
  glm_fit(family:number,stratified:number,maxIter:number,tol:number):number;
  glm_coefficient(col:number):number; glm_covariance(row:number,col:number):number;
  /** The variance of b_a + b_b, model-based or HAC (hac 1), before dispersion scaling (ds-7, an exposure within a level). */
  glm_sum_variance(a:number,b:number,hac:number,lag:number,stratified:number):number;
  /** Negative binomial (family 3, kernel/src/negbin.rs): alpha and its variance from the observed information. */
  glm_alpha():number; glm_alpha_variance():number;
  glm_hac_covariance(col:number,other:number,lag:number,stratified:number):number;
  /** Under a survey's design (data-2, kernel/src/glm_survey.rs): each row's weight, stratum and cluster codes, clusters
   *  coded in stratum order; the weighted fit and its sandwich; the design's degrees of freedom before the coefficients'. */
  glm_set_design(row:number,weight:number,stratum:number,cluster:number):number;
  glm_fit_survey(family:number,maxIter:number,tol:number):number;
  glm_survey_covariance(row:number,col:number):number;
  glm_survey_df():number;
  glm_survey_clusters():number;
  glm_survey_strata():number;
  glm_survey_lonely():number;
  glm_iterations():number; glm_loglik():number; glm_pearson():number;
  glm_used_rows():number; glm_used_strata():number; glm_dropped_strata():number; glm_multi_case_strata():number; glm_fitted_value(row:number):number;
  // The space-time scan's test (TODO 17, step 3): arrays laid out, written through scan_ptr, shuffles run in batches.
  memory:WebAssembly.Memory;
  scan_prepare(n:number,places:number,bins:number,centers:number,circles:number,order:number,replications:number):number;
  scan_ptr(which:number):number; scan_begin(seed:number):void;
  scan_run(count:number,top:number,stopAfter:number,longest:number,prospective:number):number;
  // An agent-based model of an outbreak (experiment 199's spike): households and classes written through abm_ptr, one
  // run per seed, the daily counts of S, E, I and R read back at abm_ptr(5). abm_run's count comes back signed: read it
  // with >>>0, where 4294967295 means the parameters were refused.
  abm_prepare(n:number,days:number):number; abm_ptr(which:number):number;
  abm_run(seed:bigint,index:number,pHousehold:number,pClass:number,pVillage:number,latentMin:number,latentMax:number,
    infectiousMin:number,infectiousMax:number):number;
  // A disease model declared as data (experiment 220's spike): see src/disease-model.ts, which lays a declaration out
  // through decl_ptr and reads decl_run's count unsigned.
  decl_prepare(n:number,days:number,nets:number,steps:number,states:number):number; decl_ptr(which:number):number;
  decl_run(seed:bigint,index:number,susceptible:number,infected:number,infectious:number):number;
  // The Earth's size (kernel/src/earth.rs, WGS84, 2026-12-02): metres in a degree of longitude (0) or latitude (1) at a
  // latitude, and a latitude-longitude cell's area in m².
  earth_metres_per_degree(lat:number,which:number):number; earth_cell_area(south:number,north:number,width:number):number;
  // Geodesics on WGS84 (kernel/src/geodesic.rs, Karney's, from GeographicLib, 2026-12-02): the distance in metres and
  // lat2 of a direct problem; geodesic_last gives the last call's azi1 (0), azi2 (1), S12 (2), lon2 (3). Rings: [lon, lat]
  // f64 at geodesic_ptr(0), ring starts u32 at 1 (rings + 1), signed areas f64 out at 2, perimeters at 3.
  geodesic_inverse(lat1:number,lon1:number,lat2:number,lon2:number):number;
  geodesic_direct(lat1:number,lon1:number,azi1:number,s12:number):number; geodesic_last(which:number):number;
  geodesic_prepare(vertices:number,rings:number):number; geodesic_ptr(which:number):number; geodesic_ring_areas():number; straight_ring_areas():number;
  // The cheapest way over a street network (kernel/src/network.rs, 2026-12-02): lengths f64 at network_ptr(0), costs f64
  // at 1 (+∞ unreached), a target's arrival leg f64 at 2 (NaN for none), arcs' from and to u32 at 4 and 5, the node each
  // was reached from u32 at 8 (4294967295 for the origin and the unreached, 0.215). network_within
  // returns the nodes reached, read with >>>0, 4294967295 for a malformed network; network_nearest the node, -1 none, -2
  // malformed, its network cost and total read with network_nearest_cost(0 | 1).
  network_prepare(nodes:number,edges:number):number; network_ptr(which:number):number;
  network_within(origin:number,spent:number,budget:number):number; network_nearest(origin:number,spent:number,budget:number):number;
  network_nearest_cost(which:number):number;
  // A street network's parts and OSMnx's counts (kernel/src/street_parts.rs, experiment 252): lengths f64 at
  // street_parts_ptr(0), segments' from and to u32 at 4 and 5 in; measures f64[8] at 3, each junction's street count and
  // part size u32 at 6 and 7, in the largest part u8 at 9 out. street_parts_measure returns 1, or 0 where a segment names
  // a junction not there.
  street_parts_prepare(nodes:number,edges:number):number; street_parts_ptr(which:number):number; street_parts_measure():number;
  // A network of records (kernel/src/graph.rs, experiment 241): weights f64 at graph_ptr(0), source and target u32 at 6
  // and 7 in; strength f64 at 1, x and y f64 at 2 and 3, degree, arriving, leaving and connected group u32 at 8 to 11
  // out. graph_measure returns the groups, read with >>>0, 4294967295 where a link names a node not there; graph_layout
  // 1, or 0 for the same fault.
  graph_prepare(nodes:number,links:number):number; graph_ptr(which:number):number;
  graph_measure():number; graph_layout(seed:number,iterations:number):number;
  // Where a point stands to an area (kernel/src/relation.rs, 2026-12-02): coordinates f64 at relation_ptr(0), points f64 at
  // 1, each part's first ring u32 at 2, each ring's first vertex u32 at 3; answers u8 at 4 (0 outside, 1 boundary,
  // 2 inside, 3 not a location). relation_run returns 0 where a ring is not closed.
  relation_prepare(polygons:number,rings:number,vertices:number,points:number):number; relation_ptr(which:number):number;
  relation_run(points:number):number;
  // Whether an outline can be measured by adding its parts (kernel/src/overlap.rs, 2026-12-11; gis-kernel-5): coordinates
  // f64 at overlap_ptr(0), each part's first ring u32 at 1, each ring's first vertex u32 at 2. overlap_run returns 0
  // measurable, 1 a ring crosses itself, 2 runs back along itself, 3 a hole outside its part, 4 two holes sharing
  // ground, 5 two parts sharing ground, -1 a ring of fewer than two vertices.
  overlap_prepare(polygons:number,rings:number,vertices:number):number; overlap_ptr(which:number):number; overlap_run():number;
  // Which cells an area holds, centre inside or on it (kernel/src/cells.rs, 2026-12-02): edges in cells at cells_ptr(0);
  // cells_runs gives each row's count of runs at cells_ptr(1) and the runs [first, last] at cells_ptr(2), or -1.
  cells_prepare(edges:number):number; cells_ptr(which:number):number; cells_runs(first:number,rows:number):number;
  // How much of each cell an area covers, for the cells its edges cross (kernel/src/coverage.rs, gis-4, 2026-12-25): edges
  // in cells at coverage_ptr(0); coverage_cells writes [row, column, share] at coverage_ptr(1) and gives how many, or -1
  // (more cells than the room given) or -2 (one column's rows did not fit), for the caller to give more room.
  coverage_prepare(edges:number,limit:number,rows:number):number; coverage_ptr(which:number):number; coverage_cells():number;
  // WGS84 UTM each way and what a raster in it needs (kernel/src/utm.rs, gis-2, 2026-12-25): pairs at utm_ptr(), in place;
  // a ring of degrees cut into the grid, written at utm_cut_ptr(); a UTM raster's drawn copy, gathered then taken onto
  // longitude and latitude, written at utm_drawn_ptr().
  utm_prepare(pairs:number):number; utm_ptr():number; utm_points(pairs:number,zone:number,south:number,back:number):void;
  utm_cut_ring(vertices:number,zone:number,south:number,toleranceM:number):number; utm_cut_ptr():number;
  utm_gather_prepare(gw:number,gh:number,room:number):number; utm_gather_ptr(which:number):number;
  utm_gather_rows(width:number,row0:number,rows:number,factor:number,ox:number,rx:number,ry:number,count:number,noData:number,hasNoData:number):void;
  utm_drawn(zone:number,south:number,ox:number,oy:number,gx:number,gy:number,west:number,north:number,dlon:number,dlat:number,
    width:number,height:number,count:number):number; utm_drawn_ptr():number;
  // A raster totalled over areas, one strip of rows at a time (src/raster-stream.ts, 2026-11-19).
  zonal_prepare(areas:number,edges:number,width:number,strip:number,bins:number,collect:number):number;
  zonal_ptr(which:number):number; zonal_begin(mode:number):number; zonal_count(k:number):number;
  zonal_rows(first:number,rows:number,values:number,mode:number,noData:number,hasNoData:number):number;
  // A kernel density surface (experiment 225's spike, src/density.ts): points (x, y, weight) at density_ptr(0), the grid at
  // density_ptr(1); density_run's count comes back signed, read with >>>0, where 4294967295 means the bandwidth was refused.
  // Travel time over a friction surface (kernel/src/travel_time.rs; called since 2026-12-02): friction (f32) at
  // travel_ptr(0), times (f32, a start's time or +∞) at travel_ptr(1), each row's width and height in metres (f64) at travel_ptr(2) and (3).
  // travel_run's count comes back signed, read with >>>0, where 4294967295 means a size was refused.
  travel_prepare(width:number,height:number):number; travel_ptr(which:number):number;
  travel_run(ceiling:number):number;
  // Detect unusual counts (kernel/src/surveillance.rs, 2026-12-02): the counts at detect_ptr(0), seven numbers a period
  // at detect_ptr(1), NaN for none; each run returns the periods watched or a negative code.
  detect_prepare(periods:number):number; detect_ptr(which:number):number;
  detect_ears(variant:number,baseline:number,alpha:number,minSigma:number):number;
  detect_cusum(baselinePeriods:number,k:number,h:number,reset:number):number;
  detect_ewma(baselinePeriods:number,lambda:number,L:number):number;
  detect_historical(periodsPerYear:number,years:number,m:number,alpha:number):number;
  detect_farrington(periodsPerYear:number,years:number,window:number,alpha:number,seasonalPeriods:number,recentLeftOut:number,
    nbPlugin:number,fewestCases:number,fewestPeriods:number,reweightAbove:number,trendP:number):number;
  density_prepare(points:number,width:number,height:number):number; density_ptr(which:number):number; density_run(bandwidth:number):number;
  // The convex hull (kernel/src/hull.rs): points (x, y) at hull_ptr(0), sorted in place; the closed ring at hull_ptr(1);
  // hull_run returns its positions, 0 for none.
  hull_prepare(points:number):number; hull_ptr(which:number):number; hull_run():number;
  // The union of many polygons (kernel/src/union.rs, i_overlay 9.3.0): rings' point counts at union_ptr(0), their kinds
  // (0 a polygon's outer ring, 1 a hole in the last; 2 and 3 the same in a second set) at union_ptr(1), the points (x, y) at union_ptr(2). union_run
  // returns the rings out, 0xffffffff where memory could not be had; union_result() is where they are, in that layout
  // after two counts (rings, points).
  union_prepare(rings:number,points:number):number; union_ptr(which:number):number; union_run():number; union_result():number;
  // Where kinds 0 and 1 and kinds 2 and 3 both cover; the result where union_run's is.
  intersect_run():number;
  difference_run():number;
  // The donut geomask's move (kernel/src/donut.rs): longitude and latitude at donut_ptr(), overwritten where each is moved.
  donut_prepare(points:number):number; donut_ptr():number; donut_run(innerM:number,outerM:number,seed:number,areal:number):void; donut_bounds_prepare(ap:number,ar:number,av:number,wp:number,wr:number,wv:number):number; donut_bounds_ptr(which:number):number; donut_bounded_run(innerM:number,outerM:number,seed:number,areal:number):number; donut_pairs_prepare(points:number):number; donut_pairs_ptr():number; donut_nearer():void;
  // The nearest candidate (kernel/src/nearest.rs, gis-kernel-7): the point at nearest_ptr(0), candidates (lon, lat) at (1);
  // nearest_run writes the candidate's index and its kilometres at (2) and returns the geodesics solved.
  nearest_prepare(candidates:number):number; nearest_ptr(which:number):number; nearest_run():number;
  // Pairs within a distance: points (lon, lat) at pairs_ptr(0), each one's group at (1); pairs_candidates bounds how many
  // can be, pairs_room makes room for them, pairs_within writes (i, j, metres) at (2) and returns how many.
  pairs_prepare(points:number):number; pairs_ptr(which:number):number; pairs_candidates(metres:number):number;
  pairs_room(pairs:number):number; pairs_within(metres:number):number;
  // Pooling proportions across studies (kernel/src/pool.rs, experiment 245): events then totals at pool_ptr(0); four numbers a
  // study, then twelve of the pooled result, at pool_ptr(1). pool_run returns the studies pooled or a negative code.
  // Adjusted p-values (kernel/src/multiplicity.rs, stat-3): p at multiplicity_ptr(0), adjusted at (1); run with 1 Holm,
  // 2 Benjamini-Hochberg, returns how many were counted as tests or a negative code.
  multiplicity_prepare(tests:number):number; multiplicity_ptr(which:number):number; multiplicity_run(method:number):number;
  pool_prepare(studies:number):number; pool_ptr(which:number):number;
  // Design-based estimates (kernel/src/survey.rs, stat-1): value, weight, stratum code and cluster code a row at
  // survey_ptr(0); eighteen figures at survey_ptr(1) in survey.rs's Out order. survey_run returns the rows or a negative code.
  // A ratio (Rate under a design, data-2): each row's units at survey_ptr(2), and survey_run_ratio.
  survey_prepare(rows:number,strata:number,clusters:number):number; survey_ptr(which:number):number; survey_run(level:number):number;
  survey_run_ratio(level:number):number;
  // A contrast of two groups (Two-by-two under a design, data-2): each row's group, 1, 0 or -1, at survey_ptr(2).
  survey_run_contrast(level:number):number;
  pool_run(estimator:number,hartungKnapp:number,alpha:number,z:number):number;
  // Moran's I and local Moran over areas (kernel/src/moran.rs, experiment 247): values (0), populations (1), where each
  // area's neighbours start (2) and the neighbours (3), as f64; eight figures of the layer then four an area at (4).
  // moran_run returns the areas or a negative code.
  moran_prepare(areas:number,links:number):number; moran_ptr(which:number):number;
  moran_run(rate:number,shuffles:number,seed:number):number;
  // Neighbours by queen contiguity (kernel/src/neighbours.rs, experiment 247): coordinates (0), where each ring starts (1)
  // and each ring's area (2) in; after neighbours_run, each area's list start (3), the lists (4) and island marks (5).
  neighbours_prepare(vertices:number,rings:number,areas:number):number; neighbours_ptr(which:number):number;
  neighbours_run():number;
  /** Student's t (experiment 247, linear regression): the two-sided p of t on df, and the t whose two-sided tail is alpha. */
  t_two_sided_p(t:number,df:number):number; t_quantile_two_sided(alpha:number,df:number):number;
  // Banded Gotoh semi-global pairwise nucleotide aligner (kernel/src/sequence_align.rs, experiment 259):
  // reference bytes at seq_align_ref_ptr(), query bytes at seq_align_ptr(0); result header i32[12] at (1),
  // ref_aligned u8[span] at (2), insertion triples u32[3*ins] at (3), insertion bytes u8[ins_bytes] at (4).
  seq_align_prepare_ref(refLen:number):number; seq_align_ref_ptr():number; seq_align_index_ref():number;
  seq_align_prepare_query(maxQueryLen:number,band:number):number; seq_align_ptr(which:number):number;
  seq_align_run(rawQueryLen:number,band:number,matchScore:number,ambigMatchScore:number,mismatchScore:number,
    gapOpen:number,gapExtend:number):number;
  // Pairwise genetic distances — TN93, SNP, p-distance (kernel/src/genetic_distance.rs, experiment 259):
  // raw sequences u8[N*L] at gen_dist_ptr(0), site mask u8[L] at (1), summary stats f64[6] at (2), links f64[5*k] at (3).
  gen_dist_prepare(n:number,len:number):number; gen_dist_ptr(which:number):number;
  gen_dist_run(metric:number,ambiguityMode:number,maxDistance:number,minOverlap:number):number;
}
const bytes=Uint8Array.from(atob(KERNEL_BASE64),character=>character.charCodeAt(0));
export const kernel=(await WebAssembly.instantiate(bytes,{})).instance.exports as unknown as Kernel;
// Code that also runs in a worker reaches the kernel through kernel-handle.ts; on the page, this instance.
setKernel(kernel);
