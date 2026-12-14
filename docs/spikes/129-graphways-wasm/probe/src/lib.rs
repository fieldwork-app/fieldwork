//! Spike 1 of experiment 129: get the graph OUT of WebAssembly in a shape
//! fieldwork could use, and find out what that costs in memory.
//!
//! Everything crosses as a flat typed array. One JS object per junction is
//! what the measurement is about, so the module must not force one: it writes
//! `(id, lon, lat)` and `(from, to, metres)` into buffers and hands over a
//! pointer. The caller can read them as `Float64Array`/`Uint32Array` without
//! copying, and decide for itself whether to build objects.
use graphways::graph::SpatialGraph;
use graphways::overpass::NetworkType;
use petgraph::visit::EdgeRef;
use rayon::prelude::*;
use std::sync::Mutex;

static GRAPH: Mutex<Option<SpatialGraph>> = Mutex::new(None);
static NODES: Mutex<Vec<f64>> = Mutex::new(Vec::new());
static EDGES: Mutex<Vec<f64>> = Mutex::new(Vec::new());

#[no_mangle]
pub extern "C" fn rayon_probe() -> i32 { (0..1000i32).into_par_iter().sum() }

#[no_mangle]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    let mut buffer = Vec::<u8>::with_capacity(len);
    let pointer = buffer.as_mut_ptr();
    std::mem::forget(buffer);
    pointer
}

/// The study area itself, as `[lon, lat, ...]` with `(NaN, NaN)` between rings.
#[no_mangle]
pub extern "C" fn set_polygon(pointer: *const f64, values: usize) {
    if values == 0 { graphways::pbf::clear_polygon(); return; }
    let points = unsafe { std::slice::from_raw_parts(pointer, values) };
    graphways::pbf::set_polygon(points);
}

/// Is this point inside the study area as set? The clip, asked one point at a time.
#[no_mangle]
pub extern "C" fn point_inside(lon: f64, lat: f64) -> i32 {
    if graphways::pbf::point_inside(lon, lat) { 1 } else { 0 }
}

#[no_mangle]
pub extern "C" fn set_bbox(west: f64, south: f64, east: f64, north: f64) {
    graphways::pbf::set_bbox(west, south, east, north);
}

#[no_mangle]
pub extern "C" fn graph_from_pbf(pointer: *mut u8, len: usize, drive: i32) -> i32 {
    let bytes = unsafe { std::slice::from_raw_parts(pointer, len) };
    let network = if drive != 0 { NetworkType::Drive } else { NetworkType::Walk };
    let two_pass = *TWO_PASS.lock().unwrap();
    let read = if two_pass { graphways::pbf::read_pbf_bytes_two_pass(bytes, network) }
               else { graphways::pbf::read_pbf_bytes(bytes, network) };
    let (data, _pois) = match read { Ok(value) => value, Err(_) => return -1 };
    let speed = *WALK_KPH.lock().unwrap();
    let retain = *RETAIN_ALL.lock().unwrap();
    let mut options = graphways::profile::BuildOptions::retain_all(retain);
    if speed > 0.0 { options.profile.walk_speed_kph = speed; }
    // Driving: one speed rule a segment, so a class's speed can be changed on it in Configure… (0.229).
    options.profile.split_where_speed_changes = drive != 0;
    let graph = SpatialGraph::from_osm_data_with(data, network, &options).expect("profile");
    let count = graph.graph.node_count() as i32;
    *GRAPH.lock().unwrap() = Some(graph);
    count
}

/// `(osm id, lon, lat)` per junction, in petgraph index order so the edge
/// buffer can refer to junctions by index rather than by id.
#[no_mangle]
pub extern "C" fn export_nodes() -> *const f64 {
    let held = GRAPH.lock().unwrap();
    let Some(graph) = held.as_ref() else { return std::ptr::null() };
    let mut out = Vec::with_capacity(graph.graph.node_count() * 3);
    for node in graph.graph.node_weights() {
        out.push(node.id as f64);
        out.push(node.lon);
        out.push(node.lat);
    }
    let pointer = out.as_ptr();
    *NODES.lock().unwrap() = out;
    pointer
}
#[no_mangle]
pub extern "C" fn node_values() -> usize { NODES.lock().unwrap().len() }

/// Road classes by number, in Graphways' speed table's order; any other class is -1. The street engine's reader in
/// Fieldwork (src/street-engine.ts, `ROAD_CLASSES`) holds the same list.
const ROAD_CLASSES: [&str; 16] = ["motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link",
    "secondary", "secondary_link", "tertiary", "tertiary_link", "unclassified", "residential", "living_street",
    "service", "track", "road"];

/// Values per segment in `export_edges`.
const EDGE_STRIDE: usize = 7;

/// `(from index, to index, metres, driving seconds, metres at a posted speed, road class, seconds waiting at signals)`
/// per directed segment (0.229; until then the first three only). Seconds are Graphways' drive time: each road's class
/// speed, or its posted `maxspeed` where one is tagged, and its traffic signals. The class is the first road's where a
/// segment joins several. The wait is said apart so a reader that rescales the length rescales only the driving part,
/// as Graphways does when it shortens a segment (found by the lab's check 69, 2026-12-13).
#[no_mangle]
pub extern "C" fn export_edges() -> *const f64 {
    let held = GRAPH.lock().unwrap();
    let Some(graph) = held.as_ref() else { return std::ptr::null() };
    let mut out = Vec::with_capacity(graph.graph.edge_count() * EDGE_STRIDE);
    for edge in graph.graph.edge_references() {
        let weight = edge.weight();
        out.push(edge.source().index() as f64);
        out.push(edge.target().index() as f64);
        out.push(weight.length);
        out.push(weight.drive_travel_time);
        out.push(weight.posted_m);
        let class = weight.tags.iter().find(|tag| tag.key == "highway")
            .and_then(|tag| ROAD_CLASSES.iter().position(|c| *c == tag.value));
        out.push(class.map_or(-1.0, |c| c as f64));
        out.push(weight.signal_delay_s);
    }
    let pointer = out.as_ptr();
    *EDGES.lock().unwrap() = out;
    pointer
}
#[no_mangle]
pub extern "C" fn edge_values() -> usize { EDGES.lock().unwrap().len() }

/// Let the graph go once it has been exported, so the JS side is not building
/// its own copy while the module still holds the original.
#[no_mangle]
pub extern "C" fn drop_graph() { *GRAPH.lock().unwrap() = None; }
#[no_mangle]
pub extern "C" fn drop_buffers() {
    *NODES.lock().unwrap() = Vec::new();
    *EDGES.lock().unwrap() = Vec::new();
}

// ---------------------------------------------------------------------------
// Spike 4: ask the graph questions instead of handing it over.
// ---------------------------------------------------------------------------

static ANSWER: Mutex<Vec<f64>> = Mutex::new(Vec::new());
/// A panic traps the instance, but its memory stays readable from JavaScript,
/// so the message is written here before the trap rather than lost to
/// "RuntimeError: unreachable".
static PANIC: Mutex<String> = Mutex::new(String::new());
#[no_mangle]
pub extern "C" fn install_panic_hook() {
    std::panic::set_hook(Box::new(|info| {
        let mut held = PANIC.lock().unwrap();
        *held = format!("{info}");
    }));
}
#[no_mangle]
pub extern "C" fn panic_ptr() -> *const u8 { PANIC.lock().unwrap().as_ptr() }
#[no_mangle]
pub extern "C" fn panic_len() -> usize { PANIC.lock().unwrap().len() }
static WALK_KPH: Mutex<f64> = Mutex::new(0.0);
/// `retain_all` keeps every OSM node; false lets graphways merge nearby
/// intersections and collapse chains of road between junctions. The spikes
/// before 2026-10-22 all passed true, which is the most expensive choice.
static RETAIN_ALL: Mutex<bool> = Mutex::new(true);
/// Read the ways first and keep only the nodes they refer to.
static TWO_PASS: Mutex<bool> = Mutex::new(false);
#[no_mangle]
pub extern "C" fn set_two_pass(on: i32) { *TWO_PASS.lock().unwrap() = on != 0; }
#[no_mangle]
pub extern "C" fn set_retain_all(retain: i32) { *RETAIN_ALL.lock().unwrap() = retain != 0; }

/// Match another engine's walking speed, so a comparison is about the graph and
/// the algorithm rather than about kilometres per hour.
#[no_mangle]
pub extern "C" fn set_walk_speed_kph(kph: f64) { *WALK_KPH.lock().unwrap() = kph; }

#[no_mangle]
pub extern "C" fn answer_values() -> usize { ANSWER.lock().unwrap().len() }
fn publish(values: Vec<f64>) -> *const f64 {
    let pointer = values.as_ptr();
    *ANSWER.lock().unwrap() = values;
    pointer
}

/// Snap `count` points, read as `(lat, lon)` pairs from `pointer`, to the
/// graph. Writes `(snapped lat, snapped lon, metres)` per point, with -1
/// metres where nothing was near enough.
#[no_mangle]
pub extern "C" fn snap_points(pointer: *const f64, count: usize, max_snap_m: f64) -> *const f64 {
    let held = GRAPH.lock().unwrap();
    let Some(graph) = held.as_ref() else { return std::ptr::null() };
    let input = unsafe { std::slice::from_raw_parts(pointer, count * 2) };
    let limit = if max_snap_m > 0.0 { Some(max_snap_m) } else { None };
    let mut out = Vec::with_capacity(count * 3);
    for pair in input.chunks_exact(2) {
        let point = graphways::graph::LatLon::new(pair[0], pair[1]);
        match graph.snap_point_within(point, limit) {
            Some(snap) => { out.push(snap.snapped_lat); out.push(snap.snapped_lon); out.push(snap.distance_m); }
            None => { out.push(f64::NAN); out.push(f64::NAN); out.push(-1.0); }
        }
    }
    publish(out)
}

/// One isochrone from `(lat, lon)` at `seconds`. Writes the ring as
/// `(lon, lat)` pairs, with `(NaN, NaN)` between parts.
#[no_mangle]
pub extern "C" fn isochrone(lat: f64, lon: f64, seconds: f64, max_snap_m: f64) -> *const f64 {
    let held = GRAPH.lock().unwrap();
    let Some(graph) = held.as_ref() else { return std::ptr::null() };
    let limit = if max_snap_m > 0.0 { Some(max_snap_m) } else { None };
    let polygons = match graph.isochrones(graphways::graph::LatLon::new(lat, lon), &[seconds], limit) {
        Ok(value) => value,
        Err(_) => return publish(Vec::new()),
    };
    let mut out = Vec::new();
    for multi in &polygons {
        for polygon in multi {
            if !out.is_empty() { out.push(f64::NAN); out.push(f64::NAN); }
            for point in polygon.exterior().points() { out.push(point.x()); out.push(point.y()); }
        }
    }
    publish(out)
}

/// A travel-time matrix between the first `origins` points and the rest.
/// Writes seconds row-major, with -1 where there is no route.
#[no_mangle]
pub extern "C" fn travel_matrix(pointer: *const f64, origins: usize, destinations: usize, max_snap_m: f64) -> *const f64 {
    let held = GRAPH.lock().unwrap();
    let Some(graph) = held.as_ref() else { return std::ptr::null() };
    let input = unsafe { std::slice::from_raw_parts(pointer, (origins + destinations) * 2) };
    let point = |i: usize| graphways::graph::LatLon::new(input[i * 2], input[i * 2 + 1]);
    let from: Vec<_> = (0..origins).map(point).collect();
    let to: Vec<_> = (origins..origins + destinations).map(point).collect();
    let limit = if max_snap_m > 0.0 { Some(max_snap_m) } else { None };
    let matrix = graph.travel_time_matrix(&from, &to, limit);
    let mut out = Vec::with_capacity(origins * destinations);
    for row in &matrix.durations_s { for cell in row { out.push(cell.unwrap_or(-1.0)); } }
    publish(out)
}

/// Read the extract and stop: no graph, no simplification. Where the ceiling is
/// met is the question, and this answers whether it is met before any graph
/// exists. Returns the nodes the scan kept.
#[no_mangle]
pub extern "C" fn scan_only(pointer: *mut u8, len: usize, drive: i32) -> i32 {
    let bytes = unsafe { std::slice::from_raw_parts(pointer, len) };
    let network = if drive != 0 { NetworkType::Drive } else { NetworkType::Walk };
    let two_pass = *TWO_PASS.lock().unwrap();
    let read = if two_pass { graphways::pbf::read_pbf_bytes_two_pass(bytes, network) }
               else { graphways::pbf::read_pbf_bytes(bytes, network) };
    match read { Ok((data, _pois)) => data.nodes.len() as i32, Err(_) => -1 }
}

/// Build from an OSM XML document already in memory. The PBF path needs a
/// published extract; this one needs nothing, which is what a test needs.
#[no_mangle]
pub extern "C" fn graph_from_xml(pointer: *mut u8, len: usize, drive: i32) -> i32 {
    let bytes = unsafe { std::slice::from_raw_parts(pointer, len) };
    let Ok(xml) = std::str::from_utf8(bytes) else { return -3 };
    let network = if drive != 0 { NetworkType::Drive } else { NetworkType::Walk };
    let retain = *RETAIN_ALL.lock().unwrap();
    let mut options = graphways::profile::BuildOptions::retain_all(retain);
    let speed = *WALK_KPH.lock().unwrap();
    if speed > 0.0 { options.profile.walk_speed_kph = speed; }
    options.profile.split_where_speed_changes = drive != 0;
    match SpatialGraph::from_osm_with(xml, network, &options) {
        Ok(graph) => {
            let count = graph.graph.node_count() as i32;
            *GRAPH.lock().unwrap() = Some(graph);
            count
        }
        Err(_) => -1,
    }
}
