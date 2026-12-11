//! A STREET NETWORK'S PARTS AND OWN MEASURES, AS OSMNX DEFINES THEM (experiment 252, 2026-12-10). Moved from
//! TypeScript (`unionStreets`, `largestPart` and `networkMeasures` in src/network-measures.ts), which keyed every street
//! by text and spent 431 ms on the DRC example's 1,049,403 segments.
//!
//! The caller numbers the junctions from 0 in the order the network lists them and lays out each segment's two ends and
//! length. A street is an undirected edge: the two directions of a two-way street are one street, and two streets
//! joining the same junctions by different lengths are two, lengths compared to the millimetre. Found by sorting the
//! streets, since the kernel has no allocator for a hash set.
//!
//! Measured: each junction's street count (a loop counts twice, OSMnx's `count_streets_per_node`); the junctions with
//! three or more; the dead ends; the connected parts, read as undirected; each junction's part size; the largest part,
//! the one with the most junctions, of two as large the part of the first junction listed (OSMnx's `retain_all=False`
//! keeps the largest weakly connected component); and the street length, in all and in the largest part's streets.

const PAGE: usize = 65_536;
static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut NODES: usize = 0;
static mut EDGES: usize = 0;

#[cfg(test)]
pub static STREET_PARTS_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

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

// After BASE, 8-byte aligned: f64[edges] lengths, (u32, u32, i64, u32)[edges] streets (scratch, 24 bytes each),
// f64[nodes] each part's length (scratch, by root), f64[8] measures, u32[edges] from, u32[edges] to,
// u32[nodes] street count, u32[nodes] part size, u32[nodes] parent (scratch), u8[nodes] in the largest part.
fn offsets() -> [usize; 11] {
    let (n, e) = unsafe { (NODES, EDGES) };
    let lengths = 0;
    let streets = lengths + e * 8;
    let part_length = streets + e * 24;
    let measures = part_length + n * 8;
    let from = measures + 8 * 8;
    let to = from + e * 4;
    let count = to + e * 4;
    let size = count + n * 4;
    let parent = size + n * 4;
    let largest = parent + n * 4;
    let end = largest + n;
    [lengths, streets, part_length, measures, from, to, count, size, parent, largest, end]
}

/// Room for `nodes` junctions and `edges` segments; 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn street_parts_prepare(nodes: u32, edges: u32) -> u32 {
    if !crate::fits(40 * edges as u128 + 21 * nodes as u128 + 128) {
        return 0;
    }
    unsafe {
        NODES = nodes as usize;
        EDGES = edges as usize;
    }
    if grow(offsets()[10] + 8) { 1 } else { 0 }
}

/// Where the lengths (0), the measures (3), the segments' `from` (4) and `to` (5), each junction's street count (6) and
/// part size (7), and whether it is in the largest part (9) are.
#[unsafe(no_mangle)]
pub extern "C" fn street_parts_ptr(which: u32) -> usize {
    unsafe { BASE + offsets()[(which as usize).min(10)] }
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

/// The measures, written as f64[8]: streets, street length in metres, junctions with three or more streets, dead ends,
/// parts among the junctions with a street, the largest part's street length in metres, the junctions in the largest
/// part, and the first junction of the largest part. Returns 1, or 0 where a segment names a junction not there.
#[unsafe(no_mangle)]
pub extern "C" fn street_parts_measure() -> u32 {
    let (n, e) = unsafe { (NODES, EDGES) };
    let [lo, so, plo, mo, fo, to, co, sio, pao, lgo, _] = offsets();
    let from = u32s(fo, e);
    let to = u32s(to, e);
    if from.iter().chain(to.iter()).any(|&v| v as usize >= n) {
        return 0;
    }
    let lengths = f64s(lo, e);
    // Each street with the segment it came from, so of two the same the first listed is kept, as the TypeScript kept it.
    let streets = unsafe { core::slice::from_raw_parts_mut((BASE + so) as *mut (u32, u32, i64, u32), e) };
    for k in 0..e {
        let (a, b) = (from[k], to[k]);
        let (u, v) = if a <= b { (a, b) } else { (b, a) };
        streets[k] = (u, v, libm::round(lengths[k] * 1000.0) as i64, k as u32);
    }
    streets.sort_unstable();
    let count = u32s(co, n);
    let parent = u32s(pao, n);
    count.fill(0);
    for (i, p) in parent.iter_mut().enumerate() {
        *p = i as u32;
    }
    let mut kept = 0usize;
    let mut total = 0.0f64;
    for k in 0..e {
        let (u, v, mm, at) = streets[k];
        if k > 0 && (streets[k - 1].0, streets[k - 1].1, streets[k - 1].2) == (u, v, mm) {
            continue;
        }
        streets[kept] = (u, v, mm, at);
        kept += 1;
        total += lengths[at as usize];
        count[u as usize] += 1;
        count[v as usize] += 1;
        let (a, b) = (root(parent, u), root(parent, v));
        if a != b {
            let (keep, join) = if a < b { (a, b) } else { (b, a) };
            parent[join as usize] = keep;
        }
    }
    let size = u32s(sio, n);
    size.fill(0);
    for i in 0..n {
        let r = root(parent, i as u32) as usize;
        size[r] += 1;
    }
    // The first junction, in list order, whose part is the largest.
    let mut first = u32::MAX;
    let mut most = 0u32;
    for i in 0..n {
        let s = size[root(parent, i as u32) as usize];
        if s > most {
            most = s;
            first = i as u32;
        }
    }
    let largest_root = if first == u32::MAX { u32::MAX } else { root(parent, first) };
    let part_length = f64s(plo, n);
    part_length.fill(0.0);
    for k in 0..kept {
        let (u, _, _, at) = streets[k];
        part_length[root(parent, u) as usize] += lengths[at as usize];
    }
    // THE LARGEST PART IS THE ONE WITH THE MOST JUNCTIONS, as OSMnx keeps it, and its length is that part's (the
    // practitioner, 2026-12-11: "For streets I think it's number of junctions"). It was the longest part's length, as
    // the TypeScript before the kernel took it, which could be another part's.
    let largest_length = if largest_root == u32::MAX { 0.0 } else { part_length[largest_root as usize] };
    let largest = unsafe { core::slice::from_raw_parts_mut((BASE + lgo) as *mut u8, n) };
    let (mut junctions3, mut dead_ends, mut parts) = (0u32, 0u32, 0u32);
    for i in 0..n {
        let r = root(parent, i as u32);
        largest[i] = (r == largest_root) as u8;
        if count[i] >= 3 {
            junctions3 += 1;
        } else if count[i] == 1 {
            dead_ends += 1;
        }
        // A part counted once, at its root, where it has a street. Every junction of a part of two or more has a
        // street, and a part of one has one only as a loop, on that junction: so its root has a street whenever it does.
        if count[i] > 0 && (r as usize) == i {
            parts += 1;
        }
    }
    for i in 0..n {
        size[i] = size[root(parent, i as u32) as usize];
    }
    let m = f64s(mo, 8);
    m[0] = kept as f64;
    m[1] = total;
    m[2] = junctions3 as f64;
    m[3] = dead_ends as f64;
    m[4] = parts as f64;
    m[5] = largest_length;
    m[6] = most as f64;
    m[7] = first as f64;
    1
}

#[cfg(test)]
mod tests {
    use super::*;
    extern crate std;
    use std::vec::Vec;

    fn run(nodes: usize, segments: &[(u32, u32, f64)]) -> (Vec<f64>, Vec<u32>, Vec<u32>, Vec<u8>) {
        assert_eq!(street_parts_prepare(nodes as u32, segments.len() as u32), 1);
        let e = segments.len();
        let o = offsets();
        for (k, &(a, b, l)) in segments.iter().enumerate() {
            u32s(o[4], e)[k] = a;
            u32s(o[5], e)[k] = b;
            f64s(o[0], e)[k] = l;
        }
        assert_eq!(street_parts_measure(), 1);
        let largest = unsafe { core::slice::from_raw_parts((BASE + o[9]) as *const u8, nodes) }.to_vec();
        (f64s(o[3], 8).to_vec(), u32s(o[6], nodes).to_vec(), u32s(o[7], nodes).to_vec(), largest)
    }

    #[test]
    fn two_directions_of_one_street_are_one_and_a_loop_counts_twice() {
        let _lock = STREET_PARTS_TEST_LOCK.lock().unwrap();
        // 0-1 both ways, 1-2 by two lengths, a loop on 2, and 3-4 apart.
        let (m, count, size, largest) =
            run(6, &[(0, 1, 10.0), (1, 0, 10.0), (1, 2, 5.0), (2, 1, 7.0), (2, 2, 3.0), (3, 4, 1.0)]);
        assert_eq!(m[0], 5.0, "streets");
        assert!((m[1] - 26.0).abs() < 1e-9, "length {}", m[1]);
        assert_eq!(count, [1, 3, 4, 1, 1, 0]);
        assert_eq!(m[2], 2.0, "junctions with three or more");
        assert_eq!(m[3], 3.0, "dead ends");
        assert_eq!(m[4], 2.0, "parts with a street");
        assert!((m[5] - 25.0).abs() < 1e-9);
        assert_eq!(size, [3, 3, 3, 2, 2, 1]);
        assert_eq!(largest, [1, 1, 1, 0, 0, 0]);
        assert_eq!((m[6], m[7]), (3.0, 0.0));
    }

    #[test]
    fn of_two_parts_as_large_the_one_holding_the_first_junction_listed() {
        let _lock = STREET_PARTS_TEST_LOCK.lock().unwrap();
        let (m, _, _, largest) = run(4, &[(2, 3, 9.0), (0, 1, 1.0)]);
        assert_eq!(largest, [1, 1, 0, 0]);
        assert_eq!(m[7], 0.0);
        let (_, _, _, largest) = run(5, &[(3, 4, 1.0), (1, 2, 1.0)]);
        assert_eq!(largest, [0, 1, 1, 0, 0], "junction 0 alone is a part of one, smaller than two");
    }

    #[test]
    fn the_largest_part_is_the_one_with_most_junctions_and_its_length_is_that_parts() {
        // The practitioner, 2026-12-11: the largest part is the one with the most junctions, as OSMnx keeps it.
        // 0-1-2-3, three short streets (3 m); 4-5, one long street (100 m).
        let _lock = STREET_PARTS_TEST_LOCK.lock().unwrap();
        let (m, _, _, largest) = run(6, &[(0, 1, 1.0), (1, 2, 1.0), (2, 3, 1.0), (4, 5, 100.0)]);
        assert_eq!(largest, [1, 1, 1, 1, 0, 0]);
        assert_eq!(m[6], 4.0, "junctions in the largest part");
        assert!((m[5] - 3.0).abs() < 1e-9, "the largest part's street length {}", m[5]);
    }

    #[test]
    fn a_segment_to_a_junction_not_there_is_refused() {
        let _lock = STREET_PARTS_TEST_LOCK.lock().unwrap();
        assert_eq!(street_parts_prepare(2, 1), 1);
        u32s(offsets()[4], 1)[0] = 0;
        u32s(offsets()[5], 1)[0] = 5;
        assert_eq!(street_parts_measure(), 0);
    }
}
