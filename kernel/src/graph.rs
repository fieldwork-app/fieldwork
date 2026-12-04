//! A NETWORK OF RECORDS, MEASURED AND LAID OUT (experiment 241, 2026-12-04). The links come numbered: a source, a target
//! and a weight each, the nodes numbered from 0. Shape as a network makes them from a table, pairs and their counting
//! included; what is measured here is what the Network figure shows and the lab holds to networkx:
//!
//! - each node's degree, the links it is an end of (a link to itself counts twice, as networkx counts it), and, for a
//!   directed network, how many arrive and how many leave;
//! - its strength, the total weight of those links;
//! - its connected group, numbered from 0 in the order its first node is numbered, and weak for a directed network:
//!   two nodes are in one group when a path joins them whichever way its links point.
//!
//! And a layout: Fruchterman and Reingold's forces (1991), from positions drawn by a seeded generator, so the same
//! network and seed give the same positions on any machine. Its positions mean nothing a reader can measure.

const PAGE: usize = 65_536;
static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut NODES: usize = 0;
static mut LINKS: usize = 0;

#[cfg(test)]
pub static GRAPH_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

#[cfg(target_arch = "wasm32")]
fn grow(bytes: usize) -> bool {
    unsafe {
        if bytes <= CAPACITY {
            return true;
        }
        let Some(pages) = bytes.checked_add(PAGE - 1).map(|b| b / PAGE) else { return false };
        let old = core::arch::wasm32::memory_grow(0, pages);
        if old == usize::MAX {
            return false;
        }
        BASE = old * PAGE;
        CAPACITY = pages * PAGE;
        true
    }
}
#[cfg(not(target_arch = "wasm32"))]
fn grow(bytes: usize) -> bool {
    unsafe {
        if bytes <= CAPACITY {
            return true;
        }
        let _ = PAGE;
        extern crate std;
        let buffer = std::vec![0u64; bytes / 8 + 1].leak();
        BASE = buffer.as_mut_ptr() as usize;
        CAPACITY = bytes;
        true
    }
}

// After BASE, all 8-byte aligned: f64[links] weights, f64[nodes] strength, f64[nodes] x, f64[nodes] y,
// f64[nodes] dx, f64[nodes] dy, u32[links] source, u32[links] target, u32[nodes] degree, u32[nodes] in, u32[nodes] out,
// u32[nodes] group, u32[nodes] parent (scratch).
fn offsets() -> [usize; 14] {
    let (n, l) = unsafe { (NODES, LINKS) };
    let weights = 0;
    let strength = weights + l * 8;
    let x = strength + n * 8;
    let y = x + n * 8;
    let dx = y + n * 8;
    let dy = dx + n * 8;
    let source = dy + n * 8;
    let target = source + l * 4;
    let degree = target + l * 4;
    let inward = degree + n * 4;
    let outward = inward + n * 4;
    let group = outward + n * 4;
    let parent = group + n * 4;
    let end = parent + n * 4;
    [weights, strength, x, y, dx, dy, source, target, degree, inward, outward, group, parent, end]
}

/// Room for `nodes` nodes and `links` links; 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn graph_prepare(nodes: u32, links: u32) -> u32 {
    if !crate::fits(16 * links as u128 + 64 * nodes as u128 + 64) {
        return 0;
    }
    unsafe {
        NODES = nodes as usize;
        LINKS = links as usize;
    }
    if grow(offsets()[13] + 8) { 1 } else { 0 }
}

/// Where each array is: the weights (0), strength (1), x (2), y (3), source (6), target (7), degree (8), arriving (9),
/// leaving (10) and connected group (11).
#[unsafe(no_mangle)]
pub extern "C" fn graph_ptr(which: u32) -> usize {
    unsafe { BASE + offsets()[(which as usize).min(13)] }
}

fn f64s(at: usize, len: usize) -> &'static mut [f64] {
    unsafe { core::slice::from_raw_parts_mut((BASE + at) as *mut f64, len) }
}
fn u32s(at: usize, len: usize) -> &'static mut [u32] {
    unsafe { core::slice::from_raw_parts_mut((BASE + at) as *mut u32, len) }
}

fn root(parent: &mut [u32], mut i: u32) -> u32 {
    while parent[i as usize] != i {
        let up = parent[parent[i as usize] as usize];
        parent[i as usize] = up;
        i = up;
    }
    i
}

/// Degree, arriving, leaving, strength and connected group for every node. Returns how many connected groups there
/// are, or 4294967295 where a link names a node that is not there.
#[unsafe(no_mangle)]
pub extern "C" fn graph_measure() -> u32 {
    let (n, l) = unsafe { (NODES, LINKS) };
    let [wo, so, _, _, _, _, sr, tg, de, inw, outw, gr, pa, _] = offsets();
    let source = u32s(sr, l);
    let target = u32s(tg, l);
    if source.iter().chain(target.iter()).any(|&v| v as usize >= n) {
        return u32::MAX;
    }
    let weights = f64s(wo, l);
    let strength = f64s(so, n);
    let degree = u32s(de, n);
    let inward = u32s(inw, n);
    let outward = u32s(outw, n);
    let parent = u32s(pa, n);
    strength.fill(0.0);
    degree.fill(0);
    inward.fill(0);
    outward.fill(0);
    for (i, p) in parent.iter_mut().enumerate() {
        *p = i as u32;
    }
    for k in 0..l {
        let (s, t, w) = (source[k] as usize, target[k] as usize, weights[k]);
        degree[s] += 1;
        degree[t] += 1;
        outward[s] += 1;
        inward[t] += 1;
        strength[s] += w;
        strength[t] += w;
        let (a, b) = (root(parent, s as u32), root(parent, t as u32));
        if a != b {
            // The lower-numbered root stays, so the groups do not depend on the order of the links.
            let (keep, join) = if a < b { (a, b) } else { (b, a) };
            parent[join as usize] = keep;
        }
    }
    let group = u32s(gr, n);
    group.fill(u32::MAX);
    let mut groups = 0u32;
    for i in 0..n {
        let r = root(parent, i as u32) as usize;
        if group[r] == u32::MAX {
            group[r] = groups;
            groups += 1;
        }
        group[i] = group[r];
    }
    groups
}

/// A seeded generator, SplitMix64: the same seed gives the same numbers on any machine.
fn next(state: &mut u64) -> f64 {
    *state = state.wrapping_add(0x9E37_79B9_7F4A_7C15);
    let mut z = *state;
    z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
    z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
    z ^= z >> 31;
    (z >> 11) as f64 / (1u64 << 53) as f64
}

/// Positions for every node, x and y from 0 to 1,000, by Fruchterman and Reingold's forces over `iterations` steps from
/// positions the seed draws: nodes push each other apart, links pull their ends together by their weight, and a pull
/// to the middle keeps groups that no link joins from drifting off. 1, or 0 where a link names a node that is not there.
#[unsafe(no_mangle)]
pub extern "C" fn graph_layout(seed: u32, iterations: u32) -> u32 {
    let (n, l) = unsafe { (NODES, LINKS) };
    let [wo, _, xo, yo, dxo, dyo, sr, tg, _, _, _, _, _, _] = offsets();
    let source = u32s(sr, l);
    let target = u32s(tg, l);
    if source.iter().chain(target.iter()).any(|&v| v as usize >= n) {
        return 0;
    }
    let weights = f64s(wo, l);
    let x = f64s(xo, n);
    let y = f64s(yo, n);
    let dx = f64s(dxo, n);
    let dy = f64s(dyo, n);
    let mut state = seed as u64;
    for i in 0..n {
        x[i] = next(&mut state);
        y[i] = next(&mut state);
    }
    if n == 0 {
        return 1;
    }
    let k = libm::sqrt(1.0 / n as f64);
    let steps = iterations.max(1);
    let mut temperature = 0.1;
    let cool = temperature / (steps as f64 + 1.0);
    for _ in 0..steps {
        dx.fill(0.0);
        dy.fill(0.0);
        for i in 0..n {
            for j in (i + 1)..n {
                let (mut ex, mut ey) = (x[i] - x[j], y[i] - y[j]);
                let mut d2 = ex * ex + ey * ey;
                if d2 < 1e-18 {
                    // Two nodes at one spot are parted along a direction the seed's numbers decide.
                    ex = 1e-9 * (1.0 + (i % 7) as f64);
                    ey = 1e-9 * (1.0 + (j % 5) as f64);
                    d2 = ex * ex + ey * ey;
                }
                let push = k * k / d2;
                dx[i] += ex * push;
                dy[i] += ey * push;
                dx[j] -= ex * push;
                dy[j] -= ey * push;
            }
        }
        for e in 0..l {
            let (s, t) = (source[e] as usize, target[e] as usize);
            if s == t {
                continue;
            }
            let (ex, ey) = (x[s] - x[t], y[s] - y[t]);
            let d = libm::sqrt(ex * ex + ey * ey);
            let pull = d * weights[e].max(0.0) / k;
            dx[s] -= ex * pull;
            dy[s] -= ey * pull;
            dx[t] += ex * pull;
            dy[t] += ey * pull;
        }
        for i in 0..n {
            dx[i] -= (x[i] - 0.5) * 0.1 / k;
            dy[i] -= (y[i] - 0.5) * 0.1 / k;
            let d = libm::sqrt(dx[i] * dx[i] + dy[i] * dy[i]);
            if d > 0.0 {
                let step = d.min(temperature) / d;
                x[i] += dx[i] * step;
                y[i] += dy[i] * step;
            }
        }
        temperature -= cool;
    }
    // Scaled to 0 to 1,000 on the longer side, the shape kept.
    let (mut x0, mut x1, mut y0, mut y1) = (f64::INFINITY, f64::NEG_INFINITY, f64::INFINITY, f64::NEG_INFINITY);
    for i in 0..n {
        x0 = x0.min(x[i]);
        x1 = x1.max(x[i]);
        y0 = y0.min(y[i]);
        y1 = y1.max(y[i]);
    }
    let span = (x1 - x0).max(y1 - y0);
    for i in 0..n {
        x[i] = if span > 0.0 { (x[i] - x0) / span * 1000.0 } else { 500.0 };
        y[i] = if span > 0.0 { (y[i] - y0) / span * 1000.0 } else { 500.0 };
    }
    1
}

#[cfg(test)]
mod tests {
    use super::*;
    extern crate std;
    use std::vec::Vec;

    fn load(nodes: usize, links: &[(u32, u32, f64)]) {
        assert_eq!(graph_prepare(nodes as u32, links.len() as u32), 1);
        let l = links.len();
        let w = f64s(offsets()[0], l);
        let s = u32s(offsets()[6], l);
        let t = u32s(offsets()[7], l);
        for (k, &(a, b, weight)) in links.iter().enumerate() {
            s[k] = a;
            t[k] = b;
            w[k] = weight;
        }
    }
    fn read_u32(which: usize, n: usize) -> Vec<u32> {
        u32s(offsets()[which], n).to_vec()
    }

    #[test]
    fn degree_strength_and_groups_of_a_triangle_a_pair_and_one_alone() {
        let _lock = GRAPH_TEST_LOCK.lock().unwrap();
        // 0-1-2 a triangle, 3-4 a pair, 5 alone.
        load(6, &[(0, 1, 1.0), (1, 2, 2.0), (2, 0, 0.5), (4, 3, 3.0)]);
        assert_eq!(graph_measure(), 3);
        assert_eq!(read_u32(8, 6), [2, 2, 2, 1, 1, 0]);
        assert_eq!(read_u32(9, 6), [1, 1, 1, 1, 0, 0]);
        assert_eq!(read_u32(10, 6), [1, 1, 1, 0, 1, 0]);
        assert_eq!(read_u32(11, 6), [0, 0, 0, 1, 1, 2]);
        assert_eq!(f64s(offsets()[1], 6).to_vec(), [1.5, 3.0, 2.5, 3.0, 3.0, 0.0]);
    }

    #[test]
    fn groups_do_not_depend_on_the_order_of_the_links() {
        let _lock = GRAPH_TEST_LOCK.lock().unwrap();
        load(5, &[(4, 3, 1.0), (1, 0, 1.0), (3, 2, 1.0)]);
        assert_eq!(graph_measure(), 2);
        assert_eq!(read_u32(11, 5), [0, 0, 1, 1, 1]);
    }

    #[test]
    fn a_link_to_itself_counts_twice_in_the_degree() {
        let _lock = GRAPH_TEST_LOCK.lock().unwrap();
        load(2, &[(0, 0, 1.0), (0, 1, 1.0)]);
        assert_eq!(graph_measure(), 1);
        assert_eq!(read_u32(8, 2), [3, 1]);
    }

    #[test]
    fn a_link_to_a_node_not_there_is_refused() {
        let _lock = GRAPH_TEST_LOCK.lock().unwrap();
        load(2, &[(0, 2, 1.0)]);
        assert_eq!(graph_measure(), u32::MAX);
        assert_eq!(graph_layout(1, 10), 0);
    }

    #[test]
    fn the_same_seed_gives_the_same_positions_and_another_seed_others() {
        let _lock = GRAPH_TEST_LOCK.lock().unwrap();
        let links = [(0, 1, 1.0), (1, 2, 1.0), (2, 3, 1.0), (3, 0, 1.0), (4, 5, 1.0)];
        load(7, &links);
        assert_eq!(graph_layout(7, 50), 1);
        let first: Vec<f64> = f64s(offsets()[2], 7).iter().chain(f64s(offsets()[3], 7).iter()).copied().collect();
        load(7, &links);
        graph_layout(7, 50);
        let again: Vec<f64> = f64s(offsets()[2], 7).iter().chain(f64s(offsets()[3], 7).iter()).copied().collect();
        assert_eq!(first, again);
        load(7, &links);
        graph_layout(8, 50);
        let other: Vec<f64> = f64s(offsets()[2], 7).iter().chain(f64s(offsets()[3], 7).iter()).copied().collect();
        assert_ne!(first, other);
        assert!(first.iter().all(|v| (0.0..=1000.0).contains(v)));
    }

    #[test]
    fn linked_nodes_end_closer_than_unlinked_ones() {
        let _lock = GRAPH_TEST_LOCK.lock().unwrap();
        // Two triangles with no link between them.
        load(6, &[(0, 1, 1.0), (1, 2, 1.0), (2, 0, 1.0), (3, 4, 1.0), (4, 5, 1.0), (5, 3, 1.0)]);
        graph_layout(3, 200);
        let (x, y) = (f64s(offsets()[2], 6).to_vec(), f64s(offsets()[3], 6).to_vec());
        let d = |a: usize, b: usize| libm::sqrt((x[a] - x[b]).powi(2) + (y[a] - y[b]).powi(2));
        let within = (d(0, 1) + d(1, 2) + d(3, 4) + d(4, 5)) / 4.0;
        let across = (d(0, 3) + d(1, 4) + d(2, 5)) / 3.0;
        assert!(within < across, "within {within}, across {across}");
    }
}
