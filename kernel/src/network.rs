//! THE CHEAPEST WAY OVER A STREET NETWORK (2026-12-02; gis-kernel-4 in docs/audits/kernel-coverage-audit.md). Dijkstra's
//! search from one node, by edge lengths in metres, with a binary heap. Until this date it was written three times in
//! TypeScript (`costsWithin` and `nearestTargetCost` in src/reachable-nodes.ts, and inline in the isochrone in
//! src/catchments.ts), each finding the next node by scanning every node found so far, so the search was quadratic in
//! the nodes it reached.
//!
//! The answers are those searches': a node is settled once, at its least cost; the search stops at the first unsettled
//! node past the budget, so every node within the budget has its least cost and none beyond is reported. The cost
//! starts at `spent` (the walk from where the origin stands to the network), carried as the TypeScript carried it.
//!
//! The caller numbers the nodes from 0 and lays out the edges as directed arcs, `from`, `to` and length, in any order;
//! the kernel groups them by `from`. Costs come back one per node, +∞ for a node not reached within the budget.

const PAGE: usize = 65_536;
static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut NODES: usize = 0;
static mut EDGES: usize = 0;

#[cfg(test)]
pub static NETWORK_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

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

// After BASE: f64[edges] lengths, f64[nodes] costs, f64[nodes] arrivals (a target's last leg, NaN for none),
// (f64, u32)[edges + 1] heap, u32[edges] from, u32[edges] to, u32[nodes + 1] each node's first arc, u32[edges] arcs by node,
// u32[nodes] previous (the node each was reached from, u32::MAX for the origin and for a node not reached), u8[nodes] settled.
fn offsets() -> [usize; 10] {
    let (n, e) = unsafe { (NODES, EDGES) };
    let lengths = 0;
    let costs = lengths + e * 8;
    let arrivals = costs + n * 8;
    let heap = arrivals + n * 8;
    let from = heap + (e + 1) * 16;
    let to = from + e * 4;
    let first = to + e * 4;
    let arcs = first + (n + 1) * 4;
    let previous = arcs + e * 4;
    let settled = previous + n * 4;
    [lengths, costs, arrivals, heap, from, to, first, arcs, previous, settled]
}

/// Room for `nodes` nodes and `edges` directed arcs; 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn network_prepare(nodes: u32, edges: u32) -> u32 {
    if !crate::fits(36 * edges as u128 + 25 * nodes as u128 + 64) {
        return 0;
    }
    unsafe {
        NODES = nodes as usize;
        EDGES = edges as usize;
    }
    if grow(offsets()[9] + nodes as usize + 8) { 1 } else { 0 }
}

/// Where the lengths (0), the costs (1), the arrivals (2), the arcs' `from` (4) and `to` (5), and each node's previous
/// node (8) are.
#[unsafe(no_mangle)]
pub extern "C" fn network_ptr(which: u32) -> usize {
    unsafe { BASE + offsets()[(which as usize).min(9)] }
}

struct Parts {
    n: usize,
    lengths: &'static [f64],
    costs: &'static mut [f64],
    arrivals: &'static [f64],
    heap: &'static mut [(f64, u32)],
    to: &'static [u32],
    first: &'static [u32],
    arcs: &'static [u32],
    previous: &'static mut [u32],
    settled: &'static mut [u8],
}

/// The arcs grouped by `from`, everything cleared. None where an arc names a node that is not there.
fn begin() -> Option<Parts> {
    let (n, e) = unsafe { (NODES, EDGES) };
    let [lo, co, ar, he, fr, t, fi, ac, pr, se] = offsets();
    let base = unsafe { BASE };
    let from = unsafe { core::slice::from_raw_parts((base + fr) as *const u32, e) };
    let to = unsafe { core::slice::from_raw_parts((base + t) as *const u32, e) };
    let first = unsafe { core::slice::from_raw_parts_mut((base + fi) as *mut u32, n + 1) };
    let arcs = unsafe { core::slice::from_raw_parts_mut((base + ac) as *mut u32, e) };
    if from.iter().chain(to.iter()).any(|&v| v as usize >= n) {
        return None;
    }
    // Counting sort of the arcs by `from`, keeping their order within a node.
    first.fill(0);
    for &f in from {
        first[f as usize + 1] += 1;
    }
    for i in 0..n {
        first[i + 1] += first[i];
    }
    // Each node's arcs placed from its start: `first` is shifted one along to serve as the running position, and comes
    // back to the starts when every arc is placed.
    for i in (1..=n).rev() {
        first[i] = first[i - 1];
    }
    first[0] = 0;
    for (k, &f) in from.iter().enumerate() {
        let at = first[f as usize + 1] as usize;
        arcs[at] = k as u32;
        first[f as usize + 1] += 1;
    }
    let costs = unsafe { core::slice::from_raw_parts_mut((base + co) as *mut f64, n) };
    costs.fill(f64::INFINITY);
    let settled = unsafe { core::slice::from_raw_parts_mut((base + se) as *mut u8, n) };
    settled.fill(0);
    let previous = unsafe { core::slice::from_raw_parts_mut((base + pr) as *mut u32, n) };
    previous.fill(u32::MAX);
    Some(Parts {
        n,
        lengths: unsafe { core::slice::from_raw_parts((base + lo) as *const f64, e) },
        costs,
        arrivals: unsafe { core::slice::from_raw_parts((base + ar) as *const f64, n) },
        heap: unsafe { core::slice::from_raw_parts_mut((base + he) as *mut (f64, u32), e + 1) },
        to,
        first,
        arcs,
        previous,
        settled,
    })
}

/// A binary heap of (cost, node) with stale entries left in and skipped when popped: a node is pushed each time its cost
/// is lowered, at most once an arc, so the heap holds at most one entry per arc and one for the origin.
struct Heap<'a> {
    items: &'a mut [(f64, u32)],
    len: usize,
}
impl Heap<'_> {
    fn less(a: (f64, u32), b: (f64, u32)) -> bool {
        a.0 < b.0 || (a.0 == b.0 && a.1 < b.1)
    }
    fn push(&mut self, item: (f64, u32)) {
        let mut i = self.len;
        self.len += 1;
        while i > 0 {
            let parent = (i - 1) / 2;
            if !Self::less(item, self.items[parent]) {
                break;
            }
            self.items[i] = self.items[parent];
            i = parent;
        }
        self.items[i] = item;
    }
    fn pop(&mut self) -> Option<(f64, u32)> {
        if self.len == 0 {
            return None;
        }
        let top = self.items[0];
        self.len -= 1;
        if self.len > 0 {
            let item = self.items[self.len];
            let mut i = 0;
            loop {
                let l = 2 * i + 1;
                if l >= self.len {
                    break;
                }
                let r = l + 1;
                let child = if r < self.len && Self::less(self.items[r], self.items[l]) { r } else { l };
                if !Self::less(self.items[child], item) {
                    break;
                }
                self.items[i] = self.items[child];
                i = child;
            }
            self.items[i] = item;
        }
        Some(top)
    }
}

/// The search. With `targets`, it also keeps the best total (network cost plus a target's arrival leg) and stops once
/// every unsettled node already costs more by network than that best, as `nearestTargetCost` did. Returns the nodes
/// settled, and the best target and its network cost through `best`.
fn search(p: &mut Parts, origin: usize, spent: f64, budget: f64, targets: bool, best: &mut (i64, f64, f64)) -> u32 {
    let mut heap = Heap { items: &mut *p.heap, len: 0 };
    p.costs[origin] = spent;
    heap.push((spent, origin as u32));
    let mut settled = 0u32;
    while let Some((cost, node)) = heap.pop() {
        let node = node as usize;
        if p.settled[node] == 1 || cost > p.costs[node] {
            continue;
        }
        if cost > budget {
            break;
        }
        if targets && best.0 >= 0 && cost >= best.2 {
            break;
        }
        p.settled[node] = 1;
        settled += 1;
        if targets {
            let arrival = p.arrivals[node];
            if !arrival.is_nan() {
                let total = cost + arrival;
                if total <= budget && (best.0 < 0 || total < best.2) {
                    *best = (node as i64, cost, total);
                }
            }
        }
        for k in p.first[node] as usize..p.first[node + 1] as usize {
            let arc = p.arcs[k] as usize;
            let next = p.to[arc] as usize;
            let candidate = cost + p.lengths[arc];
            if candidate < p.costs[next] {
                p.costs[next] = candidate;
                p.previous[next] = node as u32;
                heap.push((candidate, next as u32));
            }
        }
    }
    // Discovered but past the budget, or never settled because a target's total was already smaller: not reached.
    for i in 0..p.n {
        if p.settled[i] == 0 || p.costs[i] > budget {
            p.costs[i] = f64::INFINITY;
            p.previous[i] = u32::MAX;
        }
    }
    settled
}

/// The least cost from `origin` to every node within `budget`, starting at `spent`, into the costs; +∞ for the rest.
/// Returns the nodes reached, or u32::MAX where an arc names a node that is not there or the origin is not one.
#[unsafe(no_mangle)]
pub extern "C" fn network_within(origin: u32, spent: f64, budget: f64) -> u32 {
    let Some(mut p) = begin() else { return u32::MAX };
    if origin as usize >= p.n || spent.is_nan() || budget.is_nan() {
        return u32::MAX;
    }
    let mut best = (-1i64, 0.0, 0.0);
    search(&mut p, origin as usize, spent, budget, false, &mut best)
}

static mut NEAREST: (f64, f64) = (f64::NAN, f64::NAN);

/// The nearest target from `origin` by total cost, network plus its arrival leg (the arrivals, NaN for a node that is not
/// a target), within `budget`: the target's node, or -1 where none is reached, or -2 where the network is not well
/// formed. Its network cost and total are read with `network_nearest_cost(0 | 1)`.
#[unsafe(no_mangle)]
pub extern "C" fn network_nearest(origin: u32, spent: f64, budget: f64) -> i32 {
    let Some(mut p) = begin() else { return -2 };
    if origin as usize >= p.n || spent.is_nan() || budget.is_nan() {
        return -2;
    }
    let mut best = (-1i64, 0.0, 0.0);
    search(&mut p, origin as usize, spent, budget, true, &mut best);
    unsafe { NEAREST = (best.1, best.2) };
    best.0 as i32
}

/// The last nearest target's network cost (0) or total (1).
#[unsafe(no_mangle)]
pub extern "C" fn network_nearest_cost(which: u32) -> f64 {
    unsafe { if which == 0 { NEAREST.0 } else { NEAREST.1 } }
}

#[cfg(test)]
mod tests {
    use super::*;
    extern crate std;
    use std::vec::Vec;

    fn load(nodes: usize, arcs: &[(u32, u32, f64)], arrivals: &[(usize, f64)]) {
        assert_eq!(network_prepare(nodes as u32, arcs.len() as u32), 1);
        let e = arcs.len();
        let lengths = unsafe { core::slice::from_raw_parts_mut(network_ptr(0) as *mut f64, e) };
        let from = unsafe { core::slice::from_raw_parts_mut(network_ptr(4) as *mut u32, e) };
        let to = unsafe { core::slice::from_raw_parts_mut(network_ptr(5) as *mut u32, e) };
        for (k, &(a, b, l)) in arcs.iter().enumerate() {
            from[k] = a;
            to[k] = b;
            lengths[k] = l;
        }
        let arr = unsafe { core::slice::from_raw_parts_mut(network_ptr(2) as *mut f64, nodes) };
        arr.fill(f64::NAN);
        for &(i, a) in arrivals {
            arr[i] = a;
        }
    }
    fn costs(nodes: usize) -> Vec<f64> {
        unsafe { core::slice::from_raw_parts(network_ptr(1) as *const f64, nodes) }.to_vec()
    }
    fn both(a: u32, b: u32, l: f64) -> [(u32, u32, f64); 2] {
        [(a, b, l), (b, a, l)]
    }

    #[test]
    fn a_line_within_its_budget_and_a_shorter_way_round() {
        let _guard = NETWORK_TEST_LOCK.lock().unwrap();
        // 0 - 1 - 2 - 3 by 100 m each, and 0 - 3 directly by 250 m.
        let arcs: Vec<_> = [both(0, 1, 100.0), both(1, 2, 100.0), both(2, 3, 100.0), both(0, 3, 250.0)].concat();
        load(5, &arcs, &[]);
        assert_eq!(network_within(0, 10.0, 1000.0), 4);
        assert_eq!(costs(5)[..4], [10.0, 110.0, 210.0, 260.0]);
        assert!(costs(5)[4].is_infinite(), "a node with no street is not reached");
        load(5, &arcs, &[]);
        assert_eq!(network_within(0, 0.0, 150.0), 2);
        let c = costs(5);
        assert!(c[2].is_infinite() && c[3].is_infinite(), "discovered past the budget is not reached: {:?}", c);
    }

    #[test]
    fn the_nearest_target_counts_its_last_leg() {
        let _guard = NETWORK_TEST_LOCK.lock().unwrap();
        let arcs: Vec<_> = [both(0, 1, 100.0), both(1, 2, 100.0)].concat();
        // Node 1 is nearer by network but 500 m from its door; node 2 is 10 m from its own.
        load(3, &arcs, &[(1, 500.0), (2, 10.0)]);
        assert_eq!(network_nearest(0, 0.0, f64::INFINITY), 2);
        assert_eq!(network_nearest_cost(0), 200.0);
        assert_eq!(network_nearest_cost(1), 210.0);
        load(3, &arcs, &[(2, 10.0)]);
        assert_eq!(network_nearest(0, 0.0, 150.0), -1, "past the budget is not reached");
    }

    #[test]
    fn each_node_reached_names_the_node_it_was_reached_from() {
        let _guard = NETWORK_TEST_LOCK.lock().unwrap();
        // 0 - 1 - 2 - 3 by 100 m each, and 0 - 3 directly by 350 m: the way to 3 is round, through 1 and 2.
        let arcs: Vec<_> = [both(0, 1, 100.0), both(1, 2, 100.0), both(2, 3, 100.0), both(0, 3, 350.0)].concat();
        load(5, &arcs, &[(3, 0.0)]);
        assert_eq!(network_nearest(0, 0.0, f64::INFINITY), 3);
        let previous = unsafe { core::slice::from_raw_parts(network_ptr(8) as *const u32, 5) }.to_vec();
        assert_eq!(previous[..4], [u32::MAX, 0, 1, 2], "the origin has none; each other node its predecessor");
        assert_eq!(previous[4], u32::MAX, "a node not reached has none");
    }
}
