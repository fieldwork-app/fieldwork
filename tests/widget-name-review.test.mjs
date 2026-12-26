import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateNames} from '../scripts/validate-names.mjs';
import {fingerprint, rows, markdown} from '../scripts/widget-names.mjs';

const review=JSON.parse(readFileSync(new URL('../widgets/name-review.json',import.meta.url),'utf8'));
const row=(over={})=>{const r={nodeType:'clip_raster',title:'Clip raster',group:'Spatial operations',
  classification:'standard',pack:null,offered:'always',ports:'raster:raster',output:'raster',...over};
  return {...r,fingerprint:fingerprint(r)};};
const entry=(over={})=>({nodeType:'clip_raster',title:'Clip raster',group:'Spatial operations',
  fingerprint:fingerprint({nodeType:'clip_raster',title:'Clip raster',group:'Spatial operations'}),
  verdict:'pending',reviewed:null,reviewedBy:null,...over});
const ledger=(reviews,over={})=>({pendingCeiling:reviews.length,reviews,...over});

test('a widget with no review entry fails the gate', ()=>{
  assert.throws(()=>validateNames({rows:[row()],review:ledger([])}),/has no entry/);
});

test('a review goes stale when the title or the group changes', ()=>{
  // The case this exists for: "Reproject input" survived under Sources because nothing re-read
  // the three together.
  assert.throws(()=>validateNames({rows:[row({title:'Clip raster input'})],review:ledger([entry()])}),
    /review is stale/);
  assert.throws(()=>validateNames({rows:[row({group:'Sources'})],review:ledger([entry()])}),
    /review is stale/);
  assert.doesNotThrow(()=>validateNames({rows:[row()],review:ledger([entry()])}));
});

test('the fingerprint covers exactly the three things a reviewer judges', ()=>{
  const base={nodeType:'a',title:'A',group:'G'};
  assert.equal(fingerprint(base),fingerprint({...base,ports:'anything',offered:'always'}),
    'ports and palette placement are shown for context, not reviewed');
  for(const field of ['nodeType','title','group'])
    assert.notEqual(fingerprint(base),fingerprint({...base,[field]:'changed'}),`${field} must be covered`);
});

test('an acceptance needs a signature, and a flag needs a note', ()=>{
  assert.throws(()=>validateNames({rows:[row()],review:ledger([entry({verdict:'accepted'})])}),
    /without a reviewer and a date/);
  assert.throws(()=>validateNames({rows:[row()],review:ledger([entry({verdict:'flagged'})])}),
    /flagged with no note/);
  assert.doesNotThrow(()=>validateNames({rows:[row()],
    review:ledger([entry({verdict:'accepted',reviewed:'2026-10-13',reviewedBy:'practitioner'})])}));
});

test('an unknown verdict is refused', ()=>{
  assert.throws(()=>validateNames({rows:[row()],review:ledger([entry({verdict:'ok'})])}),
    /not one of/);
});

test('a review of a widget that no longer exists must be removed', ()=>{
  assert.throws(()=>validateNames({rows:[],review:ledger([entry()])}),/not a live widget/);
});

test('the pending ceiling cannot be exceeded', ()=>{
  assert.throws(()=>validateNames({rows:[row()],review:ledger([entry()],{pendingCeiling:0})}),
    /ceiling may be lowered, never raised/);
});

test('a flag is reported rather than swallowed', ()=>{
  const result=validateNames({rows:[row()],
    review:ledger([entry({verdict:'flagged',note:'Names the method, not the operation.'})])});
  assert.deepEqual(result.flagged,[{nodeType:'clip_raster',title:'Clip raster',
    note:'Names the method, not the operation.'}]);
});

test('the shipped ledger passes and covers every live widget', ()=>{
  const classification=JSON.parse(readFileSync(new URL('../widgets/classification.json',import.meta.url),'utf8'));
  const live=classification.widgets.filter(w=>!w.retired).map(w=>w.nodeType).sort();
  assert.deepEqual(review.reviews.map(r=>r.nodeType).sort(),live,
    'every live widget has a review entry and no retired one does');
  // 47 on 2026-10-20, when clip_points_to_area arrived -- the point-in-polygon operation that
  // existed as a predicate in five modules and as a report in two, and as a widget nowhere.
  // 46 on 2026-10-21, when coverage_check was retired into it: a widget that reports a membership
  // and a widget that acts on one were the same question asked twice. 47 the same day, with
  // deduplicate_records: two sources over one area draw the same hospital twice, and nothing could
  // say which records were the same place. 48 on 2026-10-25, with join_table_to_area: a table
  // of rates and a boundary of named parts had no way to meet, so a choropleth could not be
  // drawn from measured values at all. 49 the same day, with rate_ratio: the framework could map
  // Snow's mortality rates and had nothing that compared two of them, so it could state his
  // measure and not his argument. The first addition to raise pendingCeiling, under the rule the
  // practitioner set that day -- a widget may be added if its function did not exist before.
  // 48 on 2026-10-25: alert retired, and a review of a widget that no longer exists must go.
  // The first time this count has fallen because a widget LEFT rather than because one arrived.
  // 47 on 2026-10-26: slr_extract_import retired into apply_ruleset with the extract-contract
  // ruleset, the second removal and the first of the three sea-level widgets.
  // 53 on 2026-10-27, with map_image_input: a georeferenced plate drawn as ground. The South
  // London example had carried map2-georeference.json, two world files and the plate's digests
  // since 2026-10-24 with no widget able to read any of them. The second addition to raise
  // pendingCeiling under the practitioner's rule. Its near miss is raster_input, and what keeps
  // them apart is not the band count -- multi-band is coming for satellite imagery -- but whether
  // an author can state what a sampled value MEASURES, which a printed map never can.
  // 49 on 2026-10-26: derive_value and select_rows, arithmetic over a table and selection of its
  // rows. Both raise pendingCeiling under the same rule -- a widget may be added if its function
  // did not exist before -- and both are PENDING, because a verdict on a name is a practitioner's
  // judgement and not its author's. The count rises on the same day it fell, and the two sea-level
  // widgets that would pay for them are deferred in TODO.md rather than traded here.
  // 52 on 2026-10-26: relate_table, group_table and two_by_two, the epi kernel's first three
  // operations. All three PENDING for the same reason, and pendingCeiling raised by three under
  // the same rule. The practitioner, asked the budget question that afternoon: "I am not worried
  // about increasing the widgets because I see some more widgets to retire" -- so the room is
  // promised from retirements they will name, and this count records the rise rather than a trade
  // that has not happened.
  // 55 on 2026-10-31, with study_design: a workflow declares HOW as well as WHERE, and nothing
  // declared a study design anywhere -- so a case-control table was offered a risk, a risk ratio
  // and a risk difference, none of which case-control sampling can estimate. Experiment 154.
  // 54 on 2026-10-28, with polygon_input: a polygon layer READ rather than derived. Seven node
  // types emitted the polygons port type and every one of them computed its polygons from
  // something else, so a layer that existed as a file had no way in -- and South London's three
  // traced territories had sat in that repository since 2026-10-24 and reached a workflow never.
  // The third addition to raise pendingCeiling under the practitioner's rule, and PENDING for the
  // same reason as the others: a verdict on a name is a practitioner's judgement, not its author's.
  // Its near miss is study_area, and what keeps them apart is frame against layer -- one boundary
  // the workflow is about, against many attributed features inside it. The practitioner settled
  // that by revising the study area to the extent enclosing Snow's Map 2.
  // 56 on 2026-11-03, with append_rows: rows of one table after another's, which relate (a merge) and
  // select (one column's values) could not produce. Experiment 166.
  // 57 on 2026-11-04, with regression: an outcome modelled on an exposure with adjustment, which the two-by-two's crude
  // measures could not give. Experiment 167.
  // 56 on 2026-11-05: rate_ratio retired into the two-by-two's rate layout, the practitioner's "It should be in the Epi
  // kernel 2x2 widget". Experiment 161, step 6.
  // 57 on 2026-11-05, with find_satellite_products, the name chosen by the practitioner. Experiment 179.
  // 58 the same day, with search_satellite_catalog.
  // 59 the same day, with sample_satellite_files_at_points: "Sample satellite files seems to be more straightforward".
  // 58 on 2026-11-06, buffer_area retired: a source's own margin fetches beyond an area, and a cross-border study is a
  // study area that straddles the border.
  // 57 on 2026-11-07, micro_workflow retired: no worked example used one.
  // 56 on 2026-11-08, derive_value retired into apply_ruleset, whose rules compute a value for every record.
  // Experiment 188, stage 5.
  // 54 on 2026-11-09: slr_site_assignment and slr_threshold_comparison retired, into Measure distance and Relate and into
  // a published ruleset (experiment 197).
  // 55 on 2026-11-10: space_time_scan, the first step under Detect: nothing tested whether cases came closer together in
  // place and time than expected (experiment 200).
  // 54 on 2026-11-11: sample_satellite_files_at_points retired into sample_raster, one widget for sampling a grid
  // (experiment 205).
  // 51 on 2026-11-11: facilities, facility_audit and travel_time retired with Old Naledi
  // (docs/audits/old-naledi-audit.md).
  // 50 on 2026-11-13: stack_polygons retired into Map, which takes each polygon layer on its own input
  // (docs/audits/collect-polygon-layers-retired.md).
  // 51 on 2026-11-15: transmission_chains, each case's chain handed on as columns (experiment 216), its name accepted by
  // the practitioner choosing between two designs.
  // 50 on 2026-11-20: comparison_map retired into Map and a Table (docs/audits/comparison-map-retired.md).
  // 51 on 2026-11-21: detect_unusual_counts, a series' periods held to a threshold from its own past (experiment 228); its
  // name pending the practitioner's review.
  // 50 on 2026-11-22: reproject retired into Table output (docs/audits/reproject-retired.md).
  // 51 on 2026-11-22: line_input, routes, tracks and borders (experiment 229); its name pending the practitioner's review.
  // 52 on 2026-11-24: travel_over_ground, minutes to the nearest origin across a friction surface (experiment 231); its
  // name pending the practitioner's review.
  // 53 on 2026-11-24: map_terms_to_vocabulary, a column's terms given the entity a person judged each to name
  // (experiment 232); its name pending the practitioner's review.
  // 54 on 2026-11-28: find_literature_for_terms, a table of terms searched in published literature, what came back
  // kept with who searched and when (experiment 232).
  // 53 on 2026-11-30: compare_point_sets retired into its parts (docs/audits/compare-point-sets-retirement.md).
  // 55 on 2026-11-30: appraise_works, a person's dated decision per work, and appraised_works_table, its marts.
  // 57 on 2026-12-04: shape_table_as_network, a table as a network's nodes or links, and network_output, which draws
  // them (experiment 241); both names pending the practitioner's review.
  // 58 on 2026-12-08: one_row_per_value, a row for each value a cell lists (experiment 246); name pending review.
  // 59 on 2026-12-08: pool_estimates, estimates pooled across studies (experiment 245); name pending review.
  // 60 the same day: spatial_autocorrelation, areas tested against their neighbours (experiment 247); name pending review.
  // 61 on 2026-12-09: contour_lines, lines of equal height traced from a raster (experiment 250); name pending review.
  // 62 on 2026-12-10: query_tables, one SQL query over the tables connected to it (experiment 248); name pending review.
  // 60 on 2026-12-11: reachable_corridor and travel_time_band retired into Network isochrone
  // (docs/audits/reachable-corridor-retired.md).
  // 61 on 2026-12-14: descriptive_statistics, each column described by its kind (experiment 257); name pending review.
  // 65 on 2026-12-15: sequence_input, call_mutations, genetic_distance, tree_input (experiment 259, Phase B); names accepted by practitioner.
  // 66 on 2026-12-26: time_to_event, a Kaplan–Meier curve and the log-rank test (experiment 265); name pending review.
  assert.equal(review.reviews.length,66);
});

test('the generated table shows the palette words beside the identifier', ()=>{
  const definitions={clip_raster:{title:'Clip raster',group:'Spatial operations',icon:'x',color:'t',
    description:'d',inputs:[['raster','raster']],output:'raster'}};
  const palette={PALETTE_GROUPS:['Spatial operations'],INPUT_STAGE:new Set(['point_input']),
    ADDABLE_VIA_RULESET:[]};
  const list=rows({definitions,classification:{widgets:[{nodeType:'clip_raster',classification:'standard'}]},palette});
  assert.equal(list[0].offered,'once the canvas holds an input');
  const text=markdown({rows:list,review:{reviews:[]},stampedAt:'2026-10-13'});
  assert.match(text,/\| `clip_raster` \| Clip raster \|/);
  assert.match(text,/never reviewed/);
});

test('a domain widget offered everywhere is visible in the table, not merely recorded', ()=>{
  // The contradiction this table is meant to surface: widgets/classification.json types the three
  // slr_ widgets as domain while src/palette.ts offers them whatever example is loaded. Sharper
  // since 2026-10-19, not resolved: addableTypes stopped consulting a curated list and now offers
  // every live widget once the canvas holds an input, so a domain widget is offered in every
  // workflow by rule rather than by having been listed.
  const classification=JSON.parse(readFileSync(new URL('../widgets/classification.json',import.meta.url),'utf8'));
  const text=readFileSync(new URL('../docs/widget-names.md',import.meta.url),'utf8');
  for(const widget of classification.widgets.filter(w=>w.classification==='domain'&&!w.retired))
    assert.match(text,new RegExp(`\`${widget.nodeType}\`.*domain.*once the canvas holds an input`),
      `${widget.nodeType} should be visible as a domain widget offered in every workflow`);
});
