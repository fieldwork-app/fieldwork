//! THE CONVEX HULL OF POINTS IN METRES (TODO item 4, 2026-12-11), `hullOf` in src/convex-hull.ts ported: Andrew's
//! monotone chain over the points sorted by x then y, duplicates dropped, collinear points on an edge dropped, so the
//! ring carries corners only, counter-clockwise and closed. Layout after the region's start: the points, f64[2n] (x, y),
//! sorted in place; the ring, f64[2(2n+1)].

use crate::region::Region;
use core::cmp::Ordering;

static mut REGION: Region = Region::new();
static mut POINTS: usize = 0;

fn base() -> usize {
    unsafe { (*core::ptr::addr_of!(REGION)).base() }
}

/// Room for `points` points and their ring; 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn hull_prepare(points: u32) -> u32 {
    let n = points as u128;
    let region = unsafe { &mut *core::ptr::addr_of_mut!(REGION) };
    if region.at_least((2 * n + 2 * (2 * n + 1)) * 8).is_none() {
        return 0;
    }
    unsafe { POINTS = points as usize };
    1
}

/// Where the points (0) or the ring (1) are.
#[unsafe(no_mangle)]
pub extern "C" fn hull_ptr(which: u32) -> usize {
    if which == 0 { base() } else { base() + unsafe { POINTS } * 2 * 8 }
}

fn cross(o: [f64; 2], a: [f64; 2], b: [f64; 2]) -> f64 {
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
}

/// The hull: how many positions the closed ring has, or 0 where the points are fewer than three distinct or collinear.
#[unsafe(no_mangle)]
pub extern "C" fn hull_run() -> u32 {
    let n = unsafe { POINTS };
    let points = unsafe { core::slice::from_raw_parts_mut(hull_ptr(0) as *mut [f64; 2], n) };
    let ring = unsafe { core::slice::from_raw_parts_mut(hull_ptr(1) as *mut [f64; 2], 2 * n + 1) };
    // As JavaScript's sort with a[0]-b[0]||a[1]-b[1]; equal keys are equal points, dropped next, so stability is moot.
    points.sort_unstable_by(|a, b| a[0].partial_cmp(&b[0]).unwrap_or(Ordering::Equal)
        .then(a[1].partial_cmp(&b[1]).unwrap_or(Ordering::Equal)));
    let mut unique = 0;
    for i in 0..n {
        if i == 0 || points[i][0] != points[unique - 1][0] || points[i][1] != points[unique - 1][1] {
            points[unique] = points[i];
            unique += 1;
        }
    }
    if unique < 3 {
        return 0;
    }
    let mut len = 0;
    // Each half has a stack of its own, as the TypeScript's `half` does: the lower over the points in order, the upper
    // over them reversed, each dropping its last point, which the other half starts with.
    for half in 0..2 {
        let start = len;
        for k in 0..unique {
            let p = if half == 0 { points[k] } else { points[unique - 1 - k] };
            while len - start >= 2 && cross(ring[len - 2], ring[len - 1], p) <= 0.0 {
                len -= 1;
            }
            ring[len] = p;
            len += 1;
        }
        len -= 1;
    }
    if len < 3 {
        return 0;
    }
    ring[len] = ring[0];
    (len + 1) as u32
}

#[cfg(test)]
mod tests {
    use super::*;
    fn run(pts: &[[f64; 2]]) -> std::vec::Vec<[f64; 2]> {
        extern crate std;
        assert_eq!(hull_prepare(pts.len() as u32), 1);
        let p = unsafe { core::slice::from_raw_parts_mut(hull_ptr(0) as *mut [f64; 2], pts.len()) };
        p.copy_from_slice(pts);
        let k = hull_run() as usize;
        unsafe { core::slice::from_raw_parts(hull_ptr(1) as *const [f64; 2], k) }.to_vec()
    }
    #[test]
    fn corners_only_counter_clockwise_closed() {
        let ring = run(&[[0.0, 0.0], [2.0, 0.0], [1.0, 0.0], [2.0, 2.0], [0.0, 2.0], [1.0, 1.0], [2.0, 2.0]]);
        assert_eq!(ring, [[0.0, 0.0], [2.0, 0.0], [2.0, 2.0], [0.0, 2.0], [0.0, 0.0]]);
    }
    #[test]
    fn collinear_and_too_few_give_none() {
        assert!(run(&[[0.0, 0.0], [1.0, 1.0], [2.0, 2.0]]).is_empty());
        assert!(run(&[[0.0, 0.0], [1.0, 1.0], [1.0, 1.0]]).is_empty());
    }
}
